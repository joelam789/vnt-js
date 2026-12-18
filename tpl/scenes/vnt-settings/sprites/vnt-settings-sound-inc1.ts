export class SceneSettingsSpriteSoundInc1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").adjustSetting("sound", 0.1);
    }

}
