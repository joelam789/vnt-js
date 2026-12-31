
const fs = require("fs");
const del = require('del');
const beautify = require('js-beautify');
const i18nFile = require("../i18n-file");

const version = "0.0.1";

function genJson(ctx, spr, img, pos, scale, click = "", imageTag = "") {
    if (spr && img && ctx.subpath && ctx.setting) {
        let jsonobj = {
            active: false, // hide by default
            script: click ? true : false,
            template: "vnt-img",
            components:
            {
                graphic:
                {
                    image: img
                },
                display:
                {
                    x: pos.x,
                    y: pos.y,
                    scale:
                    {
                        x: scale.x,
                        y: scale.y
                    }

                },
                vnt:
                {
                    imageButton: true
                }
            }
        };
        // The tag stays on the sprite so a language change can bind another texture.
        if (imageTag) jsonobj.components.vnt.image = imageTag;
        if (click) {
            jsonobj.components.mouse = {
                enabled: true,
                shareable: false,
                actions: ["pointerup"]
            };
            jsonobj.components.event = {
                onPointerup: "onPointerup"
            };
        }
        let jsonstr = JSON.stringify(jsonobj, null, 4);
        let jsonfile = ctx.subpath + "/" + spr + ".json";
        fs.writeFileSync(jsonfile, jsonstr, 'utf8');
        if (!ctx.setting.sprites) ctx.setting.sprites = [];
        if (ctx.setting.sprites.indexOf(spr) < 0) ctx.setting.sprites.push(spr);
    }
    return ctx;
}

function genScript(ctx, spr, click) {
    if (ctx.subpath && spr && click) {
        let code = `export class ImageButtonScript {
                        onPointerup(sprite) {`;
        code += 'sprite.scene.timeout(50, () => sprite.scene.spr("' + click + '").active = true);';
        code += "}"; // end of function
        code += "}"; // end of class
        let jscode = beautify.js(code, { 
                                    indent_size: 4, 
                                    space_in_empty_paren: true,
                                    keep_array_indentation: true
                                });
        let jsfile = ctx.subpath + "/" + spr + ".ts";
        fs.writeFileSync(jsfile, jscode, 'utf8');
    } else if (ctx.subpath && spr) {
        let jsfile = ctx.subpath + "/" + spr + ".ts";
        if (fs.existsSync(jsfile)) fs.unlinkSync(jsfile);
    }
    return ctx;
}

exports.parse = function (content, ctx) {

    let firstLine = Array.isArray(content) ? content[0] : content;
    let parts = firstLine.split(' ');
    let spr = parts.length > 2 ? parts[2].trim() : "";
    if (!spr) return ctx;

    let values = null;
    if (ctx.vnts && Array.isArray(content)) values = ctx.vnts.readKeyValues(content, 1);
    if (!values || values.size <= 0) return ctx;

    let img = "", click = "";
    let pos = { x: 0, y: 0 };
    let scale = { x: 1.0, y: 1.0 };

    if (values.has("img")) {
        img = values.get("img").trim();
    }
    let imageTag = "";
    if (i18nFile.isLangTag(img)) {
        imageTag = img;
        let files = i18nFile.filesForTag(img);
        for (let i = 0; i < files.length; i++) i18nFile.addPreloadImage(ctx, files[i]);
        img = i18nFile.defaultFileForTag(img);
    }

    if (values.has("pos")) {
        let nums = values.get("pos").split(' ');
        if (nums.length > 0) pos.x = parseFloat(nums[0]);
        if (nums.length > 1) pos.y = parseFloat(nums[1]);
    }

    if (values.has("scale")) {
        let nums = values.get("scale").split(' ');
        if (nums.length > 0) scale.x = parseFloat(nums[0]);
        if (nums.length > 1) scale.y = parseFloat(nums[1]);
    }

    if (values.has("click")) {
        click = values.get("click").trim();
    }

    ctx = genJson(ctx, spr, img, pos, scale, click, imageTag);
    ctx = genScript(ctx, spr, click);

    return ctx;
}
