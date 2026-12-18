
const version = "0.0.1";

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    let parts = line.split(' ').filter(function (item) { return item.length > 0; });
    let target = parts.length > 2 ? parts[2].trim() : "";
    if (!target) return ctx;
    let param1 = parts.length > 3 ? parts[3].trim() : "";
    let fullname = ctx.sounds ? ctx.sounds.get(target) : null;
    if (ctx.script && fullname) {
        let code = "";
        if (param1 && !isNaN(Number(param1))) {
            code += 'scene.sys("vnt").playSound("' + fullname + '", ' + Number(param1) + ');';
        } else {
            code += 'scene.sys("vnt").playSound("' + fullname + '");';
        }
        ctx.script += code;
    }
    return ctx;
}
