
export class SpriteBox {

    prepareTexture(sprite) {
        let texId = sprite.scene.name + "." + (sprite.origin ? sprite.origin.name : sprite.name);
        let texObj = sprite.game.lib("image").getTexture(texId);
        if (texObj) return texObj;

        let pixi = sprite.game.get("display").pixi;
		let rect = new PIXI.Graphics()
            .rect(0, 0, 10, 10)
            .fill({ color: 0x0, alpha: 0.8 })
            .stroke({ width: 4, color: 0xffffff, alpha: 0.8 });
        texObj = pixi.renderer.generateTexture({ target: rect, resolution: 1, textureSourceOptions: { scaleMode: "nearest" } });

		sprite.game.lib("image").setTexture(texId, texObj);
        return texObj;
    }

}
