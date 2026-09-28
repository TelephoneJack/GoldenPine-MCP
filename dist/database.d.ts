import type { PineFunction } from './types.js';
/**
 * Function database class
 * Handles loading, searching, and retrieving Pine Script functions
 */
export declare class FunctionDatabase {
    private functions;
    private namespaces;
    private loaded;
    /**
     * Load function database from JSON file
     * Tries multiple possible file paths to handle various deployment scenarios
     */
    load(dataPath?: string): Promise<void>;
    /**
     * Search for functions by query term
     * FIXED: Added null checks to prevent crashes
     * FIXED: Made synchronous to match server.ts expectations
     */
    search(query: string, namespace?: string, limit?: number): PineFunction[];
    /**
     * Get a specific function by exact name
     */
    get(functionName: string): PineFunction | null;
    /**
     * List all available namespaces
     */
    listNamespaces(): string[];
    /**
     * Get all functions in a specific namespace
     */
    getFunctionsByNamespace(namespace: string): PineFunction[];
    /**
     * Get total number of functions loaded
     * RESTORED: This method is required by server.ts
     */
    getTotalFunctions(): number;
    /**
     * Check if database is loaded
     * RESTORED: This method is required by server.ts
     */
    isLoaded(): boolean;
}
//# sourceMappingURL=database.d.ts.map