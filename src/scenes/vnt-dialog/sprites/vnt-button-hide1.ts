export class SceneDialogSpriteButtonHide1 {

    onPointerup(spr, event) {
        let vntSys: any = spr.scene.sys("vnt");
        if (!vntSys) return;
        if (vntSys.wasUiJustRestored && vntSys.wasUiJustRestored()) return;
        vntSys.toggleUiHidden();
	}

}
