
const fs = require("fs");
const del = require('del');
const checker = require('./check-scripts.js');

const version = "0.0.1";

function mergeSimpleObject(baseOne, newOne) {
    if (baseOne && newOne) {
        for (let key of Object.keys(newOne)) {
            if (baseOne[key]) {
                if (Array.isArray(baseOne[key]) && Array.isArray(newOne[key])) {
                    baseOne[key] = newOne[key];
                } else if (typeof baseOne[key] == "object" && typeof newOne[key] == "object") {
                    mergeSimpleObject(baseOne[key], newOne[key]);
                } else baseOne[key] = newOne[key];
            } else baseOne[key] = newOne[key];
        }
    }
}

function processCommandLine(line, context) {
    if (context.vnts) {
        return context.vnts.processCommandLine(line, context);
    }
    return context;
}

function processCommandSection(lines, context) {
    if (context.vnts) {
        return context.vnts.processCommandSection(lines, context);
    }
    return context;
}

function processTextSection(lines, context) {
    //console.log("text", lines);
    if (context.vnts) {
        return context.vnts.genDialogScript(lines, context, processCommandLine);
    }
    return context;
}

function processScriptSection(lines, context = null) {
    //console.log(lines);
    if (!context) context = {};
    if (context) { // reset section and command names
        context.section = "";
        context.command = "";
    }
    if (lines && lines.length > 0) {
        let line = lines[0];
        if (line.startsWith('### plot ')) {
            // A plot header is one line; whatever follows it is ordinary content.
            processCommandSection([line], context);
            return processScriptSection(lines.slice(1), context);
        } else if (line.startsWith('##')) {
            return processCommandSection(lines, context);
        } else if (line.startsWith('#')) {
            // Command lines run in order; the first other line starts a new section,
            // so dialog written right under a command is kept.
            let i = 0;
            while (i < lines.length && lines[i].startsWith('#') && !lines[i].startsWith('##')) {
                processCommandLine(lines[i++], context);
            }
            return processScriptSection(lines.slice(i), context);
        } else {
            return processTextSection(lines, context);
        }
    }
    return context;
}

function processScriptLines(lines, context) {
    if (!lines || !context || !context.script) return;
    for (let line of lines) context.script += '\n' + line;
    context.script += '\n';
}

// Splits a script into blocks of lines: "section" (separated by blank lines) and "code"
// (```js). Comments are dropped, and each line keeps its line number for error messages.
function readScript(script) {
    let items = [];
    let section = [];
    let commentMode = false;
    let scriptMode = false;
    let scriptLines = [];

    let lines = script.split('\n');
    for (let i = 0; i < lines.length; i++) {
        let line = lines[i].trim();
        let no = i + 1;

        if (scriptMode) {
            if (line.startsWith('```')) {
                scriptMode = false;
                items.push({ type: "code", lines: scriptLines });
                scriptLines = [];
            } else {
                scriptLines.push({ text: line, no: no });
            }
            continue;
        }

        if (line.startsWith('<!--') && line.endsWith('-->')) continue; // ignore comments
        if (commentMode) {
            if (line.endsWith('-->')) commentMode = false;
            continue;
        }
        if (line.startsWith('<!--')) {
            commentMode = true;
            continue;
        }
        if (line.startsWith('[//]:')) continue; // ignore comments

        if (line.startsWith('```')) {
            scriptMode = true;
            scriptLines = [];
            continue;
        }

        if (line.length <= 0 && section.length > 0) {
            items.push({ type: "section", lines: section });
            section = [];
        } else if (line.length > 0) {
            section.push({ text: line, no: no });
        }
    }

    if (section.length > 0) items.push({ type: "section", lines: section });

    return items;
}

exports.generate = function () {

    let context = {};
    let parsers = new Map();

    // load parsers ...

    let parserFolder = "./psr";
    let allParserFiles = fs.readdirSync( parserFolder );
    let parserScriptFiles = allParserFiles.filter( function( element ) {
        return element.match(/.*\.(js)/ig);
    });
    for (let item of parserScriptFiles) {
        parsers.set(item.substring(0, item.length - 3), require(parserFolder + "/" + item));
    }

    context.parsers = parsers;
    context.parsers.forEach((value, key) => {
        if (key == "vnts") context.vnts = value;
    });
    console.info("parsers loaded: ", Array.from(parsers.keys()));

    // remove all files and folders under ./src/  ... (should do it in gulpfile.js)
    // copy folders and files from ./tpl/ to ./src/  ... (should do it in gulpfile.js)

    // ...

    // set file paths ...

    let scriptFolder = "./txt";
    let configFileName = "config.json";
    let defaultGameName = "game";

    let srcFolder = "./src";
    let srcGameFolder = srcFolder + "/games";
    let srcSceneFolder = srcFolder + "/scenes";

    let configFilePath = scriptFolder + "/" + configFileName;

    // read ./txt/config.json
    // update ./src/games/game.json (create it if not exist)

    // read game setting from config.json
    if (!fs.existsSync(configFilePath)) {
        throw "config file does not exist: " + configFilePath;
    }
    let config = JSON.parse(fs.readFileSync(configFilePath, 'utf8'));
    if (!config || !config.game || !config.scene) {
        throw "invalid config file: " + configFilePath;
    }
    // The page always loads json/games/game.json and games/game.js.
    // config.game.name stays inside that file; it does not choose the file name.
    let gameSettingFile = srcGameFolder + "/" + defaultGameName + ".json";

    // update basic game setting
    let gameSetting = JSON.parse(JSON.stringify(config.game));
    if (fs.existsSync(gameSettingFile)) {
        let oldGameSetting = JSON.parse(fs.readFileSync(gameSettingFile, 'utf8'));
        mergeSimpleObject(oldGameSetting, gameSetting);
        gameSetting = oldGameSetting;
    }

    // get scene setting from config
    let sceneSetting = JSON.parse(JSON.stringify(config.scene));

    // get all .md files under ./txt/
    let allDataFiles = fs.readdirSync( scriptFolder );
    let scriptFiles = allDataFiles.filter(function( element ) {
        return element.match(/.*\.(md)/ig);
    });
    let scriptNames = [];
    for (let item of scriptFiles) scriptNames.push(item.substring(0, item.length - 3));
    let sceneFolders = fs.readdirSync( srcSceneFolder );

    // update scene list in game setting
    if (gameSetting.scenes) {
        for (let i = gameSetting.scenes.length - 1; i >= 0; i--) {
            if (scriptNames.indexOf(gameSetting.scenes[i]) < 0
                && sceneFolders.indexOf(gameSetting.scenes[i]) < 0)
                gameSetting.scenes.splice(i, 1);
        }
    }
    if (sceneSetting.ready && scriptNames.length > 0) {
        if (!gameSetting.scenes) gameSetting.scenes = [];
        for (let item of scriptNames) {
            if (gameSetting.scenes.indexOf(item) < 0)
                gameSetting.scenes.push(item);
        }
    }

    context.game = gameSetting;
    context.game.width = gameSetting.components.display.width;
    context.game.height = gameSetting.components.display.height;
    context.galleryCgs = [];

    let checkedFiles = [];

    // read and process every .md file like this (loop) -
    for (let scriptFile of scriptFiles) {
    // (loop start)
    
        // reset current state
        context.bg = "";
        context.bgm = "";
        context.json = "";
        context.plot = "";
        context.script = "";

        context.backgrounds = null;
        context.characters = null;
        context.images = null;
        context.macros = null;
        context.movies = null;
        context.musics = null;
        context.sounds = null;
        context.variables = null;
        context.voices = null;

        // get current scene name
        let scriptName = scriptFile.substring(0, scriptFile.length - 3);
        
        // create following folders and files if not exist
        // ./src/scenes/scene1/
        // ./src/scenes/scene1/sprites/
        // ./src/scenes/scene1/scene1.json
        let outputMainFolder = srcSceneFolder + "/" + scriptName;
        let outputSubFolder = outputMainFolder + "/sprites";
        if (!fs.existsSync(outputMainFolder)) fs.mkdirSync(outputMainFolder);
        if (!fs.existsSync(outputSubFolder)) fs.mkdirSync(outputSubFolder);

        let mainSetting = JSON.parse(JSON.stringify(sceneSetting));
        context.setting = mainSetting;
        context.mainpath = outputMainFolder;
        context.subpath = outputSubFolder;
        
        // read ./txt/scene1.md
        let script = fs.readFileSync(scriptFolder + "/" + scriptFile, 'utf8');
        let items = readScript(script);
        checkedFiles.push({ name: scriptName, path: "txt/" + scriptFile, items: items });

        // update scene content with ./txt/scene1.md

        for (let item of items) {
            let lines = item.lines.map((line) => line.text);
            if (item.type === "code") processScriptLines(lines, context);
            else processScriptSection(lines, context);
        }

        if (context.bg) {
            if (context.setting.components.vnt) {
                context.setting.components.vnt.bg = context.bg;
            }
        }

        if (context.plot && context.vnts) {
            context.vnts.finishScript(context);
        }

        // output scene setting
        let mainSettingFile = outputMainFolder + "/" + scriptName + ".json";
        fs.writeFileSync(mainSettingFile, JSON.stringify(context.setting, null, 4), 'utf8');

    // (loop end)
    }

    // CG files marked with "cg" in any scene, in the order the scripts were read.
    if (!context.game.components) context.game.components = {};
    if (!context.game.components.vnt) context.game.components.vnt = {};
    context.game.components.vnt.gallery = context.galleryCgs ? context.galleryCgs.slice() : [];

    // output game setting
    fs.writeFileSync(gameSettingFile, JSON.stringify(context.game, null, 4), 'utf8');

    copyLanguagePacks();

    reportUndefinedNames(checkedFiles, parsers, config, scriptNames);
}

// Language packs live in ./txt/i18n/<lang>.json and are copied to ./src/i18n/.
function copyLanguagePacks() {
    let from = "./txt/i18n";
    let to = "./src/i18n";
    if (!fs.existsSync(to)) fs.mkdirSync(to);
    let keep = {};
    if (fs.existsSync(from)) {
        for (let name of fs.readdirSync(from)) {
            if (!name.match(/^[A-Za-z][A-Za-z0-9_-]*\.json$/)) continue;
            fs.copyFileSync(from + "/" + name, to + "/" + name);
            keep[name] = true;
        }
    }
    for (let name of fs.readdirSync(to)) {
        if (name.endsWith(".json") && !keep[name]) fs.unlinkSync(to + "/" + name);
    }
}

// Runs after everything is written, so ./src/ stays complete even when this fails.
function reportUndefinedNames(files, parsers, config, scriptNames) {
    // scenes come from ./txt/*.md, or are written by hand in ./tpl/scenes/
    let sceneNames = new Set(scriptNames);
    if (fs.existsSync("./tpl/scenes")) for (let name of fs.readdirSync("./tpl/scenes")) sceneNames.add(name);

    let variables = [];
    if (config.game && config.game.components) {
        if (config.game.components.vars) variables.push(...Object.keys(config.game.components.vars));
        if (config.game.components.globals) variables.push(...Object.keys(config.game.components.globals));
    }

    let errors = checker.check(files, {
        parsers: parsers,
        readValue: parsers.get("vnts").readValue,
        sceneNames: sceneNames,
        variables: variables
    });
    if (errors.length <= 0) return;

    for (let error of errors) console.error(error.file + ":" + error.line + ": " + error.message);
    let failure = new Error(errors.length + " script error(s) in ./txt/, listed above");
    failure.showStack = false;
    throw failure;
}
