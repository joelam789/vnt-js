export class GalleryPagePrevButton {
    onPointerup(sprite) {
        sprite.scene.sys("vnt").galleryPageStep(-1);
    }
}
