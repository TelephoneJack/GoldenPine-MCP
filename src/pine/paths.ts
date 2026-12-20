import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import * as path from 'path';

export function projectRoot(): string {
    return path.resolve(process.env.PINE_PROJECT_ROOT || process.cwd());
}

function escapes(relative: string): boolean {
    return relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative);
}

/**
 * Real path of `target`. When `target` does not exist yet (or is a dangling
 * symlink), resolve the nearest existing ancestor with realpath and append the
 * missing tail, so a symlinked parent that points outside is still detected.
 */
export function realpathNearest(target: string): string {
    let current = path.resolve(target);
    const tail: string[] = [];
    for (let hops = 0; hops < 64; hops++) {
        try {
            const real = fsSync.realpathSync(current);
            return tail.length ? path.join(real, ...tail) : real;
        }
        catch {
            let link: string | null = null;
            try {
                if (fsSync.lstatSync(current).isSymbolicLink()) {
                    link = fsSync.readlinkSync(current);
                }
            }
            catch {
                link = null;
            }
            if (link !== null) {
                // Dangling symlink: follow it so its (outside) target is checked.
                current = path.resolve(path.dirname(current), link);
                continue;
            }
            const parent = path.dirname(current);
            if (parent === current) {
                return tail.length ? path.join(current, ...tail) : current;
            }
            tail.unshift(path.basename(current));
            current = parent;
        }
    }
    throw new Error(`too many symlink hops: ${target}`);
}

/** True when the real location of `target` is inside the real `boundary`. */
export function realInside(target: string, boundary: string): boolean {
    return !escapes(path.relative(realpathNearest(boundary), realpathNearest(target)));
}

/**
 * Guard for nested reads/walks/writes discovered under an already-checked path.
 * Lexical paths inside the project root must also resolve (via symlinks) inside
 * the real project root. Paths outside the project root come from direct library
 * callers that chose their own directory.
 */
export function guardInsideRoot(target: string, root = projectRoot()): string {
    const resolvedRoot = path.resolve(root);
    const resolved = path.resolve(resolvedRoot, target);
    if (!escapes(path.relative(resolvedRoot, resolved)) && !realInside(resolved, resolvedRoot)) {
        throw new Error(`path escapes project root via symlink: ${target}`);
    }
    return resolved;
}

function staysInsideRoot(target: string): boolean {
    try {
        guardInsideRoot(target);
        return true;
    }
    catch {
        return false;
    }
}

export function resolveInsideRoot(inputPath: string, root = projectRoot()): string {
    if (!inputPath || typeof inputPath !== 'string') {
        throw new Error('path is required');
    }
    const resolvedRoot = path.resolve(root);
    const resolved = path.resolve(resolvedRoot, inputPath);
    if (escapes(path.relative(resolvedRoot, resolved))) {
        throw new Error(`path escapes project root: ${inputPath}`);
    }
    if (!realInside(resolved, resolvedRoot)) {
        throw new Error(`path escapes project root via symlink: ${inputPath}`);
    }
    return resolved;
}

export async function pathExists(target: string): Promise<boolean> {
    if (!staysInsideRoot(target)) {
        return false;
    }
    try {
        await fs.access(target);
        return true;
    }
    catch {
        return false;
    }
}

export async function readTextIfExists(target: string): Promise<string | null> {
    if (!staysInsideRoot(target)) {
        return null;
    }
    try {
        return await fs.readFile(target, 'utf-8');
    }
    catch {
        return null;
    }
}

export async function listDirSafe(target: string): Promise<string[]> {
    if (!staysInsideRoot(target)) {
        return [];
    }
    try {
        const names = await fs.readdir(target);
        return names.filter((name) => staysInsideRoot(path.join(target, name)));
    }
    catch {
        return [];
    }
}

export async function walkFiles(dir: string, acc: string[] = [], opts: { skipArchived?: boolean } = {}): Promise<string[]> {
    let entries;
    try {
        entries = await fs.readdir(dir, { withFileTypes: true });
    }
    catch {
        return acc;
    }
    if (!staysInsideRoot(dir)) {
        return acc;
    }
    for (const entry of entries) {
        if (!staysInsideRoot(path.join(dir, entry.name))) {
            continue;
        }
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

export interface ParsedVersion {
    major: string;
    minor: string;
    patch: string;
    raw: string;
}

const VERSION_RE = /v?(\d+)\.(\d+)(?:\.(\d+))?/i;

export function parseVersion(value: string | undefined | null): ParsedVersion | null {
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

export function nestReportDir(indicatorDir: string, version: ParsedVersion): string {
    return path.join(indicatorDir, 'reports', `v${version.major}`, `v${version.major}.${version.minor}`, `v${version.raw.includes('.') && version.raw.split('.').length === 3 ? version.raw : `${version.major}.${version.minor}.${version.patch}`}`);
}

export function nestPlanCandidates(indicatorDir: string, version: ParsedVersion): string[] {
    return [
        path.join(indicatorDir, 'plan', `v${version.major}.${version.minor}`, 'plan.md'),
        path.join(indicatorDir, 'plan', `v${version.raw}`, 'plan.md'),
        path.join(indicatorDir, 'plan', `v${version.major}.${version.minor}.${version.patch}`, 'plan.md'),
    ];
}
