import type { PineDiagnostic } from '../types.js';
export interface PineCheckResult {
    file: string | null;
    version: number | null;
    declaration: string | null;
    declarationTitle: string | null;
    plotCount: number;
    plotLimit: number;
    usage: {
        table: number;
        labelNew: number;
        array: number;
        plots: Record<string, number>;
    };
    diagnostics: PineDiagnostic[];
    errorCount: number;
    warningCount: number;
    verdict: 'PASS' | 'FAIL';
}
export declare function checkPineSource(source: string, file?: string | null): PineCheckResult;
export declare function checkPineFile(filePath: string): Promise<PineCheckResult>;
export declare function formatCheckReport(result: PineCheckResult): string;
export declare function defaultPinePathHint(indicatorDir: string): string;
//# sourceMappingURL=check.d.ts.map