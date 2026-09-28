#!/usr/bin/env node
// index.ts - MCP Server Entry Point
// GoldenPine MCP v4.2.0 - Usage Tracking & Optimization
import { PineScriptMCPServer } from './server.js';
/**
 * Setup graceful shutdown handlers
 * Ensures clean server shutdown on SIGINT/SIGTERM
 */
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
/**
 * Setup global error handlers
 * Catches unhandled rejections and exceptions
 */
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
/**
 * Main server initialization and startup
 */
async function main() {
    try {
        console.error('🚀 Starting Pine Script MCP Server...');
        console.error('[INFO] Version: 4.2.0');
        console.error('[INFO] Protocol: Model Context Protocol (MCP)');
        // Setup error handling
        setupGracefulShutdown();
        setupGlobalErrorHandlers();
        // Create server instance
        console.error('[INFO] Creating server instance...');
        const server = new PineScriptMCPServer();
        // Initialize database
        console.error('[INFO] Loading function database...');
        await server.initialize();
        console.error('[INFO] Database loaded successfully');
        // Start MCP server
        console.error('[INFO] Connecting to MCP transport...');
        await server.start();
        console.error('[INFO] MCP transport connected');
        // CRITICAL: Keep Node.js process alive for stdio transport
        // Without this, the process exits immediately after connection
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
// Start the server
main().catch((error) => {
    console.error('[FATAL] Unhandled error in main:', error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map