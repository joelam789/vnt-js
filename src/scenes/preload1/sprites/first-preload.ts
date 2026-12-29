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
        if (scene.sys("vnt").showBg(sprite, "bg1", undefined, "", false)) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").hideImg(sprite, "btn1", "", 0, -200, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").openPreload(sprite, "finish-preloading", ["vnt-weather", "vnt-info", "vnt-dialog", "vnt-save", "vnt-history", "vnt-settings", "vnt-confirm", "vnt-gallery", "intro1", "title1", ], ["pack1.pack", "pack2.pack", "pack3.pack", ])) yield sprite.plot.wait("vnt-preload");
        sprite.active = false;
        scene.spr("finish-preloading").active = true;
        return;
        sprite.active = false;
        scene.sys("vnt").openPlot("common-end");
        return;
        sprite.active = false;
        scene.spr("finish-preloading").active = true;
    }
}