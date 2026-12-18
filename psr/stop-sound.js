
const version = "0.0.1";

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    let target = parts.length > 2 ? parts[2].trim() : "";
    let fullname = target && ctx.sounds ? ctx.sounds.get(target) : null;
    if (ctx.script) {
        let code = "";
        if (fullname) {
            code += 'scene.sys("vnt").stopSound("' + fullname + '");';
        } else if (!target) {
            code += 'scene.sys("vnt").stopSound();';
        }
        ctx.script += code;
    }
    return ctx;
}
