export class SceneDialogSpriteDialogMsg1 {

    history = [];
    current = [];
    updateToken = 0;
    pendingLines: Array<string> = [];
    pendingMore = false;
    pendingColor = "";
    pendingWeight = "normal";
    pendingSpeed = 50;
    wrapLeadBreak = false;

    defaultX   = 35;
    defaultY   = 45;
    lineHeight = 20;
    wordSpace  = 10;
    blockBottom = 0;

    private measureStyle(weight: string) {
        let msgspr = (this as any).owner;
        let layout = this.fontLayout();
        let obj = msgspr && msgspr.get("display") ? msgspr.get("display").object : null;
        let style = obj && obj.style ? obj.style : null;
        if (style) {
            style.fontFamily = layout.family;
            style.fontSize = layout.size;
            style.fontWeight = weight ? weight : "normal";
            return style;
        }
        return {
            fontFamily: layout.family,
            fontSize: layout.size,
            fontWeight: weight ? weight : "normal",
            fill: layout.color
        };
    }

    private textWidth(text: string, style: any): number {
        if (!text) return 0;
        let pixi: any = (window as any).PIXI;
        let measureStyle = style;
        if (pixi && pixi.TextStyle && !(style instanceof pixi.TextStyle)) {
            measureStyle = new pixi.TextStyle(style);
        }
        let mt = pixi.CanvasTextMetrics.measureText(text, measureStyle);
        return mt && mt.width ? mt.width : 0;
    }

    maxTextWidth(): number {
        let msgspr = (this as any).owner;
        let layout = this.fontLayout();
        let vntSys: any = msgspr && msgspr.scene ? msgspr.scene.sys("vnt") : null;
        let monologue = vntSys && vntSys.isMonologue && vntSys.isMonologue();
        if (monologue) {
            let gamew = msgspr.scene.game.width;
            return Math.max(80, gamew - 80);
        }
        let chatbox = msgspr.scene.sprites["vnt-dialog-box1"];
        let boxObj = chatbox && chatbox.get("display") ? chatbox.get("display").object : null;
        let boxW = boxObj && boxObj.width > 0 ? boxObj.width : 600;
        // Leave the same inset on the right as the text start, and keep clear of the cursor.
        let rightPad = Math.max(40, layout.x);
        return Math.max(40, boxW - layout.x - rightPad);
    }

    linesPerPage(): number {
        let msgspr = (this as any).owner;
        let layout = this.fontLayout();
        let chatbox = msgspr.scene.sprites["vnt-dialog-box1"];
        let boxObj = chatbox && chatbox.get("display") ? chatbox.get("display").object : null;
        let boxH = boxObj && boxObj.height > 0 ? boxObj.height : 160;
        let usable = boxH - layout.y - 28;
        return Math.max(1, Math.floor(usable / layout.lineHeight));
    }

    // Width left on the current line when a styled fragment continues it.
    // -1 means the next fragment starts on a fresh line.
    continuationRemain(): number {
        if (!this.history.length) return -1;
        let last = this.history[this.history.length - 1];
        if (!last || last.nline) return -1;
        let layout = this.fontLayout();
        let x = layout.x;
        for (let i = 0; i < this.history.length; i++) {
            let item = this.history[i];
            if (!item) continue;
            if (item.nline) {
                x = layout.x;
            } else {
                let style = item.spr && item.spr.get("display") ? item.spr.get("display").object.style : this.measureStyle("normal");
                x += this.textWidth(item.content ? item.content : "", style) + this.wordSpace;
            }
        }
        return this.maxTextWidth() - (x - layout.x);
    }

    wrapLines(words: Array<string>, weight: string = "normal"): Array<string> {
        let style = this.measureStyle(weight);
        let maxWidth = this.maxTextWidth();
        let firstWidth = maxWidth;
        this.wrapLeadBreak = false;
        let remain = this.continuationRemain();
        if (remain >= 0) {
            // Too little room for even a short continuation: start the fragment on the next line.
            if (remain < 24) this.wrapLeadBreak = true;
            else firstWidth = remain;
        }
        let lines: Array<string> = [];
        let first = true;
        for (let i = 0; i < words.length; i++) {
            let wrapped = this.wrapLine(words[i] ? words[i] : "", style, maxWidth, first ? firstWidth : maxWidth);
            for (let j = 0; j < wrapped.length; j++) {
                lines.push(wrapped[j]);
                first = false;
            }
        }
        return lines;
    }

    private isClosingPunct(ch: string): boolean {
        return "，。！？、；：）」』】〉》”’…,.!?;:)]}".indexOf(ch) >= 0;
    }

    private isOpeningPunct(ch: string): boolean {
        return "（「『【〈《“‘([{".indexOf(ch) >= 0;
    }

    private wrapLine(text: string, style: any, maxWidth: number, firstMax?: number): Array<string> {
        if (!text) return [""];
        let limit = firstMax != undefined && firstMax > 0 ? firstMax : maxWidth;
        if (this.textWidth(text, style) <= limit) return [text];
        let chars = Array.from(text);
        let lines: Array<string> = [];
        let line = "";
        let breakAt = -1;
        for (let i = 0; i < chars.length; i++) {
            let ch = chars[i];
            let next = line + ch;
            if (line.length > 0 && this.textWidth(next, style) > limit) {
                if (this.isClosingPunct(ch) && Array.from(line).length > 1) {
                    let kept = Array.from(line);
                    let moved = kept.pop();
                    lines.push(kept.join(""));
                    line = moved + ch;
                    limit = maxWidth;
                    breakAt = -1;
                    continue;
                }
                if (breakAt >= 0) {
                    lines.push(line.substring(0, breakAt));
                    line = line.substring(breakAt + 1) + ch;
                } else {
                    let kept = Array.from(line);
                    if (kept.length > 1 && this.isOpeningPunct(kept[kept.length - 1])) {
                        let moved = kept.pop();
                        lines.push(kept.join(""));
                        line = moved + ch;
                    } else {
                        lines.push(line);
                        line = ch;
                    }
                }
                limit = maxWidth;
                breakAt = -1;
                if (line === " ") line = "";
                continue;
            }
            line = next;
            if (ch === " ") breakAt = line.length - 1;
        }
        if (line.length > 0 || lines.length === 0) lines.push(line);
        return lines;
    }

    clearPending() {
        this.pendingLines = [];
        this.pendingMore = false;
    }

    hasPending(): boolean {
        return this.pendingLines && this.pendingLines.length > 0;
    }

    private fontLayout() {
        let msgspr = (this as any).owner;
        let vntSys: any = msgspr && msgspr.scene ? msgspr.scene.sys("vnt") : null;
        let font = vntSys && vntSys.getDialogFont ? vntSys.getDialogFont() : null;
        let size = font && font.size ? font.size : 16;
        return {
            x: font && typeof font.x === "number" ? font.x : this.defaultX,
            y: font && typeof font.y === "number" ? font.y : this.defaultY,
            size: size,
            lineHeight: Math.max(this.lineHeight, Math.round(size * 1.25)),
            family: font && font.family ? font.family : "Verdana",
            color: font && font.color ? font.color : "#ffffff"
        };
    }

    applyFontColor() {
        let layout = this.fontLayout();
        let lines = this.visibleLines();
        for (let i = 0; i < lines.length; i++) {
            let item = lines[i];
            if (!item || !item.spr) continue;
            if (item.customColor) continue;
            item.color = layout.color;
            item.spr.get("display").object.style.fill = layout.color;
        }
    }

    prepareCurrent(words: Array<string>, more: boolean, color: string, weight: string) {
        this.updateToken++;
        let msgspr = (this as any).owner;
        let layout = this.fontLayout();
        let x = layout.x, y = layout.y;
        for (let item of this.current) item.spr.active = false;
        //console.log(this.history);
        for (let i = 0; i < this.history.length; i++) {
            let item = this.history[i];
            item.spr.active = true;
            if (item.spr.nline) {
                x = layout.x;
                y += layout.lineHeight;
                //console.log(x, y);
            } else {
                let mt = PIXI.CanvasTextMetrics.measureText(item.content, item.spr.get("display").object.style);
                x += mt.width + this.wordSpace;
                //console.log(x, y);
            }
        }
        this.current = [];
        let wrapped = this.wrapLines(words, weight);
        if (this.wrapLeadBreak) {
            x = layout.x;
            y += layout.lineHeight;
        }
        for (let i = 0; i < wrapped.length; i++) {
            let line = wrapped[i];
            let txtspr = msgspr.scene.getFreeSprite("vnt-dialog-text1");
            let item: any = {
                spr: txtspr,
                content: line,
                nline: i != wrapped.length - 1 || !more
            }
            let fill = color ? color : layout.color;
            txtspr.get("display").object.text = "";
            txtspr.get("display").object.style.fontFamily = layout.family;
            txtspr.get("display").object.style.fontSize = layout.size;
            txtspr.get("display").object.style.fill = fill;
            txtspr.get("display").object.style.fontWeight = weight;
            item.color = fill;
            item.customColor = !!color;
            txtspr.get("display").object.x = x;
            txtspr.get("display").object.y = y;
            txtspr.active = true;
            this.current.push(item);
            x = layout.x;
            y += layout.lineHeight;
        }
        this.relayout();
    }

    private visibleLines(): Array<any> {
        let lines: Array<any> = [];
        for (let i = 0; i < this.history.length; i++) lines.push(this.history[i]);
        for (let i = 0; i < this.current.length; i++) {
            let item = this.current[i];
            let seen = false;
            for (let j = 0; j < lines.length; j++) {
                if (lines[j] === item || lines[j].spr === item.spr) seen = true;
            }
            if (!seen) lines.push(item);
        }
        return lines;
    }

    relayout() {
        let msgspr = (this as any).owner;
        if (!msgspr || !msgspr.scene) return;
        let lines = this.visibleLines();
        let vntSys: any = msgspr.scene.sys("vnt");
        let monologue = vntSys && vntSys.isMonologue && vntSys.isMonologue();
        let chatbox = msgspr.scene.sprites["vnt-dialog-box1"];
        let boxObj = chatbox && chatbox.get("display") ? chatbox.get("display").object : null;
        let layout = this.fontLayout();
        if (!monologue || !boxObj) {
            let x = layout.x;
            let y = layout.y;
            for (let i = 0; i < lines.length; i++) {
                let item = lines[i];
                if (!item || !item.spr) continue;
                let obj = item.spr.get("display").object;
                obj.x = x;
                obj.y = y;
                if (item.nline) {
                    x = layout.x;
                    y += layout.lineHeight;
                } else {
                    let mt = PIXI.CanvasTextMetrics.measureText(item.content, obj.style);
                    x += mt.width + this.wordSpace;
                }
            }
            this.blockBottom = 0;
            return;
        }
        let gamew = msgspr.scene.game.width;
        let gameh = msgspr.scene.game.height;
        let blockH = Math.max(1, lines.length) * layout.lineHeight;
        let top = (gameh - blockH) / 2;
        for (let i = 0; i < lines.length; i++) {
            let item = lines[i];
            if (!item || !item.spr) continue;
            let obj = item.spr.get("display").object;
            let mt = PIXI.CanvasTextMetrics.measureText(item.content ? item.content : "", obj.style);
            obj.x = (gamew - mt.width) / 2 - boxObj.x;
            obj.y = top + i * layout.lineHeight - boxObj.y;
        }
        this.blockBottom = top + lines.length * layout.lineHeight;
        if (vntSys && vntSys.placeDialogCursor) vntSys.placeDialogCursor();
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

    showPendingPage() {
        if (!this.hasPending()) return;
        let msgspr = (this as any).owner;
        let chatbox = msgspr.scene.sprites["vnt-dialog-box1"];
        let cursor = msgspr.scene.sprites["vnt-dialog-cursor1"];
        let cap = this.linesPerPage();
        let chunk = this.pendingLines.splice(0, cap);
        let last = this.pendingLines.length === 0;
        let more = last ? this.pendingMore : false;
        this.clearHistory();
        for (let item of this.current) {
            if (item && item.spr) item.spr.active = false;
        }
        this.prepareCurrent(chunk, more, this.pendingColor, this.pendingWeight);
        if (cursor) cursor.active = false;
        if (chatbox && chatbox.custom) {
            chatbox.custom.status = "open";
            chatbox.custom.more = more;
            chatbox.custom.i18nShownPage = (chatbox.custom.i18nShownPage || 0) + 1;
        }
        msgspr.active = true;
        let token = this.updateToken;
        let speed = this.pendingSpeed;
        msgspr.scene.timeout(0, () => this.updateText(speed, more, token));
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
            if (this.hasPending()) {
                chatbox.custom.status = "done";
                chatbox.custom.more = false;
                if (updateHistory) this.appendHistory();
                let vntSys: any = spr.scene.sys("vnt");
                let skipping = vntSys && ((vntSys.isSkipping && vntSys.isSkipping())
                    || (vntSys.isReplaying && vntSys.isReplaying()));
                if (skipping) {
                    spr.scene.timeout(0, () => this.showPendingPage());
                } else if (showCursor) {
                    cursor.active = true;
                    if (vntSys && vntSys.placeDialogCursor) vntSys.placeDialogCursor();
                }
                return;
            }
            if (chatbox.custom && chatbox.custom.more) {
                chatbox.custom.status = "more";
                if (updateHistory) this.appendHistory();
                chatbox.code.next();
            } else {
                if (showCursor) {
                    cursor.active = true;
                    let vntCursor: any = spr.scene.sys("vnt");
                    if (vntCursor && vntCursor.placeDialogCursor) vntCursor.placeDialogCursor();
                }
                chatbox.custom.status = "done";
                //this.clearHistory();
                this.current.push(...this.history);
                this.history = [];
            }
        }
    }

}
