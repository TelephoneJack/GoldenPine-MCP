// database.ts - Function database with search capabilities
// GoldenPine MCP v4.1.2 - Usage Tracking & Optimization
import * as fs from 'fs/promises';
import * as path from 'path';
import { fileURLToPath } from 'url';
// ES module path resolution
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
/**
 * Function database class
 * Handles loading, searching, and retrieving Pine Script functions
 */
export class FunctionDatabase {
    constructor() {
        this.functions = new Map();
        this.namespaces = new Set();
        this.loaded = false;
    }
    /**
     * Load function database from JSON file
     * Tries multiple possible file paths to handle various deployment scenarios
     */
    async load(dataPath) {
        console.error('[DEBUG] FunctionDatabase.load() called');
        try {
            // Define multiple possible paths for the data file
            const possiblePaths = dataPath ? [dataPath] : [
                // Path for v4.0 build (dist/data/)
                path.join(__dirname, 'data', 'pinescript_functions.json'),
                // Fallback: project root data folder
                path.join(process.cwd(), 'data', 'pinescript_functions.json'),
                // Fallback: relative paths
                './data/pinescript_functions.json',
                '../data/pinescript_functions.json',
                '../../data/pinescript_functions.json',
            ];
            let rawData = null;
            let loadedFrom = null;
            // Try each path until one works
            for (const filePath of possiblePaths) {
                try {
                    console.error(`[DEBUG] Attempting to load from: ${filePath}`);
                    rawData = await fs.readFile(filePath, 'utf-8');
                    loadedFrom = filePath;
                    console.error(`[DEBUG] ✅ Successfully read file from: ${filePath}`);
                    break;
                }
                catch (err) {
                    console.error(`[DEBUG] ❌ Failed to read from: ${filePath}`);
                    continue;
                }
            }
            if (!rawData || !loadedFrom) {
                throw new Error('Could not find pinescript_functions.json in any expected location. ' +
                    'Tried paths: ' + possiblePaths.join(', '));
            }
            console.error(`[INFO] Loading function database from: ${loadedFrom}`);
            // Parse JSON
            const database = JSON.parse(rawData);
            // Handle different JSON structures
            let functionData;
            if (Array.isArray(database)) {
                // Array format
                functionData = database;
                console.error('[DEBUG] Database format: Array of functions');
            }
            else if (database.functions) {
                // Object with 'functions' property
                functionData = database.functions;
                console.error('[DEBUG] Database format: Object with functions property');
            }
            else if (database.items) {
                // Object with 'items' property
                functionData = database.items;
                console.error('[DEBUG] Database format: Object with items property');
            }
            else {
                // Assume it's a direct object of functions
                functionData = database;
                console.error('[DEBUG] Database format: Direct object');
            }
            // Load functions into Map
            if (Array.isArray(functionData)) {
                for (const func of functionData) {
                    if (func.name) {
                        this.functions.set(func.name, func);
                        if (func.namespace) {
                            this.namespaces.add(func.namespace);
                        }
                    }
                }
            }
            else {
                for (const [name, func] of Object.entries(functionData)) {
                    this.functions.set(name, func);
                    if (func.namespace) {
                        this.namespaces.add(func.namespace);
                    }
                }
            }
            this.loaded = true;
            console.error(`✅ Loaded ${this.functions.size} functions from ${this.namespaces.size} namespaces`);
        }
        catch (error) {
            console.error('❌ Failed to load function database');
            console.error('[ERROR] Error:', error instanceof Error ? error.message : String(error));
            console.error('[ERROR] Stack:', error instanceof Error ? error.stack : 'No stack trace');
            throw new Error(`Database load failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * Search for functions by query term
     * FIXED: Added null checks to prevent crashes
     * FIXED: Made synchronous to match server.ts expectations
     */
    search(query, namespace, limit = 10) {
        if (!this.loaded) {
            throw new Error('Database not loaded. Call load() first.');
        }
        if (!query || typeof query !== 'string') {
            // Return first N functions if no query
            return Array.from(this.functions.values()).slice(0, limit);
        }
        const queryLower = query.toLowerCase();
        const results = [];
        for (const func of this.functions.values()) {
            // Filter by namespace if specified
            if (namespace && func.namespace !== namespace) {
                continue;
            }
            let score = 0;
            // CRITICAL FIX: Add null checks for all string operations
            const funcName = func.name || '';
            const funcNameLower = funcName.toLowerCase();
            // Exact name match (highest priority)
            if (funcNameLower === queryLower) {
                score += 100;
            }
            // Name starts with query
            else if (funcNameLower.startsWith(queryLower)) {
                score += 50;
            }
            // Name contains query
            else if (funcNameLower.includes(queryLower)) {
                score += 25;
            }
            // Namespace match (with null check)
            if (func.namespace) {
                const namespaceLower = func.namespace.toLowerCase();
                if (namespaceLower.includes(queryLower)) {
                    score += 15;
                }
            }
            // Description contains query (with null check)
            if (func.description) {
                const descLower = func.description.toLowerCase();
                if (descLower.includes(queryLower)) {
                    score += 10;
                }
            }
            // Signature contains query (with null check)
            if (func.signature) {
                const sigLower = func.signature.toLowerCase();
                if (sigLower.includes(queryLower)) {
                    score += 5;
                }
            }
            if (score > 0) {
                results.push({ func, score });
            }
        }
        // Sort by score (descending) and take top N
        return results
            .sort((a, b) => b.score - a.score)
            .slice(0, limit)
            .map(r => r.func);
    }
    /**
     * Get a specific function by exact name
     */
    get(functionName) {
        if (!this.loaded) {
            throw new Error('Database not loaded. Call load() first.');
        }
        if (!functionName || typeof functionName !== 'string') {
            return null;
        }
        return this.functions.get(functionName) || null;
    }
    /**
     * List all available namespaces
     */
    listNamespaces() {
        if (!this.loaded) {
            throw new Error('Database not loaded. Call load() first.');
        }
        return Array.from(this.namespaces).sort();
    }
    /**
     * Get all functions in a specific namespace
     */
    getFunctionsByNamespace(namespace) {
        if (!this.loaded) {
            throw new Error('Database not loaded. Call load() first.');
        }
        if (!namespace || typeof namespace !== 'string') {
            return [];
        }
        const results = [];
        for (const func of this.functions.values()) {
            if (func.namespace === namespace) {
                results.push(func);
            }
        }
        return results.sort((a, b) => a.name.localeCompare(b.name));
    }
    /**
     * Get total number of functions loaded
     * RESTORED: This method is required by server.ts
     */
    getTotalFunctions() {
        return this.functions.size;
    }
    /**
     * Check if database is loaded
     * RESTORED: This method is required by server.ts
     */
    isLoaded() {
        return this.loaded;
    }
}
//# sourceMappingURL=database.js.map