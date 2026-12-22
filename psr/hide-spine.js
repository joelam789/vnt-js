const version = "0.0.1";

function isNum(s) {
    return s !== "" && !isNaN(Number(s));
}

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(" ").filter(function (item) { return item.length > 0; });
    let target = parts.length > 2 ? parts[2].trim() : "";
    if (!target || !ctx.script) return ctx;

    let p1 = parts.length > 3 ? parts[3].trim() : "";
    let p2 = parts.length > 4 ? parts[4].trim() : "";
    let p3 = parts.length > 5 ? parts[5].trim() : "";
    let p4 = parts.length > 6 ? parts[6].trim() : "";

    let effect = "";
    let duration = 0;
    let endX = -200;
    let ease = "";

    if (p1 === "to-left-right") {
        effect = "to-left-right";
        endX = isNum(p2) ? Number(p2) : -200;
        duration = isNum(p3) ? Math.max(0, Math.round(Number(p3))) : 1000;
        ease = p4;
    } else if (p1 === "fade") {
        effect = "fade";
        duration = isNum(p2) ? Math.max(0, Math.round(Number(p2))) : 400;
        ease = isNum(p2) ? p3 : p2;
    } else if (isNum(p1)) {
        effect = "fade";
        duration = Math.max(0, Math.round(Number(p1)));
        ease = p2;
    }

    ctx.script += 'if (scene.sys("vnt").hideSpine(sprite, ' + JSON.stringify(target) + ', ' + JSON.stringify(effect) + ', ' + duration + ', ' + endX + ', ' + JSON.stringify(ease) + ')) yield sprite.plot.wait("vnt-fx");';
    return ctx;
}
