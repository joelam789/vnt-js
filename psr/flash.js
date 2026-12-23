
const version = "0.0.1";

function isNum(s) {
    return s !== "" && !isNaN(Number(s)) && !/^0x/i.test(s);
}

const NAMED_COLORS = {
    white: "#ffffff",
    black: "#000000",
    red: "#ff0000",
    green: "#00ff00",
    blue: "#0000ff",
    yellow: "#ffff00",
    cyan: "#00ffff",
    magenta: "#ff00ff",
    orange: "#ff8800",
    pink: "#ff88cc",
    purple: "#9933ff",
    gold: "#ffd700",
    crimson: "#dc143c",
    gray: "#808080",
    grey: "#808080"
};

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    if (!ctx.script) return ctx;

    let color = "#ffffff";
    let duration = 400;
    let shouldWait = true;

    let args = parts.slice(2);
    for (let raw of args) {
        let token = raw.trim();
        if (!token) continue;
        let lower = token.toLowerCase();
        if (lower === "nowait" || lower === "async") {
            shouldWait = false;
        } else if (isNum(token)) {
            duration = Math.max(0, Math.round(Number(token)));
        } else if (NAMED_COLORS[lower]) {
            color = NAMED_COLORS[lower];
        } else if (/^(#|0x)[0-9a-f]{3}([0-9a-f]{3})?$/i.test(token)) {
            color = token;
        }
    }

    if (duration <= 0) return ctx;
    let code = 'if (scene.sys("vnt").flash(sprite, ' + JSON.stringify(color) + ', ' + duration + ', ' + (shouldWait ? "true" : "false") + ')) yield sprite.plot.wait("vnt-flash");';
    ctx.script += code;
    return ctx;
}
