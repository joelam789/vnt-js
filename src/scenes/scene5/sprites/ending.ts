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
        dialog.open(sprite, "", ["櫻花花瓣在晚風裡輕輕落下。屬於他們的春天，才正要開始。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["「THE END」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["... ...", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["Credits", "美術：Gemini", "音樂：Gemini", "劇本：Gemini", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["程式：Cursor", "時間：2026年12月", ]);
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