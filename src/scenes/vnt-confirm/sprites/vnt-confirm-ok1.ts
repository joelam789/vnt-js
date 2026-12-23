export class SceneConfirmSpriteButtonOK1 {

    onPointerup(spr) {
        spr.scene.sys("vnt").answerConfirm(true);
    }

}