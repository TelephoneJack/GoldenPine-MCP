import * as fs from 'fs/promises';
import * as path from 'path';
import { PLOT_LIMIT } from '../version.js';
import type { PineDiagnostic } from '../types.js';
import { guardInsideRoot, resolveInsideRoot } from './paths.js';

const PLOT_CALLS = ['plot', 'plotshape', 'plotchar', 'plotarrow', 'plotcandle', 'plotbar'];
const TRANSP_FUNCS = ['bgcolor', 'fill', 'plot', 'plotarrow', 'plotchar', 'plotshape'];
const STRATEGY_WHEN_FUNCS = [
    'strategy.entry',
    'strategy.order',
    'strategy.exit',
    'strategy.close',
    'strategy.close_all',
    'strategy.cancel',
    'strategy.cancel_all',
];

export interface PineCheckResult {
    file: string | null;
    version: number | null;
    declaration: string | null;
    declarationTitle: string | null;
    plotCount: number;
    plotLimit: number;
    usage: {
        table: number;
        labelNew: number;
        array: number;
        plots: Record<string, number>;
    };
    diagnostics: PineDiagnostic[];
    errorCount: number;
    warningCount: number;
    verdict: 'PASS' | 'FAIL';
}

interface ScanLine {
    line: number;
    raw: string;
    code: string;
}

function stripLine(raw: string): string {
    let out = '';
    let i = 0;
    let quote: '"' | "'" | null = null;
    while (i < raw.length) {
        const ch = raw[i];
        const next = raw[i + 1];
        if (quote) {
            out += ch;
            if (ch === '\\' && next) {
                out += next;
                i += 2;
                continue;
            }
            if (ch === quote) {
                quote = null;
            }
            i += 1;
            continue;
        }
        if (ch === '"' || ch === "'") {
            quote = ch;
            out += ch;
            i += 1;
            continue;
        }
        if (ch === '/' && next === '/') {
            break;
        }
        out += ch;
        i += 1;
    }
    return out;
}

function scanSource(source: string): ScanLine[] {
    return source.split(/\r?\n/).map((raw, idx) => ({
        line: idx + 1,
        raw,
        code: stripLine(raw),
    }));
}

function countCalls(code: string, name: string): number {
    const escaped = name.replace('.', '\\.');
    const re = new RegExp(`(?<![\\w.])${escaped}\\s*\\(`, 'g');
    return (code.match(re) || []).length;
}

function hasNamedArg(code: string, arg: string): boolean {
    const re = new RegExp(`(?:^|[,\\s(])${arg}\\s*=`);
    return re.test(code);
}

function snippet(raw: string): string {
    return raw.trim().slice(0, 160);
}

export function checkPineSource(source: string, file: string | null = null): PineCheckResult {
    const lines = scanSource(source);
    const diagnostics: PineDiagnostic[] = [];
    let version: number | null = null;
    let declaration: string | null = null;
    let declarationTitle: string | null = null;
    const plots: Record<string, number> = {
        plot: 0,
        plotshape: 0,
        plotchar: 0,
        plotarrow: 0,
        plotcandle: 0,
        plotbar: 0,
    };
    let table = 0;
    let labelNew = 0;
    let array = 0;
    let sawVersion = false;
    let sawDeclaration = false;

    const versionMatch = source.match(/\/\/\s*@version\s*=\s*(\d+)/);
    if (versionMatch) {
        sawVersion = true;
        version = Number(versionMatch[1]);
        const versionLine = lines.find((row) => /\/\/\s*@version\s*=/.test(row.raw));
        if (version !== 6) {
            diagnostics.push({
                line: versionLine?.line ?? 1,
                severity: 'error',
                code: 'v6-version',
                message: `Script declares //@version=${version}. Crystal Ball Pine seats require //@version=6.`,
                snippet: versionLine ? snippet(versionLine.raw) : undefined,
            });
        }
    }
    else {
        diagnostics.push({
            line: 1,
            severity: 'error',
            code: 'v6-version-missing',
            message: 'Missing //@version=6 annotation.',
        });
    }

    for (const row of lines) {
        const code = row.code;
        if (!code.trim()) {
            continue;
        }

        const decl = code.match(/^\s*(indicator|strategy|library|study)\s*\(\s*(['"])(.*?)\2/);
        if (decl) {
            sawDeclaration = true;
            declaration = decl[1];
            declarationTitle = decl[3];
            if (decl[1] === 'study') {
                diagnostics.push({
                    line: row.line,
                    severity: 'error',
                    code: 'v6-study',
                    message: 'study() is a pre-v5 declaration. Use indicator() in Pine Script v6.',
                    snippet: snippet(row.raw),
                });
            }
        }

        for (const name of PLOT_CALLS) {
            plots[name] += countCalls(code, name);
        }
        table += (code.match(/(?<![\w.])table\.\w+\s*\(/g) || []).length;
        labelNew += countCalls(code, 'label.new');
        array += (code.match(/(?<![\w.])array\.\w+\s*\(/g) || []).length;

        if (/\biff\s*\(/.test(code)) {
            diagnostics.push({
                line: row.line,
                severity: 'error',
                code: 'v6-iff',
                message: 'iff() is removed in v6. Use the ternary operator condition ? a : b.',
                snippet: snippet(row.raw),
            });
        }

        for (const fn of TRANSP_FUNCS) {
            if (countCalls(code, fn) > 0 && hasNamedArg(code, 'transp')) {
                diagnostics.push({
                    line: row.line,
                    severity: 'error',
                    code: 'v6-transp',
                    message: `${fn}() transp= is removed in v6. Use color.new(color, transp).`,
                    snippet: snippet(row.raw),
                });
            }
        }

        for (const fn of STRATEGY_WHEN_FUNCS) {
            if (countCalls(code, fn) > 0 && hasNamedArg(code, 'when')) {
                diagnostics.push({
                    line: row.line,
                    severity: 'error',
                    code: 'v6-when',
                    message: `${fn}() when= is removed in v6. Wrap the call in an if block.`,
                    snippet: snippet(row.raw),
                });
            }
        }

        if (/\b(na|nz|fixnan)\s*\(\s*(true|false)\s*\)/.test(code) || /\bbool\s+\w+\s*=\s*na\b/.test(code)) {
            diagnostics.push({
                line: row.line,
                severity: 'error',
                code: 'v6-bool-na',
                message: 'bool values cannot be na in v6. na()/nz()/fixnan() reject bool arguments.',
                snippet: snippet(row.raw),
            });
        }

        if (/\bsecurity\s*\(/.test(code) && !/\brequest\.security\s*\(/.test(code)) {
            diagnostics.push({
                line: row.line,
                severity: 'error',
                code: 'v6-security',
                message: 'security() is the pre-v5 name. Use request.security() in Pine Script v6.',
                snippet: snippet(row.raw),
            });
        }

        if (/(?<![\w.])(sma|ema|rsi|atr|stoch|wma|vwma|hma)\s*\(/.test(code)) {
            diagnostics.push({
                line: row.line,
                severity: 'warning',
                code: 'v6-ta-prefix',
                message: 'Bare ta.* call without the ta. namespace. Pine v6 expects ta.sma(), ta.rsi(), and related names.',
                snippet: snippet(row.raw),
            });
        }

        if (/\binput\s*\(/.test(code) && !/\binput\.\w+\s*\(/.test(code)) {
            diagnostics.push({
                line: row.line,
                severity: 'warning',
                code: 'v6-input',
                message: 'Generic input() is a v4-style call. Prefer typed input.int(), input.float(), input.bool(), and related v6 inputs.',
                snippet: snippet(row.raw),
            });
        }

        if (hasNamedArg(code, 'offset') && /\boffset\s*=\s*[A-Za-z_]/.test(code) && PLOT_CALLS.some((fn) => countCalls(code, fn) > 0)) {
            diagnostics.push({
                line: row.line,
                severity: 'warning',
                code: 'v6-plot-offset',
                message: 'plot offset= must be a simple/const int in v6. Series offsets fail compile (CE10123).',
                snippet: snippet(row.raw),
            });
        }
    }

    if (!sawDeclaration) {
        diagnostics.push({
            line: 1,
            severity: 'error',
            code: 'decl-missing',
            message: 'Missing indicator() or strategy() declaration.',
        });
    }

    const plotCount = PLOT_CALLS.reduce((sum, name) => sum + plots[name], 0);
    if (plotCount > PLOT_LIMIT) {
        diagnostics.push({
            line: 1,
            severity: 'error',
            code: 'plot-limit',
            message: `Plot count ${plotCount} exceeds the TradingView limit of ${PLOT_LIMIT}.`,
        });
    }
    else if (plotCount >= PLOT_LIMIT - 4) {
        diagnostics.push({
            line: 1,
            severity: 'warning',
            code: 'plot-limit-near',
            message: `Plot count ${plotCount} is near the TradingView limit of ${PLOT_LIMIT}.`,
        });
    }

    if (table > 0) {
        diagnostics.push({
            line: 1,
            severity: 'info',
            code: 'usage-table',
            message: `table.* used ${table} time(s).`,
        });
    }
    if (labelNew > 0) {
        diagnostics.push({
            line: 1,
            severity: 'info',
            code: 'usage-label',
            message: `label.new used ${labelNew} time(s).`,
        });
    }
    if (array > 0) {
        diagnostics.push({
            line: 1,
            severity: 'info',
            code: 'usage-array',
            message: `array.* used ${array} time(s).`,
        });
    }

    const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
    const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;
    return {
        file,
        version,
        declaration,
        declarationTitle,
        plotCount,
        plotLimit: PLOT_LIMIT,
        usage: { table, labelNew, array, plots },
        diagnostics,
        errorCount,
        warningCount,
        verdict: errorCount === 0 ? 'PASS' : 'FAIL',
    };
}

export async function checkPineFile(filePath: string): Promise<PineCheckResult> {
    const resolved = path.isAbsolute(filePath) ? guardInsideRoot(filePath) : resolveInsideRoot(filePath);
    const source = await fs.readFile(resolved, 'utf-8');
    return checkPineSource(source, resolved);
}

export function formatCheckReport(result: PineCheckResult): string {
    const lines: string[] = [];
    lines.push('PINE CHECK');
    lines.push(`file: ${result.file ?? '(source)'}`);
    lines.push(`version: ${result.version ?? 'missing'}`);
    lines.push(`declaration: ${result.declaration ?? 'missing'}${result.declarationTitle ? ` "${result.declarationTitle}"` : ''}`);
    lines.push(`plots: ${result.plotCount}/${result.plotLimit}`);
    lines.push(`usage: table.*=${result.usage.table} label.new=${result.usage.labelNew} array.*=${result.usage.array}`);
    lines.push(`plot calls: plot=${result.usage.plots.plot} plotshape=${result.usage.plots.plotshape} plotchar=${result.usage.plots.plotchar} plotarrow=${result.usage.plots.plotarrow} plotcandle=${result.usage.plots.plotcandle} plotbar=${result.usage.plots.plotbar}`);
    lines.push(`errors: ${result.errorCount}  warnings: ${result.warningCount}  verdict: ${result.verdict}`);
    lines.push('');
    if (result.diagnostics.length === 0) {
        lines.push('No diagnostics.');
    }
    else {
        lines.push('DIAGNOSTICS');
        for (const d of result.diagnostics) {
            lines.push(`L${d.line} ${d.severity.toUpperCase()} ${d.code}  ${d.message}`);
            if (d.snippet) {
                lines.push(`    ${d.snippet}`);
            }
        }
    }
    return lines.join('\n');
}

export function defaultPinePathHint(indicatorDir: string): string {
    return path.join(indicatorDir, 'indicator');
}
