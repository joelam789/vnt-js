export class GamePlot {
    * onUpdate(sprite) {
        let game = sprite.game;
        let scene = sprite.scene;
        let tween = scene.sys("tween");
        let dialog = scene.sys("vnt").getDialog() ? scene.sys("vnt").getDialog().code : null;
        scene.sys("vnt").snapshot();
        if (scene.sys("vnt").showBg(sprite, "bg3", undefined, "", false)) yield sprite.plot.wait("vnt-fx");
        scene.sys("vnt").setWeather("snow", null, null, null);
        scene.sys("vnt").playBgm("easy-lemon", 2000);
        if (scene.sys("vnt").transformFlip(sprite, "miki2", "x", "on", 300, "", true)) yield sprite.plot.wait("vnt-xf");
        sprite.active = false;
        scene.spr("q1").active = true;
    }
}