const version = "0.0.1";

exports.parse = function (content, ctx) {
    if (!ctx.script) return ctx;
    ctx.script += 'if (scene.sys("vnt").loadLanguage(sprite)) yield sprite.plot.wait("vnt-language");';
    return ctx;
}
