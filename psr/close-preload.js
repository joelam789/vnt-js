const version = "0.0.1";

exports.parse = function (content, ctx) {
    if (!ctx.script) return ctx;
    ctx.script += 'scene.sys("vnt").closePreload();';
    return ctx;
}
