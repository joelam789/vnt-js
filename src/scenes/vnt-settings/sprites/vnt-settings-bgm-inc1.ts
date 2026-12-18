export class SceneSettingsSpriteBgmInc1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").adjustSetting("bgm", 0.1);
    }

}
