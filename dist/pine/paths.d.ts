export declare function projectRoot(): string;
export declare function resolveInsideRoot(inputPath: string, root?: string): string;
export declare function pathExists(target: string): Promise<boolean>;
export declare function readTextIfExists(target: string): Promise<string | null>;
export declare function listDirSafe(target: string): Promise<string[]>;
export declare function walkFiles(dir: string, acc?: string[], opts?: {
    skipArchived?: boolean;
}): Promise<string[]>;
export interface ParsedVersion {
    major: string;
    minor: string;
    patch: string;
    raw: string;
}
export declare function parseVersion(value: string | undefined | null): ParsedVersion | null;
export declare function nestReportDir(indicatorDir: string, version: ParsedVersion): string;
export declare function nestPlanCandidates(indicatorDir: string, version: ParsedVersion): string[];
//# sourceMappingURL=paths.d.ts.map