export class ButtonScript {
    onPointerup(sprite) {
        sprite.scene.timeout(50, () => sprite.scene.spr("continue-game").active = true);
    }
}