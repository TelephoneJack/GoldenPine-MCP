import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveInsideRoot, parseVersion } from '../dist/pine/paths.js';
import { normalizeSeat } from '../dist/pine/sconce.js';

test('path resolver blocks escapes from the project root', () => {
    assert.throws(() => resolveInsideRoot('../etc/passwd', process.cwd()), /escapes project root/);
    const inside = resolveInsideRoot('fixtures/pine/good_v6.pine', process.cwd());
    assert.ok(inside.endsWith('fixtures/pine/good_v6.pine'));
});

test('version parser accepts v#.#.# tags', () => {
    assert.deepEqual(parseVersion('v0.8.33'), { major: '0', minor: '8', patch: '33', raw: '0.8.33' });
    assert.equal(parseVersion('0.8').raw, '0.8');
});

test('seat names normalize from mentions and keys', () => {
    assert.equal(normalizeSeat('@Pine PM'), 'pine/pm');
    assert.equal(normalizeSeat('pine/auditor'), 'pine/auditor');
    assert.equal(normalizeSeat('@Pine Oscilator.Pro'), 'pine/oscilator.pro');
    assert.equal(normalizeSeat('@Pine Finger.Prints.Pro'), 'pine/finger.prints.pro');
    assert.equal(normalizeSeat('@Pine Pivot.Module'), 'pine/pivot.module');
    assert.equal(normalizeSeat('@Pine MAPs.Pro'), 'pine/maps.pro');
});
