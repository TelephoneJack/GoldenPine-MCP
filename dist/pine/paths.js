import * as fs from 'fs/promises';
import * as path from 'path';
export function projectRoot() {
    return path.resolve(process.env.PINE_PROJECT_ROOT || process.cwd());
}
export function resolveInsideRoot(inputPath, root = projectRoot()) {
    if (!inputPath || typeof inputPath !== 'string') {
        throw new Error('path is required');
    }
    const resolved = path.resolve(root, inputPath);
    const relative = path.relative(root, resolved);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
        throw new Error(`path escapes project root: ${inputPath}`);
    }
    return resolved;
}
export async function pathExists(target) {
    try {
        await fs.access(target);
        return true;
    }
    catch {
        return false;
    }
}
export async function readTextIfExists(target) {
    try {
        return await fs.readFile(target, 'utf-8');
    }
    catch {
        return null;
    }
}
export async function listDirSafe(target) {
    try {
        return await fs.readdir(target);
    }
    catch {
        return [];
    }
}
export async function walkFiles(dir, acc = [], opts = {}) {
    let entries;
    try {
        entries = await fs.readdir(dir, { withFileTypes: true });
    }
    catch {
        return acc;
    }
    for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (entry.name === 'node_modules' || entry.name === '.git') {
                continue;
            }
            if (opts.skipArchived && entry.name === 'archived') {
                continue;
            }
            await walkFiles(full, acc, opts);
        }
        else if (entry.isFile()) {
            acc.push(full);
        }
    }
    return acc;
}
const VERSION_RE = /v?(\d+)\.(\d+)(?:\.(\d+))?/i;
export function parseVersion(value) {
    if (!value) {
        return null;
    }
    const match = String(value).match(VERSION_RE);
    if (!match) {
        return null;
    }
    return {
        major: match[1],
        minor: match[2],
        patch: match[3] ?? '0',
        raw: match[3] ? `${match[1]}.${match[2]}.${match[3]}` : `${match[1]}.${match[2]}`,
    };
}
export function nestReportDir(indicatorDir, version) {
    return path.join(indicatorDir, 'reports', `v${version.major}`, `v${version.major}.${version.minor}`, `v${version.raw.includes('.') && version.raw.split('.').length === 3 ? version.raw : `${version.major}.${version.minor}.${version.patch}`}`);
}
export function nestPlanCandidates(indicatorDir, version) {
    return [
        path.join(indicatorDir, 'plan', `v${version.major}.${version.minor}`, 'plan.md'),
        path.join(indicatorDir, 'plan', `v${version.raw}`, 'plan.md'),
        path.join(indicatorDir, 'plan', `v${version.major}.${version.minor}.${version.patch}`, 'plan.md'),
    ];
}
//# sourceMappingURL=paths.js.map