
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

exports.parse = function (lines, ctx) {
    //console.log("global-var parser", lines);
    let nameMap = null;
    if (ctx.vnts) nameMap = ctx.vnts.readKeyValues(lines, 1);
    if (!nameMap) nameMap = new Map();
    // Defaults only. The running game keeps the current values in localStorage.
    let existingVars = ctx.game.components["globals"];
    if (!existingVars) existingVars = {};
    let currentVars = {};
    nameMap.forEach((value, key) => {
        let parsed = ctx.vnts.readValue(value);
        if (parsed === undefined) console.warn("global ignored, a string needs quotes:", key, "=", value);
        else currentVars[key] = parsed;
    });
    mergeSimpleObject(existingVars, currentVars);
    ctx.game.components["globals"] = existingVars;

    return ctx;
}
