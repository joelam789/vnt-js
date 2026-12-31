const fs = require("fs");

function isLangTag(value) {
    return /<t>\s*[^<]+?\s*<\/t>/.test(String(value || ""));
}

function langKey(value) {
    let match = /<t>\s*([^<]+?)\s*<\/t>/.exec(String(value || ""));
    return match ? match[1].trim() : "";
}

function flattenPack(obj, prefix, dict) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return dict;
    let keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
        let key = keys[i];
        let path = prefix ? prefix + "." + key : key;
        let value = obj[key];
        if (typeof value === "string") dict[path] = value;
        else flattenPack(value, path, dict);
    }
    return dict;
}

let packCache = null;

function readLanguagePacks() {
    if (packCache) return packCache;
    let language = "en";
    let languages = [];
    try {
        let config = JSON.parse(fs.readFileSync("./txt/config.json", "utf8"));
        let vnt = config && config.game && config.game.components ? config.game.components.vnt : null;
        if (vnt && typeof vnt.language === "string" && vnt.language.trim()) language = vnt.language.trim();
        if (vnt && Array.isArray(vnt.languages)) {
            for (let i = 0; i < vnt.languages.length; i++) {
                let name = String(vnt.languages[i] || "").trim();
                if (name && languages.indexOf(name) < 0) languages.push(name);
            }
        }
    } catch (e) { /* keep the built-in default */ }
    if (languages.indexOf(language) < 0) languages.unshift(language);
    let dicts = {};
    for (let i = 0; i < languages.length; i++) {
        let name = languages[i];
        dicts[name] = {};
        try {
            let pack = JSON.parse(fs.readFileSync("./txt/i18n/" + name + ".json", "utf8"));
            flattenPack(pack, "", dicts[name]);
        } catch (e) { /* check-scripts reports a missing or unreadable pack */ }
    }
    packCache = { language: language, languages: languages, dicts: dicts };
    return packCache;
}

// Every language can name a different file. The sprite is created with the
// default-language file, then rebound when the current language is known.
function filesForTag(tag) {
    let key = langKey(tag);
    if (!key) return [];
    let packs = readLanguagePacks();
    let files = [];
    let fallback = packs.dicts[packs.language] ? packs.dicts[packs.language][key] : "";
    for (let i = 0; i < packs.languages.length; i++) {
        let dict = packs.dicts[packs.languages[i]] || {};
        let file = typeof dict[key] === "string" && dict[key] ? dict[key] : fallback;
        if (file && files.indexOf(file) < 0) files.push(file);
    }
    return files;
}

function defaultFileForTag(tag) {
    let key = langKey(tag);
    if (!key) return "";
    let packs = readLanguagePacks();
    let dict = packs.dicts[packs.language] || {};
    if (typeof dict[key] === "string" && dict[key]) return dict[key];
    let files = filesForTag(tag);
    return files.length > 0 ? files[0] : "";
}

function addPreloadImage(ctx, file) {
    if (!file || !ctx || !ctx.setting) return;
    if (!ctx.setting.preload) ctx.setting.preload = {};
    if (!ctx.setting.preload.images) ctx.setting.preload.images = [];
    if (ctx.setting.preload.images.indexOf(file) < 0)
        ctx.setting.preload.images.push(file);
}

exports.isLangTag = isLangTag;
exports.langKey = langKey;
exports.filesForTag = filesForTag;
exports.defaultFileForTag = defaultFileForTag;
exports.addPreloadImage = addPreloadImage;
