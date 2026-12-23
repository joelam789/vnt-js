export class GamePlot {
    * onUpdate(sprite) {
        let game = sprite.game;
        let scene = sprite.scene;
        let tween = scene.sys("tween");
        let dialog = scene.sys("vnt").getDialog() ? scene.sys("vnt").getDialog().code : null;
        if (scene.sys("vnt").showBg(sprite, "bg1", undefined, "", false)) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showSpine(sprite, "raptor", 530, 500, "", 0, 530, "", "roar")) yield sprite.plot.wait("vnt-fx");
        if (true) {
            let btns = ["btn4", "btn1", "btn2", "btn3", ];
            scene.sys("vnt").showButtons(btns);
        }
        sprite.active = false;
        scene.sys("vnt").openPlot("common-end");
        return;
        sprite.active = false;
        scene.spr("continue-game").active = true;
    }
}