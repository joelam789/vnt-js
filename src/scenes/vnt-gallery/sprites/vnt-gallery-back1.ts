export class GalleryBackButton {
    onPointerup(sprite) {
        sprite.scene.sys("vnt").leaveGallery();
    }
}
