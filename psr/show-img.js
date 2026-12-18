
const version = "0.0.1";

function isNum(s) {
    return s !== "" && !isNaN(Number(s));
}

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    let target = parts.length > 2 ? parts[2].trim() : "";
    if (!target || !ctx.script) return ctx;

    if (target === "none") {
        let p1 = parts.length > 3 ? parts[3].trim() : "";
        let p2 = parts.length > 4 ? parts[4].trim() : "";
        let p3 = parts.length > 5 ? parts[5].trim() : "";
        let effect = "";
        let duration = 0;
        let ease = "";
        if (p1 === "fade") {
            effect = "fade";
            duration = isNum(p2) ? Math.max(0, Math.round(Number(p2))) : 400;
            ease = isNum(p2) ? p3 : p2;
        } else if (isNum(p1)) {
            effect = "fade";
            duration = Math.max(0, Math.round(Number(p1)));
            ease = p2;
        }
        ctx.script += 'if (scene.sys("vnt").hideImg(sprite, "all", ' + JSON.stringify(effect) + ', ' + duration + ', 0, ' + JSON.stringify(ease) + ')) yield sprite.plot.wait("vnt-fx");';
        return ctx;
    }

    let x = parts.length > 3 && isNum(parts[3].trim()) ? Number(parts[3].trim()) : 0;
    let y = parts.length > 4 && isNum(parts[4].trim()) ? Number(parts[4].trim()) : 0;
    let p3 = parts.length > 5 ? parts[5].trim() : "";
    let p4 = parts.length > 6 ? parts[6].trim() : "";
    let p5 = parts.length > 7 ? parts[7].trim() : "";
    let p6 = parts.length > 8 ? parts[8].trim() : "";

    let effect = "";
    let duration = 0;
    let startX = x;
    let ease = "";

    if (p3 === "from-left-right") {
        effect = "from-left-right";
        startX = isNum(p4) ? Number(p4) : -200;
        duration = isNum(p5) ? Math.max(0, Math.round(Number(p5))) : 1000;
        ease = p6;
    } else if (p3 === "fade") {
        effect = "fade";
        duration = isNum(p4) ? Math.max(0, Math.round(Number(p4))) : 400;
        ease = isNum(p4) ? p5 : p4;
    } else if (isNum(p3)) {
        effect = "fade";
        duration = Math.max(0, Math.round(Number(p3)));
        ease = p4;
    }

    ctx.script += 'if (scene.sys("vnt").showImg(sprite, ' + JSON.stringify(target) + ', ' + x + ', ' + y + ', ' + JSON.stringify(effect) + ', ' + duration + ', ' + startX + ', ' + JSON.stringify(ease) + ')) yield sprite.plot.wait("vnt-fx");';
    return ctx;
}
