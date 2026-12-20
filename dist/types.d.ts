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
    type?: string;
    signature: string;
    description: string;
    parameters?: PineParameter[];
    returns?: string;
    return_type?: string;
    examples?: PineExample[];
    related_functions?: string[];
    notes?: string[];
    usage_context?: string;
    validation_status?: string;
    consolidation_metadata?: Record<string, unknown>;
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
export type DiagnosticSeverity = 'error' | 'warning' | 'info';
export interface PineDiagnostic {
    line: number;
    column?: number;
    severity: DiagnosticSeverity;
    code: string;
    message: string;
    snippet?: string;
}
export interface SconceCard {
    v: 1;
    kind: 'text';
    id: string;
    title: string;
    seat?: string;
    grab_level: 'grab1' | 'grab2' | 'grab3';
    body: string;
    windows: Array<{
        id: string;
        label: string;
        body: string;
    }>;
}
//# sourceMappingURL=types.d.ts.map