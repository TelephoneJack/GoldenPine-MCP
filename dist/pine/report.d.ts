import { type PineCheckResult } from './check.js';
import { type StillManifest } from './stills.js';
export interface ProjectReport {
    indicatorDir: string;
    name: string;
    version: string | null;
    pineFiles: string[];
    livePine: string | null;
    planPath: string | null;
    auditPath: string | null;
    check: PineCheckResult | null;
    stills: StillManifest;
    versionDiff: string[];
    nest: {
        readme: boolean;
        memory: boolean;
        indicator: boolean;
        plan: boolean;
        reports: boolean;
    };
}
export declare function buildProjectReport(indicatorDir: string, versionRaw?: string | null): Promise<ProjectReport>;
export declare function formatProjectReport(report: ProjectReport): string;
export interface AuditScaffold {
    indicatorDir: string;
    version: string;
    reportDir: string;
    auditPath: string;
    planPath: string;
    auditMarkdown: string;
    planMarkdown: string;
    wrote: boolean;
}
export declare function renderAuditMarkdown(opts: {
    name: string;
    version: string;
    planPath: string;
    livePine: string | null;
    stills: StillManifest;
}): string;
export declare function renderPlanMarkdown(opts: {
    name: string;
    version: string;
}): string;
export declare function buildAuditScaffold(opts: {
    indicatorDir: string;
    version: string;
    write?: boolean;
}): Promise<AuditScaffold>;
export declare function formatAuditScaffold(scaffold: AuditScaffold): string;
//# sourceMappingURL=report.d.ts.map