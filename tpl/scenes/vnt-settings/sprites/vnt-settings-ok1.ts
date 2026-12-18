export class SceneSettingsSpriteButtonOK1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").applySettings();
    }

}
