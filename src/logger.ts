// logger.ts - stub. Pino file transport hangs this container (never reaches MCP handshake).
const logger = {
    info(..._args: unknown[]) {},
    error(..._args: unknown[]) {},
    warn(..._args: unknown[]) {},
    debug(..._args: unknown[]) {},
    child() { return logger; },
};
export default logger;
