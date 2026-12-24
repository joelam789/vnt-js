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
        dialog.open(sprite, "", ["夕陽斜斜地照進教室。同學早就走光了，只剩粉筆灰還在光裡慢慢飄。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「呼……今天的筆記總算抄完了。不知不覺，都已經這個時間了。」", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").showImg(sprite, "girl1", 940, 640, "fade", 500, 940, "")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "小晴", ["「翔太！太好了，你還沒走！」", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").changeImg(sprite, "boy1", "boy2", 280, "")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "翔太", ["「小晴？你今天不是有社團活動嗎？怎麼還在這裡？」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「社團剛結束啦。對了，你看這個——」", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").hideImg(sprite, "all", "fade", 300, -200, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showBg(sprite, "cg1", 600, "", true)) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["小晴快步走到書桌旁，雙手舉起兩張車票，眼睛亮得像窗外的海。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「海濱線的車票！聽說海邊車站的櫻花今天正好滿開，傍晚的夕陽也特別漂亮。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「咦，這個時間去嗎？可是……」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「拜託嘛。一個人去看，總覺得有點孤單。而且……我有一些話，想在那個地方跟你說。」", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").showBg(sprite, "bg1", 500, "", true)) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showImg(sprite, "boy2", 340, 640, "fade", 400, 340, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showImg(sprite, "girl1", 940, 640, "fade", 400, 940, "")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["看著她微微泛紅的臉頰，翔太把桌上的課本輕輕合上。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「真是拿你沒辦法。走吧，再不快一點，夕陽就要下山了。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「太好了！那我們現在就出發！」", ]);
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