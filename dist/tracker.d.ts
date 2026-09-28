declare class UsageTracker {
    private responseTimes;
    private toolCalls;
    private toolErrors;
    private functionAccess;
    logToolCall(tool: string, args: any, responseTime: number, success: boolean, error?: string): void;
    logSearch(query: string, module: string | undefined, resultCount: number): void;
    logFunctionAccess(functionName: string, found: boolean): void;
    getStats(): {
        toolCalls: {
            [k: string]: number;
        };
        toolErrors: {
            [k: string]: number;
        };
        topFunctions: [string, number][];
        responseTimes: {
            p50: number;
            p95: number;
            p99: number;
        };
    };
    private getTopN;
    private calculatePercentile;
}
export declare const tracker: UsageTracker;
export {};
//# sourceMappingURL=tracker.d.ts.map