const fs = require("fs");

const version = "0.0.1";

function getNameFromUrl(url) {
    let name = "";
    //let path = url.replace(/\\/g, "/");
    let startPos = url.lastIndexOf("/"), endPos = url.lastIndexOf(".");
    if (endPos > startPos && endPos > 0) {
        if (startPos < 0) startPos = -1;
        name = url.substring(startPos+1, endPos);
    } else if (startPos >= 0) {
        startPos = url.lastIndexOf("=");
        if (startPos > 0) name = url.substring(startPos+1).trim();
    }
    return name;
}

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

// Every language can name a different file. Preload them all so a later
// language change can play the matching recording.
function voiceFilesForTag(tag) {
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

function addPreload(ctx, file) {
    if (!file) return;
    if (ctx.setting.preload.sounds.indexOf(file) < 0)
        ctx.setting.preload.sounds.push(file);
}

exports.parse = function (lines, ctx) {
    //console.log("voice parser", lines);
    let nameMap = null;
    if (ctx.vnts) nameMap = ctx.vnts.readKeyValues(lines, 1);
    if (!nameMap) nameMap = new Map();
    let isFirst = !ctx.voices || ctx.voices.size <= 0;
    if (!ctx.voices) ctx.voices = new Map();
    nameMap.forEach((value, key) => {
        // A language tag stays as written. play-voice resolves it when the line plays.
        ctx.voices.set(key, isLangTag(value) ? String(value).trim() : getNameFromUrl(value));
    });
    //console.log(ctx.voices);
    if (!ctx.setting.preload) ctx.setting.preload = {};
    if (!ctx.setting.preload.sounds) ctx.setting.preload.sounds = [];
    nameMap.forEach((value, key) => {
        if (isFirst) ctx.bgm = key;
        if (isLangTag(value)) {
            let files = voiceFilesForTag(value);
            for (let i = 0; i < files.length; i++) addPreload(ctx, files[i]);
        } else addPreload(ctx, value);
        isFirst = false;
    });

    return ctx;
}
