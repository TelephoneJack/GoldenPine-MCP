import * as fs from 'fs/promises';
import * as path from 'path';
import { checkPineFile, formatCheckReport, type PineCheckResult } from './check.js';
import {
    listDirSafe,
    nestPlanCandidates,
    parseVersion,
    pathExists,
    readTextIfExists,
    walkFiles,
    guardInsideRoot,
    type ParsedVersion,
} from './paths.js';
import { buildStillManifest, formatStillManifest, type StillManifest } from './stills.js';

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

async function findLivePine(indicatorDir: string, version: ParsedVersion | null): Promise<{ files: string[]; live: string | null }> {
    const indicatorRoot = path.join(indicatorDir, 'indicator');
    const files = (await walkFiles(indicatorRoot, [], { skipArchived: true })).filter((file) => file.endsWith('.pine'));
    const nestPines = (await walkFiles(indicatorDir, [], { skipArchived: true })).filter((file) => file.endsWith('.pine'));
    const all = Array.from(new Set([...files, ...nestPines])).sort();
    if (version) {
        const tagged = all.find((file) => file.includes(`v${version.major}.${version.minor}`));
        if (tagged) {
            return { files: all, live: tagged };
        }
    }
    const liveFolder = all.filter((file) => !file.includes(`${path.sep}archived${path.sep}`));
    return { files: all, live: liveFolder[liveFolder.length - 1] ?? all[all.length - 1] ?? null };
}

async function findPlan(indicatorDir: string, version: ParsedVersion | null): Promise<string | null> {
    if (version) {
        for (const candidate of nestPlanCandidates(indicatorDir, version)) {
            if (await pathExists(candidate)) {
                return candidate;
            }
        }
    }
    const planRoot = path.join(indicatorDir, 'plan');
    const files = (await walkFiles(planRoot)).filter((file) => path.basename(file) === 'plan.md').sort();
    return files[files.length - 1] ?? null;
}

function summarizeDiff(previous: string | null, current: string | null): string[] {
    if (!current) {
        return ['No live .pine file found.'];
    }
    if (!previous) {
        return [`Live script ${path.basename(current)} has no archived predecessor in this nest.`];
    }
    const prevLines = previous.split(/\r?\n/);
    const currLines = current.split(/\r?\n/);
    const prevSet = new Set(prevLines);
    const currSet = new Set(currLines);
    const added = currLines.filter((line) => line.trim() && !prevSet.has(line)).length;
    const removed = prevLines.filter((line) => line.trim() && !currSet.has(line)).length;
    return [
        `Compared live script with archived predecessor.`,
        `lines previous=${prevLines.length} current=${currLines.length} added=${added} removed=${removed}`,
    ];
}

async function archivedPredecessor(indicatorDir: string, live: string | null): Promise<string | null> {
    if (!live) {
        return null;
    }
    const archivedRoot = path.join(indicatorDir, 'indicator', 'archived');
    const files = (await walkFiles(archivedRoot)).filter((file) => file.endsWith('.pine')).sort();
    return files[files.length - 1] ?? null;
}

export async function buildProjectReport(indicatorDir: string, versionRaw?: string | null): Promise<ProjectReport> {
    const version = parseVersion(versionRaw ?? undefined);
    const { files, live } = await findLivePine(indicatorDir, version);
    const planPath = await findPlan(indicatorDir, version);
    const stills = await buildStillManifest(indicatorDir, version ? `${version.major}.${version.minor}.${version.patch}` : versionRaw);
    const auditPath = stills.files.find((file) => file.kind === 'audit')?.path ?? null;
    let check: PineCheckResult | null = null;
    if (live) {
        check = await checkPineFile(live);
    }
    const previousPath = await archivedPredecessor(indicatorDir, live);
    const previousText = previousPath ? await readTextIfExists(previousPath) : null;
    const currentText = live ? await readTextIfExists(live) : null;
    const nestNames = await listDirSafe(indicatorDir);
    return {
        indicatorDir,
        name: path.basename(indicatorDir),
        version: version ? `${version.major}.${version.minor}.${version.patch}` : (live ? parseVersion(path.basename(live))?.raw ?? null : null),
        pineFiles: files,
        livePine: live,
        planPath,
        auditPath,
        check,
        stills,
        versionDiff: summarizeDiff(previousText, currentText),
        nest: {
            readme: nestNames.includes('README.md'),
            memory: nestNames.includes('memory.md'),
            indicator: nestNames.includes('indicator'),
            plan: nestNames.includes('plan'),
            reports: nestNames.includes('reports'),
        },
    };
}

export function formatProjectReport(report: ProjectReport): string {
    const lines: string[] = [];
    lines.push('PINE PROJECT REPORT');
    lines.push(`name: ${report.name}`);
    lines.push(`indicator: ${report.indicatorDir}`);
    lines.push(`version: ${report.version ?? 'unknown'}`);
    lines.push(`live_pine: ${report.livePine ?? 'missing'}`);
    lines.push(`plan: ${report.planPath ?? 'missing'}`);
    lines.push(`audit: ${report.auditPath ?? 'missing'}`);
    lines.push(`nest: readme=${report.nest.readme} memory=${report.nest.memory} indicator=${report.nest.indicator} plan=${report.nest.plan} reports=${report.nest.reports}`);
    lines.push(`pine_files: ${report.pineFiles.length}`);
    for (const file of report.pineFiles) {
        lines.push(`- ${file}`);
    }
    lines.push('');
    lines.push('VERSION DIFF');
    for (const row of report.versionDiff) {
        lines.push(`- ${row}`);
    }
    lines.push('');
    if (report.check) {
        lines.push(formatCheckReport(report.check));
        lines.push('');
    }
    else {
        lines.push('PINE CHECK');
        lines.push('No .pine file found.');
        lines.push('');
    }
    lines.push(formatStillManifest(report.stills));
    return lines.join('\n');
}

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

export function renderAuditMarkdown(opts: {
    name: string;
    version: string;
    planPath: string;
    livePine: string | null;
    stills: StillManifest;
}): string {
    const grabRows = (['grab1', 'grab2', 'grab3'] as const)
        .map((level) => `| ${level} | ${opts.stills.coverage[level] ? 'present' : 'missing'} | ${opts.stills.grabs[level].map((f) => f.name).join(', ') || '-'} |`)
        .join('\n');
    return `# Audit ${opts.name} v${opts.version}

| Field | What |
|-------|------|
| script | ${opts.name} |
| version | v${opts.version} |
| plan | ${opts.planPath} |
| pine | ${opts.livePine ?? 'missing'} |
| code_vs_plan | OPEN |
| stills | ${opts.stills.verdict} |

## CODE-VS-PLAN

| Item | Result | Note |
|------|--------|------|
| 1 | OPEN | |

## STILLS

| Grab | Status | Files |
|------|--------|-------|
${grabRows}
| chart | ${opts.stills.coverage.chart ? 'present' : 'missing'} | ${opts.stills.chart.map((f) => f.name).join(', ') || '-'} |

## Verdict

OPEN
`;
}

export function renderPlanMarkdown(opts: { name: string; version: string }): string {
    return `# Plan ${opts.name} v${opts.version}

## Goal

## Items

1.

## Inputs and settings

| Input | Default | Note |
|-------|---------|------|
|  |  |  |

## Stills

| Id | Grab | What the still must show |
|----|------|--------------------------|
| S1 | grab1 | |
| S2 | grab2 | |
| S3 | grab3 | |
`;
}

export async function buildAuditScaffold(opts: {
    indicatorDir: string;
    version: string;
    write?: boolean;
}): Promise<AuditScaffold> {
    const parsed = parseVersion(opts.version);
    if (!parsed) {
        throw new Error(`version must look like v#.#.#, got: ${opts.version}`);
    }
    const version = `${parsed.major}.${parsed.minor}.${parsed.patch}`;
    const reportDir = path.join(
        opts.indicatorDir,
        'reports',
        `v${parsed.major}`,
        `v${parsed.major}.${parsed.minor}`,
        `v${version}`,
    );
    const planDir = path.join(opts.indicatorDir, 'plan', `v${parsed.major}.${parsed.minor}`);
    const auditPath = path.join(reportDir, 'audit.md');
    const planPath = path.join(planDir, 'plan.md');
    const report = await buildProjectReport(opts.indicatorDir, version);
    const auditMarkdown = renderAuditMarkdown({
        name: report.name,
        version,
        planPath,
        livePine: report.livePine,
        stills: report.stills,
    });
    const existingPlan = await readTextIfExists(planPath);
    const planMarkdown = existingPlan ?? renderPlanMarkdown({ name: report.name, version });
    let wrote = false;
    if (opts.write) {
        guardInsideRoot(reportDir);
        guardInsideRoot(auditPath);
        await fs.mkdir(reportDir, { recursive: true });
        guardInsideRoot(planDir);
        guardInsideRoot(planPath);
        await fs.mkdir(planDir, { recursive: true });
        if (!(await pathExists(auditPath))) {
            await fs.writeFile(auditPath, auditMarkdown, 'utf-8');
        }
        if (!existingPlan) {
            await fs.writeFile(planPath, planMarkdown, 'utf-8');
        }
        wrote = true;
    }
    return {
        indicatorDir: opts.indicatorDir,
        version,
        reportDir,
        auditPath,
        planPath,
        auditMarkdown,
        planMarkdown,
        wrote,
    };
}

export function formatAuditScaffold(scaffold: AuditScaffold): string {
    return [
        'PINE AUDIT SCAFFOLD',
        `indicator: ${scaffold.indicatorDir}`,
        `version: v${scaffold.version}`,
        `report_dir: ${scaffold.reportDir}`,
        `audit: ${scaffold.auditPath}`,
        `plan: ${scaffold.planPath}`,
        `wrote: ${scaffold.wrote}`,
        '',
        'AUDIT.MD',
        scaffold.auditMarkdown.trimEnd(),
        '',
        'PLAN.MD',
        scaffold.planMarkdown.trimEnd(),
    ].join('\n');
}
