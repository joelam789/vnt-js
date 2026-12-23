const version = "0.0.1";

exports.parse = function (content, ctx) {
    if (ctx.script) {
        ctx.script += 'scene.sys("vnt").continueGame();';
    }
    return ctx;
}
