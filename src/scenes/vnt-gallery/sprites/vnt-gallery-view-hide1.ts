export class GalleryViewHideButton {
    onPointerup(sprite) {
        sprite.scene.sys("vnt").hideGalleryViewUi();
    }
}
