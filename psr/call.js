
const version = "0.0.1";

function isNum(s) {
    return s !== "" && !isNaN(Number(s));
}

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    let labelName = parts.length > 2 ? parts[2].trim() : "";
    if (!labelName || !ctx.script) return ctx;

    let transition = "fade";
    let direction = "";
    let duration = 0;
    for (let i = 3; i < parts.length; i++) {
        let token = parts[i].trim();
        let lower = token.toLowerCase();
        if (!token) continue;
        if (isNum(token)) {
            duration = Math.max(0, Math.round(Number(token)));
        } else if (lower === "no-effect" || lower === "cut" || lower === "none") {
            transition = "cut";
        } else if (lower === "fade-in" || lower === "fadein" || lower === "fade-out" || lower === "fadeout") {
            transition = lower === "fade-in" || lower === "fadein" ? "fade-in" : "fade-out";
        } else if ((lower === "in" || lower === "out") && transition === "fade") {
            transition = lower === "in" ? "fade-in" : "fade-out";
        } else if (lower === "fade" || lower === "crossfade" || lower === "dissolve" || lower === "slide" || lower === "wipe") {
            transition = lower === "dissolve" ? "crossfade" : lower;
        } else if (lower === "iris" || lower === "circle") {
            transition = "wipe";
            direction = "iris";
        } else if (lower === "left" || lower === "right" || lower === "up" || lower === "down") {
            direction = lower;
        }
    }
    if ((transition === "slide" || transition === "wipe") && !direction) direction = "left";

    let code = "sprite.active = false;";
    if (transition === "cut") {
        code += 'sprite.game.loadScene("' + labelName + '", (newScene) => {';
        code += 'if (newScene) {';
        code += 'newScene.game.scene = newScene;';
        code += 'newScene.reset();';
        code += "}});";
        code += "return;";
    } else {
        let timeArg = duration > 0 ? String(duration) : "undefined";
        code += "if (true) {";
        code += 'let trans: any = sprite.scene.systems["vtrans"];';
        code += "if (trans && !trans.isWorking()) {";
        code += "trans.callScene(" + JSON.stringify(labelName) + ", null, " + timeArg + ", " + JSON.stringify(transition) + ", " + JSON.stringify(direction) + ");";
        code += "return;}}";
    }
    ctx.script += code;
    return ctx;
}
