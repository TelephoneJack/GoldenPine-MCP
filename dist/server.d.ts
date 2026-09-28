/**
 * Pine Script MCP Server v4.1.2
 *
 * Provides comprehensive access to Pine Script v6 documentation with 500+ functions.
 * Features:
 * - Fast search across all Pine Script functions and namespaces
 * - Detailed function documentation with parameters, returns, and examples
 * - Module/namespace browsing (ta, math, array, strategy, etc.)
 * - Usage tracking and performance monitoring (Tier 1)
 *
 * Tools:
 * - search_functions: Search by name, keyword, or description
 * - get_function_details: Get complete documentation for specific functions
 * - list_modules: Browse all available namespaces
 * - server_status: View server health and database statistics
 * - get_usage_stats: View session usage metrics (optional)
 */
export declare class PineScriptMCPServer {
    private server;
    private database;
    constructor();
    /**
     * Setup MCP tool request handlers
     * Must be called before server.connect()
     */
    private setupToolHandlers;
    /**
     * Handle search_functions tool
     */
    private handleSearchFunctions;
    /**
     * Handle get_function_details tool
     */
    private handleGetFunctionDetails;
    /**
     * Handle list_modules tool
     */
    private handleListModules;
    /**
     * Handle server_status tool
     */
    private handleServerStatus;
    /**
     * Handle get_usage_stats tool
     */
    private handleGetUsageStats;
    /**
     * Initialize the server (load database)
     */
    initialize(): Promise<void>;
    /**
     * Start the MCP server
     */
    start(): Promise<void>;
}
//# sourceMappingURL=server.d.ts.map