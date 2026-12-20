# Architecture audit (4.2.0 → 4.3.0)

## 4.2.0 baseline

The public tree shipped compiled `dist/` only. TypeScript source was absent. `package.json` was a private ESM stub. There was no test suite.

Runtime:

- Entry: `dist/index.js`
- Transport: MCP stdio (`StdioServerTransport`)
- SDK: `@modelcontextprotocol/sdk` with `Server` + `ListTools` / `CallTool`
- Data: `dist/data/pinescript_functions.json` (546 functions, usage_context on every row)
- Logger: no-op stub (pino file transport hangs the handshake)

Existing tools, preserved by name and markdown shape:

1. `search_functions`
2. `get_function_details`
3. `list_modules`
4. `list_module_functions`
5. `server_status`
6. `get_usage_stats`

## 4.3.0 additions

Source lives in `src/`. Pine seat logic is isolated under `src/pine/`. The MCP server still speaks stdio. New tools read local files under `PINE_PROJECT_ROOT`. They return dense text plus an optional Sconce Doc v1 card.

The checker is a local structural scanner. It is not a TradingView compiler.

## 4.3.1 changes

- Path containment: `resolveInsideRoot` and the nested read, list, walk and scaffold-write helpers resolve real paths (`realpathSync`, nearest existing parent for missing targets, dangling symlinks followed), so a symlink inside `PINE_PROJECT_ROOT` can no longer reach files outside it. Covered by `tests/symlink.test.js`.
- Data layout: `data/` is the single tracked source of the Pine v6 database. `dist/data/` is no longer tracked; `npm run build` regenerates it for dist-only deployments. At runtime the loader checks `<dist>/../data/` first, then `<dist>/data/`, then cwd locations.
