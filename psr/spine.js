const fs = require("fs");
const version = "0.0.1";

function parsePair(text, fallbackX, fallbackY) {
    let parts = text ? text.split(" ").filter(function (item) { return item.length > 0; }) : [];
    let x = parts.length > 0 && !isNaN(Number(parts[0])) ? Number(parts[0]) : fallbackX;
    let y = parts.length > 1 && !isNaN(Number(parts[1])) ? Number(parts[1]) : fallbackY;
    return { x: x, y: y };
}

exports.parse = function (lines, ctx) {
    if (!lines || lines.length <= 0 || !ctx.subpath || !ctx.setting) return ctx;

    let parts = lines[0].split(" ").filter(function (item) { return item.length > 0; });
    let sprName = parts.length > 2 ? parts[2].trim() : "";
    if (!sprName) return ctx;

    let values = ctx.vnts ? ctx.vnts.readKeyValues(lines, 1) : null;
    if (!values) return ctx;

    let png = values.get("png") || "";
    let json = values.get("json") || "";
    let atlas = values.get("atlas") || "";
    let animation = values.get("animation") || "";
    if (!png || !json || !atlas) return ctx;

    let pos = parsePair(values.get("pos"), 0, 0);
    let scale = parsePair(values.get("scale"), 1, 1);

    let jsonobj = {
        active: false,
        script: false,
        template: "vnt-spine",
        components: {
            spine: {
                png: png,
                json: json,
                atlas: atlas,
                animation: animation
            },
            display: {
                x: pos.x,
                y: pos.y,
                scale: {
                    x: scale.x,
                    y: scale.y
                }
            }
        }
    };

    let jsonstr = JSON.stringify(jsonobj, null, 4);
    fs.writeFileSync(ctx.subpath + "/" + sprName + ".json", jsonstr, "utf8");
    ctx.json = jsonstr;
    if (!ctx.setting.sprites) ctx.setting.sprites = [];
    if (ctx.setting.sprites.indexOf(sprName) < 0)
        ctx.setting.sprites.push(sprName);

    return ctx;
}
