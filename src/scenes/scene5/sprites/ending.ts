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
        if (scene.sys("vnt").showBg(sprite, "bg5", undefined, "", false)) yield sprite.plot.wait("vnt-fx");
        scene.sys("vnt").playBgm("The_Long_Way_Back", 1200);
        dialog.open(sprite, "", ["<t>scene5.ending.1</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["<t>scene5.ending.2</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["<t>scene5.ending.3</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["<t>scene5.ending.4</t>", "<t>scene5.ending.5</t>", "<t>scene5.ending.6</t>", "<t>scene5.ending.7</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["<t>scene5.ending.8</t>", "<t>scene5.ending.9</t>", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").stopBgm(1600);
        if (scene.sys("vnt").wait(sprite, 800)) yield sprite.plot.wait("vnt-wait");
        sprite.active = false;
        if (true) {
            let trans: any = sprite.scene.systems["vtrans"];
            if (trans && !trans.isWorking()) {
                trans.callScene("title1", null, undefined, "fade", "");
                return;
            }
        }
        sprite.active = false;
    }
}