/**
 * Pine Script function parameter interface
 */
export interface PineParameter {
    name: string;
    type: string;
    description: string;
    required?: boolean;
    default?: string;
}
/**
 * Pine Script code example interface
 */
export interface PineExample {
    title?: string;
    code: string;
    description?: string;
}
/**
 * Main Pine Script function interface
 * Represents a complete function documentation entry
 */
export interface PineFunction {
    name: string;
    namespace: string;
    type: string;
    signature: string;
    description: string;
    parameters?: PineParameter[];
    returns?: string;
    return_type?: string;
    examples?: PineExample[];
    related_functions?: string[];
    notes?: string[];
    metadata?: {
        [key: string]: any;
    };
}
/**
 * Database metadata interface
 * Optional metadata about the function database
 */
export interface DatabaseMetadata {
    version?: string;
    database_version?: string;
    total_items?: number;
    last_updated?: string;
    namespaces?: string[];
}
/**
 * Pine Script database structure interface
 * Handles different JSON formats (array or object with functions property)
 */
export interface PineDatabase {
    metadata?: DatabaseMetadata;
    functions?: {
        [key: string]: PineFunction;
    };
    items?: {
        [key: string]: PineFunction;
    };
}
//# sourceMappingURL=types.d.ts.map