declare const GRAB_LEVELS: readonly ["grab1", "grab2", "grab3"];
export type GrabLevel = typeof GRAB_LEVELS[number];
export interface StillFile {
    path: string;
    name: string;
    kind: 'grab' | 'chart' | 'audit' | 'plan' | 'other';
    grab: GrabLevel | null;
    version: string | null;
    ext: string;
}
export interface StillManifest {
    indicatorDir: string;
    version: string | null;
    reportDir: string | null;
    files: StillFile[];
    grabs: Record<GrabLevel, StillFile[]>;
    chart: StillFile[];
    missing: string[];
    coverage: {
        grab1: boolean;
        grab2: boolean;
        grab3: boolean;
        chart: boolean;
        audit: boolean;
        plan: boolean;
    };
    verdict: 'PASS' | 'FAIL';
}
export declare function buildStillManifest(indicatorDir: string, versionRaw?: string | null): Promise<StillManifest>;
export declare function formatStillManifest(manifest: StillManifest): string;
export interface StillIndexEntry {
    indicatorDir: string;
    name: string;
    versions: string[];
    manifests: StillManifest[];
}
export declare function indexStillRoot(rootDir: string): Promise<StillIndexEntry[]>;
export declare function formatStillIndex(rootDir: string, entries: StillIndexEntry[]): string;
export {};
//# sourceMappingURL=stills.d.ts.map