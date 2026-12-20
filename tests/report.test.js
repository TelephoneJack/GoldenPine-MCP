import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cpSync } from 'node:fs';
import { buildProjectReport, formatProjectReport, buildAuditScaffold } from '../dist/pine/report.js';
import { PineScriptMCPServer } from '../dist/server.js';

const NEST = 'fixtures/nests/MAPs.Pro';

test('project report reads nest, live pine, plan, audit, and stills', async () => {
    const report = await buildProjectReport(NEST, '0.8.1');
    assert.equal(report.name, 'MAPs.Pro');
    assert.ok(report.livePine.endsWith('MAPs.Pro.v0.8.pine'));
    assert.ok(report.planPath.endsWith('plan.md'));
    assert.ok(report.auditPath.endsWith('audit.md'));
    assert.equal(report.check.verdict, 'PASS');
    assert.equal(report.stills.coverage.grab1, true);
    assert.equal(report.stills.coverage.grab2, true);
    assert.equal(report.stills.coverage.grab3, true);
    const text = formatProjectReport(report);
    assert.match(text, /PINE PROJECT REPORT/);
    assert.match(text, /VERSION DIFF/);
    assert.match(text, /GRAB CHECKLIST/);
});

test('audit scaffold renders nest paths and can write files', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'pine-nest-'));
    cpSync(NEST, dir, { recursive: true });
    const scaffold = await buildAuditScaffold({
        indicatorDir: dir,
        version: '0.8.2',
        write: true,
    });
    assert.equal(scaffold.wrote, true);
    assert.match(scaffold.reportDir, /reports\/v0\/v0\.8\/v0\.8\.2$/);
    assert.equal(existsSync(scaffold.auditPath), true);
    const audit = readFileSync(scaffold.auditPath, 'utf8');
    assert.match(audit, /CODE-VS-PLAN/);
    assert.match(audit, /grab1/);
    assert.equal(existsSync(scaffold.planPath), true);
});

test('pine_project_report and pine_audit_scaffold handlers return dense text', async () => {
    const server = new PineScriptMCPServer();
    await server.initialize();
    process.env.PINE_PROJECT_ROOT = process.cwd();
    const report = await server.handlePineProjectReport({
        indicator_dir: NEST,
        version: '0.8.1',
        seat: 'pine/pm',
    });
    assert.match(report.content[0].text, /PINE PROJECT REPORT/);
    assert.match(report.content[0].text, /SCONCE_CARD/);

    const scaffold = await server.handlePineAuditScaffold({
        indicator_dir: NEST,
        version: '0.8.1',
        write: false,
        include_card: false,
    });
    assert.match(scaffold.content[0].text, /PINE AUDIT SCAFFOLD/);
    assert.doesNotMatch(scaffold.content[0].text, /SCONCE_CARD/);
});
