
// Writes app-pack.json (read by the "pack" task) from the files found in the build output,
// and tells the built game to load those packs.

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

const DEFAULTS = { inputDir: "dist", outputDir: "dist", encryption: false, cleanup: true };

// all files under root, as "img/a.png"
function listFiles(root, folder = "") {
    let files = [];
    for (let entry of fs.readdirSync(path.join(root, folder), { withFileTypes: true })) {
        let name = folder ? folder + "/" + entry.name : entry.name;
        if (entry.isDirectory()) files.push(...listFiles(root, name));
        else files.push(name);
    }
    return files.sort();
}

function collectPacks(files) {
    let packs = {};
    for (let packName of Object.keys(PACKS)) packs[packName] = [];

    for (let file of files) {
        if (file.startsWith(GAME_SETTINGS)) continue;
        let ext = path.extname(file).toLowerCase();
        let packName = Object.keys(PACKS).find((key) => PACKS[key].indexOf(ext) >= 0);
        if (!packName) continue;
        // oge2d takes everything after the first "." as the file type
        if (file.indexOf('.') !== file.length - ext.length) {
            console.warn("Not packed, only one \".\" is allowed in the path: " + file);
            continue;
        }
        packs[packName].push(file);
    }
    return packs;
}

function addPacksToGames(inputDir, packNames) {
    let folder = path.join(inputDir, GAME_SETTINGS);
    for (let name of fs.readdirSync(folder)) {
        if (!name.endsWith(".json")) continue;
        let file = path.join(folder, name);
        let game = JSON.parse(fs.readFileSync(file, 'utf8'));
        game.packs = packNames;
        fs.writeFileSync(file, JSON.stringify(game, null, 4), 'utf8');
    }
}

exports.generate = function (configFile = "./app-pack.json") {
    // keep the options which were set by hand in the existing app-pack.json
    let old = fs.existsSync(configFile) ? JSON.parse(fs.readFileSync(configFile, 'utf8')) : {};
    let config = {};
    for (let key of Object.keys(DEFAULTS)) config[key] = key in old ? old[key] : DEFAULTS[key];

    config.packs = collectPacks(listFiles(config.inputDir));

    fs.writeFileSync(configFile, JSON.stringify(config, null, 4) + "\n", 'utf8');

    let suffix = config.encryption === true ? ".pack.data" : ".pack";
    addPacksToGames(config.inputDir, Object.keys(config.packs).map((name) => name + suffix));

    for (let name of Object.keys(config.packs)) console.log(name + ": " + config.packs[name].length + " file(s)");
};
