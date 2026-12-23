export class GamePlot {
    * onUpdate(sprite) {
        let game = sprite.game;
        let scene = sprite.scene;
        let tween = scene.sys("tween");
        let dialog = scene.sys("vnt").getDialog() ? scene.sys("vnt").getDialog().code : null; {
            let vnt_choices: any = [["\#1 historical stories", "a1"], ["\#2 science fictions", "a2"], ["\#3 horror stories", "a3", scene.sys("vnt").evalVarExpr("times > 1")], ["\#{times > 1 ? \"4\" : \"3\"} fairy tales", "a4"], ["\#{times > 1 ? \"5\" : \"4\"} comics", "a5"]];
            vnt_choices = vnt_choices.filter((item) => item[2] !== false);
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