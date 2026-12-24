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
        if (scene.sys("vnt").showBg(sprite, "bg4", undefined, "", false)) yield sprite.plot.wait("vnt-fx");
        scene.sys("vnt").playBgm("The_Long_Way_Back", 1400);
        if (scene.sys("vnt").showBg(sprite, "cg4", 800, "", true)) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "", ["太陽沉進海平線以後，天空轉成深深的藍紫色。路燈一盞一盞亮起來，兩人並肩走在回家的坡道上。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "", ["小晴輕輕碰了碰翔太的手背。他會意地回握住她的手。遠方的海岸線上，亮著暖黃燈光的電車正靜靜駛過。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「嘿嘿，翔太的手好暖和。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「你的手才有點冰呢。傍晚的海風，已經變涼了。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「沒關係，這樣牽著就不冷了。對了，明天放學以後，我們也一起回家好不好？」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "翔太", ["「好啊。不只明天，以後也一起走吧。」", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "小晴", ["「嗯。一言為定喔。」", ]);
        yield sprite.plot.wait();
        sprite.active = false;
        if (true) {
            let trans: any = sprite.scene.systems["vtrans"];
            if (trans && !trans.isWorking()) {
                trans.callScene("scene5", null, undefined, "fade", "");
                return;
            }
        }
        sprite.active = false;
    }
}