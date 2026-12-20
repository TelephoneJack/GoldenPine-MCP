# GoldenPine MCP Server

Pine Script v6 documentation MCP, plus Sconce-compatible Pine seat tools for Crystal Ball nests.

Existing documentation tools stay compatible with GoldenPine 4.2.0. Version 4.3.0 adds local script checks, nest reports, audit scaffolds, and still indexing.

Sconce contract: [docs/SCONCE_INTEGRATION.md](docs/SCONCE_INTEGRATION.md).

## Features

- Function search across 546 Pine Script v6 functions
- Complete API documentation with syntax, parameters, examples, and usage context
- Multi-return function documentation
- Usage statistics and performance tracking
- `pine_check_script` structural checker for `.pine` files
- `pine_project_report` and `pine_audit_scaffold` for Crystal Ball nests
- `pine_still_manifest` and `pine_still_index` for grab1/grab2/grab3 still coverage

## Tools

### Pine Script v6 documentation (unchanged)

| Tool | Purpose |
|------|---------|
| `search_functions` | Search by name, keyword, or description |
| `get_function_details` | Full record for one function |
| `list_modules` | List namespaces |
| `list_module_functions` | Lightweight family listing |
| `server_status` | Database health |
| `get_usage_stats` | Session metrics |

### Pine seat tools

| Tool | Purpose |
|------|---------|
| `pine_check_script` | Line-numbered v6 structural check |
| `pine_project_report` | Nest report, version diff, still checklist |
| `pine_audit_scaffold` | `audit.md` + `plan.md` scaffold |
| `pine_still_manifest` | Still coverage for one nest |
| `pine_still_index` | Still coverage across nests |

## Installation

```bash
git clone https://github.com/TelephoneJack/GoldenPine-MCP.git
cd GoldenPine-MCP
npm install
npm run build
```

Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "goldenpine": {
      "command": "node",
      "args": ["/absolute/path/to/GoldenPine-MCP/dist/index.js"]
    }
  }
}
```

Sconce child MCP setup, seat keys, and tool schemas: [docs/SCONCE_INTEGRATION.md](docs/SCONCE_INTEGRATION.md).

Set `PINE_PROJECT_ROOT` to the Crystal Ball product tree when nest tools should read `indicators/`.

## Tests

```bash
npm test
```

The suite uses Node's test runner. It covers the v6 docs tools and the new Pine seat tools. It does not use a browser.

## Usage

```text
"Search for moving average functions"
"Show me ta.sma documentation"
"Check fixtures/pine/good_v6.pine with pine_check_script"
"Report still coverage for indicators/MAPs/MAPs.Pro"
```

## Repository structure

```text
GoldenPine-MCP/
├── src/                 # TypeScript source
├── dist/                # Compiled MCP server
├── data/                # Pine Script v6 function database
├── docs/                # Sconce integration contract
├── fixtures/            # Checker and nest fixtures
├── tests/               # Fast unit tests
├── examples/            # Community examples
├── tutorials/           # Learning guides
└── edge-cases/          # Common errors and solutions
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
