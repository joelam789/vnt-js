
const version = "0.0.1";

function isNum(s) {
    return s !== "" && !isNaN(Number(s));
}

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    let target = parts.length > 2 ? parts[2].trim() : "";
    if (!target || !ctx.script) return ctx;

    let p1 = parts.length > 3 ? parts[3].trim() : "";
    let p2 = parts.length > 4 ? parts[4].trim() : "";
    let p3 = parts.length > 5 ? parts[5].trim() : "";

    let duration = null; // null => default (1000 when switching bg, 0 when empty/none)
    let ease = "";
    let fadeWhenEmpty = false;

    if (p1 === "no-effect") {
        duration = 0;
    } else if (p1 === "fade") {
        duration = isNum(p2) ? Math.max(0, Math.round(Number(p2))) : 1000;
        ease = isNum(p2) ? p3 : p2;
        fadeWhenEmpty = true;
    } else if (isNum(p1)) {
        duration = Math.max(0, Math.round(Number(p1)));
        ease = p2;
        fadeWhenEmpty = duration > 0;
    }

    let durArg = duration === null ? "undefined" : String(duration);
    let easeArg = ease ? JSON.stringify(ease) : '""';
    let code = 'if (scene.sys("vnt").showBg(sprite, ' + JSON.stringify(target) + ', ' + durArg + ', ' + easeArg + ', ' + (fadeWhenEmpty ? "true" : "false") + ')) yield sprite.plot.wait("vnt-fx");';
    ctx.script += code;
    return ctx;
}
