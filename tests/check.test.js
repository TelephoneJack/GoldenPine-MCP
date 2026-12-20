import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkPineSource, formatCheckReport } from '../dist/pine/check.js';
import { PineScriptMCPServer } from '../dist/server.js';

test('good v6 fixture passes structural check', () => {
    const source = readFileSync('fixtures/pine/good_v6.pine', 'utf8');
    const result = checkPineSource(source, 'fixtures/pine/good_v6.pine');
    assert.equal(result.version, 6);
    assert.equal(result.declaration, 'indicator');
    assert.equal(result.plotCount, 2);
    assert.equal(result.verdict, 'PASS');
    assert.equal(result.errorCount, 0);
});

test('v5 breaking changes produce line-numbered errors', () => {
    const source = readFileSync('fixtures/pine/bad_v5.pine', 'utf8');
    const result = checkPineSource(source, 'fixtures/pine/bad_v5.pine');
    const codes = result.diagnostics.map((d) => d.code);
    assert.equal(result.verdict, 'FAIL');
    assert.ok(codes.includes('v6-version'));
    assert.ok(codes.includes('v6-study'));
    assert.ok(codes.includes('v6-iff'));
    assert.ok(codes.includes('v6-transp'));
    assert.ok(codes.includes('v6-when'));
    assert.ok(codes.includes('v6-bool-na'));
    assert.ok(codes.includes('v6-ta-prefix'));
    const iff = result.diagnostics.find((d) => d.code === 'v6-iff');
    assert.equal(iff.line, 3);
    const text = formatCheckReport(result);
    assert.match(text, /L3 ERROR v6-iff/);
});

test('plot count above 64 fails', () => {
    const source = readFileSync('fixtures/pine/too_many_plots.pine', 'utf8');
    const result = checkPineSource(source, 'fixtures/pine/too_many_plots.pine');
    assert.ok(result.plotCount > 64);
    assert.ok(result.diagnostics.some((d) => d.code === 'plot-limit'));
    assert.equal(result.verdict, 'FAIL');
});

test('table, label, and array usage is counted', () => {
    const source = `//@version=6
indicator("usage")
var table t = table.new(position.top_right, 1, 1)
label.new(bar_index, high, "x")
a = array.new_float()
array.push(a, close)
plot(close)
`;
    const result = checkPineSource(source);
    assert.ok(result.usage.table >= 1);
    assert.equal(result.usage.labelNew, 1);
    assert.ok(result.usage.array >= 2);
    assert.equal(result.verdict, 'PASS');
});

test('pine_check_script handler accepts source and returns a Sconce card', async () => {
    const server = new PineScriptMCPServer();
    await server.initialize();
    const source = readFileSync('fixtures/pine/good_v6.pine', 'utf8');
    const result = await server.handlePineCheckScript({
        source,
        seat: '@Pine Auditor',
        include_card: true,
    });
    assert.match(result.content[0].text, /PINE CHECK/);
    assert.match(result.content[0].text, /verdict: PASS/);
    assert.match(result.content[0].text, /SCONCE_CARD/);
    assert.match(result.content[0].text, /"seat": "pine\/auditor"/);
});
