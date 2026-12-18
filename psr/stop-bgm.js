
const version = "0.0.1";

function isNum(s) {
    return s !== "" && !isNaN(Number(s));
}

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    let p1 = parts.length > 2 ? parts[2].trim() : "";
    let p2 = parts.length > 3 ? parts[3].trim() : "";
    let fadeMs = 0;
    if (p1 === "fade") {
        fadeMs = isNum(p2) ? Math.max(0, Math.round(Number(p2))) : 1000;
    } else if (isNum(p1)) {
        fadeMs = Math.max(0, Math.round(Number(p1)));
    }
    if (ctx.script) {
        if (fadeMs > 0) {
            ctx.script += 'scene.sys("vnt").stopBgm(' + fadeMs + ');';
        } else {
            ctx.script += 'scene.sys("vnt").stopBgm();';
        }
    }
    return ctx;
}
