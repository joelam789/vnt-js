export class SceneSettingsSpriteTextSpeedDec1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").adjustSetting("textspeed", -10);
    }

}
