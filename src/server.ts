// server.ts - MCP Server with Pine Script tools
// GoldenPine MCP v4.3.0 - v6 docs plus Sconce Pine seat tools
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { FunctionDatabase } from './database.js';
import { tracker } from './tracker.js';
import { SERVER_NAME, SERVER_VERSION } from './version.js';
import { listToolDefinitions } from './tools.js';
import { checkPineFile, checkPineSource, formatCheckReport } from './pine/check.js';
import { buildAuditScaffold, buildProjectReport, formatAuditScaffold, formatProjectReport } from './pine/report.js';
import { buildStillManifest, formatStillIndex, formatStillManifest, indexStillRoot } from './pine/stills.js';
import { resolveInsideRoot } from './pine/paths.js';
import { buildSconceCard, formatToolText } from './pine/sconce.js';

function textResult(text: string, isError = false) {
    return {
        content: [{ type: 'text', text }],
        ...(isError ? { isError: true } : {}),
    };
}

function includeCard(args: any): boolean {
    return args?.include_card !== false;
}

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
export class PineScriptMCPServer {
    private server: Server;
    private database: FunctionDatabase;

    constructor() {
        console.error('[DEBUG] Constructing PineScriptMCPServer...');
        this.database = new FunctionDatabase();
        this.server = new Server({
            name: SERVER_NAME,
            version: SERVER_VERSION,
        }, {
            capabilities: {
                tools: {},
            },
        });
        console.error('[DEBUG] Server instance created');
        this.setupToolHandlers();
    }

    private setupToolHandlers() {
        console.error('[DEBUG] Setting up tool handlers...');
        this.server.setRequestHandler(ListToolsRequestSchema, async () => {
            console.error('[DEBUG] ListTools request received');
            return { tools: listToolDefinitions() };
        });
        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            const { name, arguments: args } = request.params;
            const startTime = Date.now();
            let success = true;
            let error: string | undefined;
            console.error(`[DEBUG] Tool called: ${name}`);
            try {
                let result;
                switch (name) {
                    case 'search_functions':
                        result = await this.handleSearchFunctions(args || {});
                        break;
                    case 'get_function_details':
                        result = await this.handleGetFunctionDetails(args || {});
                        break;
                    case 'list_modules':
                        result = await this.handleListModules();
                        break;
                    case 'list_module_functions':
                        result = await this.handleListModuleFunctions(args || {});
                        break;
                    case 'server_status':
                        result = await this.handleServerStatus();
                        break;
                    case 'get_usage_stats':
                        result = await this.handleGetUsageStats();
                        break;
                    case 'pine_check_script':
                        result = await this.handlePineCheckScript(args || {});
                        break;
                    case 'pine_project_report':
                        result = await this.handlePineProjectReport(args || {});
                        break;
                    case 'pine_audit_scaffold':
                        result = await this.handlePineAuditScaffold(args || {});
                        break;
                    case 'pine_still_manifest':
                        result = await this.handlePineStillManifest(args || {});
                        break;
                    case 'pine_still_index':
                        result = await this.handlePineStillIndex(args || {});
                        break;
                    default:
                        success = false;
                        error = `Unknown tool: ${name}`;
                        console.error(`[ERROR] Unknown tool: ${name}`);
                        tracker.logToolCall(name, args, Date.now() - startTime, success, error);
                        return textResult(`Error: ${error}`, true);
                }
                tracker.logToolCall(name, args, Date.now() - startTime, success, error);
                return result;
            }
            catch (err) {
                success = false;
                error = err instanceof Error ? err.message : String(err);
                tracker.logToolCall(name, args, Date.now() - startTime, success, error);
                console.error(`[ERROR] Tool ${name} failed:`, err);
                return textResult(`Error executing tool: ${error}`, true);
            }
        });
        console.error('[DEBUG] Tool handlers registered successfully');
    }

    async handleSearchFunctions(args: any) {
        const query = args.query;
        const module = args.module;
        const limit = args.limit || 10;
        console.error(`[DEBUG] Searching for: "${query}" (module: ${module || 'any'}, limit: ${limit})`);
        try {
            const results = this.database.search(query, module, limit);
            tracker.logSearch(query, module, results.length);
            if (results.length === 0) {
                return textResult(`No functions found matching "${query}"${module ? ` in module "${module}"` : ''}.`);
            }
            let response = `Found ${results.length} function(s) matching "${query}":\n\n`;
            for (const func of results) {
                response += `**${func.name}**\n`;
                response += `Signature: \`${func.signature}\`\n`;
                response += `${func.description}\n\n`;
            }
            console.error(`[DEBUG] Returning ${results.length} results`);
            return textResult(response);
        }
        catch (error) {
            console.error('[ERROR] Search failed:', error);
            return textResult(`Search error: ${error instanceof Error ? error.message : String(error)}`, true);
        }
    }

    async handleGetFunctionDetails(args: any) {
        const functionName = args.function_name;
        console.error(`[DEBUG] Getting details for: ${functionName}`);
        try {
            const func = this.database.get(functionName);
            tracker.logFunctionAccess(functionName, func !== null);
            if (!func) {
                return textResult(`Function "${functionName}" not found. Use search_functions to find similar functions.`);
            }
            let response = `# ${func.name}\n\n`;
            response += `**Signature:** \`${func.signature}\`\n\n`;
            response += `**Description:** ${func.description}\n\n`;
            if (func.parameters && func.parameters.length > 0) {
                response += `**Parameters:**\n`;
                for (const param of func.parameters) {
                    response += `- \`${param.name}\` (${param.type})`;
                    if (param.description) {
                        response += `: ${param.description}`;
                    }
                    if (param.required === false) {
                        response += ` (optional)`;
                    }
                    if (param.default) {
                        response += ` [default: ${param.default}]`;
                    }
                    response += `\n`;
                }
                response += `\n`;
            }
            if (func.returns) {
                response += `**Returns:** ${func.returns}\n\n`;
            }
            if (func.examples && func.examples.length > 0) {
                response += `**Examples:**\n\n`;
                for (const example of func.examples) {
                    if (example.title) {
                        response += `*${example.title}*\n`;
                    }
                    response += `\`\`\`pinescript\n${example.code}\n\`\`\`\n`;
                    if (example.description) {
                        response += `${example.description}\n`;
                    }
                    response += `\n`;
                }
            }
            if (func.related_functions && func.related_functions.length > 0) {
                response += `**Related Functions:** ${func.related_functions.join(', ')}\n\n`;
            }
            if (func.notes && func.notes.length > 0) {
                response += `**Notes:**\n`;
                for (const note of func.notes) {
                    response += `- ${note}\n`;
                }
                response += `\n`;
            }
            if (func.usage_context) {
                response += `**Usage Context:**\n${func.usage_context}\n\n`;
            }
            console.error('[DEBUG] Returning function details');
            return textResult(response);
        }
        catch (error) {
            console.error('[ERROR] Get details failed:', error);
            return textResult(`Error getting function details: ${error instanceof Error ? error.message : String(error)}`, true);
        }
    }

    async handleListModules() {
        console.error('[DEBUG] Listing all modules');
        try {
            const namespaces = this.database.listNamespaces();
            let response = `Pine Script v6 Modules (${namespaces.length} total):\n\n`;
            for (const ns of namespaces) {
                const funcs = this.database.getFunctionsByNamespace(ns);
                response += `**${ns}** - ${funcs.length} function(s)\n`;
            }
            console.error(`[DEBUG] Returning ${namespaces.length} modules`);
            return textResult(response);
        }
        catch (error) {
            console.error('[ERROR] List modules failed:', error);
            return textResult(`Error listing modules: ${error instanceof Error ? error.message : String(error)}`, true);
        }
    }

    async handleListModuleFunctions(args: any) {
        const module = args.module;
        console.error(`[DEBUG] Listing functions in module: ${module}`);
        try {
            const funcs = this.database.getFunctionsByNamespace(module);
            if (funcs.length === 0) {
                return textResult(`No functions found in module "${module}". Use list_modules to see available namespaces.`);
            }
            let response = `Pine Script v6 ${module} module (${funcs.length} functions):\n\n`;
            for (const func of funcs) {
                response += `**${func.name}**\n`;
                response += `Signature: \`${func.signature}\`\n`;
                response += `${func.description}\n\n`;
            }
            console.error(`[DEBUG] Returning ${funcs.length} functions for module ${module}`);
            return textResult(response);
        }
        catch (error) {
            console.error('[ERROR] List module functions failed:', error);
            return textResult(`Error listing module functions: ${error instanceof Error ? error.message : String(error)}`, true);
        }
    }

    async handleServerStatus() {
        console.error('[DEBUG] Getting server status');
        try {
            const totalFunctions = this.database.getTotalFunctions();
            const namespaces = this.database.listNamespaces();
            const isLoaded = this.database.isLoaded();
            const response = `**Pine Script MCP Server Status**

Database Loaded: ${isLoaded ? '✅ Yes' : '❌ No'}
Total Functions: ${totalFunctions}
Total Namespaces: ${namespaces.length}

Server Version: ${SERVER_VERSION}
MCP Protocol: Supported
Ready: ${isLoaded ? '✅' : '❌'}`;
            console.error('[DEBUG] Returning server status');
            return textResult(response);
        }
        catch (error) {
            console.error('[ERROR] Server status failed:', error);
            return textResult(`Error getting server status: ${error instanceof Error ? error.message : String(error)}`, true);
        }
    }

    async handleGetUsageStats() {
        console.error('[DEBUG] Getting usage statistics');
        try {
            const stats = tracker.getStats();
            let response = '**Usage Statistics**\n\n';
            response += '**Tool Calls:**\n';
            const toolCalls = Object.entries(stats.toolCalls);
            if (toolCalls.length > 0) {
                for (const [tool, count] of toolCalls) {
                    response += `- ${tool}: ${count}\n`;
                }
            }
            else {
                response += '- No tool calls recorded yet\n';
            }
            response += '\n**Tool Errors:**\n';
            const toolErrors = Object.entries(stats.toolErrors);
            if (toolErrors.length > 0) {
                for (const [tool, count] of toolErrors) {
                    response += `- ${tool}: ${count}\n`;
                }
            }
            else {
                response += '- No errors recorded\n';
            }
            response += '\n**Top Functions Accessed:**\n';
            if (stats.topFunctions.length > 0) {
                for (const [func, count] of stats.topFunctions) {
                    response += `- ${func}: ${count}\n`;
                }
            }
            else {
                response += '- No function access recorded yet\n';
            }
            response += '\n**Response Times:**\n';
            response += `- p50: ${stats.responseTimes.p50}ms\n`;
            response += `- p95: ${stats.responseTimes.p95}ms\n`;
            response += `- p99: ${stats.responseTimes.p99}ms\n`;
            return textResult(response);
        }
        catch (error) {
            console.error('[ERROR] Get usage stats failed:', error);
            return textResult(`Error getting usage statistics: ${error instanceof Error ? error.message : String(error)}`, true);
        }
    }

    async handlePineCheckScript(args: any) {
        let result;
        if (args.source && typeof args.source === 'string') {
            result = checkPineSource(args.source, args.path ?? null);
        }
        else if (args.path) {
            result = await checkPineFile(resolveInsideRoot(args.path));
        }
        else {
            return textResult('Error: pine_check_script requires path or source.', true);
        }
        const dense = formatCheckReport(result);
        const card = buildSconceCard({
            id: 'pine_check_script',
            title: `Pine check ${result.verdict}`,
            body: dense,
            seat: args.seat,
            grab_level: args.grab_level,
            windows: [
                { id: 'verdict', label: 'Verdict', body: `${result.verdict} errors=${result.errorCount} warnings=${result.warningCount} plots=${result.plotCount}/${result.plotLimit}` },
                { id: 'diagnostics', label: 'Diagnostics', body: dense },
            ],
        });
        return textResult(formatToolText(dense, card, includeCard(args)), result.verdict === 'FAIL');
    }

    async handlePineProjectReport(args: any) {
        if (!args.indicator_dir) {
            return textResult('Error: pine_project_report requires indicator_dir.', true);
        }
        const indicatorDir = resolveInsideRoot(args.indicator_dir);
        const report = await buildProjectReport(indicatorDir, args.version);
        const dense = formatProjectReport(report);
        const card = buildSconceCard({
            id: 'pine_project_report',
            title: `${report.name} project report`,
            body: dense,
            seat: args.seat,
            grab_level: args.grab_level,
            windows: [
                { id: 'nest', label: 'Nest', body: `${report.name} v${report.version ?? '?'} pine=${report.livePine ?? 'missing'}` },
                { id: 'stills', label: 'Stills', body: formatStillManifest(report.stills) },
            ],
        });
        return textResult(formatToolText(dense, card, includeCard(args)));
    }

    async handlePineAuditScaffold(args: any) {
        if (!args.indicator_dir || !args.version) {
            return textResult('Error: pine_audit_scaffold requires indicator_dir and version.', true);
        }
        const indicatorDir = resolveInsideRoot(args.indicator_dir);
        const scaffold = await buildAuditScaffold({
            indicatorDir,
            version: args.version,
            write: Boolean(args.write),
        });
        const dense = formatAuditScaffold(scaffold);
        const card = buildSconceCard({
            id: 'pine_audit_scaffold',
            title: `Audit scaffold v${scaffold.version}`,
            body: dense,
            seat: args.seat,
            grab_level: args.grab_level,
        });
        return textResult(formatToolText(dense, card, includeCard(args)));
    }

    async handlePineStillManifest(args: any) {
        if (!args.indicator_dir) {
            return textResult('Error: pine_still_manifest requires indicator_dir.', true);
        }
        const indicatorDir = resolveInsideRoot(args.indicator_dir);
        const manifest = await buildStillManifest(indicatorDir, args.version);
        const dense = formatStillManifest(manifest);
        const card = buildSconceCard({
            id: 'pine_still_manifest',
            title: `Still manifest ${manifest.verdict}`,
            body: dense,
            seat: args.seat,
            grab_level: args.grab_level,
            windows: [
                { id: 'coverage', label: 'Coverage', body: `missing=${manifest.missing.join(', ') || 'none'}` },
                { id: 'files', label: 'Files', body: dense },
            ],
        });
        return textResult(formatToolText(dense, card, includeCard(args)), manifest.verdict === 'FAIL');
    }

    async handlePineStillIndex(args: any) {
        const root = resolveInsideRoot(args.root || 'indicators');
        const entries = await indexStillRoot(root);
        const dense = formatStillIndex(root, entries);
        const card = buildSconceCard({
            id: 'pine_still_index',
            title: 'Still index',
            body: dense,
            seat: args.seat,
            grab_level: args.grab_level,
        });
        return textResult(formatToolText(dense, card, includeCard(args)));
    }

    async initialize() {
        console.error('[DEBUG] Initializing server...');
        try {
            await this.database.load();
            console.error('[DEBUG] Database loaded successfully');
        }
        catch (error) {
            console.error('[ERROR] Database initialization failed:', error);
            throw error;
        }
    }

    getDatabase() {
        return this.database;
    }

    async start() {
        console.error('[DEBUG] Starting MCP server...');
        try {
            const transport = new StdioServerTransport();
            await this.server.connect(transport);
            console.error('[DEBUG] MCP server connected to stdio transport');
        }
        catch (error) {
            console.error('[ERROR] Server start failed:', error);
            throw error;
        }
    }
}
