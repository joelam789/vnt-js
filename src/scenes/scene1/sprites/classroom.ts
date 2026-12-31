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
        scene.sys("vnt").playBgm("Chalkboard_Sunsets", 1200);
        if (scene.sys("vnt").showImg(sprite, "boy1", 340, 640, "fade", 400, 340, "")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["<t>scene1.classroom.1</t>", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").playVoice("<t>voice.scene1.classroom.v2</t>");
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene1.classroom.2</t>", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").showImg(sprite, "girl1", 940, 640, "fade", 500, 940, "")) yield sprite.plot.wait("vnt-fx");
        scene.sys("vnt").playVoice("<t>voice.scene1.classroom.v3</t>");
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene1.classroom.3</t>", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").changeImg(sprite, "boy1", "boy2", 280, "")) yield sprite.plot.wait("vnt-fx");
        scene.sys("vnt").playVoice("<t>voice.scene1.classroom.v4</t>");
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene1.classroom.4</t>", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").playVoice("<t>voice.scene1.classroom.v5</t>");
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene1.classroom.5</t>", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").hideImg(sprite, "all", "fade", 300, -200, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showBg(sprite, "cg1", 600, "", true)) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["<t>scene1.classroom.6</t>", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").playVoice("<t>voice.scene1.classroom.v7</t>");
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene1.classroom.7</t>", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").playVoice("<t>voice.scene1.classroom.v8</t>");
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene1.classroom.8</t>", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").playVoice("<t>voice.scene1.classroom.v9</t>");
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene1.classroom.9</t>", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").showBg(sprite, "bg1", 500, "", true)) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showImg(sprite, "boy2", 340, 640, "fade", 400, 340, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showImg(sprite, "girl1", 940, 640, "fade", 400, 940, "")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["<t>scene1.classroom.10</t>", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").playVoice("<t>voice.scene1.classroom.v11</t>");
        dialog.open(sprite, "<t>char.c2</t>", ["<t>scene1.classroom.11</t>", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").playVoice("<t>voice.scene1.classroom.v12</t>");
        dialog.open(sprite, "<t>char.c1</t>", ["<t>scene1.classroom.12</t>", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").hideImg(sprite, "all", "fade", 300, -200, "")) yield sprite.plot.wait("vnt-fx");
        sprite.active = false;
        if (true) {
            let trans: any = sprite.scene.systems["vtrans"];
            if (trans && !trans.isWorking()) {
                trans.callScene("scene2", null, undefined, "fade", "");
                return;
            }
        }
        sprite.active = false;
    }
}