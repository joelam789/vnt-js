
const version = "0.0.1";

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ');
    let target = parts.length > 2 ? parts[2].trim() : "";
    if (!target) return ctx;
    let param1 = parts.length > 3 ? parts[3].trim() : "";
    let value = ctx.macros ? ctx.macros.get(target) : null;
    if (!ctx.runningMacros) ctx.runningMacros = new Set();
    // a macro running itself is skipped here, check-scripts.js reports it
    if (ctx.vnts && value && !ctx.runningMacros.has(target)) {
        ctx.runningMacros.add(target);
        ctx = ctx.vnts.processCommandLine(value, ctx);
        ctx.runningMacros.delete(target);
    }
    return ctx;
}
