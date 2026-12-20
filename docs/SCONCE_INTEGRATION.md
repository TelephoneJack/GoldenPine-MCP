# Sconce integration

GoldenPine-MCP is a stdio MCP. Sconce can register it as a child tool MCP. Pine seats keep calling Sconce through `sconce_hello` and `sconce_seat_call`. Sconce routes Pine tool names to this process.

This file is the contract. Existing Pine Script v6 documentation tools stay unchanged.

## Seats

| Mention | Seat key |
|---------|----------|
| `@Pine PM` | `pine/pm` |
| `@Pine Auditor` | `pine/auditor` |
| `@Pine MAPs.Pro` | `pine/maps.pro` |
| `@Pine Oscilator.Pro` | `pine/oscilator.pro` |
| `@Pine Finger.Prints.Pro` | `pine/finger.prints.pro` |
| `@Pine Pivot.Module` | `pine/pivot.module` |

Pass `seat` on the new tools when you want the Sconce card to carry the seat key. Mentions and seat keys both work.

## Setup

```bash
git clone https://github.com/TelephoneJack/GoldenPine-MCP.git
cd GoldenPine-MCP
npm install
npm run build
npm test
```

Stdio server:

```bash
node dist/index.js
```

Environment:

| Variable | Default | Use |
|----------|---------|-----|
| `PINE_PROJECT_ROOT` | process cwd | Root for nest paths. Paths that escape this root fail. |

Sconce child MCP example (stdio):

```json
{
  "mcpServers": {
    "goldenpine": {
      "command": "node",
      "args": ["/absolute/path/to/GoldenPine-MCP/dist/index.js"],
      "env": {
        "PINE_PROJECT_ROOT": "/absolute/path/to/crystal-ball-tech"
      }
    }
  }
}
```

Sconce entry door stays on the hub. A Pine seat still starts with:

```text
sconce_hello(seat="pine/pm", bot_id="<bot>", session_id="<session>")
sconce_seat_call(tool="pine_check_script", args={...}, seat="pine/pm", bot_id="<bot>", why="pre-compile check")
```

Until child routing is live, call GoldenPine as its own MCP with the same tool names.

## Existing v6 documentation tools

These names, arguments, and markdown responses stay compatible with GoldenPine 4.2.0.

| Tool | Required args |
|------|----------------|
| `search_functions` | `query` |
| `get_function_details` | `function_name` |
| `list_modules` | none |
| `list_module_functions` | `module` |
| `server_status` | none |
| `get_usage_stats` | none |

## New Pine seat tools

Each new tool returns dense text. When `include_card` is true (default), the same text block also carries a `SCONCE_CARD` JSON payload. The card uses Doc v1 fields: `v`, `kind=text`, `id`, `title`, `seat`, `grab_level`, `body`, `windows`. Sconce can render that body as a still. GoldenPine does not draw PNG files.

### `pine_check_script`

Fast local structural checker. It does not compile in TradingView.

| Arg | Type | Notes |
|-----|------|-------|
| `path` | string | `.pine` path under `PINE_PROJECT_ROOT` |
| `source` | string | Use when the seat already has the text |
| `seat` | string | Optional |
| `grab_level` | string | `grab1` `grab2` `grab3` |
| `include_card` | boolean | Default true |

Checks: `//@version=6`, `indicator`/`strategy` declaration, plot count versus 64, `table.*` / `label.new` / `array.*` usage, v5 to v6 breaks (`study`, `iff`, `transp=`, `when=`, bool `na`, bare `security`, missing `ta.` prefix). Diagnostics are line-numbered. Verdict is `PASS` or `FAIL`.

### `pine_project_report`

| Arg | Type | Notes |
|-----|------|-------|
| `indicator_dir` | string | Nest path, for example `indicators/MAPs/MAPs.Pro` |
| `version` | string | Optional `0.8.33` |
| `seat` | string | Optional |
| `grab_level` | string | Optional |
| `include_card` | boolean | Default true |

Reads the Crystal Ball nest:

```text
indicators/<family>/<name>/
  indicator/v#/<Name>.v#.#.pine
  plan/v#.#/plan.md
  reports/v#/v#.#/v#.#.#/audit.md
```

The report includes live pine, plan, audit, version diff versus the archived predecessor, `pine_check_script` output, and the grab1/grab2/grab3 still checklist.

### `pine_audit_scaffold`

| Arg | Type | Notes |
|-----|------|-------|
| `indicator_dir` | string | Nest path |
| `version` | string | Patch version `v#.#.#` |
| `write` | boolean | Default false. When true, writes missing `audit.md` and `plan.md`. |
| `seat` | string | Optional |
| `include_card` | boolean | Default true |

Writes, when asked:

- `reports/v#/v#.#/v#.#.#/audit.md`
- `plan/v#.#/plan.md` if that plan file is absent

### `pine_still_manifest`

| Arg | Type | Notes |
|-----|------|-------|
| `indicator_dir` | string | Nest path |
| `version` | string | Optional |
| `seat` | string | Optional |
| `include_card` | boolean | Default true |

Indexes stills beside `audit.md`. Detects `grab1`, `grab2`, `grab3`, chart stills, version tags, and missing files.

### `pine_still_index`

| Arg | Type | Notes |
|-----|------|-------|
| `root` | string | Default `indicators` |
| `seat` | string | Optional |
| `include_card` | boolean | Default true |

Walks every nest under the root and returns one coverage line per version.

## Seat use

| Seat | First tools |
|------|-------------|
| Pine PM | `pine_project_report`, `pine_still_index`, `pine_audit_scaffold` |
| Pine Auditor | `pine_check_script`, `pine_still_manifest`, `pine_project_report` |
| Pine MAPs.Pro / Oscilator.Pro / Finger.Prints.Pro / Pivot.Module | `pine_check_script` on the live `.pine`, then `pine_still_manifest` for that nest |

TelephoneJack still compiles in TradingView. These tools catch structural and nest-coverage issues before that compile.
