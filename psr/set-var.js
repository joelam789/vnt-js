const version = "0.0.1";

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    if (!line || !ctx.script) return ctx;

    let statement = line.replace(/^#\s*set-var\s*/, "").trim();
    if (!statement) {
        console.warn("set-var needs an assignment:", line);
        return ctx;
    }

    ctx.script += 'scene.sys("vnt").setVar(' + JSON.stringify(statement) + ');';
    return ctx;
}
