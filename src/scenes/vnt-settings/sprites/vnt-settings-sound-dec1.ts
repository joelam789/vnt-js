export class SceneSettingsSpriteSoundDec1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").adjustSetting("sound", -0.1);
    }

}
