export class SceneDialogSpriteButtonBack1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").rollback();
	}

}
