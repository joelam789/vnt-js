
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
    //console.log("var parser", lines);
    let nameMap = null;
    if (ctx.vnts) nameMap = ctx.vnts.readKeyValues(lines, 1);
    if (!nameMap) nameMap = new Map();
    let isFirst = !ctx.variables || ctx.variables.size <= 0;
    if (!ctx.variables) ctx.variables = new Map();
    nameMap.forEach((value, key) => {
        ctx.variables.set(key, value);
    });
    //console.log(ctx.variables);
    // Play variables live on the game, so every scene shares them for one playthrough.
    let existingVars = ctx.game.components["vars"];
    if (!existingVars) existingVars = {};
    let currentVars = {};
    nameMap.forEach((value, key) => {
        let parsed = ctx.vnts.readValue(value);
        if (parsed === undefined) console.warn("variable ignored, a string needs quotes:", key, "=", value);
        else currentVars[key] = parsed;
    });
    mergeSimpleObject(existingVars, currentVars);
    ctx.game.components["vars"] = existingVars;

    return ctx;
}
