export const EXISTING_DOC_TOOLS = [
    'search_functions',
    'get_function_details',
    'list_modules',
    'list_module_functions',
    'server_status',
    'get_usage_stats',
];
export const PINE_SEAT_TOOLS = [
    'pine_check_script',
    'pine_project_report',
    'pine_audit_scaffold',
    'pine_still_manifest',
    'pine_still_index',
];
export const ALL_TOOLS = [...EXISTING_DOC_TOOLS, ...PINE_SEAT_TOOLS];
export function listToolDefinitions() {
    return [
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
        {
            name: 'pine_check_script',
            description: 'Static Pine Script v6 structural checker. Reads a .pine path or source text and returns line-numbered diagnostics for version, declaration, plot count, table/label/array usage, and common v5 to v6 breaks.',
            inputSchema: {
                type: 'object',
                properties: {
                    path: { type: 'string', description: 'Path to a .pine file, relative to PINE_PROJECT_ROOT or cwd.' },
                    source: { type: 'string', description: 'Optional Pine source text. Used when path is omitted.' },
                    seat: { type: 'string', description: 'Optional Sconce seat, for example pine/pm or @Pine Auditor.' },
                    grab_level: { type: 'string', description: 'grab1, grab2, or grab3. Default grab1.' },
                    include_card: { type: 'boolean', description: 'Include a Sconce still/card JSON payload. Default true.' },
                },
            },
        },
        {
            name: 'pine_project_report',
            description: 'Build a dense Crystal Ball nest report: live .pine, plan, audit, version diff, pine_check_script result, and grab1/grab2/grab3 still checklist.',
            inputSchema: {
                type: 'object',
                properties: {
                    indicator_dir: { type: 'string', description: 'Indicator nest directory, for example indicators/MAPs/MAPs.Pro.' },
                    version: { type: 'string', description: 'Optional version tag such as 0.8.33 or v0.8.33.' },
                    seat: { type: 'string', description: 'Optional Sconce seat.' },
                    grab_level: { type: 'string', description: 'grab1, grab2, or grab3. Default grab1.' },
                    include_card: { type: 'boolean', description: 'Include a Sconce still/card JSON payload. Default true.' },
                },
                required: ['indicator_dir'],
            },
        },
        {
            name: 'pine_audit_scaffold',
            description: 'Generate audit.md and plan.md scaffolds for reports/v#/v#.#/v#.#.#/. Set write=true to create missing files.',
            inputSchema: {
                type: 'object',
                properties: {
                    indicator_dir: { type: 'string', description: 'Indicator nest directory.' },
                    version: { type: 'string', description: 'Patch version such as 0.8.33.' },
                    write: { type: 'boolean', description: 'Write missing audit.md and plan.md. Default false.' },
                    seat: { type: 'string', description: 'Optional Sconce seat.' },
                    grab_level: { type: 'string', description: 'grab1, grab2, or grab3. Default grab1.' },
                    include_card: { type: 'boolean', description: 'Include a Sconce still/card JSON payload. Default true.' },
                },
                required: ['indicator_dir', 'version'],
            },
        },
        {
            name: 'pine_still_manifest',
            description: 'Index and validate still coverage for one indicator nest: grab1, grab2, grab3, chart stills, audit.md, and missing-still detection.',
            inputSchema: {
                type: 'object',
                properties: {
                    indicator_dir: { type: 'string', description: 'Indicator nest directory.' },
                    version: { type: 'string', description: 'Optional version tag.' },
                    seat: { type: 'string', description: 'Optional Sconce seat.' },
                    grab_level: { type: 'string', description: 'grab1, grab2, or grab3. Default grab1.' },
                    include_card: { type: 'boolean', description: 'Include a Sconce still/card JSON payload. Default true.' },
                },
                required: ['indicator_dir'],
            },
        },
        {
            name: 'pine_still_index',
            description: 'Index still coverage across every indicator nest under a root directory so Pine PM and Pine Auditor can inspect coverage in one call.',
            inputSchema: {
                type: 'object',
                properties: {
                    root: { type: 'string', description: 'Indicators root or a single nest. Default indicators.' },
                    seat: { type: 'string', description: 'Optional Sconce seat.' },
                    grab_level: { type: 'string', description: 'grab1, grab2, or grab3. Default grab1.' },
                    include_card: { type: 'boolean', description: 'Include a Sconce still/card JSON payload. Default true.' },
                },
            },
        },
    ];
}
//# sourceMappingURL=tools.js.map