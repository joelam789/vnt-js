export class SpriteMenuItem {

    prepareTexture(sprite) {
        let texId = sprite.scene.name + "." + (sprite.origin ? sprite.origin.name : sprite.name);
        let texObj = sprite.game.lib("image").getTexture(texId);
        if (texObj) return texObj;

        let size = 32;
        let radius = 6;
        let stroke = 2;
        let canv = document.createElement("canvas");
        canv.width = size;
        canv.height = size;
        let ctx = canv.getContext("2d");
        ctx.clearRect(0, 0, size, size);

        let inset = stroke / 2;
        let x = inset;
        let y = inset;
        let w = size - stroke;
        let h = size - stroke;
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
        ctx.fillStyle = "rgba(127, 127, 127, 0.3)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
        ctx.lineWidth = stroke;
        ctx.stroke();

        texObj = PIXI.Texture.from(canv);
        sprite.game.lib("image").setTexture(texId, texObj);
        return texObj;
    }

}
