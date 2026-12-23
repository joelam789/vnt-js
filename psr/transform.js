
const version = "0.0.1";

function isNum(s) {
    return s !== "" && s.charAt(0) !== "#" && !/^0x/i.test(s) && !isNaN(Number(s));
}

function isColor(s) {
    if (!s) return false;
    let lower = s.toLowerCase();
    if (lower === "none" || lower === "reset" || lower === "white" || lower === "black" ||
        lower === "red" || lower === "green" || lower === "blue" || lower === "yellow" ||
        lower === "cyan" || lower === "magenta" || lower === "orange" || lower === "pink" ||
        lower === "purple" || lower === "gold" || lower === "crimson" || lower === "gray" ||
        lower === "grey") return true;
    return /^(#|0x)[0-9a-f]{3}([0-9a-f]{3})?$/i.test(s);
}

function readTail(tokens, allowBareMs) {
    let duration = 0;
    let ease = "";
    let shouldWait = true;
    for (let i = 0; i < tokens.length; i++) {
        let token = tokens[i];
        let lower = token.toLowerCase();
        if (lower === "nowait" || lower === "async") {
            shouldWait = false;
        } else if (lower === "fade") {
            let next = i + 1 < tokens.length ? tokens[i + 1] : "";
            if (isNum(next)) {
                duration = Math.max(0, Math.round(Number(next)));
                i++;
            } else {
                duration = 400;
            }
        } else if (allowBareMs && isNum(token)) {
            duration = Math.max(0, Math.round(Number(token)));
        } else if (!isNum(token) && !isColor(token)) {
            ease = token;
        }
    }
    return { duration: duration, ease: ease, shouldWait: shouldWait };
}

function emitWait(code, shouldWait) {
    if (!shouldWait) return code;
    return 'if (' + code + ') yield sprite.plot.wait("vnt-xf");';
}

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    if (!ctx.script) return ctx;

    let op = parts.length > 2 ? parts[2].trim().toLowerCase() : "";
    let target = parts.length > 3 ? parts[3].trim() : "";
    if (!op || !target) return ctx;

    let rest = [];
    for (let i = 4; i < parts.length; i++) rest.push(parts[i].trim());

    if (op === "scale") {
        let nums = [];
        let tail = [];
        for (let i = 0; i < rest.length; i++) {
            let token = rest[i];
            let lower = token.toLowerCase();
            if (lower === "fade" || lower === "nowait" || lower === "async" || !isNum(token)) {
                tail = rest.slice(i);
                break;
            }
            nums.push(Number(token));
        }
        if (nums.length <= 0) return ctx;
        let sx = nums[0];
        let sy = nums.length > 1 ? nums[1] : nums[0];
        let opt = readTail(tail, false);
        let call = 'scene.sys("vnt").transformScale(sprite, ' + JSON.stringify(target) + ', ' + sx + ', ' + sy + ', ' + opt.duration + ', ' + JSON.stringify(opt.ease) + ', ' + (opt.shouldWait ? "true" : "false") + ')';
        ctx.script += emitWait(call, opt.shouldWait);
        return ctx;
    }

    if (op === "tint") {
        if (rest.length <= 0) return ctx;
        let color = rest[0];
        if (!isColor(color) && color.toLowerCase() !== "none" && color.toLowerCase() !== "reset") return ctx;
        let opt = readTail(rest.slice(1), true);
        let call = 'scene.sys("vnt").transformTint(sprite, ' + JSON.stringify(target) + ', ' + JSON.stringify(color) + ', ' + opt.duration + ', ' + JSON.stringify(opt.ease) + ', ' + (opt.shouldWait ? "true" : "false") + ')';
        ctx.script += emitWait(call, opt.shouldWait);
        return ctx;
    }

    if (op === "flip") {
        let axis = "x";
        let mode = "toggle";
        let tail = [];
        for (let i = 0; i < rest.length; i++) {
            let lower = rest[i].toLowerCase();
            if (lower === "x" || lower === "h" || lower === "horizontal") axis = "x";
            else if (lower === "y" || lower === "v" || lower === "vertical") axis = "y";
            else if (lower === "toggle" || lower === "on" || lower === "off") mode = lower;
            else {
                tail = rest.slice(i);
                break;
            }
        }
        let opt = readTail(tail, true);
        let call = 'scene.sys("vnt").transformFlip(sprite, ' + JSON.stringify(target) + ', ' + JSON.stringify(axis) + ', ' + JSON.stringify(mode) + ', ' + opt.duration + ', ' + JSON.stringify(opt.ease) + ', ' + (opt.shouldWait ? "true" : "false") + ')';
        ctx.script += emitWait(call, opt.shouldWait);
        return ctx;
    }

    if (op === "bright" || op === "brightness") {
        if (rest.length <= 0 || !isNum(rest[0])) return ctx;
        let level = Number(rest[0]);
        let opt = readTail(rest.slice(1), true);
        let call = 'scene.sys("vnt").transformBright(sprite, ' + JSON.stringify(target) + ', ' + level + ', ' + opt.duration + ', ' + JSON.stringify(opt.ease) + ', ' + (opt.shouldWait ? "true" : "false") + ')';
        ctx.script += emitWait(call, opt.shouldWait);
        return ctx;
    }

    if (op === "focus") {
        let dim = 0.55;
        let tailStart = 0;
        if (rest.length > 0 && isNum(rest[0])) {
            dim = Number(rest[0]);
            tailStart = 1;
        }
        let opt = readTail(rest.slice(tailStart), true);
        let call = 'scene.sys("vnt").transformFocus(sprite, ' + JSON.stringify(target) + ', ' + dim + ', ' + opt.duration + ', ' + JSON.stringify(opt.ease) + ', ' + (opt.shouldWait ? "true" : "false") + ')';
        ctx.script += emitWait(call, opt.shouldWait);
        return ctx;
    }

    if (op === "grayscale" || op === "greyscale") {
        let amount = 1;
        let tailStart = 0;
        let first = rest.length > 0 ? rest[0].toLowerCase() : "";
        if (first === "none" || first === "reset" || first === "off") {
            amount = 0;
            tailStart = 1;
        } else if (first === "on") {
            tailStart = 1;
        } else if (first && isNum(first) && Number(first) <= 1) {
            // a number up to 1 is the amount, a larger one is the time
            amount = Number(first);
            tailStart = 1;
        }
        let opt = readTail(rest.slice(tailStart), true);
        let call = 'scene.sys("vnt").transformGray(sprite, ' + JSON.stringify(target) + ', ' + amount + ', ' + opt.duration + ', ' + JSON.stringify(opt.ease) + ', ' + (opt.shouldWait ? "true" : "false") + ')';
        ctx.script += emitWait(call, opt.shouldWait);
        return ctx;
    }

    if (op === "blur") {
        if (rest.length <= 0) return ctx;
        let strength = 0;
        let lower = rest[0].toLowerCase();
        if (lower === "none" || lower === "reset" || lower === "off") strength = 0;
        else if (isNum(rest[0])) strength = Number(rest[0]);
        else return ctx;
        let opt = readTail(rest.slice(1), true);
        let call = 'scene.sys("vnt").transformBlur(sprite, ' + JSON.stringify(target) + ', ' + strength + ', ' + opt.duration + ', ' + JSON.stringify(opt.ease) + ', ' + (opt.shouldWait ? "true" : "false") + ')';
        ctx.script += emitWait(call, opt.shouldWait);
        return ctx;
    }

    return ctx;
}
