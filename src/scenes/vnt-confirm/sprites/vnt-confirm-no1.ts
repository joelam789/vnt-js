export class SceneConfirmSpriteButtonNo1 {

    onPointerup(spr) {
        spr.scene.sys("vnt").answerConfirm(false);
    }

}