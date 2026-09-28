// server.ts - MCP Server with Pine Script tools
// GoldenPine MCP v4.2.0 - Usage Tracking & Optimization
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, } from '@modelcontextprotocol/sdk/types.js';
import { FunctionDatabase } from './database.js';
import { tracker } from './tracker.js';
/**
 * Pine Script MCP Server v4.2.0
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
export class PineScriptMCPServer {
    constructor() {
        console.error('[DEBUG] Constructing PineScriptMCPServer...');
        // Create database instance
        this.database = new FunctionDatabase();
        // Create MCP server with capabilities
        this.server = new Server({
            name: 'Pine Script v6 Documentation',
            version: '4.2.0',
        }, {
            capabilities: {
                tools: {}, // Declare we provide tools
            },
        });
        console.error('[DEBUG] Server instance created');
        // Setup tool handlers
        this.setupToolHandlers();
    }
    /**
     * Setup MCP tool request handlers
     * Must be called before server.connect()
     */
    setupToolHandlers() {
        console.error('[DEBUG] Setting up tool handlers...');
        // Handler for ListTools request
        this.server.setRequestHandler(ListToolsRequestSchema, async () => {
            console.error('[DEBUG] ListTools request received');
            const tools = [
                {
                    name: 'search_functions',
                    description: 'Search Pine Script functions by name, description, or keyword. Returns matching functions with their documentation.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            query: {
                                type: 'string',
                                description: 'Search term (function name, keyword, or description text)',
                            },
                            module: {
                                type: 'string',
                                description: 'Optional: Filter by namespace/module (e.g., "ta", "math", "array")',
                            },
                            limit: {
                                type: 'number',
                                description: 'Maximum number of results to return (default: 10)',
                                default: 10,
                            },
                        },
                        required: ['query'],
                    },
                },
                {
                    name: 'get_function_details',
                    description: 'Get complete documentation for a specific Pine Script function by its exact name.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            function_name: {
                                type: 'string',
                                description: 'Exact function name (e.g., "ta.sma", "array.push", "math.abs")',
                            },
                        },
                        required: ['function_name'],
                    },
                },
                {
                    name: 'list_modules',
                    description: 'List all available Pine Script namespaces/modules (e.g., ta, math, array, etc.)',
                    inputSchema: {
                        type: 'object',
                        properties: {},
                    },
                },
                {
                    name: 'list_module_functions',
                    description: 'List all functions in a specific namespace/module with lightweight details (name, signature, description). Useful for getting a family (e.g. array) without full details.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            module: {
                                type: 'string',
                                description: 'Namespace/module to list (e.g., "array", "ta")',
                            },
                        },
                        required: ['module'],
                    },
                },
                {
                    name: 'server_status',
                    description: 'Get server status and statistics about the loaded function database.',
                    inputSchema: {
                        type: 'object',
                        properties: {},
                    },
                },
                {
                    name: 'get_usage_stats',
                    description: 'Get usage statistics for this server session including tool calls, search queries, function access patterns, error rates, and response time percentiles.',
                    inputSchema: {
                        type: 'object',
                        properties: {},
                        required: [],
                    },
                },
            ];
            return { tools };
        });
        // Handler for CallTool request
        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            const { name, arguments: args } = request.params;
            const startTime = Date.now();
            let success = true;
            let error;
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
                    default:
                        success = false;
                        error = `Unknown tool: ${name}`;
                        console.error(`[ERROR] Unknown tool: ${name}`);
                        const responseTime = Date.now() - startTime;
                        tracker.logToolCall(name, args, responseTime, success, error);
                        return {
                            content: [
                                {
                                    type: 'text',
                                    text: `Error: ${error}`,
                                },
                            ],
                            isError: true,
                        };
                }
                const responseTime = Date.now() - startTime;
                tracker.logToolCall(name, args, responseTime, success, error);
                return result;
            }
            catch (err) {
                success = false;
                error = err instanceof Error ? err.message : String(err);
                const responseTime = Date.now() - startTime;
                tracker.logToolCall(name, args, responseTime, success, error);
                console.error(`[ERROR] Tool ${name} failed:`, err);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error executing tool: ${error}`,
                        },
                    ],
                    isError: true,
                };
            }
        });
        console.error('[DEBUG] Tool handlers registered successfully');
    }
    /**
     * Handle search_functions tool
     */
    async handleSearchFunctions(args) {
        const query = args.query;
        const module = args.module;
        const limit = args.limit || 10;
        console.error(`[DEBUG] Searching for: "${query}" (module: ${module || 'any'}, limit: ${limit})`);
        try {
            const results = this.database.search(query, module, limit);
            // Track search query and result count
            tracker.logSearch(query, module, results.length);
            if (results.length === 0) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `No functions found matching "${query}"${module ? ` in module "${module}"` : ''}.`,
                        },
                    ],
                };
            }
            let response = `Found ${results.length} function(s) matching "${query}":\n\n`;
            for (const func of results) {
                response += `**${func.name}**\n`;
                response += `Signature: \`${func.signature}\`\n`;
                response += `${func.description}\n\n`;
            }
            console.error(`[DEBUG] Returning ${results.length} results`);
            return {
                content: [
                    {
                        type: 'text',
                        text: response,
                    },
                ],
            };
        }
        catch (error) {
            console.error('[ERROR] Search failed:', error);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Search error: ${error instanceof Error ? error.message : String(error)}`,
                    },
                ],
                isError: true,
            };
        }
    }
    /**
     * Handle get_function_details tool
     */
    async handleGetFunctionDetails(args) {
        const functionName = args.function_name;
        console.error(`[DEBUG] Getting details for: ${functionName}`);
        try {
            const func = this.database.get(functionName);
            // Track function access
            tracker.logFunctionAccess(functionName, func !== null);
            if (!func) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Function "${functionName}" not found. Use search_functions to find similar functions.`,
                        },
                    ],
                };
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
            return {
                content: [
                    {
                        type: 'text',
                        text: response,
                    },
                ],
            };
        }
        catch (error) {
            console.error('[ERROR] Get details failed:', error);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error getting function details: ${error instanceof Error ? error.message : String(error)}`,
                    },
                ],
                isError: true,
            };
        }
    }
    /**
     * Handle list_modules tool
     */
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
            return {
                content: [
                    {
                        type: 'text',
                        text: response,
                    },
                ],
            };
        }
        catch (error) {
            console.error('[ERROR] List modules failed:', error);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error listing modules: ${error instanceof Error ? error.message : String(error)}`,
                    },
                ],
                isError: true,
            };
        }
    }
    /**
     * Handle list_module_functions tool
     * Lightweight listing of a namespace (name + signature + description)
     * Addresses efficiency for family requests (e.g. "array*") without full dumps.
     */
    async handleListModuleFunctions(args) {
        const module = args.module;
        console.error(`[DEBUG] Listing functions in module: ${module}`);
        try {
            const funcs = this.database.getFunctionsByNamespace(module);
            if (funcs.length === 0) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `No functions found in module "${module}". Use list_modules to see available namespaces.`,
                        },
                    ],
                };
            }
            let response = `Pine Script v6 ${module} module (${funcs.length} functions):\n\n`;
            for (const func of funcs) {
                response += `**${func.name}**\n`;
                response += `Signature: \`${func.signature}\`\n`;
                response += `${func.description}\n\n`;
            }
            console.error(`[DEBUG] Returning ${funcs.length} functions for module ${module}`);
            return {
                content: [
                    {
                        type: 'text',
                        text: response,
                    },
                ],
            };
        }
        catch (error) {
            console.error('[ERROR] List module functions failed:', error);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error listing module functions: ${error instanceof Error ? error.message : String(error)}`,
                    },
                ],
                isError: true,
            };
        }
    }
    /**
     * Handle server_status tool
     */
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

Server Version: 4.2.0
MCP Protocol: Supported
Ready: ${isLoaded ? '✅' : '❌'}`;
            console.error('[DEBUG] Returning server status');
            return {
                content: [
                    {
                        type: 'text',
                        text: response,
                    },
                ],
            };
        }
        catch (error) {
            console.error('[ERROR] Server status failed:', error);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error getting server status: ${error instanceof Error ? error.message : String(error)}`,
                    },
                ],
                isError: true,
            };
        }
    }
    /**
     * Handle get_usage_stats tool
     */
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
            console.error('[DEBUG] Returning usage statistics');
            return {
                content: [
                    {
                        type: 'text',
                        text: response,
                    },
                ],
            };
        }
        catch (error) {
            console.error('[ERROR] Get usage stats failed:', error);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error getting usage statistics: ${error instanceof Error ? error.message : String(error)}`,
                    },
                ],
                isError: true,
            };
        }
    }
    /**
     * Initialize the server (load database)
     */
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
    /**
     * Start the MCP server
     */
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
//# sourceMappingURL=server.js.map