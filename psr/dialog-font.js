
const version = "0.0.1";

function unquote(s) {
    if (!s) return "";
    if ((s.charAt(0) === '"' && s.charAt(s.length - 1) === '"')
        || (s.charAt(0) === "'" && s.charAt(s.length - 1) === "'")) {
        return s.substring(1, s.length - 1);
    }
    return s;
}

function isNum(s) {
    return s !== "" && !isNaN(Number(s));
}

exports.parse = function (content, ctx) {
    let line = Array.isArray(content) ? content[0] : content;
    if (!ctx.script || !line) return ctx;

    let font = {};
    let named = /(?:^|\s)(family|size|color|x|y|position)\s*=/.test(line);
    if (named) {
        let re = /(family|size|color|x|y|position)\s*=\s*("[^"]*"|'[^']*'|.*?)(?=\s+(?:family|size|color|x|y|position)\s*=|$)/gi;
        let match = null;
        while ((match = re.exec(line))) {
            let key = match[1].toLowerCase();
            let value = unquote(match[2].trim());
            if (key === "family" && value) font.family = value;
            else if (key === "size" && isNum(value)) font.size = Number(value);
            else if (key === "color" && value) font.color = value.charAt(0) === "#" ? value : ("#" + value);
            else if (key === "x" && isNum(value)) font.x = Number(value);
            else if (key === "y" && isNum(value)) font.y = Number(value);
            else if (key === "position") {
                let pos = value.split(",");
                if (pos.length >= 2 && isNum(pos[0].trim()) && isNum(pos[1].trim())) {
                    font.x = Number(pos[0].trim());
                    font.y = Number(pos[1].trim());
                }
            }
        }
    } else {
        let parts = line.split(" ").filter(function (item) { return item.length > 0; });
        if (parts.length > 2) font.family = parts[2];
        if (parts.length > 3 && isNum(parts[3])) font.size = Number(parts[3]);
        if (parts.length > 4) {
            let color = parts[4];
            font.color = color.charAt(0) === "#" ? color : ("#" + color);
        }
        if (parts.length > 5 && isNum(parts[5])) font.x = Number(parts[5]);
        if (parts.length > 6 && isNum(parts[6])) font.y = Number(parts[6]);
    }

    if (font.family == undefined && font.size == undefined && font.color == undefined
        && font.x == undefined && font.y == undefined) return ctx;

    ctx.script += 'scene.sys("vnt").setDialogFont(' + JSON.stringify(font) + ');';
    return ctx;
}
