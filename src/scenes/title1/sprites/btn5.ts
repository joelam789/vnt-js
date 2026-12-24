export class ButtonScript {
    onPointerup(sprite) {
        sprite.scene.timeout(50, () => sprite.scene.spr("open-gallery").active = true);
    }
}