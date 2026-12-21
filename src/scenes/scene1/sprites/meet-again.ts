export class GamePlot {
    * onUpdate(sprite) {
        let game = sprite.game;
        let scene = sprite.scene;
        let tween = scene.sys("tween");
        let dialog = scene.sys("vnt").getDialog() ? scene.sys("vnt").getDialog().code : null;
        scene.sys("vnt").snapshot();
        if (scene.sys("vnt").showBg(sprite, "bg2", 500, "easeOut", true)) yield sprite.plot.wait("vnt-fx");
        scene.sys("vnt").playBgm("Running_to_the_Gate", 2000);
        if (scene.sys("vnt").showImg(sprite, "miki1", 160, 520, "from-left-right", 400, 60, "easeOut")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "Cindy Lam", ["你周末打算干什么去？", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "Jason Brown", ["我周末看看电视，然后就是去打球。", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").changeImg(sprite, "miki1", "miki2", 400, "easeInOut")) yield sprite.plot.wait("vnt-fx");
        dialog.open(sprite, "Cindy Lam", ["我和你不一样，我就是听听音乐，或者看看书。你喜欢看书吗？", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "Jason Brown", ["我也看，只是看的不多。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "Cindy Lam", ["那你平时喜欢看哪些书呢？", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").transformBright(sprite, "miki2", 0.55, 0, "", true)) yield sprite.plot.wait("vnt-xf");
        dialog.open(sprite, "Jason Brown", ["一些武侠小说呀，比如", "《射雕英雄传》、《神雕侠侣》、", "《书剑恩仇录》、《笑傲江湖》、", "《七剑下天山》、《白发魔女传》。。。", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "Jason Brown", ["还有一些科幻小说，比如", "《八十天环游世界》、《时间机器》、", "《科学怪人》、《太空漫游2001》、", "《指环王》、《哈利波特》...... 等等", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").flash(sprite, "#ffffff", 300, false)) yield sprite.plot.wait("vnt-flash");
        dialog.open(sprite, "Cindy Lam", ["那你读的书还真不少哟！", ]);
        yield sprite.plot.wait();
        dialog.open(sprite, "Jason Brown", ["嘿嘿，算半个小说迷吧", ]);
        yield sprite.plot.wait();
        sprite.active = false;
        scene.spr("night-talk").active = true;
    }
}