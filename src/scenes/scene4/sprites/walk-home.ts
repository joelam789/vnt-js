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
        if (scene.sys("vnt").showBg(sprite, "bg4", undefined, "", false)) yield sprite.plot.wait("vnt-fx");
        scene.sys("vnt").playBgm("The_Long_Way_Back", 1400);
        if (scene.sys("vnt").showBg(sprite, "cg4", 800, "", true)) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["<t>scene4.walk-home.1</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["<t>scene4.walk-home.2</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene4.walk-home.3</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene4.walk-home.4</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene4.walk-home.5</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene4.walk-home.6</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene4.walk-home.7</t>", ]);
        yield sprite.plot.wait();
        sprite.active = false;
        if (true) {
            let trans: any = sprite.scene.systems["vtrans"];
            if (trans && !trans.isWorking()) {
                trans.callScene("scene5", null, undefined, "fade", "");
                return;
            }
        }
        sprite.active = false;
    }
}