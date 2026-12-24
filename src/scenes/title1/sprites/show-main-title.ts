export class GamePlot {
    * onUpdate(sprite) {
        let game = sprite.game;
        let scene = sprite.scene;
        let tween = scene.sys("tween");
        let dialog = scene.sys("vnt").getDialog() ? scene.sys("vnt").getDialog().code : null;
        if (scene.sys("vnt").showBg(sprite, "bg1", undefined, "", false)) yield sprite.plot.wait("vnt-fx");
        scene.sys("vnt").playBgm("First_Period_Bell", 1200);
        if (true) {
            let btns = ["btn4", "btn1", "btn2", "btn5", "btn3", ];
            scene.sys("vnt").showButtons(btns);
        }
        sprite.active = false;
        scene.sys("vnt").openPlot("common-end");
        return;
        sprite.active = false;
        scene.spr("continue-game").active = true;
    }
}