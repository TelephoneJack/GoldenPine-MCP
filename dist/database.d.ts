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
     */
    search(query: string, namespace?: string, limit?: number): PineFunction[];
    get(functionName: string): PineFunction | null;
    listNamespaces(): string[];
    getFunctionsByNamespace(namespace: string): PineFunction[];
    getTotalFunctions(): number;
    isLoaded(): boolean;
}
//# sourceMappingURL=database.d.ts.map