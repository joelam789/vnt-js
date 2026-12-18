export class SceneSettingsSpriteButtonCancel1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").cancelSettings();
    }

}
