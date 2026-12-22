const version = "0.0.1";

function isNum(s) {
    return s !== "" && !isNaN(Number(s)) && !/^0x/i.test(s);
}

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(" ").filter(function (item) { return item.length > 0; });
    if (!ctx.script) return ctx;

    let kind = parts.length > 2 ? parts[2].trim().toLowerCase() : "";
    if (!kind) return ctx;

    if (kind === "off" || kind === "none" || kind === "stop") {
        ctx.script += 'scene.sys("vnt").setWeather("off");';
        return ctx;
    }
    if (kind !== "snow" && kind !== "rain") return ctx;

    let nums = [];
    for (let i = 3; i < parts.length; i++) {
        let token = parts[i].trim();
        if (isNum(token)) nums.push(Number(token));
    }

    let args = [JSON.stringify(kind)];
    args.push(nums.length > 0 ? String(nums[0]) : "null");
    args.push(nums.length > 1 ? String(nums[1]) : "null");
    args.push(nums.length > 2 ? String(nums[2]) : "null");
    ctx.script += 'scene.sys("vnt").setWeather(' + args.join(", ") + ");";
    return ctx;
}
