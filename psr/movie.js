const version = "0.0.1";

function moviePreloadUrl(value) {
    if (!value) return value;
    if (value.startsWith("http://") || value.startsWith("https://")) return value;
    let path = value.replace(/\\/g, "/");
    if (path.indexOf("/") >= 0) return path;
    // oge2d prefixes video/movies/. This project keeps movie files in movie/.
    return "../../movie/" + path;
}

exports.parse = function (lines, ctx) {
    let nameMap = null;
    if (ctx.vnts) nameMap = ctx.vnts.readKeyValues(lines, 1);
    if (!nameMap) nameMap = new Map();
    if (!ctx.movies) ctx.movies = new Map();
    nameMap.forEach((value, key) => {
        ctx.movies.set(key, value);
    });
    if (!ctx.setting.preload) ctx.setting.preload = {};
    if (!ctx.setting.preload.movies) ctx.setting.preload.movies = [];
    nameMap.forEach((value, key) => {
        let url = moviePreloadUrl(value);
        if (url && ctx.setting.preload.movies.indexOf(url) < 0)
            ctx.setting.preload.movies.push(url);
    });
    return ctx;
}
