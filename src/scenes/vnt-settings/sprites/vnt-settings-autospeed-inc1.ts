export class SceneSettingsSpriteAutoSpeedInc1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").adjustSetting("autospeed", 1);
    }

}
