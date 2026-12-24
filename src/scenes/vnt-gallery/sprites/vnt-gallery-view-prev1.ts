export class GalleryViewPrevButton {
    onPointerup(sprite) {
        sprite.scene.sys("vnt").galleryStep(-1);
    }
}
