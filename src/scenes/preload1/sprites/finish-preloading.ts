export class GamePlot {
    * onUpdate(sprite) {
        let game = sprite.game;
        let scene = sprite.scene;
        let tween = scene.sys("tween");
        let dialog = scene.sys("vnt").getDialog() ? scene.sys("vnt").getDialog().code : null;
        scene.sys("vnt").snapshot();
        scene.sys("vnt").closePreload();
        if (scene.sys("vnt").showImg(sprite, "btn1", null, null, "", 0, 0, "")) yield sprite.plot.wait("vnt-fx");
        sprite.active = false;
        scene.sys("vnt").openPlot("common-end");
        return;
        sprite.active = false;
        scene.spr("start-game").active = true;
    }
}