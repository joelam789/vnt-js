const version = "0.0.1";

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    let raw = parts.length > 2 ? parts[2].trim() : "";
    if (!ctx.script) return ctx;
    if (!raw) {
        ctx.script += 'if (scene.sys("vnt").wait(sprite)) yield sprite.plot.wait("vnt-wait");';
        return ctx;
    }
    let ms = Math.round(Number(raw));
    if (isNaN(ms) || ms <= 0) return ctx;
    ctx.script += 'if (scene.sys("vnt").wait(sprite, ' + ms + ')) yield sprite.plot.wait("vnt-wait");';
    return ctx;
}
