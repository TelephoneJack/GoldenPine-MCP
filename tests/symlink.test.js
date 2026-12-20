import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, existsSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveInsideRoot, guardInsideRoot, realpathNearest } from '../dist/pine/paths.js';
import { PineScriptMCPServer } from '../dist/server.js';
import { buildAuditScaffold } from '../dist/pine/report.js';

function setup() {
    const base = mkdtempSync(join(tmpdir(), 'gp-symlink-'));
    const root = join(base, 'root');
    const outside = join(base, 'outside');
    mkdirSync(join(root, 'nests', 'Good'), { recursive: true });
    mkdirSync(join(outside, 'secret'), { recursive: true });
    cpSync('fixtures/pine/good_v6.pine', join(root, 'nests', 'Good', 'good_v6.pine'));
    writeFileSync(join(outside, 'secret', 'leak.pine'), '//@version=6\nindicator("leak")\n');
    writeFileSync(join(outside, 'secret', 'plan.md'), 'outside plan');
    // legit internal symlink stays allowed
    symlinkSync(join(root, 'nests', 'Good'), join(root, 'alias_good'));
    // escaping symlinks
    symlinkSync(outside, join(root, 'escape_dir'));
    symlinkSync(join(outside, 'secret', 'leak.pine'), join(root, 'escape_file.pine'));
    symlinkSync(join(outside, 'missing'), join(root, 'dangling'));
    return { base, root, outside };
}

test('normal paths and internal symlinks inside root resolve', () => {
    const { root } = setup();
    assert.ok(resolveInsideRoot('nests/Good/good_v6.pine', root).endsWith('good_v6.pine'));
    assert.ok(resolveInsideRoot('alias_good/good_v6.pine', root).endsWith('good_v6.pine'));
    assert.ok(resolveInsideRoot('nests/Good/new/file.md', root).endsWith('new/file.md'));
    assert.equal(resolveInsideRoot(root, root), root);
});

test('symlinks escaping the root are rejected cleanly', () => {
    const { root, outside } = setup();
    assert.throws(() => resolveInsideRoot('escape_dir/secret/leak.pine', root), /escapes project root via symlink/);
    assert.throws(() => resolveInsideRoot('escape_dir', root), /escapes project root via symlink/);
    assert.throws(() => resolveInsideRoot('escape_file.pine', root), /escapes project root via symlink/);
    assert.throws(() => resolveInsideRoot('escape_dir/not/yet/created.md', root), /escapes project root via symlink/);
    assert.throws(() => resolveInsideRoot('dangling/x.md', root), /escapes project root via symlink/);
    assert.throws(() => resolveInsideRoot(join(outside, 'secret', 'leak.pine'), root), /escapes project root/);
    assert.throws(() => resolveInsideRoot('../outside/secret/leak.pine', root), /escapes project root/);
});

test('realpathNearest resolves nearest existing parent', () => {
    const { root } = setup();
    assert.equal(realpathNearest(join(root, 'a', 'b', 'c')), join(root, 'a', 'b', 'c'));
});

test('MCP pine tools reject symlink escapes and keep normal paths working', async () => {
    const { root, outside } = setup();
    const prev = process.env.PINE_PROJECT_ROOT;
    process.env.PINE_PROJECT_ROOT = root;
    try {
        const server = new PineScriptMCPServer();
        await server.initialize();
        const ok = await server.handlePineCheckScript({ path: 'nests/Good/good_v6.pine' });
        assert.match(ok.content[0].text, /PINE CHECK/);
        const viaAlias = await server.handlePineCheckScript({ path: 'alias_good/good_v6.pine' });
        assert.match(viaAlias.content[0].text, /PINE CHECK/);
        for (const [fn, args] of [
            ['handlePineCheckScript', { path: 'escape_file.pine' }],
            ['handlePineCheckScript', { path: 'escape_dir/secret/leak.pine' }],
            ['handlePineProjectReport', { indicator_dir: 'escape_dir/secret' }],
            ['handlePineAuditScaffold', { indicator_dir: 'escape_dir/secret', version: '0.1.0', write: true }],
            ['handlePineStillManifest', { indicator_dir: 'escape_dir/secret' }],
            ['handlePineStillIndex', { root: 'escape_dir' }],
        ]) {
            await assert.rejects(() => server[fn](args), /escapes project root/, fn);
        }
        assert.equal(existsSync(join(outside, 'secret', 'plan')), false);
        assert.equal(existsSync(join(outside, 'secret', 'reports')), false);
    }
    finally {
        if (prev === undefined) delete process.env.PINE_PROJECT_ROOT; else process.env.PINE_PROJECT_ROOT = prev;
    }
});

test('nested symlink inside root cannot leak or write outside during report/scaffold', async () => {
    const { root, outside } = setup();
    const prev = process.env.PINE_PROJECT_ROOT;
    process.env.PINE_PROJECT_ROOT = root;
    try {
        const nest = join(root, 'nests', 'Good');
        symlinkSync(join(outside, 'secret'), join(nest, 'plan'));
        symlinkSync(outside, join(nest, 'reports'));
        await assert.rejects(() => buildAuditScaffold({ indicatorDir: nest, version: '0.1.0', write: true }), /escapes project root via symlink/);
        assert.equal(existsSync(join(outside, 'reports')), false);
        assert.equal(readFileSync(join(outside, 'secret', 'plan.md'), 'utf8'), 'outside plan');
        const server = new PineScriptMCPServer();
        await server.initialize();
        const rep = await server.handlePineProjectReport({ indicator_dir: 'nests/Good' });
        assert.doesNotMatch(rep.content[0].text, /outside plan/);
    }
    finally {
        if (prev === undefined) delete process.env.PINE_PROJECT_ROOT; else process.env.PINE_PROJECT_ROOT = prev;
    }
});

test('guardInsideRoot leaves library paths outside the project root alone', () => {
    const { outside } = setup();
    assert.equal(guardInsideRoot(outside, join(tmpdir(), 'unrelated-root-xyz')), outside);
});
