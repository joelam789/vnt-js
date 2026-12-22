export class GamePlot {
    * onUpdate(sprite) {
        let game = sprite.game;
        let scene = sprite.scene;
        let tween = scene.sys("tween");
        let dialog = scene.sys("vnt").getDialog() ? scene.sys("vnt").getDialog().code : null;
        scene.sys("vnt").snapshot();
        if (true) {
            let trans: any = sprite.scene.systems["vtrans"];
            if (trans && trans.isWorking()) yield sprite.plot.wait("fade-in");
        }
        if (scene.sys("vnt").showBg(sprite, "bg1", 0, "", false)) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").playMovie(sprite, "open1", "open1.mp4", "bg1", true)) yield sprite.plot.wait("vnt-movie");
        if (scene.sys("vnt").showBg(sprite, "bg2", 0, "", false)) yield sprite.plot.wait("vnt-fx");
        sprite.active = false;
        if (true) {
            let trans: any = sprite.scene.systems["vtrans"];
            if (trans && !trans.isWorking()) {
                trans.callScene("title1", null, undefined, "fade-in", "");
                return;
            }
        }
        sprite.active = false;
    }
}