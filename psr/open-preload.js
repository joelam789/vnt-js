
const version = "0.0.1";

exports.parse = function (lines, ctx) {

    let values = null;
    if (ctx.vnts) values = ctx.vnts.readKeyValues(lines, 1);
    if (!values || values.size <= 0) return ctx;
    
    let sceneNames = values.get("scenes") ? values.get("scenes").split(" ").filter((name) => name.length > 0) : null;
    let packNames = values.get("packs") ? values.get("packs").split(" ").filter((name) => name.length > 0) : [];
    if (packNames.length <= 0) packNames = ["pack1.pack", "pack2.pack", "pack3.pack"];
    let nextPlotName = values.get("finish") ? values.get("finish") : null;
    if (!sceneNames || sceneNames.length <= 0 || !nextPlotName) return ctx;

    if (!ctx.setting.scenes) ctx.setting.scenes = [];
    if (ctx.setting.scenes.indexOf("vnt-preload") < 0)
        ctx.setting.scenes.push("vnt-preload");

    let code = "";
    if (ctx.script) {
        code += 'if (scene.sys("vnt").openPreload(sprite, ' + JSON.stringify(nextPlotName) + ', [';
        for (let sceneName of sceneNames) code += JSON.stringify(sceneName) + ',';
        code += '], [';
        for (let packName of packNames) code += JSON.stringify(packName) + ',';
        code += '])) yield sprite.plot.wait("vnt-preload");';
        code += 'sprite.active = false;';
        code += 'scene.spr(' + JSON.stringify(nextPlotName) + ').active = true;';
        code += 'return;';
        ctx.script += code;
    }

    return ctx;
}
