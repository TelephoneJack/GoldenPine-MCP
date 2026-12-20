import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStillManifest, formatStillManifest, indexStillRoot, formatStillIndex } from '../dist/pine/stills.js';
import { PineScriptMCPServer } from '../dist/server.js';

test('complete nest still manifest passes grab checklist', async () => {
    const manifest = await buildStillManifest('fixtures/nests/MAPs.Pro', '0.8.1');
    assert.equal(manifest.coverage.grab1, true);
    assert.equal(manifest.coverage.grab2, true);
    assert.equal(manifest.coverage.grab3, true);
    assert.equal(manifest.coverage.chart, true);
    assert.equal(manifest.coverage.audit, true);
    assert.equal(manifest.verdict, 'PASS');
    const text = formatStillManifest(manifest);
    assert.match(text, /grab1: grab1-readme\.png/);
    assert.match(text, /missing: none/);
});

test('incomplete nest reports missing grab2 grab3 chart and audit', async () => {
    const manifest = await buildStillManifest('fixtures/nests/Pivots/Pivot.Module', '1.0.0');
    assert.equal(manifest.coverage.grab1, true);
    assert.equal(manifest.verdict, 'FAIL');
    assert.ok(manifest.missing.includes('grab2'));
    assert.ok(manifest.missing.includes('grab3'));
    assert.ok(manifest.missing.includes('chart still'));
    assert.ok(manifest.missing.includes('audit.md'));
});

test('still index walks family nests under a root', async () => {
    const entries = await indexStillRoot('fixtures/nests');
    const names = entries.map((row) => row.name).sort();
    assert.deepEqual(names, ['MAPs.Pro', 'Pivot.Module']);
    const text = formatStillIndex('fixtures/nests', entries);
    assert.match(text, /PINE STILL INDEX/);
    assert.match(text, /MAPs\.Pro/);
    assert.match(text, /Pivot\.Module/);
});

test('still handlers return Sconce cards', async () => {
    const server = new PineScriptMCPServer();
    await server.initialize();
    const manifest = await server.handlePineStillManifest({
        indicator_dir: 'fixtures/nests/MAPs.Pro',
        version: '0.8.1',
        seat: '@Pine PM',
    });
    assert.match(manifest.content[0].text, /PINE STILL MANIFEST/);
    assert.match(manifest.content[0].text, /"seat": "pine\/pm"/);

    const index = await server.handlePineStillIndex({
        root: 'fixtures/nests',
        include_card: true,
    });
    assert.match(index.content[0].text, /PINE STILL INDEX/);
    assert.match(index.content[0].text, /SCONCE_CARD/);
});
