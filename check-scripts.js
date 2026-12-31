
const fs = require("fs");

// Finds names that the scripts in ./txt/ use but never define (jump targets, choice
// branches, aliases, call targets, variables ...), and reports them with file and line.
// Also reports declared image, music, sound, voice and movie files that are not in ./res/.
//
// It gets the same numbered lines the generator works on, and tokenizes each command the
// way its parser in ./psr/ does, so that what passes here is what the generator finds.

// kinds of names, and how to call them in a message
const LABELS = {
    "plot": "plot",
    "background": "background",
    "image": "image",
    "image-button": "image button",
    "button": "button",
    "spine": "spine",
    "character": "character",
    "style": "style",
    "music": "music",
    "sound": "sound",
    "voice": "voice",
    "movie": "movie",
    "macro": "macro"
};

const ALIAS_SECTIONS = ["background", "image", "character", "style", "music", "sound", "voice", "movie", "macro"];

const PICTURES = ["image", "image-button"];
const SPRITES = ["background", "image", "image-button"];
const TRANSFORMABLE = SPRITES.concat("spine");
const FOCUSABLE = PICTURES.concat("spine");

function split(line) {
    return line.split(' ').filter(function (item) { return item.length > 0; });
}

// Calls handlers for each header block, command line and dialog block of a section,
// splitting it the same way processScriptSection() in gengame.js does.
function walkSection(section, handlers) {
    let i = 0;
    while (i < section.length) {
        let text = section[i].text;
        if (text.startsWith('### plot ')) {
            handlers.header([section[i++]]);
        } else if (text.startsWith('##')) {
            handlers.header(section.slice(i));
            return;
        } else if (text.startsWith('#')) {
            while (i < section.length && section[i].text.startsWith('#') && !section[i].text.startsWith('##')) {
                handlers.command(section[i++]);
            }
        } else {
            handlers.dialog(section.slice(i));
            return;
        }
    }
}

function walkFile(file, handlers) {
    for (let item of file.items) {
        if (item.type === "code") handlers.code(item.lines);
        else walkSection(item.lines, handlers);
    }
}

// "key = value" lines of a header block, with their line numbers
function readEntries(lines) {
    let entries = [];
    for (let i = 1; i < lines.length; i++) {
        let text = lines[i].text.trim();
        let idx = text.indexOf('=');
        if (idx <= 0) continue;
        let key = text.substring(0, idx).trim();
        let value = key.length > 0 ? text.substring(idx + 1).trim() : "";
        if (value.length > 0) entries.push({ key: key, value: value, no: lines[i].no });
    }
    return entries;
}

function entryMap(lines) {
    let map = new Map();
    for (let entry of readEntries(lines)) map.set(entry.key, entry);
    return map;
}

// Names of the variables an expression reads, or null if it is not a valid expression.
// Follows the grammar of VarExprParser in tpl/systems/vnt.ts.
function readExprNames(src) {
    let tokens = [];
    let re = /\s*(?:("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*')|(\d+(?:\.\d*)?)|([A-Za-z_][A-Za-z0-9_]*)|(===|!==|==|!=|>=|<=|&&|\|\||[-+*\/!?:()<>]))/y;
    let text = src.trim();
    while (re.lastIndex < text.length) {
        let m = re.exec(text);
        if (!m) return null;
        if (m[3]) tokens.push({ type: "name", text: m[3] });
        else if (m[4]) tokens.push({ type: "op", text: m[4] });
        else tokens.push({ type: "value", text: m[1] || m[2] });
    }

    let pos = 0, names = [];
    function match(...ops) {
        let token = tokens[pos];
        if (!token || token.type !== "op" || ops.indexOf(token.text) < 0) return false;
        pos++;
        return true;
    }
    function ternary() {
        binary(0);
        if (!match("?")) return;
        ternary();
        if (!match(":")) throw new Error("missing :");
        ternary();
    }
    const LEVELS = [["||"], ["&&"], ["===", "!==", "==", "!=", ">=", "<=", ">", "<"], ["+", "-"], ["*", "/"]];
    function binary(level) {
        if (level >= LEVELS.length) return unary();
        binary(level + 1);
        while (match(...LEVELS[level])) {
            binary(level + 1);
            if (level === 2) break; // comparisons don't chain
        }
    }
    function unary() {
        if (match("!", "-")) return unary();
        if (match("(")) {
            ternary();
            if (!match(")")) throw new Error("missing )");
            return;
        }
        let token = tokens[pos++];
        if (!token || token.type === "op") throw new Error("expected value");
        if (token.type === "name" && ["true", "false", "null"].indexOf(token.text) < 0) names.push(token.text);
    }

    try {
        ternary();
    } catch (err) {
        return null;
    }
    return pos === tokens.length ? names : null;
}

// Index of the "}" closing the "{" at `open`, or -1 (same rule as the game's formatText).
function findExprEnd(text, open) {
    let quote = "";
    for (let i = open + 1; i < text.length; i++) {
        let ch = text.charAt(i);
        if (quote) {
            if (ch === "\\") i++;
            else if (ch === quote) quote = "";
        } else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === "{") return -1;
        else if (ch === "}") return i;
    }
    return -1;
}

// The "{...}" parts of a text which the game will try to evaluate.
function readTextExprs(text) {
    let exprs = [];
    let i = 0;
    while (i < text.length) {
        let pair = text.substr(i, 2);
        if (pair === "{{" || pair === "}}") {
            i += 2;
            continue;
        }
        let end = text.charAt(i) === "{" ? findExprEnd(text, i) : -1;
        if (end < 0) {
            i++;
            continue;
        }
        exprs.push(text.substring(i + 1, end).trim());
        i = end + 1;
    }
    return exprs;
}

// "a = 1", "a += b", "a++": the assigned name and the expression read (if any)
function readStatement(statement) {
    let m = statement.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(\+\+|--)$/);
    if (m) return { name: m[1], expr: null };
    m = statement.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(\+=|-=|\*=|\/=|=)(.*)$/);
    if (m && m[3].trim() && !m[3].startsWith("=")) return { name: m[1], expr: m[3].trim() };
    return null;
}

// Everything a file defines. Some names are only needed for better messages.
function readDefinitions(file, options) {
    let defs = { names: {}, variables: new Set(), globals: new Set(), declared: new Map(), macros: new Map() };
    for (let kind of Object.keys(LABELS)) defs.names[kind] = new Map();

    function define(kind, name, no, problem = "") {
        if (name) defs.names[kind].set(name, { no: no, problem: problem });
    }

    function addSetVar(text) {
        if (!/^#\s+set-var\s/.test(text)) return;
        let parsed = readStatement(text.replace(/^#\s*set-var\s*/, "").trim());
        if (parsed) defs.variables.add(parsed.name);
    }

    walkFile(file, {
        header(lines) {
            let first = lines[0], parts = first.text.split(' ');
            let section = parts.length > 1 ? parts[1].trim() : "";
            let name = parts.length > 2 ? parts[2].trim() : "";
            let values = entryMap(lines);
            if (section === "plot") {
                define("plot", name, first.no);
            } else if (ALIAS_SECTIONS.indexOf(section) >= 0) {
                for (let entry of values.values()) {
                    define(section, entry.key, entry.no);
                    if (section === "macro") {
                        defs.macros.set(entry.key, entry);
                        addSetVar(entry.value);
                    }
                }
            } else if (section === "button") {
                define("button", name, first.no, values.has("tpl") ? "" : "it has no \"tpl\"");
            } else if (section === "image-button") {
                define("image-button", name, first.no, values.has("img") ? "" : "it has no \"img\"");
            } else if (section === "spine") {
                let missing = ["png", "json", "atlas"].filter((key) => !values.has(key));
                define("spine", split(first.text)[2], first.no, missing.length ? "it has no \"" + missing.join("\", \"") + "\"" : "");
            } else if (section === "variable" || section === "global") {
                for (let entry of values.values()) {
                    if (options.readValue(entry.value) === undefined) continue; // the generator ignores it
                    (section === "global" ? defs.globals : defs.variables).add(entry.key);
                    defs.declared.set(entry.key, entry.no);
                }
            }
        },
        command(line) {
            addSetVar(line.text);
        },
        dialog(lines) {
            for (let line of lines) addSetVar(line.text);
        },
        // ```js blocks may create variables too
        code(lines) {
            let text = lines.map((line) => line.text).join("\n");
            let patterns = [
                /setVar\(\s*["'`]\s*([A-Za-z_]\w*)/g,
                /\bvars\s*(?:\.\s*|\[\s*["'`])([A-Za-z_]\w*)(?:["'`]\s*\])?\s*(?:=(?!=)|\+=|-=|\+\+|--)/g
            ];
            for (let re of patterns) {
                let m;
                while ((m = re.exec(text))) defs.variables.add(m[1]);
            }
        }
    });
    return defs;
}

// files: [{ name: "scene1", path: "txt/scene1.md", items: [...] }], in generation order
// options: { parsers, readValue, sceneNames, variables }
// Returns [{ file, line, message }].
function flattenLanguagePack(obj, prefix, pack) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return pack;
    let keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
        let key = keys[i];
        let path = prefix ? prefix + "." + key : key;
        if (typeof obj[key] === "string") pack[path] = obj[key];
        else flattenLanguagePack(obj[key], path, pack);
    }
    return pack;
}

function readLanguageName(value) {
    if (typeof value !== "string") return "";
    let name = value.trim();
    return /^[A-Za-z][A-Za-z0-9_-]*$/.test(name) ? name : "";
}

function readLanguageConfig() {
    let language = "en";
    let languages = [];
    try {
        let config = JSON.parse(fs.readFileSync("./txt/config.json", "utf8"));
        let vnt = config && config.game && config.game.components ? config.game.components.vnt : null;
        let configured = readLanguageName(vnt && vnt.language);
        if (configured) language = configured;
        let listed = vnt && Array.isArray(vnt.languages) ? vnt.languages : [];
        for (let i = 0; i < listed.length; i++) {
            let name = readLanguageName(listed[i]);
            if (name && languages.indexOf(name) < 0) languages.push(name);
        }
    } catch (e) { /* keep the built-in default */ }
    if (languages.indexOf(language) < 0) languages.unshift(language);
    return { language: language, languages: languages };
}

function readLanguagePack(language) {
    let file = "./txt/i18n/" + language + ".json";
    if (!fs.existsSync(file)) return { pack: null, problem: "missing" };
    try {
        let pack = JSON.parse(fs.readFileSync(file, "utf8"));
        if (!pack || typeof pack !== "object" || Array.isArray(pack)) pack = {};
        return { pack: flattenLanguagePack(pack, "", {}), problem: "" };
    } catch (e) {
        return { pack: null, problem: "unreadable" };
    }
}

function readLanguagePacks() {
    let conf = readLanguageConfig();
    let packs = {};
    for (let i = 0; i < conf.languages.length; i++) {
        let language = conf.languages[i];
        packs[language] = readLanguagePack(language);
    }
    return { language: conf.language, languages: conf.languages, packs: packs };
}

function isRemoteAsset(name) {
    return /^https?:\/\//i.test(name);
}

// Match the path the engine loads, including the default extension it adds.
function assetPath(kind, file) {
    let name = String(file || "").trim().replace(/\\/g, "/");
    if (!name || isRemoteAsset(name)) return "";
    if (kind === "image") {
        if (name.indexOf(".") < 0) name += ".png";
        return "img/" + name;
    }
    if (kind === "music") {
        if (name.indexOf(".") < 0) name += ".mp3";
        return "audio/musics/" + name;
    }
    if (kind === "sound" || kind === "voice") {
        if (name.indexOf(".") < 0) name += ".mp3";
        return "audio/sounds/" + name;
    }
    if (kind === "movie") {
        if (name.indexOf("/") >= 0) return name;
        if (name.indexOf(".") < 0) name += ".mp4";
        return "movie/" + name;
    }
    return name;
}

// Case-sensitive, so a name that only works on Windows is still reported.
function resFileExists(rel) {
    let parts = String(rel || "").replace(/\\/g, "/").split("/").filter(function (part) {
        return part && part !== ".";
    });
    if (parts.length <= 0 || parts.indexOf("..") >= 0) return false;
    let dir = "./res";
    for (let i = 0; i < parts.length; i++) {
        let names;
        try {
            names = fs.readdirSync(dir);
        } catch (e) {
            return false;
        }
        if (names.indexOf(parts[i]) < 0) return false;
        dir += "/" + parts[i];
    }
    try {
        return fs.statSync(dir).isFile();
    } catch (e) {
        return false;
    }
}

function firstAssetName(value) {
    let parts = String(value || "").split(/\s+/).filter(function (item) { return item.length > 0; });
    return parts.length > 0 ? parts[0] : "";
}

exports.check = function (files, options) {
    let errors = [];
    let seenErrors = new Set();
    let languagePacks = readLanguagePacks();
    let defaultPack = languagePacks.packs[languagePacks.language];
    let reportedMissing = {};

    let definitions = files.map((file) => readDefinitions(file, options));
    let globals = new Set(options.variables || []);
    for (let defs of definitions) {
        for (let name of defs.globals) globals.add(name);
        // ## variable is shared by every scene for one playthrough.
        for (let name of defs.variables) globals.add(name);
    }

    // The generator keeps styles from one file to the next.
    let styles = new Set();

    files.forEach((file, fileIndex) => {
        let defs = definitions[fileIndex];
        // Aliases the generator has read so far: it can't use one defined further down.
        let seen = {};
        for (let kind of ALIAS_SECTIONS) seen[kind] = new Set();
        seen.style = styles;

        function report(no, message) {
            let key = file.path + ":" + no + ":" + message;
            if (seenErrors.has(key)) return;
            seenErrors.add(key);
            errors.push({ file: file.path, line: no, message: message });
        }

        // where else the name is defined, to explain why it was not found
        function hint(kinds, name) {
            for (let kind of Object.keys(LABELS)) {
                let found = defs.names[kind].get(name);
                let article = /^[aeiou]/.test(LABELS[kind]) ? "an " : "a ";
                if (found && kinds.indexOf(kind) < 0) return " (line " + found.no + " defines it as " + article + LABELS[kind] + ")";
            }
            for (let i = 0; i < files.length; i++) {
                for (let kind of kinds) {
                    let found = i !== fileIndex ? definitions[i].names[kind].get(name) : null;
                    if (!found) continue;
                    let where = files[i].path + ":" + found.no;
                    if (kind === "plot") return " (that plot is in " + where + "; use # call " + files[i].name + " to go to another scene)";
                    return " (only defined in " + where + "; each file needs its own definition)";
                }
            }
            return "";
        }

        // A name looked up by the running game: it may be defined anywhere in the file.
        function need(no, kinds, name, context) {
            let found = null;
            for (let kind of kinds) found = found || defs.names[kind].get(name);
            let label = kinds.map((kind) => LABELS[kind]).join(" or ");
            if (!found) report(no, "undefined " + label + " \"" + name + "\" in " + context + hint(kinds, name));
            else if (found.problem) report(no, "\"" + name + "\" in " + context + " is defined at line " + found.no + " but not generated: " + found.problem);
        }

        // A name the generator replaces while reading: it must be defined first.
        function needEarlier(no, kind, name, context) {
            if (seen[kind].has(name)) return;
            let later = defs.names[kind].get(name);
            if (later) report(no, LABELS[kind] + " \"" + name + "\" is used in " + context + " before its definition at line " + later.no);
            else report(no, "undefined " + LABELS[kind] + " \"" + name + "\" in " + context + hint([kind], name));
        }

        function needScene(no, name, context) {
            if (!options.sceneNames.has(name)) report(no, "undefined scene \"" + name + "\" in " + context + " (there is no txt/" + name + ".md)");
        }

        function needVariables(no, names, context) {
            for (let name of names) {
                if (defs.variables.has(name) || globals.has(name)) continue;
                let note = "";
                for (let i = 0; i < files.length; i++) {
                    let line = definitions[i].declared.get(name);
                    if (!line) continue;
                    note = i === fileIndex ? "" : " (declared in " + files[i].path + ":" + line + ")";
                }
                report(no, "undefined variable \"" + name + "\" in " + context + note);
            }
        }

        function needExpr(no, expr, context) {
            let names = readExprNames(expr);
            if (names === null) report(no, "invalid expression \"" + expr + "\" in " + context);
            else needVariables(no, names, context);
        }

        function checkText(no, text) {
            let resolved = text;
            let re = /<t>\s*([^<]+?)\s*<\/t>/g, m;
            let used = false;
            while ((m = re.exec(text))) {
                used = true;
                let key = m[1].trim();
                for (let i = 0; i < languagePacks.languages.length; i++) {
                    let language = languagePacks.languages[i];
                    let loaded = languagePacks.packs[language];
                    if (!loaded || !loaded.pack) {
                        if (language === languagePacks.language)
                            report(no, "language pack txt/i18n/" + language + ".json is " + (loaded && loaded.problem === "unreadable" ? "unreadable" : "missing"));
                        continue;
                    }
                    if (typeof loaded.pack[key] !== "string") {
                        report(no, "missing language key \"" + key + "\" in txt/i18n/" + language + ".json");
                        if (!reportedMissing[language]) reportedMissing[language] = {};
                        reportedMissing[language][key] = true;
                    }
                }
                if (defaultPack && defaultPack.pack && typeof defaultPack.pack[key] === "string")
                    resolved = resolved.split(m[0]).join(defaultPack.pack[key]);
            }
            if (used) text = resolved;
            for (let expr of readTextExprs(text)) {
                // Text which is not an expression is shown as written.
                let names = readExprNames(expr);
                if (names) needVariables(no, names, "{" + expr + "}");
            }
        }

        function checkStyles(no, text) {
            if (text.indexOf("<style") < 0 || text.indexOf("</style>") < 0) return;
            let re = /<style[^>=]*=([^>]*)>/g, m;
            while ((m = re.exec(text))) {
                let name = m[1].trim();
                if (name) needEarlier(no, "style", name, "<style>");
            }
        }

        // `no` is the line to report; `macros` lists the macros being expanded.
        function checkCommand(text, no, macros = []) {
            let parts = text.split(' ');
            let command = parts.length > 1 ? parts[1].trim() : "";
            let context = "# " + command + (macros.length ? " (in macro \"" + macros[macros.length - 1] + "\")" : "");
            if (!command || command === "vnts" || !options.parsers.has(command)) {
                report(no, "unknown command, the line is ignored: " + text + " (start dialog with \\# to show it)");
                return;
            }

            let args = split(text).slice(2);
            // jump, play-voice and run-macro don't skip repeated spaces
            let exact = parts.length > 2 ? parts[2].trim() : "";
            function target(value, example) {
                if (!value) report(no, context + " is missing its " + example + ", the line is ignored");
                return value;
            }

            if (command === "jump") {
                let name = target(exact, "plot name");
                if (name) need(no, ["plot"], name, context);
            } else if (command === "check-var") {
                checkVar(text, no, context);
            } else if (command === "call") {
                let name = target(args[0], "scene name");
                if (name) needScene(no, name, context);
            } else if (command === "set-var") {
                let parsed = readStatement(text.replace(/^#\s*set-var\s*/, "").trim());
                if (!parsed) report(no, "invalid assignment in " + context + ": " + text);
                else if (parsed.expr !== null) needExpr(no, parsed.expr, context);
            } else if (command === "show-bg") {
                let name = target(args[0], "background name");
                if (name && name !== "none") need(no, ["background"], name, context);
            } else if (command === "show-img") {
                let name = target(args[0], "image name");
                if (name && name !== "none") need(no, PICTURES, name, context);
            } else if (command === "hide-img") {
                let name = target(args[0], "image name");
                if (name && name !== "all") need(no, PICTURES, name, context);
            } else if (command === "change-img") {
                if (args[0] !== "from" || !args[1] || args[2] !== "to" || !args[3]) {
                    report(no, "expected \"# change-img from <image> to <image>\", the line is ignored");
                } else {
                    need(no, PICTURES, args[1], context);
                    need(no, PICTURES, args[3], context);
                }
            } else if (command === "show-spine") {
                let name = target(args[0], "spine name");
                if (name && name !== "none") need(no, ["spine"], name, context);
            } else if (command === "hide-spine") {
                let name = target(args[0], "spine name");
                if (name && name !== "all") need(no, ["spine"], name, context);
            } else if (command === "show-btn" || command === "hide-btn") {
                target(args[0], "button name");
                for (let name of args) need(no, ["button", "image-button"], name, context);
            } else if (command === "transform") {
                checkTransform(args, no, context);
            } else if (command === "play-bgm") {
                let name = target(args[0], "music name");
                if (name) needEarlier(no, "music", name, context);
            } else if (command === "play-sound") {
                let name = target(args[0], "sound name");
                if (name) needEarlier(no, "sound", name, context);
            } else if (command === "stop-sound") {
                if (args[0]) needEarlier(no, "sound", args[0], context);
            } else if (command === "play-voice") {
                let name = target(exact, "voice name");
                if (name) needEarlier(no, "voice", name, context);
            } else if (command === "play-movie") {
                let name = target(args[0], "movie name");
                if (name) needEarlier(no, "movie", name, context);
                let carrier = args.slice(1).find((token) => ["nowait", "async"].indexOf(token.toLowerCase()) < 0);
                if (carrier) need(no, SPRITES, carrier, context);
            } else if (command === "stop-movie") {
                if (args[0]) needEarlier(no, "movie", args[0], context);
            } else if (command === "run-macro") {
                let name = target(exact, "macro name");
                if (!name) return;
                needEarlier(no, "macro", name, context);
                let macro = seen.macro.has(name) ? defs.macros.get(name) : null;
                // errors inside a macro are reported where the macro is written
                if (macro && macros.indexOf(name) < 0) checkCommand(macro.value, macro.no, macros.concat(name));
                else if (macro) report(macro.no, "macro \"" + name + "\" runs itself");
            }
        }

        function checkVar(text, no, context) {
            let parser = options.parsers.get("check-var");
            let parsed = parser.readCondition(text);
            if (!parsed || !parsed.expr) {
                report(no, context + " needs a condition and two plot names, the line is ignored");
                return;
            }
            needExpr(no, parsed.expr, context);
            let plots = split(parsed.rest);
            if (plots.length < 2) {
                report(no, context + " needs two plot names, the line is ignored");
                return;
            }
            need(no, ["plot"], plots[0], context);
            need(no, ["plot"], plots[1], context);
        }

        function checkTransform(args, no, context) {
            let op = args.length > 0 ? args[0].toLowerCase() : "";
            let name = args.length > 1 ? args[1] : "";
            const OPS = ["scale", "tint", "flip", "bright", "brightness", "focus", "blur", "grayscale", "greyscale"];
            if (OPS.indexOf(op) < 0) {
                report(no, "unknown transform \"" + op + "\" in " + context + " (use " + OPS.join(", ") + ")");
                return;
            }
            if (!name) {
                report(no, context + " " + op + " is missing its target, the line is ignored");
                return;
            }
            if (["bright", "brightness", "blur", "grayscale", "greyscale"].indexOf(op) >= 0 && name === "all") return;
            if (op === "focus") {
                if (["none", "off", "reset"].indexOf(name) < 0) need(no, FOCUSABLE, name, context + " focus");
            } else need(no, TRANSFORMABLE, name, context + " " + op);
        }

        function checkAsset(no, kind, file) {
            let rel = assetPath(kind, file);
            if (!rel || resFileExists(rel)) return;
            report(no, "missing " + kind + " file \"" + rel + "\"");
        }

        // "<t>key</t>" is a file name from the language packs, not a file itself.
        function checkLocalizedAsset(no, kind, value) {
            let text = String(value || "");
            if (text.indexOf("<t>") < 0) {
                checkAsset(no, kind, text);
                return;
            }
            checkText(no, text);
            let match = /<t>\s*([^<]+?)\s*<\/t>/.exec(text);
            if (!match) return;
            let key = match[1].trim();
            let files = [];
            let fallback = defaultPack && defaultPack.pack ? defaultPack.pack[key] : "";
            for (let i = 0; i < languagePacks.languages.length; i++) {
                let loaded = languagePacks.packs[languagePacks.languages[i]];
                let file = loaded && loaded.pack && typeof loaded.pack[key] === "string" ? loaded.pack[key] : fallback;
                if (file && files.indexOf(file) < 0) files.push(file);
            }
            for (let i = 0; i < files.length; i++) checkAsset(no, kind, files[i]);
        }

        function checkHeader(lines) {
            let first = lines[0];
            let parts = first.text.split(' ');
            if (parts.length <= 1) {
                report(first.no, "ignored section, a space is needed after \"##\": " + first.text);
                return;
            }
            let section = parts[1].trim();
            if (section === "vnts" || !options.parsers.has(section)) {
                report(first.no, "unknown section \"" + section + "\", it is ignored");
                return;
            }
            let entries = readEntries(lines), values = entryMap(lines);
            if (ALIAS_SECTIONS.indexOf(section) >= 0) {
                for (let entry of entries) seen[section].add(entry.key);
                if (section === "character") for (let entry of entries) checkText(entry.no, entry.value);
                if (section === "background") {
                    for (let entry of entries) checkAsset(entry.no, "image", firstAssetName(entry.value));
                } else if (section === "image") {
                    for (let entry of entries) checkLocalizedAsset(entry.no, "image", firstAssetName(entry.value));
                } else if (section === "voice") {
                    for (let entry of entries) checkLocalizedAsset(entry.no, "voice", entry.value);
                } else if (section === "music" || section === "sound" || section === "movie") {
                    for (let entry of entries) checkAsset(entry.no, section, entry.value);
                }
            } else if (section === "button" || section === "image-button") {
                let click = values.get("click");
                if (click) need(click.no, ["plot"], click.value, "click of " + section);
                let label = values.get("text");
                if (label) checkText(label.no, label.value);
                if (section === "image-button") {
                    let img = values.get("img");
                    if (img) checkLocalizedAsset(img.no, "image", img.value);
                }
            } else if (section === "spine") {
                for (let key of ["png", "json", "atlas"]) {
                    let entry = values.get(key);
                    if (entry) checkAsset(entry.no, "spine", entry.value);
                }
            } else if (section === "open-preload") {
                let scenes = values.get("scenes");
                if (scenes) for (let name of split(scenes.value)) needScene(scenes.no, name, "## open-preload");
            } else if (section === "choice-and-branch") {
                checkChoices(lines);
            }
        }

        function checkChoices(lines) {
            let first = lines[0];
            let parser = options.parsers.get("choice-and-branch");
            let branches = parser.readBranches(first.text.trim().replace(/^##\s*choice-and-branch/, ""));
            if (!branches) {
                report(first.no, "malformed condition in ## choice-and-branch, the whole choice is ignored");
                return;
            }
            let texts = lines.slice(1);
            if (texts.length !== branches.length) {
                report(first.no, "## choice-and-branch has " + texts.length + " options but " + branches.length + " plot names");
            }
            for (let branch of branches) {
                need(first.no, ["plot"], branch.name, "## choice-and-branch");
                if (branch.cond) needExpr(first.no, branch.cond, "## choice-and-branch");
            }
            for (let line of texts) checkText(line.no, line.text);
        }

        walkFile(file, {
            header: checkHeader,
            command(line) {
                checkCommand(line.text, line.no);
            },
            dialog(lines) {
                let speaker = lines[0].text.trim();
                let isSpeaker = seen.character.has(speaker);
                if (!isSpeaker && looksLikeSpeaker(speaker)) needEarlier(lines[0].no, "character", speaker, "a speaker line");
                for (let i = isSpeaker ? 1 : 0; i < lines.length; i++) {
                    let text = lines[i].text;
                    if (text.startsWith('# ')) checkCommand(text, lines[i].no);
                    else {
                        checkText(lines[i].no, text);
                        checkStyles(lines[i].no, text);
                    }
                }
            },
            code() { }
        });
    });

    // A line like "c3" where characters are called c1, c2 ... is a mistyped speaker.
    function looksLikeSpeaker(text) {
        let m = text.match(/^([A-Za-z_]+)\d+$/);
        if (!m) return false;
        return definitions.some((defs) => Array.from(defs.names.character.keys()).some(
            (key) => key.startsWith(m[1]) && /^\d+$/.test(key.substring(m[1].length))));
    }

    function reportPack(language, message) {
        let file = "txt/i18n/" + language + ".json";
        let key = file + ":1:" + message;
        if (seenErrors.has(key)) return;
        seenErrors.add(key);
        errors.push({ file: file, line: 1, message: message });
    }

    // Interface keys live in the language packs, not in the Markdown scripts.
    for (let i = 0; i < languagePacks.languages.length; i++) {
        let language = languagePacks.languages[i];
        let loaded = languagePacks.packs[language];
        if (!loaded || !loaded.pack) {
            reportPack(language, loaded && loaded.problem === "unreadable"
                ? "language pack could not be read"
                : "language pack is missing");
            continue;
        }
        if (language === languagePacks.language || !defaultPack || !defaultPack.pack) continue;
        let keys = Object.keys(defaultPack.pack);
        for (let k = 0; k < keys.length; k++) {
            let key = keys[k];
            if (typeof loaded.pack[key] === "string") continue;
            if (reportedMissing[language] && reportedMissing[language][key]) continue;
            reportPack(language, "missing language key \"" + key + "\"");
        }
    }

    return errors.sort((a, b) => a.file === b.file ? a.line - b.line : a.file.localeCompare(b.file));
};
