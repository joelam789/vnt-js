export class SceneDialogSpriteButtonQSave1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").quickSave();
    }

}
