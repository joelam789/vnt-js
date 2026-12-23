export class GamePlot {
    * onUpdate(sprite) {
        let game = sprite.game;
        let scene = sprite.scene;
        let tween = scene.sys("tween");
        let dialog = scene.sys("vnt").getDialog() ? scene.sys("vnt").getDialog().code : null; {
            let vnt_choices = [["historical stories", "a1"], ["science fictions", "a2"], ["horror stories", "a3", scene.sys("vnt").evalVarExpr("times > 1")], ["fairy tales", "a4"], ["comics", "a5"]].filter((item) => item[2] !== false);
            if (vnt_choices.length > 0) {
                dialog.answer(sprite, vnt_choices.map((item) => item[0]));
                yield sprite.plot.wait('vnt-answer');
                if (dialog.getChoice() > 0) {
                    sprite.active = false;
                    scene.sys("vnt").openPlot(vnt_choices[dialog.getChoice() - 1][1]);
                    return;
                }
            }
        }
        sprite.active = false;
        scene.spr("a1").active = true;
    }
}