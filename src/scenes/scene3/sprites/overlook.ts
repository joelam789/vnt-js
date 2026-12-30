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
        if (scene.sys("vnt").showBg(sprite, "bg3", undefined, "", false)) yield sprite.plot.wait("vnt-fx");
        scene.sys("vnt").playBgm("The_Quiet_Breath", 1600);
        if (scene.sys("vnt").showImg(sprite, "boy1", 340, 640, "fade", 400, 340, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showImg(sprite, "girl2", 940, 640, "fade", 400, 940, "")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["<t>scene3.overlook.1</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["<t>scene3.overlook.2</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene3.overlook.3</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene3.overlook.4</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["<t>scene3.overlook.5</t>", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").hideImg(sprite, "all", "fade", 300, -200, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showBg(sprite, "cg3", 700, "", true)) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene3.overlook.6</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene3.overlook.7</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene3.overlook.8</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene3.overlook.9</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["<t>scene3.overlook.10</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene3.overlook.11</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene3.overlook.12</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene3.overlook.13</t>", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").showBg(sprite, "bg3", 500, "", true)) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showImg(sprite, "boy2", 340, 640, "fade", 400, 340, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showImg(sprite, "girl1", 940, 640, "fade", 400, 940, "")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["<t>scene3.overlook.14</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene3.overlook.15</t>", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene3.overlook.16</t>", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").hideImg(sprite, "all", "fade", 300, -200, "")) yield sprite.plot.wait("vnt-fx");
        sprite.active = false;
        if (true) {
            let trans: any = sprite.scene.systems["vtrans"];
            if (trans && !trans.isWorking()) {
                trans.callScene("scene4", null, undefined, "fade", "");
                return;
            }
        }
        sprite.active = false;
    }
}