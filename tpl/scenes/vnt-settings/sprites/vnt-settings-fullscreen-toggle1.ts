export class SceneSettingsSpriteFullscreenToggle1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").toggleSetting("fullscreen");
    }

}
