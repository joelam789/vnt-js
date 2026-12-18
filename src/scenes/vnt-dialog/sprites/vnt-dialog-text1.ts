export class SceneDialogSpriteDialogMsg1 {

    history = [];
    current = [];
    updateToken = 0;

    defaultX   = 35;
    defaultY   = 45;
    lineHeight = 20;
    wordSpace  = 10;

    prepareCurrent(words: Array<string>, more: boolean, color: string, weight: string) {
        this.updateToken++;
        let msgspr = (this as any).owner;
        let x = this.defaultX, y = this.defaultY;
        for (let item of this.current) item.spr.active = false;
        //console.log(this.history);
        for (let i = 0; i < this.history.length; i++) {
            let item = this.history[i];
            item.spr.active = true;
            if (item.spr.nline) {
                x = this.defaultX;
                y += this.lineHeight;
                //console.log(x, y);
            } else {
                let mt = PIXI.CanvasTextMetrics.measureText(item.content, item.spr.get("display").object.style);
                x += mt.width + this.wordSpace;
                //console.log(x, y);
            }
        }
        this.current = [];
        for (let i = 0; i < words.length; i++) {
            let line = words[i];
            let txtspr = msgspr.scene.getFreeSprite("vnt-dialog-text1");
            let item = {
                spr: txtspr,
                content: line,
                nline: i != words.length - 1 || !more
            }
            txtspr.get("display").object.text = "";
            txtspr.get("display").object.style.fill = color;
            txtspr.get("display").object.style.fontWeight = weight;
            txtspr.get("display").object.x = x;
            txtspr.get("display").object.y = y;
            txtspr.active = true;
            this.current.push(item);
            x = this.defaultX;
            y += this.lineHeight;
        }
    }

    disableCurrent() {
        this.updateToken++;
        for (let item of this.current) {
            item.spr.active = false;
            item.spr.get("display").object.text = "";
        }
    }

    enableCurrent() {
        for (let item of this.current) {
            item.spr.active = true;
            item.spr.get("display").object.text = item.content;
        }
    }

    appendHistory() {
        this.history.push(...this.current);
    }

    clearHistory() {
        for (let item of this.history) item.spr.active = false;
        this.history = [];
    }

    updateText(speed:number = 50, more: boolean = false, token?: number) {
        if (token != undefined && token !== this.updateToken) return;
        let msgspr = (this as any).owner;
        let chatbox = msgspr.scene.sprites["vnt-dialog-box1"];
        if (chatbox && chatbox.custom && chatbox.custom.status !== "open") return;
        let vntSys: any = msgspr.scene.sys("vnt");
        let baseSpeed = (typeof speed === "number" && !isNaN(speed)) ? speed : 50;
        let textSpeed = (vntSys && vntSys.getTextSpeed)
            ? (baseSpeed === 50 ? vntSys.getTextSpeed() : baseSpeed * (vntSys.getTextSpeed() / 50))
            : baseSpeed;
        if (!textSpeed || textSpeed < 1) textSpeed = 1;
        if (textSpeed > 100) textSpeed = 100;
        if (vntSys && vntSys.isSkipping && vntSys.isSkipping()) {
            if (chatbox && chatbox.custom) chatbox.custom.more = more;
            this.enableCurrent();
            this.onDisplayDone(false);
            return;
        }
        let curToken = this.updateToken;
        for (let i = 0; i < this.current.length; i++) {
            let item = this.current[i];
            if (item.spr) {
                if (!item.spr.active) item.spr.active = true;
                let displayText = item.spr.get("display").object.text;
                let len = displayText.length;
                if (item.content.length > len) {
                    //let currentText = spr.custom.history ? spr.custom.history : "";
                    item.spr.get("display").object.text = item.content.substr(0, len+1);
                    item.spr.scene.timeout(10 * (100/textSpeed), () => this.updateText(baseSpeed, more, curToken));
                    break;
                } else if (item.content.length == len) {
                    if (i < this.current.length - 1) continue;
                    else {
                        chatbox.custom.more = more;
                        this.onDisplayDone();
                    }
                    
                }
            }
        }
        
    }

    onDisplayDone(showCursor: boolean = true, updateHistory: boolean = true) {
        this.updateToken++;
        let spr = (this as any).owner;
        let chatbox = spr.scene.sprites["vnt-dialog-box1"];
        let cursor = spr.scene.sprites["vnt-dialog-cursor1"];
        if (chatbox && cursor) {
            let vntSys: any = spr.scene.sys("vnt");
            if (vntSys && vntSys.markCurrentLineRead) vntSys.markCurrentLineRead();
            //console.log("onDisplayDone - ", spr.custom);
            if (chatbox.custom && chatbox.custom.more) {
                chatbox.custom.status = "more";
                if (updateHistory) this.appendHistory();
                chatbox.code.next();
            } else {
                if (showCursor) cursor.active = true;
                chatbox.custom.status = "done";
                //this.clearHistory();
                this.current.push(...this.history);
                this.history = [];
            }
        }
    }

}
