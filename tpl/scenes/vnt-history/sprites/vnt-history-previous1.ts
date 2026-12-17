export class SceneHistorySpriteButtonPrevious1 {

    onPointerup(spr, event) {
        //console.log("onClick - " + spr.name);
        spr.scene.sys("vnt").historyNextPage(-1);
	}

}
