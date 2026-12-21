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
        scene.sys("vnt").playBgm("easy-lemon");
        if (scene.sys("vnt").hideImg(sprite, "all", "", 0, -200, "")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["ready?", ]);
        yield sprite.plot.wait();
        // here you may show some debug log directly
        if (sprite) console.log("current plot - " + sprite.name);
        dialog.open(sprite, "", ["let's start ...", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").showImg(sprite, "miki1", 160, 520, "from-left-right", 400, 60, "easeOut")) yield sprite.plot.wait("vnt-fx");
        scene.sys("vnt").playVoice("v-01");
        dialog.open(sprite, "Cindy Lam", ["\"Hello~\"", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").stopVoice();
        dialog.open(sprite, "Jason Brown", ["\"How are you?\"", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").playVoice("v-02");
        dialog.open(sprite, "Cindy Lam", ["\"I'm good thank you.\"", ]);
        yield sprite.plot.wait();
        scene.sys("vnt").stopVoice();
        dialog.open(sprite, "Jason Brown", ["\"That's great to hear.\"", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").hideImg(sprite, "miki1", "to-left-right", 400, 60, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").transformTint(sprite, "bg1", "#ffccaa", 0, "", true)) yield sprite.plot.wait("vnt-xf");
        dialog.open(sprite, "???", ["So it's the end ... ?", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "???", ["Or still needs something "], 50, true);
        yield sprite.plot.wait();
        dialog.open(sprite, "???", ["more"], 50, true, "#FF0000", "bold");
        yield sprite.plot.wait();
        dialog.open(sprite, "???", [" ... ?"]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["... ...", ]);
        yield sprite.plot.wait();
        sprite.active = false;
        scene.spr("meet-again").active = true;
    }
}