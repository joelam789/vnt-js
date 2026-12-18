export class SceneSettingsSpriteSkipUnreadToggle1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").toggleSetting("skipunread");
    }

}
