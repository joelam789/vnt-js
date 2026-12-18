
export class VisualNovelTemplate implements OGE2D.Updater {

	name: string = "vnt";
	
	vnt: any = null;
	vars: any = null;
	scene: OGE2D.Scene = null;
	dialog: OGE2D.Sprite = null;
	savebox: OGE2D.Sprite = null;
	//loadbox: OGE2D.Sprite = null;
	histbox: OGE2D.Sprite = null;
	settingsbox: OGE2D.Sprite = null;
	settingsStorageKey: string = "";
	settingsBackup: any = null;
	histPages: Array<string> = [];
	histPage: number = -1;
	histTextCache: string = "";
	skipMode: boolean = false;
	skipHold: boolean = false;
	skipElapsed: number = 0;
	skipInterval: number = 60;
	autoMode: boolean = false;
	autoElapsed: number = 0;
	autoWaitedVoice: boolean = false;
	autoKeyDown: boolean = false;
	autoVoiceDelay: number = 600;
	readStorageKey: string = "";
	readRecords: { [plotKey: string]: number } = {};
	currentPlotKey: string = "";
	plotLineIndex: number = -1;
	currentLineRead: boolean = false;
	pendingPlot: boolean = false;
	uiHidden: boolean = false;
	hideKeyDown: boolean = false;
	escKeyDown: boolean = false;
	uiRestoreTime: number = 0;
	activeSounds: Array<string> = [];
	activeSoundScales: any = {};
	waitTimer: { sprite: any, remaining: number } = null;
	shakeState: { sprite: any, target: any, origX: number, origY: number, intensity: number, duration: number, elapsed: number, dir: string, waiting: boolean } = null;
	flashOverlay: any = null;
	flashState: { sprite: any, stage: any, duration: number, elapsed: number, fadeIn: number, maxAlpha: number, waiting: boolean } = null;
	bgmFades: Array<{ name: string, from: number, to: number, elapsed: number, duration: number, stopOnDone: boolean }> = [];
	saveitem: OGE2D.Sprite = null;
	loadsave: boolean = false;
	profile: any = null;
	gamepad: any = null;
	keyboard: any = null;
	holdon: boolean = false;

	init(game: OGE2D.Game): boolean {
		//this.clearSavedRecords();
		this.profile = game.components.vnt;
		this.readStorageKey = "vnt-" + (game && game.name ? game.name : "game") + "-read-lines";
		this.loadReadRecords();
		this.settingsStorageKey = "vnt-" + (game && game.name ? game.name : "game") + "-settings";
		this.loadSettings();
		this.bindContextMenu(game);
		this.fitCanvas(game);
		console.log("vnt system is loaded successfully");
		return true;
	}

	activate(scene: OGE2D.Scene) {
		this.stopSound();
		this.cancelShake();
		this.cancelFlash();
		this.flushBgmFades();
		if (this.uiHidden) this.setUiHidden(false);
		this.dialog = null;
		this.histbox = null;
		this.settingsbox = null;
		this.settingsBackup = null;
		this.waitTimer = null;
		this.histPages = [];
		this.histPage = -1;
		this.histTextCache = "";
		this.skipMode = false;
		this.skipHold = false;
		this.skipElapsed = 0;
		this.autoMode = false;
		this.autoElapsed = 0;
		this.autoWaitedVoice = false;
		this.autoKeyDown = false;
		this.currentPlotKey = "";
		this.plotLineIndex = -1;
		this.currentLineRead = false;
		this.pendingPlot = false;
		this.uiHidden = false;
		this.hideKeyDown = false;
		this.escKeyDown = false;
		this.uiRestoreTime = 0;
		this.holdon = false;
		this.scene = scene;
		this.gamepad = scene.systems["gamepad"];
		this.keyboard = scene.systems["keyboard"];
		this.vars = scene.components["vars"];
		this.vnt = scene.components["vnt"];
		if (this.vnt) {
			if (this.vnt.dialog) this.dialog = scene.sprites[this.vnt.dialog];
			if (this.vnt.savebox) this.savebox = scene.sprites[this.vnt.savebox];
			if (this.vnt.history && this.vnt.history.box) this.histbox = scene.sprites[this.vnt.history.box];
			if (this.vnt.settingsbox) this.settingsbox = scene.sprites[this.vnt.settingsbox];
			//if (this.vnt.loadbox) this.loadbox = scene.sprites[this.vnt.loadbox];
			console.log(this.vnt.history ? this.vnt.history.box : undefined);
			console.log(this.histbox);
			if (!this.vnt.times) this.vnt.times = 1;
			else this.vnt.times += 1;
			this.ensureHistory();
			this.updateSkipButtonState();
			this.updateAutoButtonState();
		}
		this.fitCanvas(scene ? scene.game : null);
	}

	// Called by the engine when any sprite becomes active.
	enable(sprite: OGE2D.Sprite) {
		if (!sprite || sprite.template != "vnt-plot") return;
		// Save points restart a plot from its beginning, so plot history resets here.
		this.clearPlotHistory();
		this.pendingPlot = false;
		this.currentPlotKey = this.getPlotKey(sprite);
		this.plotLineIndex = -1;
	}

	// Called by the engine when any sprite becomes inactive.
	disable(sprite: OGE2D.Sprite) {
		if (!sprite || sprite.template != "vnt-plot") return;
		// Finished (or aborted) plot: fold its lines into scene history.
		this.commitPlotHistory();
		if (this.currentPlotKey === this.getPlotKey(sprite)) {
			this.currentPlotKey = "";
			this.plotLineIndex = -1;
		}
	}

	ensureHistory() {
		if (!this.vnt) return null;
		if (!this.vnt.history || typeof this.vnt.history != "object") {
			this.vnt.history = { plot: "", scene: "" };
		}
		if (typeof this.vnt.history.plot != "string") this.vnt.history.plot = "";
		if (typeof this.vnt.history.scene != "string") this.vnt.history.scene = "";
		return this.vnt.history;
	}

	clearPlotHistory() {
		let history = this.ensureHistory();
		if (history) history.plot = "";
	}

	commitPlotHistory() {
		let history = this.ensureHistory();
		if (!history) return;
		if (history.plot && history.plot.length > 0) {
			history.scene += history.plot;
		}
		history.plot = "";
	}

	// Append one dialog beat (speaker + lines) to the current plot history.
	appendDialogHistory(speaker: string, words: Array<string>) {
		let history = this.ensureHistory();
		if (!history) return;
		let lines = words && words.length > 0 ? words : [""];
		let body = lines.join("\n");
		let entry = speaker && speaker.length > 0
			? (speaker + "\n" + body + "\n\n")
			: (body + "\n\n");
		history.plot += entry;
	}

	// Full text for the history UI: completed plots + in-progress plot.
	getHistoryText(): string {
		let history = this.ensureHistory();
		if (!history) return "";
		return (history.scene || "") + (history.plot || "");
	}

	update(scene: OGE2D.Scene, time: number) {
		this.handleKeyboard(scene);
		this.updateEscape(scene);
		this.updateUiHide(scene);
		this.updateSkip(scene, time);
		this.updateWait(scene, time);
		this.updateShake(scene, time);
		this.updateFlash(scene, time);
		this.updateBgmFade(scene, time);
		this.updateAuto(scene, time);
	}

	private bindContextMenu(game: OGE2D.Game) {
		let win: any = window as any;
		if (win.__vntContextMenuBound) return;
		win.__vntContextMenuBound = true;
		document.addEventListener("contextmenu", (event) => {
			let container = game && game.container ? game.container : null;
			if (container && event.target && !container.contains(event.target as Node)) return;
			let activeScene = game ? game.scene : null;
			let vntSys: any = activeScene ? activeScene.sys("vnt") : null;
			if (vntSys && vntSys.canToggleUiHidden && vntSys.canToggleUiHidden()) {
				event.preventDefault();
				vntSys.toggleUiHidden();
			}
		});
		let onFullscreenChange = () => {
			let activeScene = game ? game.scene : null;
			let vntSys: any = activeScene ? activeScene.sys("vnt") : null;
			if (vntSys && vntSys.fitCanvas) vntSys.fitCanvas(game);
			if (vntSys && vntSys.settingsbox && vntSys.settingsbox.active && vntSys.refreshSettingsUI) {
				vntSys.refreshSettingsUI();
			}
		};
		document.addEventListener("fullscreenchange", onFullscreenChange);
		document.addEventListener("webkitfullscreenchange", onFullscreenChange);
		document.addEventListener("mozfullscreenchange", onFullscreenChange);
		document.addEventListener("MSFullscreenChange", onFullscreenChange);
		document.addEventListener("fullscreenerror", onFullscreenChange);
		let onResize = () => {
			let activeScene = game ? game.scene : null;
			let vntSys: any = activeScene ? activeScene.sys("vnt") : null;
			if (vntSys && vntSys.fitCanvas) vntSys.fitCanvas(game);
		};
		window.addEventListener("resize", onResize);
		window.addEventListener("orientationchange", onResize);
	}

	isFullscreen(): boolean {
		let doc: any = document as any;
		return !!(doc && (doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement));
	}

	private getGameCanvas(gameArg?: OGE2D.Game): HTMLCanvasElement {
		let game: any = gameArg || (this.scene ? this.scene.game : null);
		let disp: any = game && game.components ? game.components["display"] : null;
		if (disp && disp.pixi && disp.pixi.canvas) return disp.pixi.canvas;
		if (game && game.container && game.container.querySelector) {
			return game.container.querySelector("canvas");
		}
		return null;
	}

	fitCanvas(gameArg?: OGE2D.Game) {
		let game: any = gameArg || (this.scene ? this.scene.game : null);
		let canvas: any = this.getGameCanvas(game);
		if (!canvas) return;
		let gw = (game && game.width) || canvas.width || 1280;
		let gh = (game && game.height) || canvas.height || 720;
		let vw = window.innerWidth || (document.documentElement ? document.documentElement.clientWidth : 0) || screen.width || gw;
		let vh = window.innerHeight || (document.documentElement ? document.documentElement.clientHeight : 0) || screen.height || gh;
		let scale = Math.min(vw / gw, vh / gh);
		if (!scale || scale <= 0) scale = 1;
		canvas.style.width = Math.floor(gw * scale) + "px";
		canvas.style.height = Math.floor(gh * scale) + "px";
	}

	setFullscreen(enable: boolean) {
		let doc: any = document as any;
		if (!doc) return;
		if (enable) {
			if (this.isFullscreen()) return;
			let game: any = this.scene ? this.scene.game : null;
			let target: any = (game && game.container) || this.getGameCanvas() || doc.documentElement;
			if (!target) return;
			let req = target.requestFullscreen || target.webkitRequestFullscreen || target.mozRequestFullScreen || target.msRequestFullscreen;
			if (req) {
				try {
					let result = req.call(target);
					if (result && typeof result.then === "function") {
						result.then(() => {
							this.fitCanvas();
							if (this.settingsbox && this.settingsbox.active) this.refreshSettingsUI();
						}, () => {
							this.fitCanvas();
							if (this.settingsbox && this.settingsbox.active) this.refreshSettingsUI();
						});
					}
				} catch (e) {}
			}
		} else {
			if (!this.isFullscreen()) return;
			let exit = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen || doc.msExitFullscreen;
			if (exit) {
				try {
					let result = exit.call(doc);
					if (result && typeof result.then === "function") {
						result.then(() => {
							this.fitCanvas();
							if (this.settingsbox && this.settingsbox.active) this.refreshSettingsUI();
						}, () => {
							this.fitCanvas();
							if (this.settingsbox && this.settingsbox.active) this.refreshSettingsUI();
						});
					}
				} catch (e) {}
			}
		}
	}

	isUiHidden(): boolean {
		return this.uiHidden;
	}

	wasUiJustRestored(): boolean {
		return Date.now() - this.uiRestoreTime < 250;
	}

	canToggleUiHidden(): boolean {
		if (!this.scene || this.scene.paused) return false;
		if (this.savebox && this.savebox.active) return false;
		if (this.histbox && this.histbox.active) return false;
		if (this.settingsbox && this.settingsbox.active) return false;
		if (this.isAnswering()) return false;
		let vtrans: any = this.scene.systems["vtrans"];
		if (vtrans && vtrans.isWorking && vtrans.isWorking()) return false;
		return this.uiHidden || this.isTalking();
	}

	setUiHidden(hidden: boolean) {
		let next = !!hidden;
		if (next && !this.canToggleUiHidden()) return;
		if (next === this.uiHidden) return;
		this.uiHidden = next;
		let dialogObj = this.dialog && this.dialog.get("display") ? this.dialog.get("display").object : null;
		if (next) {
			this.stopSkip();
			this.stopAuto();
			if (dialogObj) dialogObj.visible = false;
		} else {
			this.uiRestoreTime = Date.now();
			if (dialogObj && this.dialog && this.dialog.active) dialogObj.visible = true;
		}
	}

	toggleUiHidden() {
		this.setUiHidden(!this.uiHidden);
	}

	private updateUiHide(scene: OGE2D.Scene) {
		if (this.uiHidden && (!scene || scene.paused || !this.isTalking() || this.isAnswering()
			|| (this.savebox && this.savebox.active) || (this.histbox && this.histbox.active) || (this.settingsbox && this.settingsbox.active))) {
			this.setUiHidden(false);
		}
		let hDown = !!(this.keyboard && this.keyboard.keys
			&& (this.keyboard.keys["h"] || this.keyboard.keys["H"]));
		if (hDown && !this.hideKeyDown && this.canToggleUiHidden()) {
			this.toggleUiHidden();
		}
		this.hideKeyDown = hDown;
	}

	private updateEscape(scene: OGE2D.Scene) {
		let escDown = !!(this.keyboard && this.keyboard.keys && this.keyboard.keys["Escape"]);
		if (escDown && !this.escKeyDown && scene && !scene.paused) {
			let vtrans: any = scene.systems ? scene.systems["vtrans"] : null;
			let busy = !!(vtrans && vtrans.isWorking && vtrans.isWorking());
			if (!busy) {
				if (this.settingsbox && this.settingsbox.active) {
					this.cancelSettings();
				} else if (this.savebox && this.savebox.active) {
					this.showSaveBox(false);
				} else if (this.histbox && this.histbox.active) {
					this.showHistoryBox(false);
				} else if (this.uiHidden) {
					this.setUiHidden(false);
				} else if (this.settingsbox
					&& scene.name !== "preload1" && scene.name !== "vnt-preload"
					&& (!this.profile || this.profile.controllable !== false)) {
					this.showSettingsBox(true);
				}
			}
		}
		this.escKeyDown = escDown;
	}

	isSkipping(): boolean {
		return this.skipMode || this.skipHold;
	}

	getTextSpeed(): number {
		let prof = (this.scene && this.scene.game && this.scene.game.components && this.scene.game.components["vnt"]) || this.profile;
		let val = prof && typeof prof.textSpeed === "number" && !isNaN(prof.textSpeed) ? prof.textSpeed : 50;
		return val < 1 ? 1 : (val > 100 ? 100 : val);
	}

	setTextSpeed(speed: number) {
		let val = typeof speed === "number" && !isNaN(speed) ? speed : 50;
		val = val < 1 ? 1 : (val > 100 ? 100 : val);
		if (this.profile) this.profile.textSpeed = val;
		if (this.scene && this.scene.game && this.scene.game.components && this.scene.game.components["vnt"]) {
			this.scene.game.components["vnt"].textSpeed = val;
		}
	}

	getAutoSpeed(): number {
		let prof = (this.scene && this.scene.game && this.scene.game.components && this.scene.game.components["vnt"]) || this.profile;
		let val = prof && typeof prof.autoSpeed === "number" && !isNaN(prof.autoSpeed) ? prof.autoSpeed : 1.0;
		return val < 0.2 ? 0.2 : (val > 5.0 ? 5.0 : val);
	}

	setAutoSpeed(multiplier: number) {
		let val = typeof multiplier === "number" && !isNaN(multiplier) ? multiplier : 1.0;
		val = val < 0.2 ? 0.2 : (val > 5.0 ? 5.0 : val);
		if (this.profile) this.profile.autoSpeed = val;
		if (this.scene && this.scene.game && this.scene.game.components && this.scene.game.components["vnt"]) {
			this.scene.game.components["vnt"].autoSpeed = val;
		}
	}

	isSkipUnreadAllowed(): boolean {
		let prof = (this.scene && this.scene.game && this.scene.game.components && this.scene.game.components["vnt"]) || this.profile;
		return !!(prof && prof.skipUnread === true);
	}

	setSkipUnread(enabled: boolean) {
		let val = !!enabled;
		if (this.profile) this.profile.skipUnread = val;
		if (this.scene && this.scene.game && this.scene.game.components && this.scene.game.components["vnt"]) {
			this.scene.game.components["vnt"].skipUnread = val;
		}
	}

	private getPlotKey(plotspr: any): string {
		let sceneName = plotspr && plotspr.scene ? plotspr.scene.name : (this.scene ? this.scene.name : "");
		let plotName = plotspr ? plotspr.name : "";
		return sceneName && plotName ? (sceneName + ":" + plotName) : "";
	}

	private loadReadRecords() {
		this.readRecords = {};
		if (!this.readStorageKey) return;
		try {
			let raw = localStorage.getItem(this.readStorageKey);
			if (raw) {
				let parsed = JSON.parse(raw);
				if (parsed && typeof parsed === "object") this.readRecords = parsed;
			}
		} catch (e) { /* ignore corrupt storage */ }
	}

	private saveReadRecords() {
		if (!this.readStorageKey) return;
		try {
			localStorage.setItem(this.readStorageKey, JSON.stringify(this.readRecords));
		} catch (e) { /* ignore quota errors */ }
	}

	clearReadRecords() {
		this.readRecords = {};
		this.currentLineRead = false;
		if (this.readStorageKey) localStorage.removeItem(this.readStorageKey);
	}

	isLineRead(plotKey: string, lineIndex: number): boolean {
		if (!plotKey || lineIndex < 0) return false;
		let maxIdx = this.readRecords[plotKey];
		return typeof maxIdx === "number" && lineIndex <= maxIdx;
	}

	canSkipCurrentLine(): boolean {
		if (this.isSkipUnreadAllowed()) return true;
		// Between plots or before the new plot's first dialog.open(), allow skip to
		// stay active; onDialogOpen() will stop it if line 0 is unread.
		if (this.plotLineIndex < 0) return true;
		return this.currentLineRead;
	}

	onDialogOpen(plotspr: any) {
		let key = this.getPlotKey(plotspr);
		if (key !== this.currentPlotKey) {
			this.currentPlotKey = key;
			this.plotLineIndex = -1;
		}
		this.plotLineIndex++;
		this.currentLineRead = this.isLineRead(key, this.plotLineIndex);
		if (this.isSkipping() && !this.canSkipCurrentLine()) {
			this.stopSkip();
		}
	}

	markCurrentLineRead() {
		if (!this.currentPlotKey || this.plotLineIndex < 0) return;
		let prev = this.readRecords[this.currentPlotKey];
		if (typeof prev !== "number" || this.plotLineIndex > prev) {
			this.readRecords[this.currentPlotKey] = this.plotLineIndex;
			this.saveReadRecords();
		}
		this.currentLineRead = true;
	}

	setSkip(enabled: boolean) {
		let next = !!enabled;
		if (next && this.isTalking() && !this.canSkipCurrentLine()) return;
		if (next === this.skipMode) return;
		this.skipMode = next;
		this.skipElapsed = 0;
		if (this.isSkipping()) this.onSkipStarted();
		else this.onSkipEnded();
	}

	toggleSkip() {
		this.setSkip(!this.skipMode);
	}

	stopSkip() {
		let wasSkipping = this.isSkipping();
		this.skipMode = false;
		this.skipHold = false;
		this.skipElapsed = 0;
		if (wasSkipping) this.onSkipEnded();
	}

	private onSkipStarted() {
		this.stopAuto();
		this.stopVoice();
		this.updateSkipButtonState();
	}

	private onSkipEnded() {
		this.updateSkipButtonState();
		// Restore the next-line indicator if skip stopped on a completed line.
		if (this.scene && this.isTalking() && !this.isAnswering()) {
			let chatbox: any = this.dialog;
			let status = chatbox && chatbox.custom ? chatbox.custom.status : "";
			let cursor = this.scene.sprites["vnt-dialog-cursor1"];
			if (status === "done" && cursor) cursor.active = true;
		}
	}

	private updateSkipButtonState() {
		if (!this.scene) return;
		let btn = this.scene.spr("vnt-button-skip1");
		let btnObj = btn && btn.get("display") ? btn.get("display").object : null;
		if (!btnObj || !btnObj.style) return;
		let active = this.isSkipping();
		btnObj.style.fill = active ? "#cc0000" : "#000000";
		btnObj.style.fontWeight = active ? "bold" : "normal";
	}

	private updateSkip(scene: OGE2D.Scene, time: number) {
		let blocked = !scene || scene.paused
			|| this.uiHidden
			|| (this.savebox && this.savebox.active)
			|| (this.histbox && this.histbox.active)
			|| (this.settingsbox && this.settingsbox.active)
			|| this.isAnswering()
			|| (!this.getActivePlotName() && !this.pendingPlot)
			|| (this.isTalking() && !this.canSkipCurrentLine());
		let vtrans: any = scene ? scene.systems["vtrans"] : null;
		if (vtrans && vtrans.isWorking && vtrans.isWorking()) blocked = true;
		if (this.profile && this.profile.controllable === false) blocked = true;

		let wasSkipping = this.isSkipping();
		let ctrlDown = !blocked && !!(this.keyboard && this.keyboard.keys && this.keyboard.keys["Control"]);
		if (blocked) this.skipMode = false;
		this.skipHold = ctrlDown;

		if (!this.isSkipping()) {
			if (wasSkipping) this.onSkipEnded();
			this.skipElapsed = 0;
			return;
		}
		if (!wasSkipping) this.onSkipStarted();

		// Fast-forward active bg/portrait tweens without modifying psr parsers.
		let tweenSys: any = scene.systems["tween"];
		let tweenCls = tweenSys && tweenSys.getTween ? tweenSys.getTween() : null;
		if (tweenCls && tweenCls.tick) {
			tweenCls.tick(Math.max(time * 10, 200), false);
		}

		if (this.isTalking() && this.plotLineIndex >= 0) {
			let chatbox: any = this.dialog;
			let status = chatbox && chatbox.custom ? chatbox.custom.status : "";
			if (status === "open") {
				let chatmsg = scene.sprites["vnt-dialog-text1"];
				if (chatmsg && chatmsg.code) {
					chatmsg.code.enableCurrent();
					chatmsg.code.onDisplayDone(false);
				}
				this.skipElapsed = 0;
				return;
			}
			if (status === "done") {
				this.skipElapsed += time;
				if (this.skipElapsed >= this.skipInterval) {
					this.skipElapsed = 0;
					chatbox.code.next();
				}
			}
		}
	}

	isAuto(): boolean {
		return this.autoMode;
	}

	setAuto(enabled: boolean) {
		let next = !!enabled;
		if (next === this.autoMode) return;
		if (next) this.stopSkip();
		this.autoMode = next;
		this.autoElapsed = 0;
		this.autoWaitedVoice = false;
		this.updateAutoButtonState();
	}

	toggleAuto() {
		this.setAuto(!this.autoMode);
	}

	stopAuto() {
		if (!this.autoMode) {
			this.autoElapsed = 0;
			this.autoWaitedVoice = false;
			return;
		}
		this.autoMode = false;
		this.autoElapsed = 0;
		this.autoWaitedVoice = false;
		this.updateAutoButtonState();
	}

	private isVoicePlaying(): boolean {
		if (!this.scene || !this.vnt || !this.vnt.voice) return false;
		let audio = this.scene.game ? this.scene.game.lib("audio") : null;
		let sound: any = audio && audio.sounds ? audio.sounds[this.vnt.voice] : null;
		if (!sound) return false;
		if (typeof sound.isPlaying === "function") return sound.isPlaying();
		return !!(sound._gains && sound._gains.size > 0);
	}

	private getAutoDelay(scene: OGE2D.Scene): number {
		let textLen = 0;
		let chatmsg = scene ? scene.sprites["vnt-dialog-text1"] : null;
		let items = chatmsg && chatmsg.code ? chatmsg.code.current : null;
		if (items && items.length > 0) {
			for (let item of items) {
				if (item && item.content) textLen += item.content.length;
			}
		}
		return Math.min(5000, Math.max(1000, 800 + textLen * 50));
	}

	private updateAutoButtonState() {
		if (!this.scene) return;
		let btn = this.scene.spr("vnt-button-auto1");
		let btnObj = btn && btn.get("display") ? btn.get("display").object : null;
		if (!btnObj || !btnObj.style) return;
		let active = this.isAuto();
		btnObj.style.fill = active ? "#0066cc" : "#000000";
		btnObj.style.fontWeight = active ? "bold" : "normal";
	}

	private updateAuto(scene: OGE2D.Scene, time: number) {
		let blocked = !scene || scene.paused
			|| this.uiHidden
			|| (this.savebox && this.savebox.active)
			|| (this.histbox && this.histbox.active)
			|| (this.settingsbox && this.settingsbox.active)
			|| this.isAnswering()
			|| (!this.getActivePlotName() && !this.pendingPlot);
		let vtrans: any = scene ? scene.systems["vtrans"] : null;
		if (vtrans && vtrans.isWorking && vtrans.isWorking()) blocked = true;
		if (this.profile && this.profile.controllable === false) blocked = true;

		let aDown = !!(this.keyboard && this.keyboard.keys
			&& (this.keyboard.keys["a"] || this.keyboard.keys["A"]));
		if (aDown && !this.autoKeyDown && !blocked && this.isTalking()) {
			this.toggleAuto();
		}
		this.autoKeyDown = aDown;

		if (blocked || this.isSkipping()) {
			this.stopAuto();
			return;
		}
		if (!this.autoMode) return;

		if (!this.isTalking() || this.plotLineIndex < 0) {
			this.autoElapsed = 0;
			this.autoWaitedVoice = false;
			return;
		}

		let chatbox: any = this.dialog;
		let status = chatbox && chatbox.custom ? chatbox.custom.status : "";
		if (status !== "done") {
			this.autoElapsed = 0;
			this.autoWaitedVoice = false;
			return;
		}

		if (this.isVoicePlaying()) {
			this.autoWaitedVoice = true;
			this.autoElapsed = 0;
			return;
		}

		if (this.waitTimer || (this.shakeState && this.shakeState.waiting) || (this.flashState && this.flashState.waiting)) {
			this.autoElapsed = 0;
			return;
		}

		let baseDelay = this.autoWaitedVoice ? this.autoVoiceDelay : this.getAutoDelay(scene);
		let delay = baseDelay / this.getAutoSpeed();
		this.autoElapsed += time;
		if (this.autoElapsed >= delay) {
			this.autoElapsed = 0;
			this.autoWaitedVoice = false;
			chatbox.code.next();
		}
	}

	onSceneMapClick(scene, event) {
        //let pos = event.data.getLocalPosition(scene.components["display"].object);
        //console.log("scene onPointerdown: " + scene.name + " - x=" + pos.x + " , y=" + pos.y);
		if (this.settingsbox && this.settingsbox.active) return;
		if (this.uiHidden) {
			this.setUiHidden(false);
			return;
		}
		if (this.isSkipping() || this.isAuto()) {
			this.stopSkip();
			this.stopAuto();
			return;
		}
        if (this.dialog && this.dialog.active) {
			this.dialog.code.next();
		}
	}

	openPlot(plotName) {
		let targetScene = this.scene;
		if (!targetScene) return;
		this.pendingPlot = true;
		targetScene.timeout(50, () => {
			this.pendingPlot = false;
			let spr = targetScene.spr(plotName);
			if (spr) spr.active = true;
		});
	}

	closeAllPlots() {
		for (let spr of this.scene.spriteList) {
			if (!spr.template) continue;
			if (spr.template == "vnt-plot") {
				if (spr.active) spr.active = false;
			}
		}
	}

	setToCenter(...sprs) {
		if (!this.scene) return;
		for (let spr of sprs) {
			spr.get("display").object.x = this.scene.game.width / 2;
			spr.get("display").object.y = this.scene.game.height / 2;
		}
	}

	openPreload(nextPlotName: string, preloadScenes: Array<string>) {
		if (!this.scene) return;
		let bg1 = this.scene.spr("vnt-preload-bg1");
		let bar1 = this.scene.spr("vnt-preload-bar1");
		let num1 = this.scene.spr("vnt-preload-num1");
		if (bg1 && bar1 && num1) {
			this.setToCenter(bg1, bar1, num1);
			bar1.code.nextPlotName = nextPlotName;
			bar1.code.preloadScenes = preloadScenes;
			bg1.active = true;
			num1.active = true;
			bar1.active = true;
		}
	}

	closePreload() {
		if (!this.scene) return;
		let bg1 = this.scene.spr("vnt-preload-bg1");
		let bar1 = this.scene.spr("vnt-preload-bar1");
		let num1 = this.scene.spr("vnt-preload-num1");
		if (bg1 && bar1 && num1) {
			bg1.active = false;
			num1.active = false;
			bar1.active = false;
		}
	}

	getDataNamePrefix() {
		return "vnt-" + this.scene.game.name + "-";
	}

	createTempPreviewCanvas(): HTMLCanvasElement {
		let gamew = this.scene.game.get("display").width;
        let gameh = this.scene.game.get("display").height;
		let canv = document.createElement("canvas");
        canv.id = "temp-canvas";
        canv.style.position = "absolute";
        canv.style.left = "250px";
        canv.style.top = "140px";
		canv.style.zIndex = "10";
		return canv;
	}

	screenshot() {

        let spr = this.savebox;

        let oldOne = document.getElementById("temp-canvas");
        if (oldOne) document.getElementById("game").removeChild(oldOne);

        let pixi = spr.game.get("display").pixi;
        let gamew = spr.game.get("display").width;
		let gameh = spr.game.get("display").height;
		
        // Pixi v8: extract moved off renderer.plugins onto renderer.extract
        let fullscr = pixi.renderer.extract.canvas({ target: pixi.stage }) as HTMLCanvasElement;

		let canv = this.createTempPreviewCanvas();
        canv.width = gamew * 3 / 8;
		canv.height = gameh * 3 / 8;
        canv.getContext("2d")
            .drawImage(fullscr, (fullscr.width-gamew)/2, (fullscr.height-gameh)/2,
                        gamew, gameh, 0, 0, canv.width, canv.height);
		
		let imgData = canv.toDataURL("image/jpeg", 1.0);
		localStorage.setItem(this.getDataNamePrefix() + "current-screenshot", imgData);

    }

	snapshot() {
		let newOne = { 
			bg: this.vnt && this.vnt.bg ? this.vnt.bg : null,
			bgm: this.vnt && this.vnt.bgm ? this.vnt.bgm : null,
			vnt: JSON.parse(JSON.stringify(this.scene.components["vnt"])),
			gvnt: JSON.parse(JSON.stringify(this.scene.game.components["vnt"])),
			vars: JSON.parse(JSON.stringify(this.scene.components["vars"])),
			gvars: JSON.parse(JSON.stringify(this.scene.game.components["vars"])),
			scene: this.scene ? this.scene.name : "",
			plot: "",
			displays: []
		};
		for (let spr of this.scene.spriteList) {
			if (!spr.template) continue;
			if (spr.template == "vnt-plot") {
				if (spr.active) newOne.plot = spr.name;
				continue;
			} else if (spr.template == "vnt-bg" || spr.template == "vnt-img") {
				let pixiSpr = spr.get("display").object;
				//console.log(spr.name, spr.active);
				let display = {
					spr: spr.name,
					active: spr.active,
					x: pixiSpr.x,
					y: pixiSpr.y,
					angle: pixiSpr.angle,
					alpha: pixiSpr.alpha,
					zIndex: pixiSpr.zIndex,
					visible: pixiSpr.visible,
					scale: {
						x: pixiSpr.scale.x,
						y: pixiSpr.scale.y
					},
					anchor: {
						x: pixiSpr.anchor.x,
						y: pixiSpr.anchor.y
					}
				};
				newOne.displays.push(display);
				continue;
			}
			
		}
		this.scene.game.components["snapshot"] = newOne;
		return newOne;
	}

	getSnapshot() {
		return this.scene.game.components.snapshot;
	}

	restoreSnapshot(oldOne: any) {
		//console.log(oldOne);
		if (!this.scene || !oldOne) return;
		this.setUiHidden(false);
		this.waitTimer = null;
		this.cancelShake();
		this.cancelFlash();
		this.flushBgmFades();
		this.stopSound();
		this.stopSkip();
		this.stopAuto();
		this.pendingPlot = false;
		this.currentPlotKey = "";
		this.plotLineIndex = -1;
		this.currentLineRead = false;
		if (oldOne.scene && oldOne.scene != this.scene.name) {
			this.stopBgm();
			this.closeAllPlots();
			this.scene.game.loadScene(oldOne.scene, (sceneObj) => {
				if (sceneObj) sceneObj.game.scene = sceneObj;
				let vntx = sceneObj.sys("vnt") as any;
				if (vntx) vntx.restoreSnapshot(oldOne);
			});
			return;
		}
		if (this.scene) this.scene.reset();
		if (oldOne.bgm) this.playBgm(oldOne.bgm);
		else this.stopBgm();
		if (!oldOne.displays || oldOne.displays.length <= 0) return;
		for (let display of oldOne.displays) {
			let spr = this.scene.spr(display.spr);
			let pixiSpr = spr ? spr.get("display").object : null;
			if (pixiSpr) {
				pixiSpr.x = display.x;
				pixiSpr.y = display.y;
				pixiSpr.angle = display.angle;
				pixiSpr.alpha = display.alpha;
				pixiSpr.zIndex = display.zIndex;
				pixiSpr.visible = display.visible;
				pixiSpr.scale.x = display.scale.x;
				pixiSpr.scale.y = display.scale.y;
				pixiSpr.anchor.x = display.anchor.x;
				pixiSpr.anchor.y = display.anchor.y;
			}
			if (spr) spr.active = display.active;
			
		}
		let activeBg = null;
		let activePlot = null;
		for (let spr of this.scene.spriteList) {
			if (oldOne.plot) {
				if (spr.template && spr.template == "vnt-plot") {
					spr.active = false;
					if (spr.name == oldOne.plot) activePlot = spr;
				}
			}
			if (oldOne.bg) {
				if (spr.template && spr.template == "vnt-bg") {
					spr.active = false;
					if (spr.name == oldOne.bg) activeBg = spr;
				}
			}
		}
		if (oldOne.vnt) {
			this.scene.components["vnt"] = oldOne.vnt;
			this.vnt = oldOne.vnt;
			this.ensureHistory();
		}
		if (oldOne.gvnt) {
			this.scene.game.components["vnt"] = oldOne.gvnt;
		}
		if (oldOne.vars) {
			this.scene.components["vars"] = oldOne.vars;
			this.vars = oldOne.vars;
		}
		if (oldOne.gvars) {
			this.scene.game.components["vars"] = oldOne.gvars;
		}
		// Load always restarts the saved plot from the beginning, so drop any
		// in-plot lines; scene history from the snapshot is kept as-is.
		this.clearPlotHistory();
		if (activeBg) {
			activeBg.active = true;
			activeBg.get("display").object.alpha = 1.0;
			activeBg.get("display").object.visible = true;
			this.setBackgroundImageName(activeBg.name);
		} else {
			this.setBackgroundImageName("");
		}
		if (activePlot) {
			this.scene.timeout(100, () => activePlot.active = true);
		}
	}

	getDialog() {
		return this.dialog;
	}

	getActivePlotName() {
		for (let spr of this.scene.spriteList) {
			if (!spr.template) continue;
			if (spr.template == "vnt-plot") {
				if (spr.active) return spr.name;
			}
		}
		return null;
	}

	clearSavedRecords() {
		let total = 4;
		for (let i=1; i<=total; i++) {
			let prefix = this.getDataNamePrefix() + "vnt-save-item" + i;
			localStorage.setItem(prefix + "-screenshot", "");
			localStorage.setItem(prefix + "-datetime", "");
			localStorage.setItem(prefix + "-plot", "");
		}
	}

	setSaveItemSelected(textObj: any, selected: boolean) {
		if (!textObj) return;
		// tint avoids fontWeight texture rebuilds that thrash the canvas/text pools
		textObj.tint = selected ? 0xffff66 : 0xffffff;
		if (textObj.style && textObj.style.fontWeight === "bold") {
			textObj.style.fontWeight = "normal";
		}
	}

	showSaveLoad(wantToSave: boolean = true, visible: boolean = true) {
		let total = 4;
		if (visible) {
			this.setUiHidden(false);
			this.stopSkip();
			this.stopAuto();
		}
		if (this.scene && this.savebox && visible) {
			this.loadsave = !wantToSave;
			if (wantToSave) this.screenshot();
			for (let i=1; i<=total; i++) {
				let savedt = localStorage.getItem(this.getDataNamePrefix() 
													+ "vnt-save-item" + i + "-datetime");
				if (!savedt) savedt = "(Empty)";
				let text1 = this.scene.spr("vnt-save-item" + i + "-text1");
				if (text1) this.setSaveItemSelected(text1.get("display").object, false);
				let text2 = this.scene.spr("vnt-save-item" + i + "-text2");
				if (text2) {
					this.setSaveItemSelected(text2.get("display").object, false);
					text2.get("display").object.text = savedt;
				}
			}
			let title = this.scene.spr("vnt-save-title1");
			if (title) title.get("display").object.text = this.loadsave ? "Load Game" : "Save Game";
		}
		this.saveitem = null;
		if (this.savebox) this.savebox.active = visible;
		let oldOne = document.getElementById("temp-canvas");
		if (oldOne) document.getElementById("game").removeChild(oldOne);
	}

	showSaveBox(visible: boolean = true) {
		if (!this.scene || !this.savebox) return;
		if (visible && this.savebox.active) return;
		if (visible && this.settingsbox && this.settingsbox.active) this.cancelSettings();
		this.showSaveLoad(true, visible);
	}
	showLoadBox(visible: boolean = true) {
		//if (this.loadbox) this.loadbox.active = visible;
		if (!this.scene || !this.savebox) return;
		if (visible && this.savebox.active) return;
		if (visible && this.settingsbox && this.settingsbox.active) this.cancelSettings();
		this.showSaveLoad(false, visible);
	}
	showHistoryBox(visible: boolean = true) {
		if (!this.scene || !this.histbox) return;
		if (visible && this.histbox.active) return;
		if (visible) {
			if (this.settingsbox && this.settingsbox.active) this.cancelSettings();
			this.setUiHidden(false);
			this.stopSkip();
			this.stopAuto();
			this.histPages = [];
			this.histPage = -1;
			this.histTextCache = "";
			this.historyNextPage(0);
		}
		if (this.histbox) this.histbox.active = visible;
	}

	private setSpriteText(name: string, text: string) {
		if (!this.scene) return;
		let spr = this.scene.spr(name);
		if (spr && spr.get("display") && spr.get("display").object) {
			spr.get("display").object.text = text;
		}
	}

	private loadSettings() {
		if (!this.settingsStorageKey) return;
		try {
			let raw = window.localStorage.getItem(this.settingsStorageKey);
			if (!raw) return;
			let data = JSON.parse(raw);
			if (!data || typeof data !== "object") return;
			if (typeof data.bgmVolume === "number") this.setBgmVolume(data.bgmVolume);
			if (typeof data.soundVolume === "number") this.setSoundVolume(data.soundVolume);
			if (typeof data.voiceVolume === "number") this.setVoiceVolume(data.voiceVolume);
			if (typeof data.textSpeed === "number") this.setTextSpeed(data.textSpeed);
			if (typeof data.autoSpeed === "number") this.setAutoSpeed(data.autoSpeed);
			if (typeof data.skipUnread === "boolean") this.setSkipUnread(data.skipUnread);
		} catch (e) {}
	}

	private saveSettings() {
		if (!this.settingsStorageKey) return;
		try {
			let data = {
				bgmVolume: this.getBgmVolume(),
				soundVolume: this.getSoundVolume(),
				voiceVolume: this.getVoiceVolume(),
				textSpeed: this.getTextSpeed(),
				autoSpeed: this.getAutoSpeed(),
				skipUnread: this.isSkipUnreadAllowed()
			};
			window.localStorage.setItem(this.settingsStorageKey, JSON.stringify(data));
		} catch (e) {}
	}

	refreshSettingsUI() {
		if (!this.scene) return;
		this.setSpriteText("vnt-settings-bgm-val1", Math.round(this.getBgmVolume() * 100) + "%");
		this.setSpriteText("vnt-settings-sound-val1", Math.round(this.getSoundVolume() * 100) + "%");
		this.setSpriteText("vnt-settings-voice-val1", Math.round(this.getVoiceVolume() * 100) + "%");
		this.setSpriteText("vnt-settings-textspeed-val1", String(Math.round(this.getTextSpeed())));
		this.setSpriteText("vnt-settings-autospeed-val1", this.getAutoSpeed().toFixed(1) + "x");
		this.setSpriteText("vnt-settings-skipunread-val1", this.isSkipUnreadAllowed() ? "On" : "Off");
		this.setSpriteText("vnt-settings-fullscreen-val1", this.isFullscreen() ? "On" : "Off");
	}

	showSettingsBox(visible: boolean = true) {
		if (!this.scene || !this.settingsbox) return;
		if (visible && this.settingsbox.active) return;
		if (visible) {
			if (this.savebox && this.savebox.active) this.showSaveBox(false);
			if (this.histbox && this.histbox.active) this.showHistoryBox(false);
			this.setUiHidden(false);
			this.stopSkip();
			this.stopAuto();
			this.settingsBackup = {
				bgmVolume: this.getBgmVolume(),
				soundVolume: this.getSoundVolume(),
				voiceVolume: this.getVoiceVolume(),
				textSpeed: this.getTextSpeed(),
				autoSpeed: this.getAutoSpeed(),
				skipUnread: this.isSkipUnreadAllowed(),
				fullscreen: this.isFullscreen()
			};
			this.refreshSettingsUI();
		}
		this.settingsbox.active = visible;
	}

	adjustSetting(key: string, delta: number) {
		if (key === "bgm") {
			this.setBgmVolume(Math.round((this.getBgmVolume() + delta) * 10) / 10);
		} else if (key === "sound") {
			this.setSoundVolume(Math.round((this.getSoundVolume() + delta) * 10) / 10);
		} else if (key === "voice") {
			this.setVoiceVolume(Math.round((this.getVoiceVolume() + delta) * 10) / 10);
		} else if (key === "textspeed") {
			let cur = Math.round(this.getTextSpeed());
			let next = cur + delta;
			if (delta > 0 && cur === 1 && delta >= 10) next = 10;
			else if (delta < 0 && next < 1) next = 1;
			this.setTextSpeed(next);
		} else if (key === "autospeed") {
			let steps = [0.2, 0.5, 0.8, 1.0, 1.2, 1.5, 2.0, 3.0, 4.0, 5.0];
			let cur = this.getAutoSpeed();
			let bestIdx = 0;
			let bestDiff = Math.abs(steps[0] - cur);
			for (let i = 1; i < steps.length; i++) {
				let diff = Math.abs(steps[i] - cur);
				if (diff < bestDiff) {
					bestDiff = diff;
					bestIdx = i;
				}
			}
			let nextIdx = bestIdx + (delta >= 0 ? 1 : -1);
			if (nextIdx < 0) nextIdx = 0;
			if (nextIdx >= steps.length) nextIdx = steps.length - 1;
			this.setAutoSpeed(steps[nextIdx]);
		}
		this.refreshSettingsUI();
	}

	toggleSetting(key: string) {
		if (key === "skipunread") {
			this.setSkipUnread(!this.isSkipUnreadAllowed());
			this.refreshSettingsUI();
		} else if (key === "fullscreen") {
			this.setFullscreen(!this.isFullscreen());
		}
	}

	applySettings() {
		this.saveSettings();
		this.settingsBackup = null;
		this.showSettingsBox(false);
	}

	returnToTitle(sceneName: string = "title1") {
		if (!this.scene) return;
		if (this.scene.name === sceneName) {
			this.applySettings();
			return;
		}
		let trans: any = this.scene.systems ? this.scene.systems["vtrans"] : null;
		if (trans && trans.isWorking && trans.isWorking()) return;
		this.applySettings();
		this.stopSkip();
		this.stopAuto();
		this.stopVoice();
		this.stopSound();
		if (trans && trans.callScene) {
			trans.callScene(sceneName);
		}
	}

	cancelSettings() {
		if (this.settingsBackup) {
			this.setBgmVolume(this.settingsBackup.bgmVolume);
			this.setSoundVolume(this.settingsBackup.soundVolume);
			this.setVoiceVolume(this.settingsBackup.voiceVolume);
			this.setTextSpeed(this.settingsBackup.textSpeed);
			this.setAutoSpeed(this.settingsBackup.autoSpeed);
			this.setSkipUnread(this.settingsBackup.skipUnread);
			if (this.settingsBackup.fullscreen !== this.isFullscreen()) {
				this.setFullscreen(this.settingsBackup.fullscreen);
			}
			this.settingsBackup = null;
		}
		this.showSettingsBox(false);
	}

	selectSaveItem(item) {
		if (!item) return;
		let total = 4;
		for (let i=1; i<=total; i++) {
			let text1 = item.scene.spr("vnt-save-item" + i + "-text1");
			let text2 = item.scene.spr("vnt-save-item" + i + "-text2");
			if (text1) this.setSaveItemSelected(text1.get("display").object, false);
			if (text2) this.setSaveItemSelected(text2.get("display").object, false);
		}
		this.setSaveItemSelected(item.scene.spr(item.name + "-text1").get("display").object, true);
		this.setSaveItemSelected(item.scene.spr(item.name + "-text2").get("display").object, true);
		this.saveitem = item;

		let saveimg = localStorage.getItem(this.getDataNamePrefix() + item.name + "-screenshot");
		if (saveimg) {
			//console.log("vnt-" + item.name + "-screenshot", saveimg);
			let needNewCanvas = false;
			let gamew = item.game.get("display").width;
        	let gameh = item.game.get("display").height;
			let canv = document.getElementById("temp-canvas") as HTMLCanvasElement;
        	if (!canv) {
				needNewCanvas = true;
				canv = this.createTempPreviewCanvas();
			}
			let img = new Image();
			img.onload = () => {
				let pvcanv = document.getElementById("temp-canvas") as HTMLCanvasElement;
				if (pvcanv) {
					pvcanv.width = img.width;
					pvcanv.height = img.height;
					pvcanv.getContext("2d").drawImage(img, 0, 0);
				}
			};
			img.src = saveimg;
			if (canv && needNewCanvas) document.getElementById("game").appendChild(canv);

		} else {
			console.log("Data not found: " + this.getDataNamePrefix() + item.name + "-screenshot");
			let oldOne = document.getElementById("temp-canvas");
			if (oldOne) document.getElementById("game").removeChild(oldOne);
		}
	}

	saveToItem() {
		let nowdt = new Date();
		let item = this.saveitem;
		if (item) {
			let prefix = this.getDataNamePrefix();
			let imgData = localStorage.getItem(prefix + "current-screenshot");
			localStorage.setItem(prefix + item.name + "-screenshot", imgData);
			localStorage.setItem(prefix + item.name + "-plot", JSON.stringify(this.getSnapshot()));
			localStorage.setItem(prefix + item.name + "-datetime", nowdt.toISOString());
			console.log("Saved game to " + item.name);
		}
	}

	loadFromItem() {
		let item = this.saveitem;
		let plotData = item ? localStorage.getItem(this.getDataNamePrefix() + item.name + "-plot") : null;
		let plotState = plotData ? JSON.parse(plotData) : null;
		if (plotState) {
			this.restoreSnapshot(plotState);
			console.log("Loaded game from " + item.name);
		} else {
			console.log("No game record loaded");
		}
	}

	runSaveLoad() {
		if (this.loadsave) this.loadFromItem();
		else this.saveToItem();
	}

	buildHistoryPages(textSpr: OGE2D.Sprite, textObj: any, fullText: string): Array<string> {
		let boxObj = this.histbox && this.histbox.get("display") ? this.histbox.get("display").object : null;
		let prevSpr = this.scene.spr("vnt-history-previous1");
		let nextSpr = this.scene.spr("vnt-history-next1");
		let closeSpr = this.scene.spr("vnt-history-close1");
		let prevObj = prevSpr && prevSpr.get("display") ? prevSpr.get("display").object : null;
		let nextObj = nextSpr && nextSpr.get("display") ? nextSpr.get("display").object : null;
		let closeObj = closeSpr && closeSpr.get("display") ? closeSpr.get("display").object : null;

		let boxW = boxObj && boxObj.width > 0 ? boxObj.width : 1200;
		let boxH = boxObj && boxObj.height > 0 ? boxObj.height : 700;
		let textX = typeof textObj.x === "number" ? textObj.x : 10;
		let textY = typeof textObj.y === "number" ? textObj.y : 10;

		let rightLimit = boxW - Math.max(20, textX);
		if (closeObj && closeObj.x > textX) rightLimit = Math.min(rightLimit, closeObj.x - 24);
		let maxWidth = Math.max(100, rightLimit - textX);

		let bottomLimit = boxH - 100;
		if (prevObj && prevObj.y > textY) bottomLimit = Math.min(bottomLimit, prevObj.y - 20);
		if (nextObj && nextObj.y > textY) bottomLimit = Math.min(bottomLimit, nextObj.y - 20);
		let maxHeight = Math.max(40, bottomLimit - textY);

		let style = textObj.style;
		if (style) {
			let textCfg = textSpr ? textSpr.get("text") : null;
			let hasCustomWrap = textCfg && textCfg.style && textCfg.style.wordWrapWidth != undefined;
			style.wordWrap = true;
			style.breakWords = true;
			if (!hasCustomWrap) style.wordWrapWidth = maxWidth;
		}

		if (!fullText || fullText.length === 0) return [""];

		let metrics = style ? PIXI.CanvasTextMetrics.measureText(fullText, style) : null;
		let lines = metrics && metrics.lines ? metrics.lines : fullText.split("\n");
		let fontSize = style && typeof style.fontSize === "number" ? style.fontSize : 16;
		let lineHeight = metrics && metrics.lineHeight > 0 ? metrics.lineHeight : (fontSize + 4);
		let linesPerPage = Math.max(1, Math.floor(maxHeight / lineHeight));

		let pages: Array<string> = [];
		let idx = 0;
		while (idx < lines.length) {
			while (idx < lines.length && lines[idx] === "" && pages.length > 0) idx++;
			if (idx >= lines.length) break;
			let chunk = lines.slice(idx, idx + linesPerPage);
			while (chunk.length > 0 && chunk[chunk.length - 1] === "") chunk.pop();
			pages.push(chunk.join("\n"));
			idx += linesPerPage;
		}
		if (pages.length === 0) pages.push("");
		return pages;
	}

	historyNextPage(pageCount: number = 0) {
		if (!this.scene) return;
		let textSpr = this.scene.spr("vnt-history-text1");
		let textObj = textSpr && textSpr.get("display") ? textSpr.get("display").object : null;
		if (!textObj) return;

		let fullText = this.getHistoryText().replace(/\r\n/g, "\n").replace(/\n+$/, "");
		if (this.histPages.length === 0 || this.histTextCache !== fullText) {
			this.histPages = this.buildHistoryPages(textSpr, textObj, fullText);
			this.histTextCache = fullText;
		}

		let total = this.histPages.length;
		let basePage = this.histPage < 0 || this.histPage >= total ? total - 1 : this.histPage;
		let targetPage = basePage + pageCount;
		if (targetPage < 0) targetPage = 0;
		if (targetPage >= total) targetPage = total - 1;
		this.histPage = targetPage;

		textObj.text = this.histPages[this.histPage] || "";

		let prevSpr = this.scene.spr("vnt-history-previous1");
		let nextSpr = this.scene.spr("vnt-history-next1");
		let prevObj = prevSpr && prevSpr.get("display") ? prevSpr.get("display").object : null;
		let nextObj = nextSpr && nextSpr.get("display") ? nextSpr.get("display").object : null;
		if (prevObj) prevObj.alpha = this.histPage > 0 ? 1.0 : 0.4;
		if (nextObj) nextObj.alpha = this.histPage < total - 1 ? 1.0 : 0.4;
	}

	getBackgroundImageName() {
		if (this.vnt) return this.vnt.bg;
		return "";
	}

	setBackgroundImageName(imgName: string) {
		if (this.vnt) this.vnt.bg = imgName;
	}

	hideAllBgs() {
		for (let spr of this.scene.spriteList) {
			if (!spr.template) continue;
			if (spr.template == "vnt-bg") {
				if (spr.active) spr.active = false;
			}
		}
		if (this.vnt) this.vnt.bg = "";
	}

	private resolveEase(name?: string): any {
		let cjs: any = (window as any).createjs;
		let ease: any = cjs && cjs.Ease ? cjs.Ease : null;
		if (!ease) return undefined;
		if (!name || name === "easeInOut" || name === "quadInOut") return ease.quadInOut;
		if (name === "linear") return ease.linear;
		if (name === "easeIn" || name === "quadIn") return ease.quadIn;
		if (name === "easeOut" || name === "quadOut") return ease.quadOut;
		if (name === "cubicOut") return ease.cubicOut;
		if (name === "cubicIn") return ease.cubicIn;
		if (name === "cubicInOut") return ease.cubicInOut;
		if (ease[name]) return ease[name];
		return ease.quadInOut;
	}

	private bringToFrontInLayer(obj: any, layerName: string) {
		if (!obj || !this.scene) return;
		if (obj.parent && obj.parent.setChildIndex && obj.parent.children) {
			let idx = obj.parent.children.indexOf(obj);
			if (idx >= 0 && idx < obj.parent.children.length - 1) {
				obj.parent.setChildIndex(obj, obj.parent.children.length - 1);
			}
		}
		let disp: any = this.scene.components ? this.scene.components["display"] : null;
		let layer: any = disp && disp.renderLayers ? disp.renderLayers[layerName] : null;
		if (layer && typeof layer.detach === "function" && typeof layer.attach === "function") {
			let list = layer.renderLayerChildren;
			if (list && list.indexOf(obj) >= 0) {
				layer.detach(obj);
				layer.attach(obj);
			}
		}
	}

	private signalFx(plotspr: any) {
		if (plotspr && plotspr.active && plotspr.plot) {
			plotspr.plot.signal("vnt-fx");
		}
	}

	showBg(plotspr: any, target: string, duration?: number, easeName?: string, fadeWhenEmpty: boolean = false): boolean {
		if (!this.scene || !target) return false;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);

		if (target === "none") {
			let ms = duration != undefined ? Math.max(0, duration) : 0;
			let activeBgs = [];
			for (let spr of this.scene.spriteList) {
				if (spr.template === "vnt-bg" && spr.active) activeBgs.push(spr);
			}
			this.setBackgroundImageName("");
			if (activeBgs.length <= 0 || ms <= 0 || !tween || skip) {
				for (let spr of activeBgs) spr.active = false;
				return false;
			}
			let ease = this.resolveEase(easeName);
			let left = activeBgs.length;
			for (let spr of activeBgs) {
				let obj = spr.get("display").object;
				tween.get(obj).to({ alpha: 0.0 }, ms, ease).call(() => {
					spr.active = false;
					obj.alpha = 1.0;
					left--;
					if (left <= 0) this.signalFx(plotspr);
				});
			}
			return true;
		}

		let newBg = this.scene.spr(target);
		if (!newBg) return false;
		let newObj = newBg.get("display").object;
		let oldBgName = this.getBackgroundImageName();
		let oldBg = (oldBgName && oldBgName !== target) ? this.scene.spr(oldBgName) : null;
		let hasOld = !!(oldBg && oldBg.active);
		this.setBackgroundImageName(target);

		let ms = duration != undefined ? Math.max(0, duration) : (hasOld ? 1000 : 0);
		if (!hasOld && !fadeWhenEmpty) ms = 0;

		if (ms <= 0 || !tween || skip) {
			if (oldBg) oldBg.active = false;
			newBg.active = true;
			newObj.alpha = 1.0;
			return false;
		}

		let ease = this.resolveEase(easeName);
		newBg.active = true;
		if (hasOld) {
			// Keep oldBg opaque underneath and fade newBg in on top to avoid stage bleed-through.
			let oldObj = oldBg.get("display").object;
			tween.get(oldObj);
			oldObj.alpha = 1.0;
			this.bringToFrontInLayer(newObj, "bg");
		}
		newObj.alpha = 0.0;
		tween.get(newObj).to({ alpha: 1.0 }, ms, ease).call(() => {
			if (oldBg) oldBg.active = false;
			this.signalFx(plotspr);
		});
		return true;
	}

	showImg(plotspr: any, target: string, x: number, y: number, effect: string = "", duration: number = 0, startX: number = 0, easeName?: string): boolean {
		if (!this.scene || !target) return false;
		let newImg = this.scene.spr(target);
		if (!newImg) return false;
		let obj = newImg.get("display").object;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);
		newImg.active = true;

		if (ms <= 0 || !tween || skip || !effect) {
			tween && tween.get(obj);
			obj.alpha = 1.0;
			obj.x = x;
			obj.y = y;
			return false;
		}

		let ease = this.resolveEase(easeName);
		if (effect === "from-left-right") {
			obj.alpha = 0.0;
			obj.x = startX;
			obj.y = y;
			tween.get(obj).to({ x: x, alpha: 1.0 }, ms, ease).call(() => this.signalFx(plotspr));
			return true;
		} else if (effect === "fade") {
			obj.alpha = 0.0;
			obj.x = x;
			obj.y = y;
			tween.get(obj).to({ alpha: 1.0 }, ms, ease).call(() => this.signalFx(plotspr));
			return true;
		}

		obj.alpha = 1.0;
		obj.x = x;
		obj.y = y;
		return false;
	}

	changeImg(plotspr: any, oldName: string, newName: string, duration: number = 1000, easeName?: string): boolean {
		if (!this.scene || !oldName || !newName) return false;
		let oldImg = this.scene.spr(oldName);
		let newImg = this.scene.spr(newName);
		if (!oldImg || !newImg) return false;
		let oldObj = oldImg.get("display").object;
		let newObj = newImg.get("display").object;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);

		newImg.active = true;
		newObj.x = oldObj.x;
		newObj.y = oldObj.y;

		if (oldName === newName || ms <= 0 || !tween || skip) {
			tween && tween.get(oldObj);
			tween && tween.get(newObj);
			newObj.alpha = 1.0;
			if (oldName !== newName) oldImg.active = false;
			return false;
		}

		let ease = this.resolveEase(easeName);
		oldObj.alpha = 1.0;
		newObj.alpha = 0.0;
		tween.get(oldObj).to({ alpha: 0.0 }, ms, ease).call(() => {
			oldImg.active = false;
			oldObj.alpha = 1.0;
		});
		tween.get(newObj).to({ alpha: 1.0 }, ms, ease).call(() => this.signalFx(plotspr));
		return true;
	}

	hideImg(plotspr: any, target: string, effect: string = "", duration: number = 0, endX: number = -200, easeName?: string): boolean {
		if (!this.scene || !target) return false;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);

		let targets = [];
		if (target === "all") {
			for (let spr of this.scene.spriteList) {
				if (spr.template === "vnt-img" && spr.active) targets.push(spr);
			}
		} else {
			let spr = this.scene.spr(target);
			if (spr && spr.active) targets.push(spr);
		}
		if (targets.length <= 0) return false;

		if (ms <= 0 || !tween || skip || !effect) {
			for (let spr of targets) {
				let obj = spr.get("display").object;
				tween && tween.get(obj);
				spr.active = false;
				obj.alpha = 1.0;
			}
			return false;
		}

		let ease = this.resolveEase(easeName);
		let left = targets.length;
		for (let spr of targets) {
			let obj = spr.get("display").object;
			let props: any = effect === "to-left-right" ? { x: endX, alpha: 0.0 } : { alpha: 0.0 };
			tween.get(obj).to(props, ms, ease).call(() => {
				spr.active = false;
				obj.alpha = 1.0;
				left--;
				if (left <= 0) this.signalFx(plotspr);
			});
		}
		return true;
	}

	private clampVolume(volume: number): number {
		if (typeof volume !== "number" || isNaN(volume)) return 1.0;
		return volume < 0 ? 0 : (volume > 1 ? 1 : volume);
	}

	private getProfileVolume(key: string): number {
		let prof = (this.scene && this.scene.game && this.scene.game.components && this.scene.game.components["vnt"]) || this.profile;
		if (prof && typeof prof[key] === "number" && !isNaN(prof[key])) {
			return this.clampVolume(prof[key]);
		}
		return 1.0;
	}

	private setProfileVolume(key: string, volume: number): number {
		let val = this.clampVolume(volume);
		if (this.profile) this.profile[key] = val;
		if (this.scene && this.scene.game && this.scene.game.components && this.scene.game.components["vnt"]) {
			this.scene.game.components["vnt"][key] = val;
		}
		return val;
	}

	getBgmVolume(): number {
		return this.getProfileVolume("bgmVolume");
	}

	setBgmVolume(volume: number) {
		let val = this.setProfileVolume("bgmVolume", volume);
		if (!this.scene) return;
		let audio = this.scene.game ? this.scene.game.lib("audio") : null;
		if (!audio || !audio.musics) return;
		if (this.vnt && this.vnt.bgm && audio.musics[this.vnt.bgm]) {
			audio.musics[this.vnt.bgm].volume = this.getBgmFadeScale(this.vnt.bgm) * val;
		}
		for (let f of this.bgmFades) {
			let music = audio.musics[f.name];
			if (music) music.volume = this.getBgmFadeScale(f.name) * val;
		}
	}

	getSoundVolume(): number {
		return this.getProfileVolume("soundVolume");
	}

	setSoundVolume(volume: number) {
		let val = this.setProfileVolume("soundVolume", volume);
		if (!this.scene) return;
		let audio = this.scene.game ? this.scene.game.lib("audio") : null;
		if (!audio || !audio.sounds) return;
		for (let name of this.activeSounds) {
			let sound = audio.sounds[name];
			if (sound) {
				let scale = typeof this.activeSoundScales[name] === "number" ? this.activeSoundScales[name] : 1.0;
				sound.volume = scale * val;
			}
		}
	}

	getVoiceVolume(): number {
		return this.getProfileVolume("voiceVolume");
	}

	setVoiceVolume(volume: number) {
		let val = this.setProfileVolume("voiceVolume", volume);
		if (this.scene && this.vnt && this.vnt.voice) {
			let audio = this.scene.game ? this.scene.game.lib("audio") : null;
			let sound = audio && audio.sounds ? audio.sounds[this.vnt.voice] : null;
			if (sound) sound.volume = val;
		}
	}

	private canSkipWait(plotspr: any): boolean {
		if (!this.isSkipping()) return false;
		if (this.isSkipUnreadAllowed()) return true;
		let key = plotspr ? this.getPlotKey(plotspr) : this.currentPlotKey;
		let nextIdx = key === this.currentPlotKey ? this.plotLineIndex + 1 : 0;
		return this.isLineRead(key, nextIdx);
	}

	wait(plotspr: any, ms: number): boolean {
		if (!this.scene || !plotspr || !plotspr.plot || !ms || ms <= 0) return false;
		if (this.canSkipWait(plotspr)) return false;
		this.waitTimer = { sprite: plotspr, remaining: ms };
		return true;
	}

	private finishWait() {
		let w = this.waitTimer;
		this.waitTimer = null;
		if (w && w.sprite && w.sprite.active && w.sprite.plot) {
			w.sprite.plot.signal("vnt-wait");
		}
	}

	private updateWait(scene: OGE2D.Scene, time: number) {
		if (!this.waitTimer) return;
		let spr = this.waitTimer.sprite;
		if (!spr || !spr.active || spr.scene !== scene) {
			this.waitTimer = null;
			return;
		}
		if (scene.paused
			|| (this.savebox && this.savebox.active)
			|| (this.histbox && this.histbox.active)
			|| (this.settingsbox && this.settingsbox.active)) {
			return;
		}
		if (this.canSkipWait(spr)) {
			this.finishWait();
			return;
		}
		this.waitTimer.remaining -= time;
		if (this.waitTimer.remaining <= 0) {
			this.finishWait();
		}
	}

	shake(plotspr: any, intensity: number = 10, duration: number = 400, direction: string = "both", shouldWait: boolean = true): boolean {
		if (!this.scene || !intensity || intensity <= 0 || !duration || duration <= 0) return false;
		if (this.canSkipWait(plotspr)) return false;
		let disp: any = this.scene.components ? this.scene.components["display"] : null;
		let target: any = disp ? disp.object : null;
		if (!target) return false;
		if (this.shakeState) this.finishShake();
		let dir = direction === "x" || direction === "y" ? direction : "both";
		let waiting = !!(shouldWait && plotspr && plotspr.plot);
		this.shakeState = {
			sprite: plotspr,
			target: target,
			origX: target.x || 0,
			origY: target.y || 0,
			intensity: intensity,
			duration: duration,
			elapsed: 0,
			dir: dir,
			waiting: waiting
		};
		return waiting;
	}

	private cancelShake() {
		let s = this.shakeState;
		this.shakeState = null;
		if (s && s.target) {
			s.target.x = s.origX;
			s.target.y = s.origY;
		}
	}

	private finishShake() {
		let s = this.shakeState;
		this.shakeState = null;
		if (s && s.target) {
			s.target.x = s.origX;
			s.target.y = s.origY;
		}
		if (s && s.waiting && s.sprite && s.sprite.active && s.sprite.plot) {
			s.sprite.plot.signal("vnt-shake");
		}
	}

	private updateShake(scene: OGE2D.Scene, time: number) {
		let s = this.shakeState;
		if (!s) return;
		if (!scene || !s.target || (s.sprite && s.sprite.scene !== scene)) {
			this.cancelShake();
			return;
		}
		if (scene.paused
			|| (this.savebox && this.savebox.active)
			|| (this.histbox && this.histbox.active)
			|| (this.settingsbox && this.settingsbox.active)) {
			s.target.x = s.origX;
			s.target.y = s.origY;
			return;
		}
		if (this.canSkipWait(s.sprite)) {
			this.finishShake();
			return;
		}
		s.elapsed += time;
		if (s.elapsed >= s.duration) {
			this.finishShake();
			return;
		}
		let decay = 1 - s.elapsed / s.duration;
		let amp = s.intensity * decay;
		let ox = s.dir === "y" ? 0 : Math.round((Math.random() * 2 - 1) * amp);
		let oy = s.dir === "x" ? 0 : Math.round((Math.random() * 2 - 1) * amp);
		s.target.x = s.origX + ox;
		s.target.y = s.origY + oy;
	}

	private parseFlashColor(color: any): number {
		if (typeof color === "number" && !isNaN(color)) return color & 0xffffff;
		if (typeof color !== "string") return 0xffffff;
		let s = color.trim().toLowerCase();
		let named: any = {
			white: 0xffffff, black: 0x000000, red: 0xff0000, green: 0x00ff00,
			blue: 0x0000ff, yellow: 0xffff00, cyan: 0x00ffff, magenta: 0xff00ff,
			orange: 0xff8800, pink: 0xff88cc, purple: 0x9933ff, gold: 0xffd700, crimson: 0xdc143c
		};
		if (named[s] !== undefined) return named[s];
		if (s.indexOf("#") === 0) s = s.substring(1);
		else if (s.indexOf("0x") === 0) s = s.substring(2);
		if (s.length === 3) {
			s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
		}
		let parsed = parseInt(s, 16);
		return isNaN(parsed) ? 0xffffff : (parsed & 0xffffff);
	}

	private ensureFlashOverlay(game: any): any {
		if (this.flashOverlay) return this.flashOverlay;
		let disp = game && game.components ? game.components["display"] : null;
		let pixi = disp ? disp.pixi : null;
		let pixiNs: any = (window as any).PIXI;
		if (!pixi || !pixi.renderer || !pixiNs) return null;
		let rect = new pixiNs.Graphics().rect(0, 0, 1, 1).fill(0xffffff);
		let tex = pixi.renderer.generateTexture({ target: rect, resolution: 1, textureSourceOptions: { scaleMode: "nearest" } });
		let spr = new pixiNs.Sprite(tex);
		spr.eventMode = "none";
		this.flashOverlay = spr;
		return spr;
	}

	flash(plotspr: any, color: string | number = "#ffffff", duration: number = 400, shouldWait: boolean = true, maxAlpha: number = 1.0): boolean {
		if (!this.scene || !duration || duration <= 0) return false;
		if (this.canSkipWait(plotspr)) return false;
		let game: any = this.scene.game;
		let disp = game && game.components ? game.components["display"] : null;
		let stage = disp ? disp.object : null;
		let overlay = this.ensureFlashOverlay(game);
		if (!stage || !overlay) return false;
		if (this.flashState) this.finishFlash();

		let gw = (game && game.width) || (disp && disp.width) || 1280;
		let gh = (game && game.height) || (disp && disp.height) || 720;
		overlay.x = 0;
		overlay.y = 0;
		overlay.scale.set(gw, gh);
		overlay.tint = this.parseFlashColor(color);
		overlay.alpha = 0.0;
		overlay.visible = true;
		stage.addChild(overlay);

		let fadeIn = Math.min(80, Math.round(duration * 0.2));
		if (fadeIn <= 0) {
			overlay.alpha = maxAlpha;
		}
		let waiting = !!(shouldWait && plotspr && plotspr.plot);
		this.flashState = {
			sprite: plotspr,
			stage: stage,
			duration: duration,
			elapsed: 0,
			fadeIn: fadeIn,
			maxAlpha: maxAlpha,
			waiting: waiting
		};
		return waiting;
	}

	private removeFlashOverlay() {
		let f = this.flashState;
		if (this.flashOverlay) {
			this.flashOverlay.alpha = 0.0;
			this.flashOverlay.visible = false;
			if (this.flashOverlay.parent) {
				this.flashOverlay.parent.removeChild(this.flashOverlay);
			} else if (f && f.stage && f.stage.removeChild) {
				try { f.stage.removeChild(this.flashOverlay); } catch (e) {}
			}
		}
	}

	private cancelFlash() {
		if (!this.flashState) return;
		this.removeFlashOverlay();
		this.flashState = null;
	}

	private finishFlash() {
		let f = this.flashState;
		this.removeFlashOverlay();
		this.flashState = null;
		if (f && f.waiting && f.sprite && f.sprite.active && f.sprite.plot) {
			f.sprite.plot.signal("vnt-flash");
		}
	}

	private updateFlash(scene: OGE2D.Scene, time: number) {
		let f = this.flashState;
		if (!f) return;
		if (!scene || !this.flashOverlay || (f.sprite && f.sprite.scene !== scene)) {
			this.cancelFlash();
			return;
		}
		if (scene.paused
			|| (this.savebox && this.savebox.active)
			|| (this.histbox && this.histbox.active)
			|| (this.settingsbox && this.settingsbox.active)) {
			this.flashOverlay.visible = false;
			return;
		}
		this.flashOverlay.visible = true;
		if (this.canSkipWait(f.sprite)) {
			this.finishFlash();
			return;
		}
		f.elapsed += time;
		if (f.elapsed >= f.duration) {
			this.finishFlash();
			return;
		}
		if (f.fadeIn > 0 && f.elapsed < f.fadeIn) {
			this.flashOverlay.alpha = f.maxAlpha * (f.elapsed / f.fadeIn);
		} else {
			let outDur = Math.max(1, f.duration - f.fadeIn);
			let t = (f.elapsed - f.fadeIn) / outDur;
			let inv = 1 - t;
			this.flashOverlay.alpha = f.maxAlpha * inv * inv;
		}
	}

	private getBgmFadeScale(name: string): number {
		for (let i = this.bgmFades.length - 1; i >= 0; i--) {
			let f = this.bgmFades[i];
			if (f.name === name) {
				let t = f.duration > 0 ? Math.min(1, f.elapsed / f.duration) : 1;
				return f.from + (f.to - f.from) * t;
			}
		}
		return 1.0;
	}

	private removeBgmFade(name: string) {
		for (let i = this.bgmFades.length - 1; i >= 0; i--) {
			if (this.bgmFades[i].name === name) this.bgmFades.splice(i, 1);
		}
	}

	private flushBgmFades() {
		if (!this.bgmFades || this.bgmFades.length <= 0) return;
		let audio = this.scene && this.scene.game ? this.scene.game.lib("audio") : null;
		let vol = this.getBgmVolume();
		for (let f of this.bgmFades) {
			let music = audio && audio.musics ? audio.musics[f.name] : null;
			if (!music) continue;
			if (f.stopOnDone) {
				music.stop();
				music.volume = vol;
			} else {
				music.volume = f.to * vol;
			}
		}
		this.bgmFades = [];
	}

	private updateBgmFade(scene: OGE2D.Scene, time: number) {
		if (!this.bgmFades || this.bgmFades.length <= 0) return;
		if (!scene || scene.paused) return;
		let audio = scene.game ? scene.game.lib("audio") : null;
		if (!audio || !audio.musics) {
			this.bgmFades = [];
			return;
		}
		let vol = this.getBgmVolume();
		for (let i = this.bgmFades.length - 1; i >= 0; i--) {
			let f = this.bgmFades[i];
			let music = audio.musics[f.name];
			if (!music) {
				this.bgmFades.splice(i, 1);
				continue;
			}
			f.elapsed += time;
			let t = f.duration > 0 ? Math.min(1, f.elapsed / f.duration) : 1;
			let scale = f.from + (f.to - f.from) * t;
			music.volume = scale * vol;
			if (t >= 1) {
				this.bgmFades.splice(i, 1);
				if (f.stopOnDone && (!this.vnt || this.vnt.bgm !== f.name)) {
					music.stop();
					music.volume = vol;
				}
			}
		}
	}

	playBgm(bgmName: string, fadeMs: number = 0) {
		if (!this.scene || !this.vnt || !bgmName) return;
		let audio = this.scene.game ? this.scene.game.lib("audio") : null;
		if (!audio || !audio.musics || !audio.musics[bgmName]) return;
		let ms = Math.max(0, fadeMs || 0);
		let vol = this.getBgmVolume();
		let newMusic = audio.musics[bgmName];

		if (this.vnt.bgm && this.vnt.bgm !== bgmName) {
			let oldName = this.vnt.bgm;
			let oldMusic = audio.musics[oldName];
			let oldScale = this.getBgmFadeScale(oldName);
			this.removeBgmFade(oldName);
			if (oldMusic) {
				if (ms > 0) {
					this.bgmFades.push({ name: oldName, from: oldScale, to: 0, elapsed: 0, duration: ms, stopOnDone: true });
				} else {
					oldMusic.stop();
					oldMusic.volume = vol;
				}
			}
		} else if (this.vnt.bgm === bgmName) {
			let curScale = this.getBgmFadeScale(bgmName);
			this.removeBgmFade(bgmName);
			if (ms > 0 && curScale < 1.0) {
				this.bgmFades.push({ name: bgmName, from: curScale, to: 1.0, elapsed: 0, duration: ms, stopOnDone: false });
			} else {
				newMusic.volume = vol;
			}
			return;
		}

		let prevScale = this.bgmFades.some((f) => f.name === bgmName) ? this.getBgmFadeScale(bgmName) : 0;
		this.removeBgmFade(bgmName);
		this.vnt.bgm = bgmName;
		if (ms > 0) {
			newMusic.volume = prevScale * vol;
			newMusic.play();
			this.bgmFades.push({ name: bgmName, from: prevScale, to: 1.0, elapsed: 0, duration: ms, stopOnDone: false });
		} else {
			newMusic.volume = vol;
			newMusic.play();
		}
	}

	stopBgm(fadeMs: number = 0) {
		if (!this.scene || !this.vnt) return;
		let audio = this.scene.game ? this.scene.game.lib("audio") : null;
		let ms = Math.max(0, fadeMs || 0);
		if (this.vnt.bgm) {
			let name = this.vnt.bgm;
			let music = audio && audio.musics ? audio.musics[name] : null;
			let curScale = this.getBgmFadeScale(name);
			this.removeBgmFade(name);
			this.vnt.bgm = "";
			if (music) {
				if (ms > 0) {
					this.bgmFades.push({ name: name, from: curScale, to: 0, elapsed: 0, duration: ms, stopOnDone: true });
				} else {
					music.stop();
					music.volume = this.getBgmVolume();
				}
			}
		}
		if (ms <= 0) {
			this.flushBgmFades();
		}
	}

	playVoice(voiceName: string) {
		// playVoice runs right before the next dialog.open; keep voice if the
		// upcoming line is unread and skip is about to stop on it.
		if (this.isSkipping()) {
			if (this.isSkipUnreadAllowed() || this.isLineRead(this.currentPlotKey, this.plotLineIndex + 1)) {
				return;
			}
		}
		if (this.scene && this.vnt && voiceName) {
			let vol = this.getVoiceVolume();
			if (this.vnt.voice && this.vnt.voice != voiceName) {
				this.scene.game.lib("audio").sounds[this.vnt.voice].stop();
				this.scene.game.lib("audio").sounds[voiceName].volume = vol;
				this.scene.game.lib("audio").sounds[voiceName].play();
				this.vnt.voice = voiceName;
			} else if (!this.vnt.voice) {
				this.scene.game.lib("audio").sounds[voiceName].volume = vol;
				this.scene.game.lib("audio").sounds[voiceName].play();
				this.vnt.voice = voiceName;
			}
		}
	}

	stopVoice() {
		if (this.scene && this.vnt && this.vnt.voice) {
			this.scene.game.lib("audio").sounds[this.vnt.voice].stop();
			this.vnt.voice = "";
		}
	}

	playSound(soundName: string, volume: number = 1.0) {
		if (this.isSkipping()) {
			if (this.isSkipUnreadAllowed() || this.isLineRead(this.currentPlotKey, this.plotLineIndex + 1)) {
				return;
			}
		}
		if (this.scene && soundName) {
			let audio = this.scene.game ? this.scene.game.lib("audio") : null;
			let sound = audio && audio.sounds ? audio.sounds[soundName] : null;
			if (!sound) return;
			let scale = this.clampVolume(volume);
			this.activeSoundScales[soundName] = scale;
			sound.volume = scale * this.getSoundVolume();
			sound.play();
			if (this.activeSounds.indexOf(soundName) < 0) {
				this.activeSounds.push(soundName);
			}
		}
	}

	stopSound(soundName?: string) {
		if (!this.scene) return;
		let audio = this.scene.game ? this.scene.game.lib("audio") : null;
		if (!audio || !audio.sounds) return;
		if (soundName) {
			let sound = audio.sounds[soundName];
			if (sound) sound.stop();
			let idx = this.activeSounds.indexOf(soundName);
			if (idx >= 0) this.activeSounds.splice(idx, 1);
			delete this.activeSoundScales[soundName];
		} else {
			for (let name of this.activeSounds) {
				let sound = audio.sounds[name];
				if (sound) sound.stop();
			}
			this.activeSounds = [];
			this.activeSoundScales = {};
		}
	}

	checkMovementControl() {
		if (!this.keyboard) return null;
		if (this.keyboard.keys["ArrowUp"]) return "up";
		else if (this.keyboard.keys["ArrowDown"]) return "down";
		else if (this.keyboard.keys["ArrowLeft"]) return "left";
		else if (this.keyboard.keys["ArrowRight"]) return "right";
		return "";
	}

	checkActionControl() {
		if (!this.keyboard) return null;
		if (this.keyboard.keys[" "] || this.keyboard.keys["Enter"]) return "check";
		//else if (this.keyboard.keys["Escape"]) return "menu";
		return "";
	}

	isTalking() {
		return this.dialog && this.dialog.active;
	}

	isAnswering() {
		return this.dialog && this.dialog.active 
				&& this.dialog.code && this.dialog.code.isAnswering();
	}

	selectAnswer() {
		if (this.dialog && this.dialog.active && this.dialog.code) this.dialog.code.selectAnswer();
	}

	handleKeyboard(scene: OGE2D.Scene) { // handle (virtual) controller

		if (scene.paused) return;

		if (this.keyboard == undefined || this.keyboard == null) return;
		if (this.profile == undefined || this.profile == null) return;
		if (this.profile.controllable !== true) return;

		if (this.gamepad) {
			let firstGamepad = this.gamepad.getFirstGamepad();
			if (firstGamepad) {
				this.keyboard.keys["ArrowUp"] = firstGamepad.keys["up"];
				this.keyboard.keys["ArrowDown"] = firstGamepad.keys["down"];
				this.keyboard.keys["ArrowLeft"] = firstGamepad.keys["left"];
				this.keyboard.keys["ArrowRight"] = firstGamepad.keys["right"];
				this.keyboard.keys[" "] = firstGamepad.keys["b0"];
				this.keyboard.keys["Escape"] = firstGamepad.keys["b1"];
			}
		}

		let jbuttons = (window as any).vbuttons;
		if (jbuttons) {
			let isUp = jbuttons.up;
			let isDown = jbuttons.down;
			let isLeft = jbuttons.left;
			let isRight = jbuttons.right;
			if (isUp || isDown || isLeft || isRight) {
				this.keyboard.keys["ArrowUp"] = isUp;
				this.keyboard.keys["ArrowDown"] = isDown;
				this.keyboard.keys["ArrowLeft"] = isLeft;
				this.keyboard.keys["ArrowRight"] = isRight;
			} else {
				this.keyboard.keys["ArrowUp"] = false;
				this.keyboard.keys["ArrowDown"] = false;
				this.keyboard.keys["ArrowLeft"] = false;
				this.keyboard.keys["ArrowRight"] = false;
			}
			this.keyboard.keys[" "] = jbuttons.b1 === true;
			this.keyboard.keys["Escape"] = jbuttons.b2 === true;
		}

		let profile = scene.game.get("vnt");
		let speed = profile ? profile.movespeed : 1;
		let dir = this.checkMovementControl();
		let act = this.checkActionControl();
		let walking = false;
		let talking = this.isTalking();
		//console.log(act, talking);

		if (talking && !this.holdon) {
			if (this.isAnswering() && false) {
				if (dir && (dir == "up" || dir == "down")) {
					this.dialog.code.moveCursor(dir);
					this.holdon = true;
					scene.timeout(200, () => this.holdon = false);
				}
				if (act && !this.holdon) {
					this.selectAnswer();
					this.holdon = true;
					scene.timeout(200, () => this.holdon = false);
				}
			}
		}
		if (act && !this.holdon) {
			if (this.uiHidden) {
				this.setUiHidden(false);
				this.holdon = true;
				scene.timeout(200, () => this.holdon = false);
			} else if (this.isSkipping() || this.isAuto()) {
				this.stopSkip();
				this.stopAuto();
				this.holdon = true;
				scene.timeout(200, () => this.holdon = false);
			} else if (talking) {
				this.dialog.code.next();
				this.holdon = true;
				scene.timeout(500, () => this.holdon = false);
			} else if (!walking) {
				// ...
			}
		}
	}

}

