import { FunctionDatabase } from './database.js';
/**
 * Pine Script MCP Server
 *
 * Provides comprehensive access to Pine Script v6 documentation with 500+ functions.
 * Features:
 * - Fast search across all Pine Script functions and namespaces
 * - Detailed function documentation with parameters, returns, and examples
 * - Module/namespace browsing (ta, math, array, strategy, etc.)
 * - Usage tracking and performance monitoring (Tier 1)
 * - Pine seat tools for Crystal Ball / Sconce: check, report, audit scaffold, still index
 */
export declare class PineScriptMCPServer {
    private server;
    private database;
    constructor();
    private setupToolHandlers;
    handleSearchFunctions(args: any): Promise<{
        isError?: boolean;
        content: {
            type: string;
            text: string;
        }[];
    }>;
    handleGetFunctionDetails(args: any): Promise<{
        isError?: boolean;
        content: {
            type: string;
            text: string;
        }[];
    }>;
    handleListModules(): Promise<{
        isError?: boolean;
        content: {
            type: string;
            text: string;
        }[];
    }>;
    handleListModuleFunctions(args: any): Promise<{
        isError?: boolean;
        content: {
            type: string;
            text: string;
        }[];
    }>;
    handleServerStatus(): Promise<{
        isError?: boolean;
        content: {
            type: string;
            text: string;
        }[];
    }>;
    handleGetUsageStats(): Promise<{
        isError?: boolean;
        content: {
            type: string;
            text: string;
        }[];
    }>;
    handlePineCheckScript(args: any): Promise<{
        isError?: boolean;
        content: {
            type: string;
            text: string;
        }[];
    }>;
    handlePineProjectReport(args: any): Promise<{
        isError?: boolean;
        content: {
            type: string;
            text: string;
        }[];
    }>;
    handlePineAuditScaffold(args: any): Promise<{
        isError?: boolean;
        content: {
            type: string;
            text: string;
        }[];
    }>;
    handlePineStillManifest(args: any): Promise<{
        isError?: boolean;
        content: {
            type: string;
            text: string;
        }[];
    }>;
    handlePineStillIndex(args: any): Promise<{
        isError?: boolean;
        content: {
            type: string;
            text: string;
        }[];
    }>;
    initialize(): Promise<void>;
    getDatabase(): FunctionDatabase;
    start(): Promise<void>;
}
//# sourceMappingURL=server.d.ts.map