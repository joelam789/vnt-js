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
        dialog.open(sprite, "", ["兩人來到緊鄰海岸的小車站。海風帶著一點鹹味，月台旁的櫻花正一瓣一瓣落下。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「哇，你快看！海面在夕陽底下閃閃發光，真的好美。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「嗯，確實很漂亮。平常搭車經過都沒仔細看過，沒想到這裡這麼好看。」", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").hideImg(sprite, "all", "fade", 300, -200, "")) yield sprite.plot.wait("vnt-fx");
        if (scene.sys("vnt").showBg(sprite, "cg2", 600, "", true)) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["遠方的海岸鐵道上，一班電車正緩緩駛來。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「啊！翔太快看，電車來了！」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「你別靠欄杆太近，海風這麼大，小心被吹跑了。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「才不會呢。對了，我們不用搭這班車。從月台旁邊的小路往上走，有一個能看到整片海灣的展望台。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「好，聽你的。我們去那裡坐一下吧。」", ]);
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