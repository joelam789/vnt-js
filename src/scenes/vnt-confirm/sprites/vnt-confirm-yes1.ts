export class SceneConfirmSpriteButtonYes1 {

    onPointerup(spr) {
        spr.scene.sys("vnt").answerConfirm(true);
    }

}