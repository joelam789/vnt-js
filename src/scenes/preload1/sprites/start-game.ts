export class GamePlot {
    * onUpdate(sprite) {
        let game = sprite.game;
        let scene = sprite.scene;
        let tween = scene.sys("tween");
        let dialog = scene.sys("vnt").getDialog() ? scene.sys("vnt").getDialog().code : null;
        scene.sys("vnt").snapshot();
        sprite.active = false;
        sprite.game.loadScene("intro1", (newScene) => {
            if (newScene) {
                newScene.game.scene = newScene;
                newScene.reset();
            }
        });
        return;
        sprite.active = false;
        scene.spr("common-end").active = true;
    }
}