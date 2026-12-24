export class GalleryView {
    onPointerup(sprite) {
        sprite.scene.sys("vnt").restoreGalleryViewUi();
    }
}
