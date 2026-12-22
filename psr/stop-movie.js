const version = "0.0.1";

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    let target = parts.length > 2 ? parts[2].trim() : "";
    if (!ctx.script) return ctx;
    if (target && !(ctx.movies && ctx.movies.get(target))) return ctx;
    if (target) ctx.script += 'scene.sys("vnt").stopMovie(' + JSON.stringify(target) + ');';
    else ctx.script += 'scene.sys("vnt").stopMovie();';
    return ctx;
}
