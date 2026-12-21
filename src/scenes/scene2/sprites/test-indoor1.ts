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
        if (scene.sys("vnt").showBg(sprite, "bg1", undefined, "", false)) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["This is a test for another scene", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["... ...", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "Jenny Green", ["\"Okay, another test...\"", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "???", ["\"Yes. I am glad that you can get here!\"", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["... ...", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").playSound("knocking");
        if (scene.sys("vnt").wait(sprite, 5000)) yield sprite.plot.wait("vnt-wait");
        dialog.open(sprite, "", ["\"有人敲門……？\"", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["... ...", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["Another ending... for now", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["(go back)", ]);
        yield sprite.plot.wait();
        sprite.active = false;
        if (true) {
            let trans: any = sprite.scene.systems["vtrans"];
            if (trans && !trans.isWorking()) {
                trans.callScene("scene1", null, 700, "wipe", "left");
                return;
            }
        }
        sprite.active = false;
    }
}