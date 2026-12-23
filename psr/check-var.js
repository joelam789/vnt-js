const version = "0.0.1";

function isPlotName(name) {
    return /^[A-Za-z_][A-Za-z0-9_-]*$/.test(name);
}

function readCondition(line) {
    let start = line.indexOf("(");
    if (start >= 0) {
        let depth = 0;
        for (let i = start; i < line.length; i++) {
            let ch = line.charAt(i);
            if (ch === "(") depth++;
            else if (ch === ")") {
                depth--;
                if (depth === 0) {
                    return {
                        expr: line.substring(start + 1, i).trim(),
                        rest: line.substring(i + 1).trim()
                    };
                }
            }
        }
        return null;
    }

    let parts = line.split(" ").filter(function (item) { return item.length > 0; });
    if (parts.length < 5) return null;
    return {
        expr: parts.slice(2, parts.length - 2).join(" "),
        rest: parts[parts.length - 2] + " " + parts[parts.length - 1]
    };
}

exports.readCondition = readCondition; // also used by check-scripts.js

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    if (!line || !ctx.script) return ctx;

    let parsed = readCondition(line);
    if (!parsed || !parsed.expr) {
        console.warn("check-var needs a condition and two plot names:", line);
        return ctx;
    }

    let plots = parsed.rest.split(" ").filter(function (item) { return item.length > 0; });
    let yesPlot = plots.length > 0 ? plots[0].trim() : "";
    let noPlot = plots.length > 1 ? plots[1].trim() : "";
    if (!isPlotName(yesPlot) || !isPlotName(noPlot)) {
        console.warn("check-var needs two plot names:", line);
        return ctx;
    }

    let code = 'if (scene.sys("vnt").evalVarExpr(' + JSON.stringify(parsed.expr) + ')) {';
    code += "sprite.active = false;";
    code += 'scene.sys("vnt").openPlot(' + JSON.stringify(yesPlot) + ');';
    code += "return;";
    code += "}";
    code += "sprite.active = false;";
    code += 'scene.sys("vnt").openPlot(' + JSON.stringify(noPlot) + ');';
    code += "return;";
    ctx.script += code;
    return ctx;
}
