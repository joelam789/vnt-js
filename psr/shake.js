
const version = "0.0.1";

function isNum(s) {
    return s !== "" && !isNaN(Number(s));
}

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    if (!ctx.script) return ctx;

    let intensity = 10;
    let duration = 400;
    let direction = "both";
    let shouldWait = true;

    let args = parts.slice(2);
    let numIdx = 0;
    for (let raw of args) {
        let token = raw.trim().toLowerCase();
        if (!token) continue;
        if (token === "nowait" || token === "async") {
            shouldWait = false;
        } else if (token === "x" || token === "h" || token === "horizontal") {
            direction = "x";
        } else if (token === "y" || token === "v" || token === "vertical") {
            direction = "y";
        } else if (token === "both" || token === "xy") {
            direction = "both";
        } else if (isNum(token)) {
            let val = Number(token);
            if (numIdx === 0) intensity = Math.max(0, val);
            else if (numIdx === 1) duration = Math.max(0, Math.round(val));
            numIdx++;
        }
    }

    if (intensity <= 0 || duration <= 0) return ctx;
    let code = 'if (scene.sys("vnt").shake(sprite, ' + intensity + ', ' + duration + ', ' + JSON.stringify(direction) + ', ' + (shouldWait ? "true" : "false") + ')) yield sprite.plot.wait("vnt-shake");';
    ctx.script += code;
    return ctx;
}
