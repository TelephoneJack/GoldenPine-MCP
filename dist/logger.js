// logger.ts - stub. Pino file transport hangs this container (never reaches MCP handshake).
const logger = {
    info(..._args) { },
    error(..._args) { },
    warn(..._args) { },
    debug(..._args) { },
    child() { return logger; },
};
export default logger;
//# sourceMappingURL=logger.js.map