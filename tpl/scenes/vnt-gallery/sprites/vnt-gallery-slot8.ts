export class GallerySlot {
    onPointerup(sprite) {
        let n = parseInt(String(sprite.name).replace("vnt-gallery-slot", ""), 10);
        sprite.scene.sys("vnt").openGallerySlot(n - 1);
    }
}
