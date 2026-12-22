
export class SpriteSnow {

    prepareTexture(sprite) {
        let texId = sprite.scene.name + "." + (sprite.origin ? sprite.origin.name : sprite.name);
        let texObj = sprite.game.lib("image").getTexture(texId);
        if (texObj) return texObj;

        let pixi = sprite.game.get("display").pixi;
		let circle = new PIXI.Graphics()
            .circle(4, 4, 4)
            .fill({ color: 0xffffff, alpha: 1.0 });
        texObj = pixi.renderer.generateTexture({ target: circle, resolution: 1, textureSourceOptions: { scaleMode: "nearest" } });

		sprite.game.lib("image").setTexture(texId, texObj);
        return texObj;
    }

}
