export class GalleryPageNextButton {
    onPointerup(sprite) {
        sprite.scene.sys("vnt").galleryPageStep(1);
    }
}
