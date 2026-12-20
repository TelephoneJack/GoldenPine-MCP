import test from 'node:test';
import assert from 'node:assert/strict';
import { FunctionDatabase } from '../dist/database.js';
import { PineScriptMCPServer } from '../dist/server.js';
import { EXISTING_DOC_TOOLS, ALL_TOOLS } from '../dist/tools.js';

const db = new FunctionDatabase();
await db.load();

test('v6 database loads 546 functions', () => {
    assert.equal(db.isLoaded(), true);
    assert.equal(db.getTotalFunctions(), 546);
    assert.ok(db.listNamespaces().includes('ta'));
    assert.ok(db.listNamespaces().includes('array'));
    assert.ok(db.listNamespaces().includes('map'));
});

test('search_functions finds ta.sma by exact name', () => {
    const results = db.search('ta.sma', undefined, 5);
    assert.ok(results.length >= 1);
    assert.equal(results[0].name, 'ta.sma');
});

test('search_functions module filter stays inside array', () => {
    const results = db.search('push', 'array', 10);
    assert.ok(results.length >= 1);
    assert.ok(results.every((row) => row.namespace === 'array'));
});

test('get_function_details source record includes usage_context', () => {
    const func = db.get('array.push');
    assert.ok(func);
    assert.equal(func.name, 'array.push');
    assert.ok(func.signature);
    assert.ok(func.usage_context);
});

test('list_module_functions returns the array family', () => {
    const funcs = db.getFunctionsByNamespace('array');
    assert.ok(funcs.length >= 50);
    assert.ok(funcs.every((row) => row.namespace === 'array'));
});

test('existing docs handlers keep markdown response shapes', async () => {
    const server = new PineScriptMCPServer();
    await server.initialize();

    const search = await server.handleSearchFunctions({ query: 'ta.sma', limit: 3 });
    assert.match(search.content[0].text, /Found \d+ function\(s\) matching "ta.sma"/);
    assert.match(search.content[0].text, /\*\*ta\.sma\*\*/);
    assert.match(search.content[0].text, /Signature:/);

    const details = await server.handleGetFunctionDetails({ function_name: 'ta.sma' });
    assert.match(details.content[0].text, /^# ta\.sma/m);
    assert.match(details.content[0].text, /\*\*Signature:\*\*/);
    assert.match(details.content[0].text, /\*\*Usage Context:\*\*/);

    const missing = await server.handleGetFunctionDetails({ function_name: 'not.a.function' });
    assert.match(missing.content[0].text, /not found/);

    const modules = await server.handleListModules();
    assert.match(modules.content[0].text, /Pine Script v6 Modules \(\d+ total\)/);
    assert.match(modules.content[0].text, /\*\*ta\*\*/);

    const family = await server.handleListModuleFunctions({ module: 'array' });
    assert.match(family.content[0].text, /Pine Script v6 array module \(\d+ functions\)/);
    assert.match(family.content[0].text, /\*\*array\.push\*\*/);

    const status = await server.handleServerStatus();
    assert.match(status.content[0].text, /Total Functions: 546/);
    assert.match(status.content[0].text, /Server Version: 4\.3\.1/);

    const stats = await server.handleGetUsageStats();
    assert.match(stats.content[0].text, /\*\*Usage Statistics\*\*/);
});

test('tool catalog keeps every existing v6 docs tool', () => {
    for (const name of EXISTING_DOC_TOOLS) {
        assert.ok(ALL_TOOLS.includes(name), name);
    }
    assert.deepEqual([...EXISTING_DOC_TOOLS], [
        'search_functions',
        'get_function_details',
        'list_modules',
        'list_module_functions',
        'server_status',
        'get_usage_stats',
    ]);
});
