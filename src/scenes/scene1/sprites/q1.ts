export class GamePlot {
    * onUpdate(sprite) {
        let game = sprite.game;
        let scene = sprite.scene;
        let tween = scene.sys("tween");
        let dialog = scene.sys("vnt").getDialog() ? scene.sys("vnt").getDialog().code : null;
        scene.sys("vnt").snapshot();
        if (scene.sys("vnt").transformFocus(sprite, "miki2", 0.55, 0, "", true)) yield sprite.plot.wait("vnt-xf");
        dialog.open(sprite, "Cindy Lam", ["Then guess what kind of books I like to read (times = {times})?", ]);
        yield sprite.plot.wait();
        if (scene.sys("vnt").shake(sprite, 15, 600, "both", false)) yield sprite.plot.wait("vnt-shake");
        sprite.active = false;
        scene.sys("vnt").openPlot("try-to-guess");
        return;
        sprite.active = false;
        scene.spr("q2").active = true;
    }
}