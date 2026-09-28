// tracker.ts - Usage tracking service
// GoldenPine MCP v4.1.2 - Usage Tracking
import logger from './logger.js';
class UsageTracker {
    constructor() {
        this.responseTimes = [];
        this.toolCalls = new Map();
        this.toolErrors = new Map();
        this.functionAccess = new Map();
    }
    logToolCall(tool, args, responseTime, success, error) {
        // Update counters
        this.toolCalls.set(tool, (this.toolCalls.get(tool) || 0) + 1);
        if (!success) {
            this.toolErrors.set(tool, (this.toolErrors.get(tool) || 0) + 1);
        }
        this.responseTimes.push(responseTime);
        // Log event
        const event = {
            timestamp: new Date().toISOString(),
            tool,
            args,
            responseTime,
            success,
            error
        };
        logger.info(event, 'tool_call');
    }
    logSearch(query, module, resultCount) {
        const event = {
            timestamp: new Date().toISOString(),
            query,
            module,
            resultCount
        };
        logger.info(event, 'search');
    }
    logFunctionAccess(functionName, found) {
        if (found) {
            this.functionAccess.set(functionName, (this.functionAccess.get(functionName) || 0) + 1);
        }
        const event = {
            timestamp: new Date().toISOString(),
            functionName,
            found
        };
        logger.info(event, 'function_access');
    }
    getStats() {
        return {
            toolCalls: Object.fromEntries(this.toolCalls),
            toolErrors: Object.fromEntries(this.toolErrors),
            topFunctions: this.getTopN(this.functionAccess, 10),
            responseTimes: {
                p50: this.calculatePercentile(this.responseTimes, 50),
                p95: this.calculatePercentile(this.responseTimes, 95),
                p99: this.calculatePercentile(this.responseTimes, 99)
            }
        };
    }
    getTopN(map, n) {
        return Array.from(map.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, n);
    }
    calculatePercentile(values, percentile) {
        if (values.length === 0)
            return 0;
        const sorted = [...values].sort((a, b) => a - b);
        const index = Math.ceil((percentile / 100) * sorted.length) - 1;
        return sorted[index];
    }
}
export const tracker = new UsageTracker();
//# sourceMappingURL=tracker.js.map