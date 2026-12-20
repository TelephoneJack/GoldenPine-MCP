import * as path from 'path';
import { listDirSafe, parseVersion, pathExists, walkFiles, type ParsedVersion } from './paths.js';

const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const GRAB_LEVELS = ['grab1', 'grab2', 'grab3'] as const;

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

function classify(filePath: string): StillFile {
    const name = path.basename(filePath);
    const lower = name.toLowerCase();
    const ext = path.extname(lower);
    let grab: GrabLevel | null = null;
    for (const level of GRAB_LEVELS) {
        if (lower.includes(level)) {
            grab = level;
            break;
        }
    }
    const versionMatch = filePath.match(/v\d+\.\d+(?:\.\d+)?/i);
    let kind: StillFile['kind'] = 'other';
    if (lower === 'audit.md') {
        kind = 'audit';
    }
    else if (lower === 'plan.md') {
        kind = 'plan';
    }
    else if (grab) {
        kind = 'grab';
    }
    else if (IMAGE_EXT.has(ext) || lower.includes('chart') || lower.includes('still')) {
        kind = 'chart';
    }
    return {
        path: filePath,
        name,
        kind,
        grab,
        version: versionMatch ? versionMatch[0].replace(/^v/i, '') : null,
        ext,
    };
}

async function findReportDir(indicatorDir: string, version: ParsedVersion | null): Promise<string | null> {
    if (!version) {
        const reports = path.join(indicatorDir, 'reports');
        return (await pathExists(reports)) ? reports : null;
    }
    const exact = path.join(
        indicatorDir,
        'reports',
        `v${version.major}`,
        `v${version.major}.${version.minor}`,
        `v${version.major}.${version.minor}.${version.patch}`,
    );
    if (await pathExists(exact)) {
        return exact;
    }
    const reportsRoot = path.join(indicatorDir, 'reports');
    if (!(await pathExists(reportsRoot))) {
        return null;
    }
    const files = await walkFiles(reportsRoot);
    const hit = files.find((file) => file.includes(`v${version.raw}`) || file.includes(`v${version.major}.${version.minor}.${version.patch}`));
    return hit ? path.dirname(hit) : reportsRoot;
}

export async function buildStillManifest(indicatorDir: string, versionRaw?: string | null): Promise<StillManifest> {
    const version = parseVersion(versionRaw ?? undefined);
    const reportDir = await findReportDir(indicatorDir, version);
    const searchRoot = reportDir ?? indicatorDir;
    const walked = await walkFiles(searchRoot);
    const extraRoots = [
        path.join(indicatorDir, 'published'),
        path.join(indicatorDir, 'stills'),
    ];
    for (const extra of extraRoots) {
        if (await pathExists(extra)) {
            walked.push(...await walkFiles(extra));
        }
    }
    const unique = Array.from(new Set(walked));
    const files = unique
        .filter((file) => {
            const ext = path.extname(file).toLowerCase();
            const base = path.basename(file).toLowerCase();
            return IMAGE_EXT.has(ext) || base === 'audit.md' || base === 'plan.md' || base.includes('grab') || base.includes('still');
        })
        .map(classify)
        .sort((a, b) => a.path.localeCompare(b.path));

    const grabs: Record<GrabLevel, StillFile[]> = { grab1: [], grab2: [], grab3: [] };
    const chart: StillFile[] = [];
    for (const file of files) {
        if (file.grab) {
            grabs[file.grab].push(file);
        }
        else if (file.kind === 'chart') {
            chart.push(file);
        }
    }

    const coverage = {
        grab1: grabs.grab1.length > 0,
        grab2: grabs.grab2.length > 0,
        grab3: grabs.grab3.length > 0,
        chart: chart.length > 0,
        audit: files.some((f) => f.kind === 'audit'),
        plan: files.some((f) => f.kind === 'plan') || await pathExists(path.join(indicatorDir, 'plan')),
    };
    const missing: string[] = [];
    if (!coverage.grab1) missing.push('grab1');
    if (!coverage.grab2) missing.push('grab2');
    if (!coverage.grab3) missing.push('grab3');
    if (!coverage.chart) missing.push('chart still');
    if (!coverage.audit) missing.push('audit.md');

    return {
        indicatorDir,
        version: version ? `${version.major}.${version.minor}.${version.patch}` : null,
        reportDir,
        files,
        grabs,
        chart,
        missing,
        coverage,
        verdict: missing.length === 0 ? 'PASS' : 'FAIL',
    };
}

export function formatStillManifest(manifest: StillManifest): string {
    const lines: string[] = [];
    lines.push('PINE STILL MANIFEST');
    lines.push(`indicator: ${manifest.indicatorDir}`);
    lines.push(`version: ${manifest.version ?? 'unspecified'}`);
    lines.push(`report_dir: ${manifest.reportDir ?? 'missing'}`);
    lines.push(`verdict: ${manifest.verdict}`);
    lines.push(`coverage: grab1=${manifest.coverage.grab1} grab2=${manifest.coverage.grab2} grab3=${manifest.coverage.grab3} chart=${manifest.coverage.chart} audit=${manifest.coverage.audit} plan=${manifest.coverage.plan}`);
    lines.push(`missing: ${manifest.missing.length ? manifest.missing.join(', ') : 'none'}`);
    lines.push('');
    lines.push('GRAB CHECKLIST');
    for (const level of GRAB_LEVELS) {
        const rows = manifest.grabs[level];
        lines.push(`- ${level}: ${rows.length ? rows.map((r) => r.name).join(', ') : 'MISSING'}`);
    }
    lines.push(`- chart: ${manifest.chart.length ? manifest.chart.map((r) => r.name).join(', ') : 'MISSING'}`);
    lines.push('');
    lines.push('FILES');
    if (manifest.files.length === 0) {
        lines.push('- none');
    }
    else {
        for (const file of manifest.files) {
            lines.push(`- ${file.kind}${file.grab ? `/${file.grab}` : ''}  ${file.name}  ${file.path}`);
        }
    }
    return lines.join('\n');
}

export interface StillIndexEntry {
    indicatorDir: string;
    name: string;
    versions: string[];
    manifests: StillManifest[];
}

export async function indexStillRoot(rootDir: string): Promise<StillIndexEntry[]> {
    const entries: StillIndexEntry[] = [];
    const families = await listDirSafe(rootDir);
    const candidates: string[] = [];

    async function consider(dir: string) {
        const names = await listDirSafe(dir);
        if (names.includes('indicator') || names.includes('reports') || names.includes('plan')) {
            candidates.push(dir);
            return;
        }
        for (const name of names) {
            const child = path.join(dir, name);
            const childNames = await listDirSafe(child);
            if (childNames.includes('indicator') || childNames.includes('reports') || childNames.includes('plan')) {
                candidates.push(child);
            }
        }
    }

    const rootNames = await listDirSafe(rootDir);
    if (rootNames.includes('indicator') || rootNames.includes('reports')) {
        candidates.push(rootDir);
    }
    else {
        for (const family of families) {
            await consider(path.join(rootDir, family));
        }
    }

    for (const indicatorDir of candidates.sort()) {
        const reportRoot = path.join(indicatorDir, 'reports');
        const files = await walkFiles(reportRoot);
        const versions = Array.from(new Set(files
            .map((file) => parseVersion(file)?.raw)
            .filter((v): v is string => Boolean(v))
            .map((v) => {
                const parsed = parseVersion(v)!;
                return `${parsed.major}.${parsed.minor}.${parsed.patch}`;
            }))).sort();
        const manifests: StillManifest[] = [];
        if (versions.length === 0) {
            manifests.push(await buildStillManifest(indicatorDir, null));
        }
        else {
            for (const version of versions) {
                manifests.push(await buildStillManifest(indicatorDir, version));
            }
        }
        entries.push({
            indicatorDir,
            name: path.basename(indicatorDir),
            versions,
            manifests,
        });
    }
    return entries;
}

export function formatStillIndex(rootDir: string, entries: StillIndexEntry[]): string {
    const lines: string[] = [];
    lines.push('PINE STILL INDEX');
    lines.push(`root: ${rootDir}`);
    lines.push(`indicators: ${entries.length}`);
    lines.push('');
    for (const entry of entries) {
        lines.push(`## ${entry.name}`);
        lines.push(`path: ${entry.indicatorDir}`);
        lines.push(`versions: ${entry.versions.length ? entry.versions.join(', ') : 'none'}`);
        for (const manifest of entry.manifests) {
            lines.push(`- v${manifest.version ?? '?'}  verdict=${manifest.verdict}  missing=${manifest.missing.join('|') || 'none'}  files=${manifest.files.length}`);
        }
        lines.push('');
    }
    return lines.join('\n').trimEnd();
}
