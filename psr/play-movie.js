const version = "0.0.1";

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    let target = parts.length > 2 ? parts[2].trim() : "";
    if (!target || !ctx.script) return ctx;

    let carrier = "";
    let shouldWait = true;
    for (let i = 3; i < parts.length; i++) {
        let token = parts[i].trim();
        if (!token) continue;
        let lower = token.toLowerCase();
        if (lower === "nowait" || lower === "async") shouldWait = false;
        else if (!carrier) carrier = token;
    }

    let file = ctx.movies ? ctx.movies.get(target) : null;
    if (!file) return ctx;

    let code = 'if (scene.sys("vnt").playMovie(sprite, ' + JSON.stringify(target) + ', ' + JSON.stringify(file) + ', ' + JSON.stringify(carrier) + ', ' + (shouldWait ? "true" : "false") + ')) yield sprite.plot.wait("vnt-movie");';
    ctx.script += code;
    return ctx;
}
