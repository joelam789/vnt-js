export class GalleryViewNextButton {
    onPointerup(sprite) {
        sprite.scene.sys("vnt").galleryStep(1);
    }
}
