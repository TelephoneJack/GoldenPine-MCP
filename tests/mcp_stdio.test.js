import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

test('stdio MCP handshake lists existing and new tools', async () => {
    const child = spawn(process.execPath, ['dist/index.js'], {
        cwd: process.cwd(),
        stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
        stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
        stderr += chunk;
    });

    const waitUntil = async (predicate, label, timeoutMs = 8000) => {
        const start = Date.now();
        while (Date.now() - start < timeoutMs) {
            const value = predicate();
            if (value) {
                return value;
            }
            await new Promise((resolve) => setTimeout(resolve, 25));
        }
        throw new Error(`timeout waiting for ${label}; stdout=${stdout.slice(0, 400)} stderr=${stderr.slice(-400)}`);
    };

    const readId = (id) => {
        for (const line of stdout.split('\n')) {
            if (!line.trim()) {
                continue;
            }
            try {
                const msg = JSON.parse(line);
                if (msg.id === id) {
                    return msg;
                }
            }
            catch {
                // incomplete line
            }
        }
        return null;
    };

    try {
        await waitUntil(() => stderr.includes('MCP Server is ready'), 'server ready');
        child.stdin.write(JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
                protocolVersion: '2024-11-05',
                capabilities: {},
                clientInfo: { name: 'goldenpine-test', version: '0.0.1' },
            },
        }) + '\n');
        const init = await waitUntil(() => readId(1), 'initialize');
        assert.equal(init.result.serverInfo.name, 'Pine Script v6 Documentation');
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }) + '\n');
        const listed = await waitUntil(() => readId(2), 'tools/list');
        const names = listed.result.tools.map((tool) => tool.name);
        for (const name of [
            'search_functions',
            'get_function_details',
            'list_modules',
            'list_module_functions',
            'server_status',
            'get_usage_stats',
            'pine_check_script',
            'pine_project_report',
            'pine_audit_scaffold',
            'pine_still_manifest',
            'pine_still_index',
        ]) {
            assert.ok(names.includes(name), name);
        }

        child.stdin.write(JSON.stringify({
            jsonrpc: '2.0',
            id: 3,
            method: 'tools/call',
            params: { name: 'search_functions', arguments: { query: 'ta.sma', limit: 1 } },
        }) + '\n');
        const search = await waitUntil(() => readId(3), 'search_functions');
        assert.match(search.result.content[0].text, /ta\.sma/);
    }
    finally {
        child.kill('SIGTERM');
        await Promise.race([once(child, 'exit'), new Promise((resolve) => setTimeout(resolve, 1000))]);
    }
});
