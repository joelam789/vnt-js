const fs = require("fs");
const version = "0.0.1";

function parseBackgroundValue(value) {
    let parts = String(value || "").split(/\s+/).filter(function (item) { return item.length > 0; });
    let file = parts.length > 0 ? parts[0] : "";
    let cg = false;
    let scales = [];
    for (let i = 1; i < parts.length; i++) {
        if (parts[i] === "cg") cg = true;
        else scales.push(parts[i]);
    }
    return {
        file: file,
        cg: cg,
        scaleX: scales.length > 0 ? scales[0] : "",
        scaleY: scales.length > 1 ? scales[1] : ""
    };
}

function genJson(ctx, bgName, bgPath, isFirst, scaleX, scaleY) {
    if (ctx.subpath && ctx.setting) {
        let jsonobj = {
            //active: false, // no showing by default
            active: isFirst ? true : false, // just activate the first
            script: false, // image should have no script
            template: "vnt-bg",
            components:
            {
                graphic:
                {
                    image: bgPath
                },
                display: // center it (anchor is 0.5)
                {
                    x: ctx.game.width / 2,
                    y: ctx.game.height / 2,
                    visible: true,
                    alpha: 1.0,
                    scale:
                    {
                        x: scaleX ? parseFloat(scaleX) : 1.0,
                        y: scaleY ? parseFloat(scaleY) : 1.0
                    }
                }
            }
        };
        let jsonstr = JSON.stringify(jsonobj, null, 4);
        let jsonfile = ctx.subpath + "/" + bgName + ".json";
        fs.writeFileSync(jsonfile, jsonstr, 'utf8');
        ctx.json = jsonstr;

        // add it to scene
        if (isFirst) ctx.bg = bgName;
        if (!ctx.setting.sprites) ctx.setting.sprites = [];
        if (ctx.setting.sprites.indexOf(bgName) < 0)
            ctx.setting.sprites.push(bgName);

        // try to preload it btw
        if (!ctx.setting.preload) ctx.setting.preload = {};
        if (!ctx.setting.preload.images) ctx.setting.preload.images = [];
        if (ctx.setting.preload.images.indexOf(bgPath) < 0)
            ctx.setting.preload.images.push(bgPath);
    }
    return ctx;
}

exports.parse = function (lines, ctx) {
    //console.log("background parser", lines);
    let nameMap = null;
    if (ctx.vnts) nameMap = ctx.vnts.readKeyValues(lines, 1);
    if (!nameMap) nameMap = new Map();
    let isFirst = !ctx.backgrounds || ctx.backgrounds.size <= 0;
    if (!ctx.backgrounds) ctx.backgrounds = nameMap;
    else {
        nameMap.forEach((value, key) => {
            ctx.backgrounds.set(key, value);
        });
    }
    if (!ctx.galleryCgs) ctx.galleryCgs = [];
    nameMap.forEach((value, key) => {
        let parsed = parseBackgroundValue(value);
        genJson(ctx, key, parsed.file, isFirst, parsed.scaleX, parsed.scaleY);
        if (parsed.cg && parsed.file && ctx.galleryCgs.indexOf(parsed.file) < 0)
            ctx.galleryCgs.push(parsed.file);
        isFirst = false;
    });

    return ctx;
}
