export class GamePlot {
    * onUpdate(sprite) {
        let game = sprite.game;
        let scene = sprite.scene;
        let tween = scene.sys("tween");
        let dialog = scene.sys("vnt").getDialog() ? scene.sys("vnt").getDialog().code : null;
        scene.sys("vnt").snapshot();
        dialog.open(sprite, "Cindy Lam", ["Bingo! I like comic books best!", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").hideImg(sprite, "miki2", "to-left-right", 400, 60, "easeIn")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["... ...", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").transformBlur(sprite, "bg3", 8, 0, "", true)) yield sprite.plot.wait("vnt-xf");
        dialog.open(sprite, "", ["Okay, this is the ending... for now", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["(next scene)", ]);
        yield sprite.plot.wait();
        sprite.active = false;
        if (true) {
            let trans: any = sprite.scene.systems["vtrans"];
            if (trans && !trans.isWorking()) {
                trans.callScene("scene2", null, undefined, "crossfade", "");
                return;
            }
        }
        sprite.active = false;
    }
}