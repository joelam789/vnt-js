
const fs = require("fs");
const i18nFile = require("../i18n-file");
const version = "0.0.1";

function splitImageValue(value) {
    let text = String(value || "").trim();
    let tag = /^<t>\s*[^<]+?\s*<\/t>/.exec(text);
    if (tag) {
        return {
            file: tag[0],
            rest: text.substring(tag[0].length).trim().split(/\s+/).filter(function (item) { return item.length > 0; })
        };
    }
    let parts = text.split(/\s+/).filter(function (item) { return item.length > 0; });
    return { file: parts.length > 0 ? parts[0] : "", rest: parts.slice(1) };
}

function genJson(ctx, imgName, imgPath, scaleX, scaleY, speakerKey, imageTag) {
    if (ctx.subpath && ctx.setting) {
        let jsonobj = {
            active: false, // no showing by default
            script: false, // image should have no script
            template: "vnt-img",
            components:
            {
                graphic:
                {
                    image: imgPath
                },
                display: // center it (anchor is 0.5)
                {
                    x: ctx.game.width / 2,
                    y: ctx.game.height / 2,
                    scale:
                    {
                        x: scaleX ? parseFloat(scaleX) : 1.0,
                        y: scaleY ? parseFloat(scaleY) : 1.0
                    }
                }
            }
        };
        if (speakerKey || imageTag) {
            jsonobj.components.vnt = {};
            if (speakerKey) {
                let speakerName = ctx.characters && ctx.characters.has(speakerKey) ? ctx.characters.get(speakerKey) : speakerKey;
                jsonobj.components.vnt.speaker = speakerKey;
                jsonobj.components.vnt.speakerName = speakerName;
            }
            // The tag stays on the sprite so a language change can bind another texture.
            if (imageTag) jsonobj.components.vnt.image = imageTag;
        }
        let jsonstr = JSON.stringify(jsonobj, null, 4);
        let jsonfile = ctx.subpath + "/" + imgName + ".json";
        fs.writeFileSync(jsonfile, jsonstr, 'utf8');
        ctx.json = jsonstr;
        if (!ctx.setting.sprites) ctx.setting.sprites = [];
        if (ctx.setting.sprites.indexOf(imgName) < 0)
            ctx.setting.sprites.push(imgName);
    }
    return ctx;
}

exports.parse = function (lines, ctx) {
    //console.log("image parser", lines);
    let nameMap = null;
    if (ctx.vnts) nameMap = ctx.vnts.readKeyValues(lines, 1);
    if (!nameMap) nameMap = new Map();
    if (!ctx.images) ctx.images = nameMap;
    else {
        nameMap.forEach((value, key) => {
            ctx.images.set(key, value);
        });
    }
    nameMap.forEach((value, key) => {
        let parsed = splitImageValue(value);
        let file = parsed.file;
        let imageTag = "";
        if (i18nFile.isLangTag(file)) {
            imageTag = file;
            let files = i18nFile.filesForTag(file);
            for (let i = 0; i < files.length; i++) i18nFile.addPreloadImage(ctx, files[i]);
            file = i18nFile.defaultFileForTag(file);
        }
        genJson(ctx, key, file, parsed.rest[0], parsed.rest[1], parsed.rest[2] || "", imageTag);
    });

    return ctx;
}
