
const version = "0.0.1";

// Index of the ")" closing the "(" at `open`, or -1. Brackets inside quotes don't count.
function findClosing(text, open) {
    let depth = 0, quote = "";
    for (let i = open; i < text.length; i++) {
        let ch = text.charAt(i);
        if (quote) {
            if (ch === "\\") i++;
            else if (ch === quote) quote = "";
        } else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === "(") depth++;
        else if (ch === ")" && --depth === 0) return i;
    }
    return -1;
}

// Reads "a1 a2(times > 0) a3" into [{ name, cond }], or null if a condition is malformed.
function readBranches(text) {
    let branches = [];
    let i = 0;
    while (i < text.length) {
        let ch = text.charAt(i);
        if (/\s/.test(ch)) {
            i++;
        } else if (ch === "(") {
            let end = findClosing(text, i);
            let last = branches[branches.length - 1];
            if (end < 0 || !last || last.cond) return null;
            last.cond = text.substring(i + 1, end).trim();
            if (!last.cond) return null;
            i = end + 1;
        } else {
            let start = i;
            while (i < text.length && !/[\s(]/.test(text.charAt(i))) i++;
            let name = text.substring(start, i);
            if (name.indexOf(")") >= 0) return null;
            branches.push({ name: name, cond: "" });
        }
    }
    return branches;
}

exports.readBranches = readBranches; // also used by check-scripts.js

exports.parse = function (lines, ctx) {
    if (ctx.script) {
        let header = lines[0].trim();
        let branches = readBranches(header.replace(/^##\s*choice-and-branch/, ""));
        if (!branches) {
            console.warn("choice-and-branch has a malformed condition:", header);
            return ctx;
        }
        let words = lines.slice(1);
        if (words.length !== branches.length) {
            console.warn("choice-and-branch needs one plot name for each option:", header);
        }

        // One entry per option: [text, plot name, condition result (only if it has one)].
        let choices = words.map(function (word, i) {
            let branch = branches[i] || { name: "", cond: "" };
            let item = '["' + word.replaceAll('"', '\\"') + '", ' + JSON.stringify(branch.name);
            if (branch.cond) item += ', scene.sys("vnt").evalVarExpr(' + JSON.stringify(branch.cond) + ')';
            return item + "]";
        });

        // Typed "any": without it TypeScript rejects item[2] when no option has a condition.
        let script = "{ let vnt_choices: any = [" + choices.join(", ") + "];";
        script += "vnt_choices = vnt_choices.filter((item) => item[2] !== false);";
        // With every option hidden there is nothing to ask, so the plot just continues.
        script += "if (vnt_choices.length > 0) {";
        script += "dialog.answer(sprite, vnt_choices.map((item) => item[0]));";
        script += "yield sprite.plot.wait('vnt-answer');";
        script += "if (dialog.getChoice() > 0) {";
        script += "sprite.active = false;";
        script += 'scene.sys("vnt").openPlot(vnt_choices[dialog.getChoice() - 1][1]);';
        script += "return; } } }";

        ctx.script += script;
    }
    return ctx;
}
