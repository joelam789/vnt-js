export class GalleryViewBackButton {
    onPointerup(sprite) {
        sprite.scene.sys("vnt").closeGalleryView();
    }
}
