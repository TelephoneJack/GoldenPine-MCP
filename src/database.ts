// database.ts - Function database with search capabilities
// GoldenPine MCP - Usage Tracking & Optimization
import * as fs from 'fs/promises';
import * as path from 'path';
import { fileURLToPath } from 'url';
import type { PineFunction } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Function database class
 * Handles loading, searching, and retrieving Pine Script functions
 */
export class FunctionDatabase {
    private functions = new Map<string, PineFunction>();
    private namespaces = new Set<string>();
    private loaded = false;

    /**
     * Load function database from JSON file
     * Tries multiple possible file paths to handle various deployment scenarios
     */
    async load(dataPath?: string): Promise<void> {
        console.error('[DEBUG] FunctionDatabase.load() called');
        try {
            const possiblePaths = dataPath ? [dataPath] : [
                path.join(__dirname, '..', 'data', 'pinescript_functions.json'),
                path.join(__dirname, 'data', 'pinescript_functions.json'),
                path.join(process.cwd(), 'data', 'pinescript_functions.json'),
                path.join(process.cwd(), 'dist', 'data', 'pinescript_functions.json'),
                './data/pinescript_functions.json',
                '../data/pinescript_functions.json',
                '../../data/pinescript_functions.json',
            ];
            let rawData: string | null = null;
            let loadedFrom: string | null = null;
            for (const filePath of possiblePaths) {
                try {
                    console.error(`[DEBUG] Attempting to load from: ${filePath}`);
                    rawData = await fs.readFile(filePath, 'utf-8');
                    loadedFrom = filePath;
                    console.error(`[DEBUG] ✅ Successfully read file from: ${filePath}`);
                    break;
                }
                catch {
                    console.error(`[DEBUG] ❌ Failed to read from: ${filePath}`);
                    continue;
                }
            }
            if (!rawData || !loadedFrom) {
                throw new Error('Could not find pinescript_functions.json in any expected location. ' +
                    'Tried paths: ' + possiblePaths.join(', '));
            }
            console.error(`[INFO] Loading function database from: ${loadedFrom}`);
            const database = JSON.parse(rawData);
            let functionData: any;
            if (Array.isArray(database)) {
                functionData = database;
                console.error('[DEBUG] Database format: Array of functions');
            }
            else if (database.functions) {
                functionData = database.functions;
                console.error('[DEBUG] Database format: Object with functions property');
            }
            else if (database.items) {
                functionData = database.items;
                console.error('[DEBUG] Database format: Object with items property');
            }
            else {
                functionData = database;
                console.error('[DEBUG] Database format: Direct object');
            }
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
                for (const [name, func] of Object.entries(functionData) as [string, PineFunction][]) {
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
     */
    search(query: string, namespace?: string, limit = 10): PineFunction[] {
        if (!this.loaded) {
            throw new Error('Database not loaded. Call load() first.');
        }
        if (!query || typeof query !== 'string') {
            return Array.from(this.functions.values()).slice(0, limit);
        }
        const queryLower = query.toLowerCase();
        const results: { func: PineFunction; score: number }[] = [];
        for (const func of this.functions.values()) {
            if (namespace && func.namespace !== namespace) {
                continue;
            }
            let score = 0;
            const funcName = func.name || '';
            const funcNameLower = funcName.toLowerCase();
            if (funcNameLower === queryLower) {
                score += 100;
            }
            else if (funcNameLower.startsWith(queryLower)) {
                score += 50;
            }
            else if (funcNameLower.includes(queryLower)) {
                score += 25;
            }
            if (func.namespace) {
                const namespaceLower = func.namespace.toLowerCase();
                if (namespaceLower.includes(queryLower)) {
                    score += 15;
                }
            }
            if (func.description) {
                const descLower = func.description.toLowerCase();
                if (descLower.includes(queryLower)) {
                    score += 10;
                }
            }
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
        return results
            .sort((a, b) => b.score - a.score)
            .slice(0, limit)
            .map(r => r.func);
    }

    get(functionName: string): PineFunction | null {
        if (!this.loaded) {
            throw new Error('Database not loaded. Call load() first.');
        }
        if (!functionName || typeof functionName !== 'string') {
            return null;
        }
        return this.functions.get(functionName) || null;
    }

    listNamespaces(): string[] {
        if (!this.loaded) {
            throw new Error('Database not loaded. Call load() first.');
        }
        return Array.from(this.namespaces).sort();
    }

    getFunctionsByNamespace(namespace: string): PineFunction[] {
        if (!this.loaded) {
            throw new Error('Database not loaded. Call load() first.');
        }
        if (!namespace || typeof namespace !== 'string') {
            return [];
        }
        const results: PineFunction[] = [];
        for (const func of this.functions.values()) {
            if (func.namespace === namespace) {
                results.push(func);
            }
        }
        return results.sort((a, b) => a.name.localeCompare(b.name));
    }

    getTotalFunctions(): number {
        return this.functions.size;
    }

    isLoaded(): boolean {
        return this.loaded;
    }
}
