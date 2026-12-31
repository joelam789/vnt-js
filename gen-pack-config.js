// Writes app-pack.json (read by the "pack" task) from the files found in the build output,
// and tells the built game which packs to preload at startup.

const fs = require("fs");
const path = require("path");

// Only formats which oge2d can read back from a pack (see Loader.loadPackContent).
const PACKS = {
    "pack1": [".png", ".jpg", ".jpeg", ".bmp", ".gif"],                 // images
    "pack2": [".mp4", ".mp3", ".m4a", ".wav", ".ogg", ".aac"],          // movies and audio
    "pack3": [".json", ".atlas"]                                        // data
};

// The game reads its own setting before it knows about any pack, so that stays a file.
const GAME_SETTINGS = "json/games/";
const GAME_CONFIG = "./txt/config.json";

const DEFAULTS = { inputDir: "dist", outputDir: "dist", encryption: false, cleanup: true };

// all files under root, as "img/a.png"
function listFiles(root, folder = "") {
    let files = [];
    let dir = path.join(root, folder);
    if (!fs.existsSync(dir)) return files;
    for (let entry of fs.readdirSync(dir, { withFileTypes: true })) {
        let name = folder ? folder + "/" + entry.name : entry.name;
        if (entry.isDirectory()) files.push(...listFiles(root, name));
        else files.push(name);
    }
    return files.sort();
}

function readGameConfig() {
    if (!fs.existsSync(GAME_CONFIG)) return {};
    let config = JSON.parse(fs.readFileSync(GAME_CONFIG, "utf8"));
    return config && config.game ? config.game : {};
}

function firstToken(value) {
    let parts = String(value || "").trim().split(/\s+/).filter((item) => item.length > 0);
    return parts.length > 0 ? parts[0] : "";
}

function withExt(file, ext) {
    if (!file) return "";
    if (file.indexOf(".") >= 0) return file;
    return file + ext;
}

function imagePackPath(file) {
    let name = withExt(firstToken(file).replace(/\\/g, "/"), ".png");
    if (!name || name.startsWith("http://") || name.startsWith("https://")) return "";
    return name.startsWith("img/") ? name : "img/" + name;
}

function audioPackPath(file, folder) {
    let name = withExt(firstToken(file).replace(/\\/g, "/"), ".mp3");
    if (!name || name.startsWith("http://") || name.startsWith("https://")) return "";
    return name.indexOf("/") >= 0 ? name : folder + name;
}

function moviePackPath(file) {
    let name = withExt(firstToken(file).replace(/\\/g, "/"), ".mp4");
    if (!name || name.startsWith("http://") || name.startsWith("https://")) return "";
    // Runtime asks for video/movies/../../movie/<file>, which resolves to movie/<file>.
    if (name.indexOf("/") < 0) return "movie/" + name;
    let parts = [];
    for (let part of name.split("/")) {
        if (part === "." || part === "") continue;
        if (part === ".." && parts.length > 0) parts.pop();
        else parts.push(part);
    }
    return parts.join("/");
}

function plainPackPath(file) {
    let name = firstToken(file).replace(/\\/g, "/");
    if (!name || name.startsWith("http://") || name.startsWith("https://")) return "";
    return name;
}

function canPack(file) {
    let ext = path.extname(file).toLowerCase();
    if (!ext) return false;
    // oge2d takes everything after the first "." as the file type
    if (file.indexOf(".") !== file.length - ext.length) {
        console.warn("Not packed, only one \".\" is allowed in the path: " + file);
        return false;
    }
    return true;
}

// Resources declared in the first scene script, plus the json generated from that script.
function collectFirstSceneFiles(inputDir) {
    let game = readGameConfig();
    let sceneName = game.first ? String(game.first) : "";
    let files = [];
    if (!sceneName) {
        console.warn("pack0 is empty: txt/config.json has no game.first");
        return files;
    }

    let mdFile = path.join("txt", sceneName + ".md");
    if (!fs.existsSync(mdFile)) {
        console.warn("pack0 is empty: missing " + mdFile);
        return files;
    }

    let add = (file) => {
        if (!file || files.indexOf(file) >= 0) return;
        if (!canPack(file)) return;
        if (!fs.existsSync(path.join(inputDir, file))) {
            console.warn("pack0 skipped missing file: " + file);
            return;
        }
        files.push(file);
    };
    let addLocalized = (value, toPath) => {
        let text = String(value || "").trim();
        if (text.indexOf("<t>") < 0) {
            add(toPath(text));
            return;
        }
        let i18nFile = require("./i18n-file");
        let localized = i18nFile.filesForTag(text);
        for (let i = 0; i < localized.length; i++) add(toPath(localized[i]));
    };

    let section = "";
    let text = fs.readFileSync(mdFile, "utf8").replace(/<!--[\s\S]*?-->/g, "");
    for (let raw of text.split(/\r?\n/)) {
        let line = raw.trim();
        if (!line) continue;
        if (line.startsWith("##") && !line.startsWith("###")) {
            section = line.substring(2).trim().split(/\s+/)[0] || "";
            continue;
        }
        if (line.startsWith("#")) {
            section = "";
            continue;
        }
        let eq = line.indexOf("=");
        if (eq <= 0 || !section) continue;
        let key = line.substring(0, eq).trim();
        let value = line.substring(eq + 1).trim();
        if (!value) continue;

        if (section === "background") add(imagePackPath(value));
        else if (section === "image") addLocalized(value, imagePackPath);
        else if (section === "image-button" && key === "img") addLocalized(value, imagePackPath);
        else if (section === "music") add(audioPackPath(value, "audio/musics/"));
        else if (section === "sound") add(audioPackPath(value, "audio/sounds/"));
        else if (section === "voice") addLocalized(value, function (file) { return audioPackPath(file, "audio/sounds/"); });
        else if (section === "movie") add(moviePackPath(value));
        else if (section === "spine" && (key === "png" || key === "json" || key === "atlas")) add(plainPackPath(value));
    }

    let sceneFolder = "json/scenes/" + sceneName;
    for (let file of listFiles(inputDir, sceneFolder)) {
        if (file.endsWith(".json")) add(file);
    }

    return files.sort();
}

// Files the engine reads at startup, before pack1-pack3 are loaded.
// Boot scenes come from config.game.scenes. preload1 also pulls in the
// vnt-preload sprites, which live under json/scenes/vnt-preload/.
const BOOT_TEMPLATES = ["vnt-bg", "vnt-img", "vnt-plot", "vnt-bar", "vnt-label"];

function collectBootFiles(inputDir) {
    let game = readGameConfig();
    let files = [];
    let add = (file) => {
        if (!file || files.indexOf(file) >= 0) return;
        if (!canPack(file)) return;
        if (!fs.existsSync(path.join(inputDir, file))) {
            console.warn("pack0 skipped missing file: " + file);
            return;
        }
        files.push(file);
    };

    let sceneNames = [];
    if (game.scenes && game.scenes.length > 0) sceneNames.push(...game.scenes);
    if (sceneNames.indexOf("vnt-preload") < 0) sceneNames.push("vnt-preload");

    let templates = BOOT_TEMPLATES.slice();
    for (let sceneName of sceneNames) {
        let sceneFolder = "json/scenes/" + sceneName;
        for (let file of listFiles(inputDir, sceneFolder)) {
            if (!file.endsWith(".json")) continue;
            add(file);
            if (file.indexOf("/sprites/") < 0) continue;
            try {
                let sprite = JSON.parse(fs.readFileSync(path.join(inputDir, file), "utf8"));
                if (sprite && sprite.template && templates.indexOf(sprite.template) < 0)
                    templates.push(sprite.template);
            } catch (e) {
                console.warn("pack0 could not read sprite json: " + file);
            }
        }
    }

    for (let i = 0; i < templates.length; i++) {
        let templateFile = "json/sprites/" + templates[i] + ".json";
        add(templateFile);
        let abs = path.join(inputDir, templateFile);
        if (!fs.existsSync(abs)) continue;
        try {
            let template = JSON.parse(fs.readFileSync(abs, "utf8"));
            if (template && template.template && templates.indexOf(template.template) < 0)
                templates.push(template.template);
        } catch (e) {
            console.warn("pack0 could not read template json: " + templateFile);
        }
    }

    return files.sort();
}

function mergeFiles(base, extra) {
    let files = base.slice();
    for (let file of extra) {
        if (files.indexOf(file) < 0) files.push(file);
    }
    return files.sort();
}

function collectPacks(files, reserved) {
    let packs = { "pack0": reserved.slice() };
    for (let packName of Object.keys(PACKS)) packs[packName] = [];
    let taken = {};
    for (let file of reserved) taken[file] = true;

    for (let file of files) {
        if (file.startsWith(GAME_SETTINGS)) continue;
        if (taken[file]) continue;
        let ext = path.extname(file).toLowerCase();
        let packName = Object.keys(PACKS).find((key) => PACKS[key].indexOf(ext) >= 0);
        if (!packName) continue;
        if (!canPack(file)) continue;
        packs[packName].push(file);
    }
    return packs;
}

function packSuffix(config) {
    return config.encryption === true ? ".pack.data" : ".pack";
}

function bootPackNames(config) {
    let game = readGameConfig();
    let suffix = packSuffix(config);
    let names = [];
    if (game.packs && game.packs.length > 0) {
        for (let pack of game.packs) {
            let base = String(pack).replace(/\.pack\.data$/, "").replace(/\.pack$/, "");
            if (base) names.push(base + suffix);
        }
    }
    return names;
}

function addPacksToGames(inputDir, packNames) {
    let folder = path.join(inputDir, GAME_SETTINGS);
    if (!fs.existsSync(folder)) return;
    for (let name of fs.readdirSync(folder)) {
        if (!name.endsWith(".json")) continue;
        let file = path.join(folder, name);
        let game = JSON.parse(fs.readFileSync(file, "utf8"));
        game.packs = packNames;
        fs.writeFileSync(file, JSON.stringify(game, null, 4), "utf8");
    }
}

exports.generate = function (configFile = "./app-pack.json") {
    // keep the options which were set by hand in the existing app-pack.json
    let old = fs.existsSync(configFile) ? JSON.parse(fs.readFileSync(configFile, "utf8")) : {};
    let config = {};
    for (let key of Object.keys(DEFAULTS)) config[key] = key in old ? old[key] : DEFAULTS[key];

    let reserved = mergeFiles(collectFirstSceneFiles(config.inputDir), collectBootFiles(config.inputDir));
    config.packs = collectPacks(listFiles(config.inputDir), reserved);

    fs.writeFileSync(configFile, JSON.stringify(config, null, 4) + "\n", "utf8");

    let bootPacks = bootPackNames(config);
    if (bootPacks.length <= 0) bootPacks = Object.keys(config.packs).map((name) => name + packSuffix(config));
    addPacksToGames(config.inputDir, bootPacks);

    for (let name of Object.keys(config.packs)) console.log(name + ": " + config.packs[name].length + " file(s)");
};
