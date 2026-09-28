// logger.ts - stub. Pino file transport hangs this container (never reaches MCP handshake).
const logger = {
    info() {},
    error() {},
    warn() {},
    debug() {},
    child() { return logger; },
};
export default logger;
