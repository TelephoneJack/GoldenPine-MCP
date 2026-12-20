export declare const EXISTING_DOC_TOOLS: readonly ["search_functions", "get_function_details", "list_modules", "list_module_functions", "server_status", "get_usage_stats"];
export declare const PINE_SEAT_TOOLS: readonly ["pine_check_script", "pine_project_report", "pine_audit_scaffold", "pine_still_manifest", "pine_still_index"];
export declare const ALL_TOOLS: ("search_functions" | "get_function_details" | "list_modules" | "list_module_functions" | "server_status" | "get_usage_stats" | "pine_check_script" | "pine_project_report" | "pine_audit_scaffold" | "pine_still_manifest" | "pine_still_index")[];
export declare function listToolDefinitions(): ({
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            query: {
                type: string;
                description: string;
            };
            module: {
                type: string;
                description: string;
            };
            limit: {
                type: string;
                description: string;
                default: number;
            };
            function_name?: undefined;
            path?: undefined;
            source?: undefined;
            seat?: undefined;
            grab_level?: undefined;
            include_card?: undefined;
            indicator_dir?: undefined;
            version?: undefined;
            write?: undefined;
            root?: undefined;
        };
        required: string[];
    };
} | {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            function_name: {
                type: string;
                description: string;
            };
            query?: undefined;
            module?: undefined;
            limit?: undefined;
            path?: undefined;
            source?: undefined;
            seat?: undefined;
            grab_level?: undefined;
            include_card?: undefined;
            indicator_dir?: undefined;
            version?: undefined;
            write?: undefined;
            root?: undefined;
        };
        required: string[];
    };
} | {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            query?: undefined;
            module?: undefined;
            limit?: undefined;
            function_name?: undefined;
            path?: undefined;
            source?: undefined;
            seat?: undefined;
            grab_level?: undefined;
            include_card?: undefined;
            indicator_dir?: undefined;
            version?: undefined;
            write?: undefined;
            root?: undefined;
        };
        required?: undefined;
    };
} | {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            module: {
                type: string;
                description: string;
            };
            query?: undefined;
            limit?: undefined;
            function_name?: undefined;
            path?: undefined;
            source?: undefined;
            seat?: undefined;
            grab_level?: undefined;
            include_card?: undefined;
            indicator_dir?: undefined;
            version?: undefined;
            write?: undefined;
            root?: undefined;
        };
        required: string[];
    };
} | {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            query?: undefined;
            module?: undefined;
            limit?: undefined;
            function_name?: undefined;
            path?: undefined;
            source?: undefined;
            seat?: undefined;
            grab_level?: undefined;
            include_card?: undefined;
            indicator_dir?: undefined;
            version?: undefined;
            write?: undefined;
            root?: undefined;
        };
        required: any[];
    };
} | {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            path: {
                type: string;
                description: string;
            };
            source: {
                type: string;
                description: string;
            };
            seat: {
                type: string;
                description: string;
            };
            grab_level: {
                type: string;
                description: string;
            };
            include_card: {
                type: string;
                description: string;
            };
            query?: undefined;
            module?: undefined;
            limit?: undefined;
            function_name?: undefined;
            indicator_dir?: undefined;
            version?: undefined;
            write?: undefined;
            root?: undefined;
        };
        required?: undefined;
    };
} | {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            indicator_dir: {
                type: string;
                description: string;
            };
            version: {
                type: string;
                description: string;
            };
            seat: {
                type: string;
                description: string;
            };
            grab_level: {
                type: string;
                description: string;
            };
            include_card: {
                type: string;
                description: string;
            };
            query?: undefined;
            module?: undefined;
            limit?: undefined;
            function_name?: undefined;
            path?: undefined;
            source?: undefined;
            write?: undefined;
            root?: undefined;
        };
        required: string[];
    };
} | {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            indicator_dir: {
                type: string;
                description: string;
            };
            version: {
                type: string;
                description: string;
            };
            write: {
                type: string;
                description: string;
            };
            seat: {
                type: string;
                description: string;
            };
            grab_level: {
                type: string;
                description: string;
            };
            include_card: {
                type: string;
                description: string;
            };
            query?: undefined;
            module?: undefined;
            limit?: undefined;
            function_name?: undefined;
            path?: undefined;
            source?: undefined;
            root?: undefined;
        };
        required: string[];
    };
} | {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            root: {
                type: string;
                description: string;
            };
            seat: {
                type: string;
                description: string;
            };
            grab_level: {
                type: string;
                description: string;
            };
            include_card: {
                type: string;
                description: string;
            };
            query?: undefined;
            module?: undefined;
            limit?: undefined;
            function_name?: undefined;
            path?: undefined;
            source?: undefined;
            indicator_dir?: undefined;
            version?: undefined;
            write?: undefined;
        };
        required?: undefined;
    };
})[];
//# sourceMappingURL=tools.d.ts.map