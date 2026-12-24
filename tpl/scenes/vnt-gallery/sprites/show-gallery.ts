export class GamePlot {
    * onUpdate(sprite) {
        let trans: any = sprite.scene.systems["vtrans"];
        if (trans && trans.isWorking()) yield sprite.plot.wait("fade-in");
        sprite.scene.sys("vnt").openGallery();
        sprite.active = false;
    }
}
