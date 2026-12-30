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
        if (scene.sys("vnt").showBg(sprite, "bg2", undefined, "", false)) yield sprite.plot.wait("vnt-fx");
        scene.sys("vnt").playBgm("Petals_on_the_Platform", 1200);
        if (scene.sys("vnt").showImg(sprite, "boy1", 340, 640, "fade", 400, 340, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showImg(sprite, "girl1", 940, 640, "fade", 400, 940, "")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["<t>scene2.station.1</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene2.station.2</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene2.station.3</t>", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").hideImg(sprite, "all", "fade", 300, -200, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showBg(sprite, "cg2", 600, "", true)) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["<t>scene2.station.4</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene2.station.5</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene2.station.6</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene2.station.7</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene2.station.8</t>", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").hideImg(sprite, "all", "fade", 300, -200, "")) yield sprite.plot.wait("vnt-fx");
        sprite.active = false;
        if (true) {
            let trans: any = sprite.scene.systems["vtrans"];
            if (trans && !trans.isWorking()) {
                trans.callScene("scene3", null, undefined, "fade", "");
                return;
            }
        }
        sprite.active = false;
    }
}