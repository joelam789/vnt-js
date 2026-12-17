export class SceneDialogSpriteButtonHistory1 {

    onPointerup(spr, event) {
        //console.log("onClick - " + spr.name);
        spr.scene.sys("vnt").showHistoryBox(true);
	}

}
