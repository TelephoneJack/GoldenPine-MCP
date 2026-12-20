export declare function projectRoot(): string;
/**
 * Real path of `target`. When `target` does not exist yet (or is a dangling
 * symlink), resolve the nearest existing ancestor with realpath and append the
 * missing tail, so a symlinked parent that points outside is still detected.
 */
export declare function realpathNearest(target: string): string;
/** True when the real location of `target` is inside the real `boundary`. */
export declare function realInside(target: string, boundary: string): boolean;
/**
 * Guard for nested reads/walks/writes discovered under an already-checked path.
 * Lexical paths inside the project root must also resolve (via symlinks) inside
 * the real project root. Paths outside the project root come from direct library
 * callers that chose their own directory.
 */
export declare function guardInsideRoot(target: string, root?: string): string;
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