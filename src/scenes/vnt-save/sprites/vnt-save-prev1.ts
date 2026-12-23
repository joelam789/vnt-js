export class SceneSaveSpriteButtonPrev1 {

    onPointerup(spr, event) {
        spr.scene.sys("vnt").turnSavePage(-1);
    }

}
