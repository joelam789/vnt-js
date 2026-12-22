export class SpriteRain {

    prepareTexture(sprite) {
        let texId = sprite.scene.name + "." + (sprite.origin ? sprite.origin.name : sprite.name);
        let texObj = sprite.game.lib("image").getTexture(texId);
        if (texObj) return texObj;

        let pixi = sprite.game.get("display").pixi;
        let drop = new PIXI.Graphics()
            .roundRect(1, 0, 3, 20, 1.5)
            .fill({ color: 0xe8f3ff, alpha: 1.0 });
        texObj = pixi.renderer.generateTexture({ target: drop, resolution: 1, textureSourceOptions: { scaleMode: "linear" } });

        sprite.game.lib("image").setTexture(texId, texObj);
        return texObj;
    }

}
