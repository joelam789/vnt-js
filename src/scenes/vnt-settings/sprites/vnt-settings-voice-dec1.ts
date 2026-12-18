export class SceneSettingsSpriteVoiceDec1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").adjustSetting("voice", -0.1);
    }

}
