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
        dialog.open(sprite, "", ["展望台的櫻花樹下，兩人並肩坐在長椅上。太陽正慢慢沉向海面，天空被染成溫暖的金色。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["一陣風吹過。兩人之間安靜了一小會兒。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「剛才在教室裡，你說有話想在這裡跟我說……是什麼事？」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「唔……其實……」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["她深吸了一口氣，把那封粉紅色的信雙手遞了出來。", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").hideImg(sprite, "all", "fade", 300, -200, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showBg(sprite, "cg3", 700, "", true)) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "小晴", ["「那個……這封信，請你收下。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「這是……給我的？」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「嗯。從很久以前開始，我就一直喜歡看你在教室裡認真看書的樣子。也最喜歡放學後，和你一起聊天的時間。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「直接說出來有點不好意思，可是心意我都寫在裡面了。翔太，我喜歡你。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["翔太愣了一下。眼前的小晴滿臉通紅，卻還是直直地看著他。他伸出手，鄭重地接過那封還帶著溫度的信。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「謝謝你，小晴。其實……我一直都在等你說這句話。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「咦……真的嗎？」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「嗯。因為我也很喜歡你。只是我太膽小了，一直不知道該怎麼開口。這封信，我回家一定會好好讀完。」", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").showBg(sprite, "bg3", 500, "", true)) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showImg(sprite, "boy2", 340, 640, "fade", 400, 340, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showImg(sprite, "girl1", 940, 640, "fade", 400, 940, "")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["小晴原本緊繃的表情一下子鬆開，笑得比夕陽還亮。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「那就說定了。你可不能偷看一半就說忘記喔。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「不會的。一字一句，我都會好好看完。」", ]);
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