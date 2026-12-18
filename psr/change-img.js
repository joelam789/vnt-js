
const version = "0.0.1";

function isNum(s) {
    return s !== "" && !isNaN(Number(s));
}

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    let keyword1 = parts.length > 2 ? parts[2].trim() : "";
    if (keyword1 !== "from") return ctx;
    let target1 = parts.length > 3 ? parts[3].trim() : "";
    if (!target1) return ctx;
    let keyword2 = parts.length > 4 ? parts[4].trim() : "";
    if (keyword2 !== "to") return ctx;
    let target2 = parts.length > 5 ? parts[5].trim() : "";
    if (!target2 || !ctx.script) return ctx;

    let p1 = parts.length > 6 ? parts[6].trim() : "";
    let p2 = parts.length > 7 ? parts[7].trim() : "";
    let p3 = parts.length > 8 ? parts[8].trim() : "";

    let duration = 1000;
    let ease = "";
    if (p1 === "no-effect") {
        duration = 0;
    } else if (p1 === "fade") {
        duration = isNum(p2) ? Math.max(0, Math.round(Number(p2))) : 1000;
        ease = isNum(p2) ? p3 : p2;
    } else if (isNum(p1)) {
        duration = Math.max(0, Math.round(Number(p1)));
        ease = p2;
    }

    ctx.script += 'if (scene.sys("vnt").changeImg(sprite, ' + JSON.stringify(target1) + ', ' + JSON.stringify(target2) + ', ' + duration + ', ' + JSON.stringify(ease) + ')) yield sprite.plot.wait("vnt-fx");';
    return ctx;
}
