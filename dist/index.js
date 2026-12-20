#!/usr/bin/env node
// index.ts - MCP Server Entry Point
// GoldenPine MCP v4.3.1 - v6 docs plus Sconce Pine seat tools
import { PineScriptMCPServer } from './server.js';
import { SERVER_VERSION } from './version.js';
function setupGracefulShutdown() {
    const signals = ['SIGINT', 'SIGTERM'];
    signals.forEach(signal => {
        process.on(signal, () => {
            console.error(`\n[INFO] Received ${signal}, shutting down gracefully...`);
            setTimeout(() => {
                console.error('[INFO] Server shutdown complete');
                process.exit(0);
            }, 100);
        });
    });
}
function setupGlobalErrorHandlers() {
    process.on('unhandledRejection', (reason, promise) => {
        console.error('[ERROR] Unhandled Rejection at:', promise);
        console.error('[ERROR] Reason:', reason);
    });
    process.on('uncaughtException', (error) => {
        console.error('[FATAL] Uncaught Exception:', error);
        console.error('[FATAL] Stack:', error.stack);
        process.exit(1);
    });
}
async function main() {
    try {
        console.error('🚀 Starting Pine Script MCP Server...');
        console.error(`[INFO] Version: ${SERVER_VERSION}`);
        console.error('[INFO] Protocol: Model Context Protocol (MCP)');
        setupGracefulShutdown();
        setupGlobalErrorHandlers();
        console.error('[INFO] Creating server instance...');
        const server = new PineScriptMCPServer();
        console.error('[INFO] Loading function database...');
        await server.initialize();
        console.error('[INFO] Database loaded successfully');
        console.error('[INFO] Connecting to MCP transport...');
        await server.start();
        console.error('[INFO] MCP transport connected');
        process.stdin.resume();
        console.error('[INFO] Process stdin resumed - server will stay alive');
        console.error('✅ Pine Script MCP Server is ready!');
        console.error('[INFO] Waiting for requests from Claude Desktop...');
    }
    catch (error) {
        console.error('❌ Fatal error starting server');
        console.error('[ERROR] Error:', error instanceof Error ? error.message : String(error));
        console.error('[ERROR] Stack:', error instanceof Error ? error.stack : 'No stack trace');
        process.exit(1);
    }
}
main().catch((error) => {
    console.error('[FATAL] Unhandled error in main:', error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map