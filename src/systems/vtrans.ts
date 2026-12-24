
export class VntTransition implements OGE2D.Updater {

    name: string = "vtrans";

    private _game: OGE2D.Game = null;
    private _stage: any = null;
    private _dark: PIXI.Sprite = null;
    private _shot: PIXI.Sprite = null;
    private _wipeMask: PIXI.Graphics = null;
    private _wipeProgress: { t: number } = null;
    private _wipeDir: string = "";
    private _wipeBrush: number[] = null;
    private _wipeStrip: number = 2;
    private _wipeDepth: number = 140;
    private _pixi: PIXI.Application = null;
    private _target: string = "";

    init(game: OGE2D.Game): boolean {
        this._game = game;
        this._pixi = game.components["display"].pixi;
        this._stage = game.components["display"].object;

        let rect = new PIXI.Graphics().rect(0, 0, 1, 1).fill(0x0); // black
        let tex = this._pixi.renderer.generateTexture({ target: rect, resolution: 1, textureSourceOptions: { scaleMode: "nearest" } });
        this._dark = new PIXI.Sprite(tex);

        this._dark.scale.set(game.width, game.height);
        return true;
    }

    isWorking(): boolean {
        return this._target && this._target.length > 0;
    }

    getActivePlotName(scene: OGE2D.Scene) {
		for (let spr of scene.spriteList) {
			if (!spr.template) continue;
			if (spr.template == "vnt-plot") {
				if (spr.active) return spr.name;
			}
		}
		return null;
	}

    private bringToFront(obj: any) {
        if (!obj || !this._stage) return;
        if (obj.parent === this._stage) this._stage.removeChild(obj);
        this._stage.addChild(obj);
    }

    private clearWipeMask() {
        if (this._shot) this._shot.mask = null;
        if (this._wipeMask) {
            if (this._wipeMask.parent) this._wipeMask.parent.removeChild(this._wipeMask);
            this._wipeMask.destroy();
            this._wipeMask = null;
        }
        this._wipeProgress = null;
        this._wipeDir = "";
        this._wipeBrush = null;
    }

    private makeBrushOffsets(count: number): number[] {
        let depth = this._wipeDepth;
        let offsets: number[] = [];
        let seed = 91;
        let walk = Math.round(depth * 0.5);
        for (let i = 0; i < count; i++) {
            seed = (seed * 1103515245 + 12345) & 0x7fffffff;
            walk += (seed % 37) - 18;
            if (walk < 0) walk = 0;
            if (walk > depth) walk = depth;
            let bristle = walk;
            if ((seed % 4) === 0) bristle = seed % (depth + 1);
            offsets.push(bristle);
        }
        return offsets;
    }

    private drawBrushWipe(g: PIXI.Graphics, t: number, direction: string) {
        let w = this._game.width;
        let h = this._game.height;
        let strip = this._wipeStrip;
        let depth = this._wipeDepth;
        let vertical = direction === "up" || direction === "down";
        let span = vertical ? w : h;
        let travel = (vertical ? h : w) + depth;
        let front = t * travel - depth;
        let count = Math.ceil(span / strip);
        if (!this._wipeBrush || this._wipeBrush.length !== count) this._wipeBrush = this.makeBrushOffsets(count);
        for (let i = 0; i < count; i++) {
            let pos = i * strip;
            let size = Math.min(strip, span - pos);
            let reach = front + this._wipeBrush[i];
            if (direction === "right") {
                let edge = w - reach;
                if (edge > 0.5) g.rect(0, pos, Math.min(w, edge), size).fill(0xffffff);
            } else if (direction === "up") {
                let edge = h - reach;
                if (edge > 0.5) g.rect(pos, 0, size, Math.min(h, edge)).fill(0xffffff);
            } else if (direction === "down") {
                let edge = Math.max(0, reach);
                if (edge < h - 0.5) g.rect(pos, edge, size, h - edge).fill(0xffffff);
            } else {
                let edge = Math.max(0, reach);
                if (edge < w - 0.5) g.rect(edge, pos, w - edge, size).fill(0xffffff);
            }
        }
    }

    private drawWipeMask(progress: number, direction: string) {
        let g = this._wipeMask;
        if (!g || !this._game) return;
        let w = this._game.width;
        let h = this._game.height;
        let t = progress < 0 ? 0 : (progress > 1 ? 1 : progress);
        g.clear();
        if (direction === "iris") {
            let cx = w / 2;
            let cy = h / 2;
            let radius = Math.sqrt(cx * cx + cy * cy) * t;
            g.rect(0, 0, w, h).fill(0xffffff);
            if (radius > 0) g.circle(cx, cy, radius).cut();
            return;
        }
        this.drawBrushWipe(g, t, direction);
    }

    update(scene: OGE2D.Scene, time: number) {
        if (this._wipeProgress && this._wipeMask) this.drawWipeMask(this._wipeProgress.t, this._wipeDir);
    }

    private clearShot() {
        this.clearWipeMask();
        if (!this._shot) return;
        if (this._shot.parent) this._shot.parent.removeChild(this._shot);
        let tex: any = this._shot.texture;
        this._shot.destroy({ texture: false, textureSource: false } as any);
        if (tex && !tex.destroyed && tex.destroy) tex.destroy(true);
        this._shot = null;
    }

    private cropShotCanvas(fullscr: HTMLCanvasElement): HTMLCanvasElement {
        let gamew = this._game.width;
        let gameh = this._game.height;
        if (fullscr.width == gamew && fullscr.height == gameh) return fullscr;
        let canv = document.createElement("canvas");
        canv.width = gamew;
        canv.height = gameh;
        let sx = (fullscr.width - gamew) / 2;
        let sy = (fullscr.height - gameh) / 2;
        canv.getContext("2d").drawImage(fullscr, sx, sy, gamew, gameh, 0, 0, gamew, gameh);
        return canv;
    }

    private captureShot(): boolean {
        this.clearShot();
        if (!this._pixi || !this._pixi.renderer || !this._pixi.renderer.extract) return false;
        try {
            let fullscr = this._pixi.renderer.extract.canvas({ target: this._pixi.stage }) as HTMLCanvasElement;
            if (!fullscr) return false;
            let canvas = this.cropShotCanvas(fullscr);
            let texture = PIXI.Texture.from(canvas as any, true);
            let shot = new PIXI.Sprite(texture);
            shot.x = 0;
            shot.y = 0;
            shot.width = this._game.width;
            shot.height = this._game.height;
            shot.alpha = 1;
            shot.eventMode = "none";
            this._shot = shot;
            this.bringToFront(shot);
            return true;
        } catch (e) {
            this.clearShot();
            return false;
        }
    }

    private finishTransition() {
        if (this._dark && this._dark.parent) this._stage.removeChild(this._dark);
        this.clearShot();
        let scene = this._game ? this._game.scene : null;
        let plotSprName = scene ? this.getActivePlotName(scene) : null;
        if (plotSprName && scene.spr(plotSprName) && scene.spr(plotSprName).plot) {
            scene.spr(plotSprName).plot.signal("fade-in");
        }
        this._target = "";
    }

    private switchScene(sceneName: string, onReady: ((nextScene: OGE2D.Scene)=>void) | undefined, afterSwitch: (scene: OGE2D.Scene)=>void) {
        let vnt: any = this._game.scene ? this._game.scene.systems["vnt"] : null;
        if (vnt) vnt.stopBgm();
        this._game.loadScene(sceneName, (scene) => {
            if (!scene || this._target != sceneName) {
                this.clearShot();
                if (this._dark && this._dark.parent) this._stage.removeChild(this._dark);
                this._target = "";
                return;
            }
            if (onReady) onReady(scene);
            this._game.scene = scene;
            this._game.scene.reset();
            // The new scene is added above the stage, so put the black cover back on top
            // before the next frame.
            if (this._dark && this._dark.parent) this.bringToFront(this._dark);
            afterSwitch(scene);
        });
    }

    private playFade(sceneName: string, onReady: ((nextScene: OGE2D.Scene)=>void) | undefined, fadeMs: number, mode: string = "both") {
        let fadeInOnly = mode === "in";
        let fadeOutOnly = mode === "out";
        let startSwitch = () => {
            // Keep the black cover until the next scene has finished loading.
            // Removing it here would show the old scene again while the new one loads.
            this._dark.alpha = 1.0;
            this.bringToFront(this._dark);
            this.switchScene(sceneName, onReady, () => {
                if (fadeOutOnly) {
                    this.finishTransition();
                    return;
                }
                let tweenIn: any = this._game.scene.systems["tween"];
                if (!tweenIn) {
                    this.finishTransition();
                    return;
                }
                this._dark.alpha = 1.0;
                this.bringToFront(this._dark);
                tweenIn.get(this._dark).to({alpha: 0.0}, fadeMs).call(() => {
                    this.finishTransition();
                });
            });
        };

        if (fadeInOnly) {
            startSwitch();
            return;
        }

        let tweenOut: any = this._game.scene.systems["tween"];
        if (!tweenOut) {
            this._target = "";
            return;
        }
        this._dark.alpha = 0.0;
        this.bringToFront(this._dark);
        tweenOut.get(this._dark).to({alpha: 1.0}, fadeMs).call(() => {
            startSwitch();
        });
    }

    private playShotTransition(sceneName: string, onReady: ((nextScene: OGE2D.Scene)=>void) | undefined, duration: number, transition: string, direction: string) {
        if (!this.captureShot()) {
            this.playFade(sceneName, onReady, Math.max(1, Math.round(duration / 2)), "both");
            return;
        }
        this.switchScene(sceneName, onReady, () => {
            if (!this._shot) {
                this.finishTransition();
                return;
            }
            this.bringToFront(this._shot);
            let tweenIn: any = this._game.scene ? this._game.scene.systems["tween"] : null;
            if (!tweenIn) {
                this.finishTransition();
                return;
            }
            let ms = Math.max(1, duration);
            if (transition === "wipe") {
                this.clearWipeMask();
                this._wipeMask = new PIXI.Graphics();
                this._wipeMask.eventMode = "none";
                this._wipeDir = direction || "left";
                this._wipeProgress = { t: 0 };
                this._wipeBrush = null;
                this.drawWipeMask(0, this._wipeDir);
                this.bringToFront(this._wipeMask);
                this.bringToFront(this._shot);
                this._shot.mask = this._wipeMask;
                let state = this._wipeProgress;
                let dir = this._wipeDir;
                let tw: any = tweenIn.get(state).to({ t: 1 }, ms);
                let redraw = () => { this.drawWipeMask(state.t, dir); };
                if (tw && typeof tw.on === "function") tw.on("change", redraw);
                else if (tw && typeof tw.addEventListener === "function") tw.addEventListener("change", redraw);
                tw.call(() => {
                    this.drawWipeMask(1, dir);
                    this.finishTransition();
                });
            } else if (transition === "slide") {
                let toX = 0;
                let toY = 0;
                if (direction === "right") toX = this._game.width;
                else if (direction === "up") toY = -this._game.height;
                else if (direction === "down") toY = this._game.height;
                else toX = -this._game.width;
                tweenIn.get(this._shot).to({x: toX, y: toY}, ms).call(() => {
                    this.finishTransition();
                });
            } else {
                this._shot.alpha = 1.0;
                tweenIn.get(this._shot).to({alpha: 0.0}, ms).call(() => {
                    this.finishTransition();
                });
            }
        });
    }

    callScene(sceneName: string, onReady?: (nextScene: OGE2D.Scene)=>void, time?: number, transition?: string, direction?: string) {
        if (this._target && this._target.length > 0) return;
        if (!sceneName || !this._game || !this._game.scene || this._game.scene.name == sceneName) return;

        let kind = transition ? transition.toLowerCase() : "fade";
        if (kind === "dissolve") kind = "crossfade";
        if (kind === "iris" || kind === "circle") {
            kind = "wipe";
            if (!direction) direction = "iris";
        }
        let dir = direction ? direction.toLowerCase() : "";

        this._target = sceneName;
        if (kind === "crossfade" || kind === "slide" || kind === "wipe") {
            let duration = time && time > 0 ? time : 1000;
            this.playShotTransition(sceneName, onReady, duration, kind, dir || "left");
            return;
        }

        if (kind === "fade-in" || kind === "fade-out") {
            let fadeMs = time && time > 0 ? time : 1000;
            this.playFade(sceneName, onReady, fadeMs, kind === "fade-in" ? "in" : "out");
            return;
        }

        let halfMs = time && time > 0 ? Math.max(1, Math.round(time / 2)) : 1000;
        this.playFade(sceneName, onReady, halfMs);
    }

}
