export class SceneConfirmSpriteShade1 {

    // Dims the screen, and takes the clicks meant for whatever is behind the popup.
    prepareSprite(sprite) {
        return new PIXI.Graphics()
            .rect(0, 0, sprite.game.width, sprite.game.height)
            .fill({ color: 0x0, alpha: 0.5 });
    }

}