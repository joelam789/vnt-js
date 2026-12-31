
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
	globalsStorageKey: string = "";
	globals: { [name: string]: any } = {};
	playVarDefaults: any = null;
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
	cgStorageKey: string = "";
	cgUnlocked: { [file: string]: boolean } = {};
	galleryCgs: Array<string> = [];
	galleryPage: number = 0;
	galleryView: number = -1;
	galleryToken: number = 0;
	gallerySlots: number = 12;
	galleryUiHidden: boolean = false;
	galleryUiRestoreTime: number = 0;
	currentPlotKey: string = "";
	plotLineIndex: number = -1;
	currentLineRead: boolean = false;
	pendingPlot: boolean = false;
	uiHidden: boolean = false;
	monologueMode: boolean = false;
	dialogFont: { family: string, size: number, color: string, x: number, y: number } = {
		family: "Verdana",
		size: 16,
		color: "#ffffff",
		x: 35,
		y: 45
	};
	private _blankPanelTex: any = null;
	hideKeyDown: boolean = false;
	escKeyDown: boolean = false;
	uiRestoreTime: number = 0;
	activeSounds: Array<string> = [];
	activeSoundScales: any = {};
	waitTimer: { sprite: any, remaining: number, click?: boolean } = null;
	movieToken: number = 0;
	movieState: {
		token: number,
		alias: string,
		name: string,
		file: string,
		clip: any,
		sprite: any,
		texture: any,
		scaleX: number,
		scaleY: number,
		wasActive: boolean,
		plotspr: any,
		waiting: boolean,
		paused: boolean
	} = null;
	shakeState: { sprite: any, target: any, origX: number, origY: number, intensity: number, duration: number, elapsed: number, dir: string, waiting: boolean } = null;
	flashOverlay: any = null;
	flashState: { sprite: any, stage: any, duration: number, elapsed: number, fadeIn: number, maxAlpha: number, waiting: boolean } = null;
	bgmFades: Array<{ name: string, from: number, to: number, elapsed: number, duration: number, stopOnDone: boolean }> = [];
	saveitem: OGE2D.Sprite = null;
	loadsave: boolean = false;
	profile: any = null;
	defaultLanguage: string = "en";
	language: string = "en";
	languages: Array<string> = [];
	private dictionaries: { [lang: string]: { [key: string]: string } } = {};
	gamepad: any = null;
	keyboard: any = null;
	holdon: boolean = false;
	// Set while a loaded game is fast-forwarding to the line it was saved on.
	replay: {
		lines: Array<string>,
		choices: Array<number>,
		lineCount: number,
		choiceCount: number,
		snapshots: number,
		idle: number,
		voice: string,
		rollback: boolean,
		reached: boolean,
		settle: number,
		bgm: string,
		bgmFade: number
	} = null;
	private replayCover: any = null;
	private frozenCover: any = null;
	// Snapshots of the plots already played, for rolling back into them.
	private backlog: Array<any> = [];
	movieSkipBlocked: boolean = false;
	private saveHighlightColor: number = 0xffff66;
	weatherState: { kind: string, count: number, speed: number, wind: number } = null;
	snowFlakes: Array<{ spr: OGE2D.Sprite, baseX: number, phase: number, sway: number, spin: number, vy: number }> = [];
	rainDrops: Array<{ spr: OGE2D.Sprite, vy: number }> = [];

	init(game: OGE2D.Game): Promise<boolean> {
		//this.clearSavedRecords();
		this.profile = game.components.vnt;
		// Read once here: loading a save replaces game.components.vnt with the saved copy.
		this.saveHighlightColor = this.readSaveHighlightColor(this.profile && this.profile.saveHighlightColor);
		this.readStorageKey = "vnt-" + (game && game.name ? game.name : "game") + "-read-lines";
		this.loadReadRecords();
		this.cgStorageKey = "vnt-" + (game && game.name ? game.name : "game") + "-cg-unlocked";
		this.loadCgUnlocks();
		let gallery = game && game.components && game.components.vnt ? game.components.vnt.gallery : null;
		this.galleryCgs = Array.isArray(gallery) ? gallery.slice() : [];
		this.settingsStorageKey = "vnt-" + (game && game.name ? game.name : "game") + "-settings";
		this.loadSettings();
		this.globalsStorageKey = "vnt-" + (game && game.name ? game.name : "game") + "-globals";
		this.playVarDefaults = JSON.parse(JSON.stringify(game && game.components && game.components["vars"] ? game.components["vars"] : {}));
		this.loadGlobals(game);
		this.setupLanguage(game);
		this.bindContextMenu(game);
		this.bindMovieUnlockGesture();
		this.bindRollbackInput(game);
		this.fitCanvas(game);
		console.log("vnt system is loaded successfully");
		return Promise.resolve(true);
	}

	// Language packs sit in a later pack, so the preload page calls this after
	// those packs are loaded. Startup itself only reads the language names.
	loadLanguage(plotSprite: OGE2D.Sprite): boolean {
		let game = this.scene && this.scene.game ? this.scene.game : null;
		if (!game && plotSprite && plotSprite.game) game = plotSprite.game;
		let finish = () => {
			if (plotSprite && plotSprite.plot) plotSprite.plot.signal("vnt-language");
		};
		this.loadLanguagePacks(game).then(() => {
			this.loadSavedLanguage();
			this.applyLanguage();
			finish();
		}, () => {
			console.warn("language packs failed to load");
			finish();
		});
		return plotSprite ? true : false;
	}

	activate(scene: OGE2D.Scene) {
		this.stopSound();
		this.stopMovie(undefined, false);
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
		this.autoSavePending = false;
		this.uiHidden = false;
		this.hideKeyDown = false;
		this.escKeyDown = false;
		this.uiRestoreTime = 0;
		this.holdon = false;
		this.galleryPage = 0;
		this.galleryView = -1;
		this.galleryUiHidden = false;
		this.galleryUiRestoreTime = 0;
		this.galleryToken++;
		// Leaving the title starts a new playthrough. Load and Continue restore the
		// saved variables after this, and globals in localStorage stay as they are.
		let fromTitle = this.scene && this.scene.name === "title1" && scene && scene.name !== "title1";
		this.scene = scene;
		if (fromTitle) this.resetPlayVars();
		this.closeConfirm();
		this.gamepad = scene.systems["gamepad"];
		this.keyboard = scene.systems["keyboard"];
		this.vars = scene.game && scene.game.components ? scene.game.components["vars"] : null;
		this.vnt = scene.components["vnt"];
		if (this.vnt) {
			if (this.vnt.dialog) this.dialog = scene.sprites[this.vnt.dialog];
			if (this.vnt.savebox) this.savebox = scene.sprites[this.vnt.savebox];
			if (this.vnt.history && this.vnt.history.box) this.histbox = scene.sprites[this.vnt.history.box];
			if (this.vnt.settingsbox) this.settingsbox = scene.sprites[this.vnt.settingsbox];
			//if (this.vnt.loadbox) this.loadbox = scene.sprites[this.vnt.loadbox];
			this.vnt.buttons = []; // the scene starts with its buttons hidden
			console.log(this.vnt.history ? this.vnt.history.box : undefined);
			console.log(this.histbox);
			if (!this.vnt.times) this.vnt.times = 1;
			else this.vnt.times += 1;
			if (this.vnt.monologue) this.monologueMode = true;
			else if (this.monologueMode) this.vnt.monologue = true;
			if (this.vnt.dialogFont) this.dialogFont = this.normalizeDialogFont(this.vnt.dialogFont);
			else this.vnt.dialogFont = this.normalizeDialogFont(this.dialogFont);
			this.ensureHistory();
			this.updateSkipButtonState();
			this.updateAutoButtonState();
			this.applyDialogFont();
			this.applyDialogChrome();
		}
		this.fitCanvas(scene ? scene.game : null);
		this.applyLanguage();
		// The new scene was just added above the held picture. Put the picture back on top
		// before the next frame, or the half-restored scene would flash through.
		if (this.frozenCover) this.showReplayCover();
		this.weatherState = null;
		this.snowFlakes = [];
		this.rainDrops = [];
		this.hideWeather();
		// Back on the title screen, the story played so far is over.
		if (scene.name === "title1") this.forgetRollback();
	}

	// Scene reset reloads sprite text from JSON, after activate has already run.
	refresh(scene: OGE2D.Scene) {
		this.scene = scene;
		this.applyLanguage();
		this.refreshLanguageUi();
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
	// Keep <t> keys so a later language change can redraw the log. Variables are
	// frozen now, because their values can change before the player opens history.
	appendDialogHistory(speaker: string, words: Array<string>) {
		let history = this.ensureHistory();
		if (!history) return;
		let lines = words && words.length > 0 ? words : [""];
		let body = lines.map((line) => this.freezeHistoryText(line)).join("\n");
		let name = speaker ? this.freezeHistoryText(speaker) : "";
		let entry = name.length > 0
			? (name + "\n" + body + "\n\n")
			: (body + "\n\n");
		history.plot += entry;
	}

	private freezeHistoryText(text: string): string {
		return this.expandVariables(text || "");
	}

	// Full text for the history UI: completed plots + in-progress plot.
	getHistoryText(): string {
		let history = this.ensureHistory();
		if (!history) return "";
		return this.formatText((history.scene || "") + (history.plot || ""));
	}

	update(scene: OGE2D.Scene, time: number) {
		if (this.replay) {
			// Input, skip and auto stay off; only the replay moves the story forward.
			this.updateReplay(time);
			this.updateMovie(scene);
			this.updateBgmFade(scene, time);
			this.updateWeather(scene, time);
			return;
		}
		this.handleKeyboard(scene);
		this.updateEscape(scene);
		this.updateUiHide(scene);
		this.updateSkip(scene, time);
		this.updateWait(scene, time);
		this.updateMovie(scene);
		this.updateShake(scene, time);
		this.updateFlash(scene, time);
		this.updateBgmFade(scene, time);
		this.updateAuto(scene, time);
		this.updateWeather(scene, time);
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
		this.placePreviewCanvas();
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
		if (!this.scene || this.scene.paused || this.replay) return false;
		if (this.savebox && this.savebox.active) return false;
		if (this.histbox && this.histbox.active) return false;
		if (this.settingsbox && this.settingsbox.active) return false;
		if (this.isConfirmOpen()) return false;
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
			|| (this.savebox && this.savebox.active) || (this.histbox && this.histbox.active) || (this.settingsbox && this.settingsbox.active) || this.isConfirmOpen())) {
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
				if (this.isConfirmOpen()) {
					this.answerConfirm(false);
				} else if (this.settingsbox && this.settingsbox.active) {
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

	isReplaying(): boolean {
		return !!this.replay;
	}

	onDialogOpen(plotspr: any, words: Array<string> = [], more: boolean = false) {
		// May end the replay, so this line is shown normally.
		this.recordLine((words || []).join("\n"), more);
		this.autoSave();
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

	onAnswerOpen(options: Array<string>) {
		this.recordLine((options || []).join("\n"), false);
		this.autoSave();
	}

	onAnswerSelected(choice: number) {
		let position = this.getPosition();
		if (position) position.choices.push(choice);
	}

	// Step back to the previous line the player stopped at. It is a load of a
	// plot's snapshot with fewer lines to replay: the current plot's, or at its
	// first line, the last line of the plot before.
	rollback(): boolean {
		if (!this.canRollback()) return false;
		let source: any = this.getSnapshot();
		let count = this.rollbackLineCount(source.position);
		if (count <= 0) {
			source = this.backlog.pop();
			count = source.position.lines.length;
		}
		// Restoring hands these objects to the running game, so work on a copy.
		let target: any = JSON.parse(JSON.stringify(source));
		target.position.lines.length = count;
		this.freezeFrame();
		this.restoreSnapshot(target, true);
		return true;
	}

	canRollback(): boolean {
		if (!this.scene || this.scene.paused || this.replay || this.uiHidden || this.movieState) return false;
		if (this.profile && this.profile.controllable === false) return false;
		if (this.savebox && this.savebox.active) return false;
		if (this.histbox && this.histbox.active) return false;
		if (this.settingsbox && this.settingsbox.active) return false;
		if (this.isConfirmOpen()) return false;
		let vtrans: any = this.scene.systems["vtrans"];
		if (vtrans && vtrans.isWorking && vtrans.isWorking()) return false;
		if (!this.isTalking()) return false;
		let snapshot: any = this.getSnapshot();
		if (!snapshot || snapshot.scene !== this.scene.name) return false;
		if (!snapshot.plot || !this.scene.spr(snapshot.plot)) return false;
		if (this.rollbackLineCount(snapshot.position) > 0) return true;
		let previous = this.backlog[this.backlog.length - 1];
		return !!(previous && previous.plot);
	}

	private forgetRollback() {
		this.backlog = [];
		let game: any = this.scene ? this.scene.game : null;
		if (game && game.components) game.components["snapshot"] = null;
	}

	// How many lines to replay to stand one stop earlier. Lines that continue by
	// themselves are not stops.
	private rollbackLineCount(position: any): number {
		if (!position || !position.lines) return 0;
		let autos: Array<number> = position.autos || [];
		let count = position.lines.length - 1;
		while (count > 0 && autos.indexOf(count - 1) >= 0) count--;
		return Math.max(0, count);
	}

	private bindRollbackInput(game: OGE2D.Game) {
		let win: any = window as any;
		if (win.__vntRollbackBound) return;
		win.__vntRollbackBound = true;
		let last = 0;
		let step = () => {
			// One wheel notch or key repeat at a time.
			if (Date.now() - last < 250) return;
			let scene: any = game ? game.scene : null;
			let vntSys: any = scene ? scene.sys("vnt") : null;
			if (vntSys && vntSys.rollback && vntSys.rollback()) last = Date.now();
		};
		window.addEventListener("wheel", (event: any) => {
			let container: any = game ? (game as any).container : null;
			if (container && event.target && !container.contains(event.target)) return;
			if (event.deltaY < 0 && !event.ctrlKey) step();
		}, { passive: true });
		window.addEventListener("keydown", (event) => {
			if (event.key !== "PageUp") return;
			event.preventDefault();
			step();
		});
	}

	// Lines and choices shown since the last snapshot: where a save made now is.
	// "autos" holds the indexes of lines that moved on without waiting.
	private getPosition(): { lines: Array<string>, choices: Array<number>, autos?: Array<number> } {
		let game: any = this.scene ? this.scene.game : null;
		let snapshot = game && game.components ? game.components["snapshot"] : null;
		return snapshot ? snapshot.position : null;
	}

	private recordLine(text: string, more: boolean) {
		let position = this.getPosition();
		if (position) {
			position.lines.push(text);
			if (more) (position.autos || (position.autos = [])).push(position.lines.length - 1);
		}
		let replay = this.replay;
		if (!replay || replay.reached) return;
		replay.idle = 0;
		let index = replay.lineCount++;
		if (text !== replay.lines[index]) {
			this.finishReplay("the script has changed since this save, stopped at the first different line");
		} else if (index >= replay.lines.length - 1) {
			// A rollback stays in replay mode a little longer, so the line it
			// stops on appears at once instead of typing out again.
			if (replay.rollback) replay.reached = true;
			else this.finishReplay();
		} else if (!more) {
			replay.voice = "";
		}
	}

	private startReplay(position: any, rollback: { bgm: string } = null) {
		if (!position || !position.lines || position.lines.length <= 0) {
			// Nothing to replay, so the held picture would never come down.
			this.dropReplayCover();
			return;
		}
		this.replay = {
			lines: position.lines.slice(),
			choices: (position.choices || []).slice(),
			lineCount: 0,
			choiceCount: 0,
			snapshots: 0,
			idle: 0,
			voice: "",
			rollback: !!rollback,
			reached: false,
			settle: 0,
			bgm: rollback ? rollback.bgm : "",
			bgmFade: 0
		};
		this.showReplayCover();
	}

	private updateReplay(time: number) {
		let replay = this.replay;
		this.showReplayCover();
		if (replay.reached) {
			// Let the line be drawn before uncovering it.
			if (++replay.settle >= 3) this.finishReplay();
			return;
		}
		replay.idle += time;
		if (replay.idle > 10000) {
			this.finishReplay("the saved line could not be reached");
			return;
		}
		if (this.isAnswering()) {
			let choice = replay.choices[replay.choiceCount++];
			let items: Array<any> = this.scene.pools["vnt-answer-box1"] || [];
			let item = items.filter((spr) => spr.active && spr.custom && spr.custom.flag === choice)[0];
			let answerbox: any = this.scene.spr("vnt-answer-box1");
			if (item && answerbox) answerbox.code.selectAnswer(item);
			else this.finishReplay("a saved choice is no longer available");
			return;
		}
		let chatbox: any = this.dialog;
		if (chatbox && chatbox.active && chatbox.custom && chatbox.custom.status === "done") chatbox.code.next();
	}

	private finishReplay(warning: string = "") {
		let replay = this.replay;
		if (!replay) return;
		this.replay = null;
		if (warning) console.warn("load: " + warning);
		this.dropReplayCover();
		if (replay.rollback) {
			// The music kept playing; now switch it if this line has another track.
			if (replay.bgm) this.playBgm(replay.bgm, replay.bgmFade);
			else this.stopBgm(replay.bgmFade);
			// Lines shown at once get no "next" cursor, so add it here.
			let chatbox: any = this.dialog;
			let cursor: any = this.scene.sprites["vnt-dialog-cursor1"];
			if (cursor && chatbox && chatbox.custom && chatbox.custom.status === "done" && !this.isAnswering()) {
				cursor.active = true;
				this.placeDialogCursor();
			}
		}
		// Only the voice of the line we stopped on is heard.
		if (replay.voice) this.playVoice(replay.voice);
	}

	// Holds the present picture on top of the stage while a rollback or a load
	// replays behind it. A load that changes scene calls this again: the picture
	// already held stays, so the story scene is not captured half restored.
	private freezeFrame() {
		let game: any = this.scene ? this.scene.game : null;
		let disp = game && game.components ? game.components["display"] : null;
		let pixiNs: any = (window as any).PIXI;
		let renderer: any = disp && disp.pixi ? disp.pixi.renderer : null;
		if (!renderer || !disp.object || !pixiNs) return;
		if (this.frozenCover) {
			this.showReplayCover();
			return;
		}
		let texture = renderer.generateTexture({
			target: disp.object,
			frame: new pixiNs.Rectangle(0, 0, game.width, game.height)
		});
		this.frozenCover = new pixiNs.Sprite(texture);
		this.frozenCover.eventMode = "static";
		this.frozenCover.zIndex = 1000000;
		this.showReplayCover();
	}

	private dropFrozenFrame() {
		let cover = this.frozenCover;
		if (!cover) return;
		this.frozenCover = null;
		if (cover.parent) cover.parent.removeChild(cover);
		cover.destroy({ texture: true, textureSource: true });
	}

	private dropReplayCover() {
		if (this.replayCover && this.replayCover.parent) this.replayCover.parent.removeChild(this.replayCover);
		this.dropFrozenFrame();
	}

	// Cover on top of the stage that hides the fast-forward and swallows clicks.
	// The held picture when one was taken; black only if the picture could not be.
	private showReplayCover() {
		let game: any = this.scene ? this.scene.game : null;
		let disp = game && game.components ? game.components["display"] : null;
		let stage = disp ? disp.object : null;
		let pixiNs: any = (window as any).PIXI;
		if (!stage || !pixiNs) return;
		if (!this.frozenCover && !this.replayCover) {
			this.replayCover = new pixiNs.Graphics().rect(0, 0, game.width, game.height).fill(0x000000);
			this.replayCover.eventMode = "static";
			this.replayCover.zIndex = 1000000;
		}
		let cover = this.frozenCover || this.replayCover;
		if (stage.children[stage.children.length - 1] !== cover) stage.addChild(cover);
	}

	// Drops whatever the dialog was showing before a load.
	private resetDialogState() {
		let answerbox: any = this.scene.spr("vnt-answer-box1");
		if (answerbox && answerbox.code && answerbox.code.isAnswering()) answerbox.code.close();
		let chatmsg: any = this.scene.spr("vnt-dialog-text1");
		if (chatmsg && chatmsg.code) {
			chatmsg.code.disableCurrent();
			chatmsg.code.clearHistory();
			if (chatmsg.code.clearPending) chatmsg.code.clearPending();
			chatmsg.code.current = [];
		}
		let chatbox: any = this.dialog;
		if (chatbox && chatbox.custom) {
			chatbox.custom.status = "";
			chatbox.custom.more = false;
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
		let btn = this.scene.spr("vnt-button-skip1-label");
		let btnObj = btn && btn.get("display") ? btn.get("display").object : null;
		if (!btnObj || !btnObj.style) return;
		let active = this.isSkipping();
		btnObj.style.fill = active ? "#ff6666" : "#ffffff";
		btnObj.style.fontWeight = active ? "bold" : "normal";
	}

	private updateSkip(scene: OGE2D.Scene, time: number) {
		let blocked = !scene || scene.paused
			|| this.uiHidden
			|| (this.savebox && this.savebox.active)
			|| (this.histbox && this.histbox.active)
			|| (this.settingsbox && this.settingsbox.active) || this.isConfirmOpen()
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
		let btn = this.scene.spr("vnt-button-auto1-label");
		let btnObj = btn && btn.get("display") ? btn.get("display").object : null;
		if (!btnObj || !btnObj.style) return;
		let active = this.isAuto();
		btnObj.style.fill = active ? "#66aaff" : "#ffffff";
		btnObj.style.fontWeight = active ? "bold" : "normal";
	}

	private updateAuto(scene: OGE2D.Scene, time: number) {
		let blocked = !scene || scene.paused
			|| this.uiHidden
			|| (this.savebox && this.savebox.active)
			|| (this.histbox && this.histbox.active)
			|| (this.settingsbox && this.settingsbox.active) || this.isConfirmOpen()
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
		let unlockGesture = this.movieSkipBlocked;
		this.movieSkipBlocked = false;
		if (this.replay) return;
		if (scene && scene.name === "vnt-gallery") {
			if (this.galleryView >= 0 && this.galleryUiHidden) this.restoreGalleryViewUi();
			return;
		}
		if (this.settingsbox && this.settingsbox.active) return;
		if (this.isConfirmOpen()) return;
		if (this.uiHidden) {
			this.setUiHidden(false);
			return;
		}
		if (this.isSkipping() || this.isAuto()) {
			this.stopSkip();
			this.stopAuto();
			return;
		}
		if (this.movieState && this.movieState.waiting) {
			if (unlockGesture || this.movieNeedsGesture()) return;
			this.finishMovie(true);
			return;
		}
		if (this.waitTimer && this.waitTimer.click) {
			if ((this.savebox && this.savebox.active)
				|| (this.histbox && this.histbox.active)
				|| (this.settingsbox && this.settingsbox.active)
				|| this.isConfirmOpen()) return;
			this.finishWait();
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

	evalVarExpr(expr: string): boolean {
		try {
			let parser = new VarExprParser(expr || "", (name) => this.readVarValue(name));
			return !!parser.parse();
		} catch (err) {
			console.warn("condition failed:", expr, err);
			return false;
		}
	}

	setVar(statement: string): boolean {
		try {
			let text = (statement || "").trim();
			if (!text) return false;
			let inc = text.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(\+\+|--)$/);
			if (inc) {
				let current = Number(this.readVarValue(inc[1]));
				if (isNaN(current)) current = 0;
				this.writeVarValue(inc[1], inc[2] === "++" ? current + 1 : current - 1);
				return true;
			}
			let compound = text.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(\+=|-=|\*=|\/=)(.*)$/);
			if (compound) {
				let target = compound[1];
				let parser = new VarExprParser(compound[3], (varName) => this.readVarValue(varName));
				let value = parser.parse();
				if (value === undefined) throw new Error("unknown variable");
				let current = this.readVarValue(target);
				// A new or null variable starts as 0, or as "" when appending text.
				if (current === undefined || current === null) current = typeof value === "string" ? "" : 0;
				let op = compound[2];
				let result = op === "+=" ? current + value
					: op === "-=" ? current - value
					: op === "*=" ? current * value
					: current / value;
				// Also rejects division by zero, which a save file could not store.
				if (typeof result === "number" && !isFinite(result)) throw new Error("not a finite number");
				this.writeVarValue(target, result);
				return true;
			}
			let eq = text.indexOf("=");
			if (eq <= 0) throw new Error("expected assignment");
			let name = text.substring(0, eq).trim();
			if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error("invalid variable name");
			let expr = text.substring(eq + 1).trim();
			if (!expr) throw new Error("expected value");
			let parser = new VarExprParser(expr, (varName) => this.readVarValue(varName));
			this.writeVarValue(name, parser.parse());
			return true;
		} catch (err) {
			console.warn("set-var failed:", statement, err);
			return false;
		}
	}

	private readLanguageName(value: any): string {
		if (typeof value !== "string") return "";
		let name = value.trim();
		if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name)) return "";
		return name;
	}

	private setupLanguage(game: OGE2D.Game) {
		let conf = game && game.components ? game.components["vnt"] : null;
		let fallback = this.readLanguageName(conf && conf.language) || "en";
		this.defaultLanguage = fallback;
		this.language = fallback;
		this.languages = [];
		this.dictionaries = {};
		let listed = conf && Array.isArray(conf.languages) ? conf.languages : [];
		for (let i = 0; i < listed.length; i++) {
			let name = this.readLanguageName(listed[i]);
			if (name && this.languages.indexOf(name) < 0) this.languages.push(name);
		}
		if (this.languages.indexOf(this.defaultLanguage) < 0) this.languages.unshift(this.defaultLanguage);
	}

	// Nested packs use dotted keys: { char: { c1: "Haru" } } becomes "char.c1".
	// A flat entry such as "char.c1" still loads as that same key.
	private readDictionary(obj: any, prefix: string = "", dict: { [key: string]: string } = null): { [key: string]: string } {
		if (!dict) dict = {};
		if (!obj || typeof obj !== "object" || Array.isArray(obj)) return dict;
		let keys = Object.keys(obj);
		for (let i = 0; i < keys.length; i++) {
			let key = keys[i];
			let path = prefix ? prefix + "." + key : key;
			let value = obj[key];
			if (typeof value === "string") dict[path] = value;
			else this.readDictionary(value, path, dict);
		}
		return dict;
	}

	private loadLanguagePacks(game: OGE2D.Game): Promise<boolean> {
		let json = game && game.lib ? game.lib("json") : null;
		let langs = this.languages.slice();
		let loads: Array<Promise<void>> = [];
		for (let i = 0; i < langs.length; i++) {
			let lang = langs[i];
			loads.push(new Promise((resolve) => {
				if (!json || !json.loadJson) {
					this.dictionaries[lang] = {};
					resolve();
					return;
				}
				json.loadJson("json/i18n/" + lang + ".json", (obj) => {
					this.dictionaries[lang] = this.readDictionary(obj);
					if (!obj) console.warn("language pack missing: " + lang);
					resolve();
				});
			}));
		}
		return Promise.all(loads).then(() => true);
	}

	getDefaultLanguage(): string {
		return this.defaultLanguage;
	}

	getLanguage(): string {
		return this.language;
	}

	setLanguage(lang: string): boolean {
		let name = this.readLanguageName(lang);
		if (!name || this.languages.indexOf(name) < 0) return false;
		this.language = name;
		this.applyLanguage();
		this.refreshLanguageUi();
		return true;
	}

	languageDisplayName(lang: string = this.language): string {
		let names = {
			"en": "English",
			"zh-TW": "繁體中文",
			"zh-CN": "简体中文",
			"zh": "中文",
			"ja": "日本語",
			"ko": "한국어"
		};
		return names[lang] || lang || "";
	}

	shiftLanguage(delta: number) {
		if (!this.languages.length) return;
		let idx = this.languages.indexOf(this.language);
		if (idx < 0) idx = 0;
		let count = this.languages.length;
		let next = ((idx + delta) % count + count) % count;
		this.setLanguage(this.languages[next]);
	}

	private refreshLanguageUi() {
		if (!this.scene) return;
		if (this.settingsbox && this.settingsbox.active) this.refreshSettingsUI();
		if (this.savebox && this.savebox.active) {
			this.refreshSaveItems();
			this.setSpriteText("vnt-save-title1", this.t(this.loadsave ? "ui.load.title" : "ui.save.title"));
		}
		let dialog: any = this.scene.sprites ? this.scene.sprites["vnt-dialog-box1"] : null;
		if (dialog && dialog.code && dialog.code.relanguage) dialog.code.relanguage();
		let answer: any = this.scene.sprites ? this.scene.sprites["vnt-answer-box1"] : null;
		if (answer && answer.code && answer.code.relanguage) answer.code.relanguage();
		if (this.histbox && this.histbox.active) {
			this.histTextCache = "";
			this.historyNextPage(0);
		}
	}

	// "<t>key</t>" becomes the text for the current language.
	resolveTags(text: string): string {
		if (!text || text.indexOf("<t>") < 0) return text;
		let self = this;
		return text.replace(/<t>\s*([^<]+?)\s*<\/t>/g, function (_all, key) {
			return self.t(String(key).trim());
		});
	}

	// Display refresh copies text.content back onto the sprite, so the shown label
	// has to be written there too. The original "<t>key</t>" stays on the sprite.
	applyLanguage() {
		if (!this.scene || !this.scene.spriteList) return;
		for (let item of this.scene.spriteList) {
			let spr: any = item;
			let text = spr && spr.components ? spr.components["text"] : null;
			let content = text && typeof text.content === "string" ? text.content : null;
			if (!content) continue;
			if (!spr.custom) spr.custom = {};
			if (!spr.custom.i18nText && content.indexOf("<t>") >= 0) spr.custom.i18nText = content;
			if (!spr.custom.i18nText) continue;
			let shown = this.resolveTags(spr.custom.i18nText);
			text.content = shown;
			let obj = spr.get("display") ? spr.get("display").object : null;
			if (obj) obj.text = shown;
		}
		this.applyLanguageImages();
	}

	// An image or image-button may keep "<t>key</t>" on vnt.image. The sprite
	// was created with the default-language file; bind the current language texture.
	private applyLanguageImages() {
		if (!this.scene || !this.scene.spriteList) return;
		for (let item of this.scene.spriteList) this.bindLanguageImage(item);
	}

	private imageTagOf(spr: any): string {
		let vnt = spr && spr.components ? spr.components["vnt"] : null;
		let tag = vnt && typeof vnt.image === "string" ? vnt.image : "";
		return tag.indexOf("<t>") >= 0 ? tag : "";
	}

	private resolveImageFile(tag: string): string {
		if (!tag) return "";
		if (tag.indexOf("<t>") < 0) return tag;
		let match = tag.match(/<t>\s*([^<]+?)\s*<\/t>/);
		if (!match) return "";
		let key = String(match[1]).trim();
		let current = this.dictionaries[this.language];
		if (current && typeof current[key] === "string" && current[key]) return current[key];
		if (this.language !== this.defaultLanguage) {
			let fallback = this.dictionaries[this.defaultLanguage];
			if (fallback && typeof fallback[key] === "string" && fallback[key]) return fallback[key];
		}
		return "";
	}

	private imageTextureUrl(file: string): string {
		let url = String(file || "").trim().replace(/\\/g, "/");
		if (!url) return "";
		if (url.indexOf(".") < 0) url += ".png";
		if (url.indexOf("http://") === 0 || url.indexOf("https://") === 0 || url.indexOf("img/") === 0) return url;
		return "img/" + url;
	}

	private bindLanguageImage(spr: any) {
		let tag = this.imageTagOf(spr);
		if (!tag || !this.scene || !this.scene.game) return;
		let file = this.resolveImageFile(tag);
		let url = this.imageTextureUrl(file);
		if (!url) return;
		let image = this.scene.game.lib("image");
		if (!image || !image.loadTexture) return;
		let graphic = spr.components ? spr.components["graphic"] : null;
		let area = graphic ? graphic.area : null;
		let scene = this.scene;
		let name = spr.name;
		let apply = (tex) => {
			if (!tex || this.scene !== scene) return;
			if (this.resolveImageFile(tag) !== file) return;
			let live = scene.spr(name);
			let display = live && live.get ? live.get("display") : null;
			let obj = display ? display.object : null;
			if (obj) obj.texture = tex;
		};
		let ready = image.getTexture ? image.getTexture(url, area) : null;
		if (ready) apply(ready);
		else image.loadTexture(url, area, apply);
	}

	// Current language first, then the default language, then the key itself.
	t(key: string): string {
		if (key === undefined || key === null) return "";
		let name = String(key);
		if (!name) return "";
		let current = this.dictionaries[this.language];
		if (current && typeof current[name] === "string") return current[name];
		if (this.language !== this.defaultLanguage) {
			let fallback = this.dictionaries[this.defaultLanguage];
			if (fallback && typeof fallback[name] === "string") return fallback[name];
		}
		return name;
	}

	// "{expression}" shows its value, "{{" and "}}" show literal braces.
	formatText(text: string): string {
		return this.expandVariables(this.resolveTags(text));
	}

	private expandVariables(text: string): string {
		if (!text || text.indexOf("{") < 0 && text.indexOf("}") < 0) return text;
		let out = "";
		let i = 0;
		while (i < text.length) {
			let pair = text.substr(i, 2);
			if (pair === "{{" || pair === "}}") {
				out += pair.charAt(0);
				i += 2;
				continue;
			}
			let end = text.charAt(i) === "{" ? this.findExprEnd(text, i) : -1;
			if (end < 0) {
				out += text.charAt(i++);
				continue;
			}
			out += this.formatExpr(text.substring(i, end + 1));
			i = end + 1;
		}
		return out;
	}

	// Index of the "}" closing the "{" at `open`, or -1. Braces inside quotes don't count.
	private findExprEnd(text: string, open: number): number {
		let quote = "";
		for (let i = open + 1; i < text.length; i++) {
			let ch = text.charAt(i);
			if (quote) {
				if (ch === "\\") i++;
				else if (ch === quote) quote = "";
			} else if (ch === '"' || ch === "'") quote = ch;
			else if (ch === "{") return -1;
			else if (ch === "}") return i;
		}
		return -1;
	}

	// Anything that can't be evaluated stays as written, so a typo is visible on screen.
	private formatExpr(token: string): string {
		let expr = token.substring(1, token.length - 1).trim();
		if (!expr) return token;
		try {
			let unknown = "";
			let parser = new VarExprParser(expr, (name) => {
				let found = this.readVarValue(name);
				if (found === undefined) unknown = name;
				return found;
			});
			let value = parser.parse();
			if (unknown) throw new Error("unknown variable " + unknown);
			return value === null ? "" : String(value);
		} catch (err) {
			console.warn("cannot show in text:", token, err);
			return token;
		}
	}

	private playVars(): any {
		let game = this.scene && this.scene.game ? this.scene.game : null;
		if (!game || !game.components) return null;
		if (!game.components["vars"]) game.components["vars"] = {};
		return game.components["vars"];
	}

	private resetPlayVars() {
		let game = this.scene && this.scene.game ? this.scene.game : null;
		if (!game || !game.components || !this.playVarDefaults) return;
		game.components["vars"] = JSON.parse(JSON.stringify(this.playVarDefaults));
		this.vars = game.components["vars"];
	}

	private loadGlobals(game: OGE2D.Game) {
		let defaults = game && game.components && game.components["globals"] ? game.components["globals"] : {};
		this.globals = JSON.parse(JSON.stringify(defaults || {}));
		if (!this.globalsStorageKey) return;
		try {
			let raw = window.localStorage.getItem(this.globalsStorageKey);
			let stored = raw ? JSON.parse(raw) : null;
			if (!stored || typeof stored !== "object") return;
			for (let name of Object.keys(this.globals)) {
				if (Object.prototype.hasOwnProperty.call(stored, name)) this.globals[name] = stored[name];
			}
		} catch (e) { /* keep the declared defaults */ }
	}

	private saveGlobals() {
		if (!this.globalsStorageKey) return;
		try {
			window.localStorage.setItem(this.globalsStorageKey, JSON.stringify(this.globals));
		} catch (e) { /* ignore quota errors */ }
	}

	// An older save stored globals in the slot. Keep those values.
	private importGlobals(saved: any) {
		if (!saved || typeof saved !== "object") return;
		for (let name of Object.keys(saved)) this.globals[name] = saved[name];
		this.saveGlobals();
	}

	// ## variable first, then ## global.
	private readVarValue(name: string): any {
		let vars = this.playVars();
		if (vars && Object.prototype.hasOwnProperty.call(vars, name)) return vars[name];
		if (this.globals && Object.prototype.hasOwnProperty.call(this.globals, name)) return this.globals[name];
		return undefined;
	}

	private writeVarValue(name: string, value: any) {
		let vars = this.playVars();
		if (vars && Object.prototype.hasOwnProperty.call(vars, name)) {
			vars[name] = value;
			this.vars = vars;
			return;
		}
		if (this.globals && Object.prototype.hasOwnProperty.call(this.globals, name)) {
			this.globals[name] = value;
			this.saveGlobals();
			return;
		}
		if (vars) {
			vars[name] = value;
			this.vars = vars;
		}
	}

	closeAllPlots() {
		for (let spr of this.scene.spriteList) {
			if (!spr.template) continue;
			if (spr.template == "vnt-plot") {
				if (spr.active) spr.active = false;
			}
		}
	}

	// The built-in popup windows stay in the middle of the screen at any game
	// size, and shrink to fit a screen that is smaller than they are.
	private centerPopup(box: any) {
		let display: any = box && box.get ? box.get("display") : null;
		let obj = display ? display.object : null;
		let game: any = this.scene ? this.scene.game : null;
		if (!obj || !game || !display.width || !display.height) return;
		let scale = Math.min(1, game.width / display.width, game.height / display.height);
		obj.scale.set(scale);
		obj.x = Math.round((game.width - display.width * scale) / 2);
		obj.y = Math.round((game.height - display.height * scale) / 2);
	}

	setToCenter(...sprs) {
		if (!this.scene) return;
		for (let spr of sprs) {
			spr.get("display").object.x = this.scene.game.width / 2;
			spr.get("display").object.y = this.scene.game.height / 2;
		}
	}

	private setPreloadProgress(ratio: number, percentText: string) {
		if (!this.scene) return;
		let bar1 = this.scene.spr("vnt-preload-bar1");
		let num1 = this.scene.spr("vnt-preload-num1");
		let barObj = bar1 && bar1.get("display") ? bar1.get("display").object : null;
		let numObj: any = num1 && num1.get("display") ? num1.get("display").object : null;
		if (barObj) barObj.scale.x = 420 * ratio;
		if (numObj) numObj.text = percentText;
	}

	private resolvePreloadPack(packName: string): string {
		let name = packName ? packName : "";
		if (!name) return "";
		if (name.indexOf(".") < 0) name += ".pack";
		let packs = this.scene && this.scene.game ? this.scene.game.packs : null;
		let encrypted = false;
		if (packs) {
			for (let pack of packs) {
				if (pack && pack.indexOf(".data") > 0) encrypted = true;
			}
		}
		if (encrypted && name.indexOf(".data") < 0) name += ".data";
		return name;
	}

	openPreload(plotSprite: OGE2D.Sprite, preloadScenes: Array<string>, preloadPacks?: Array<string>): boolean {
		if (!this.scene || !plotSprite) return false;
		let bg1 = this.scene.spr("vnt-preload-bg1");
		let bar1 = this.scene.spr("vnt-preload-bar1");
		let num1 = this.scene.spr("vnt-preload-num1");
		if (!bg1 || !bar1 || !num1) return false;

		this.setToCenter(bg1, bar1, num1);
		let bgObj = bg1.get("display") ? bg1.get("display").object : null;
		let barObj = bar1.get("display") ? bar1.get("display").object : null;
		if (barObj) {
			barObj.scale.x = 5;
			if (bgObj) barObj.x = bgObj.x - 220 + 10;
		}
		this.setPreloadProgress(0, "0%");
		bg1.active = true;
		num1.active = true;
		bar1.active = true;

		let scene = this.scene;
		let scenes = preloadScenes ? preloadScenes : [];
		let finishLoading = () => {
			this.setPreloadProgress(1, "100%");
			if (plotSprite.plot) plotSprite.plot.signal("vnt-preload");
		};
		let loadScenes = (packed: boolean) => {
			scene.game.loadScenes(scenes, () => {
				console.log("finished loading scenes");
				finishLoading();
			}, (percentage) => {
				let ratio = packed ? 0.5 + percentage / 100.0 / 2 : percentage / 100.0;
				this.setPreloadProgress(ratio, percentage + "%");
			});
		};

		let preload = scene.game.lib("preload");
		let packFiles: Array<string> = [];
		let packNames = preloadPacks && preloadPacks.length > 0 ? preloadPacks : ["pack1.pack", "pack2.pack", "pack3.pack"];
		for (let packName of packNames) {
			let packFile = this.resolvePreloadPack(packName);
			if (packFile && packFiles.indexOf(packFile) < 0) packFiles.push(packFile);
		}
		if (packFiles.length > 0 && preload) {
			preload.loadPacks(packFiles, () => {
				console.log("finished loading packages");
				loadScenes(true);
			}, (current: number, total: number) => {
				if (current > 0 && total > 0) {
					let ratio = current / total / 2.0;
					this.setPreloadProgress(ratio, Math.round(current / total * 100) + "%");
				}
			});
		} else {
			loadScenes(false);
		}
		return true;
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
        canv.style.position = "fixed";
		canv.style.zIndex = "10";
		return canv;
	}

	// The preview is an HTML canvas over the game, so it has to follow the
	// position and scale the game canvas currently has in the window.
	private placePreviewCanvas() {
		let preview = document.getElementById("temp-canvas") as HTMLCanvasElement;
		let canvas: any = this.getGameCanvas();
		let game: any = this.scene ? this.scene.game : null;
		if (!preview || !canvas || !game) return;
		let width = game.width * 3 / 8, height = game.height * 3 / 8;
		// Position in game pixels: fitted into the preview frame of the save form.
		let x = 250, y = 140;
		let frame = this.scene.spr("vnt-save-pv-screen1");
		let frameObj: any = frame && frame.get("display") ? frame.get("display").object : null;
		if (frameObj) {
			let bounds = frameObj.getBounds();
			let fit = Math.min(bounds.width / game.width, bounds.height / game.height) * 0.96;
			width = game.width * fit;
			height = game.height * fit;
			x = bounds.x + (bounds.width - width) / 2;
			y = bounds.y + (bounds.height - height) / 2;
		}
		let rect = canvas.getBoundingClientRect();
		let scaleX = rect.width / game.width, scaleY = rect.height / game.height;
		preview.style.left = (rect.left + x * scaleX) + "px";
		preview.style.top = (rect.top + y * scaleY) + "px";
		preview.style.width = (width * scaleX) + "px";
		preview.style.height = (height * scaleY) + "px";
	}

	screenshot() {

        let oldOne = document.getElementById("temp-canvas");
        if (oldOne) document.getElementById("game").removeChild(oldOne);

		localStorage.setItem(this.getDataNamePrefix() + "current-screenshot", this.captureScreen());

    }

	// The game screen as a thumbnail, in a data URL.
	private captureScreen(): string {
		let spr = this.savebox;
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
		
		// localStorage holds about 5 MB: at full quality 20 save slots would not fit
		return canv.toDataURL("image/jpeg", 0.85);
	}

	snapshot() {
		// The replayed plot takes one snapshot as it starts. A second one means
		// the story has moved past the part that was saved.
		if (this.replay && ++this.replay.snapshots > 1) {
			this.finishReplay("the saved line is no longer in this plot");
		}
		// Keep the plot being left, so rollback can step back into it. A replay
		// only restarts the plot it is in.
		let previous: any = this.scene.game.components["snapshot"];
		if (!this.replay && previous && previous.position && previous.position.lines.length > 0) {
			this.backlog.push(previous);
			if (this.backlog.length > 50) this.backlog.shift();
		}
		let newOne = { 
			bg: this.vnt && this.vnt.bg ? this.vnt.bg : null,
			bgm: this.vnt && this.vnt.bgm ? this.vnt.bgm : null,
			vnt: JSON.parse(JSON.stringify(this.scene.components["vnt"])),
			gvnt: JSON.parse(JSON.stringify(this.scene.game.components["vnt"])),
			gvars: JSON.parse(JSON.stringify(this.scene.game.components["vars"] || {})),
			scene: this.scene ? this.scene.name : "",
			plot: "",
			position: { lines: <Array<string>>[], choices: <Array<number>>[], autos: <Array<number>>[] },
			weather: this.weatherState ? {
				kind: this.weatherState.kind,
				count: this.weatherState.count,
				speed: this.weatherState.speed,
				wind: this.weatherState.wind
			} : null,
			displays: []
		};
		// During a rollback the music playing belongs to a later line.
		if (this.replay && this.replay.rollback) {
			newOne.bgm = this.replay.bgm || null;
			if (newOne.vnt) newOne.vnt.bgm = this.replay.bgm;
		}
		for (let spr of this.scene.spriteList) {
			if (!spr.template) continue;
			if (spr.template == "vnt-plot") {
				if (spr.active) newOne.plot = spr.name;
				continue;
			} else if (spr.template == "vnt-bg" || spr.template == "vnt-img") {
				let pixiSpr = spr.get("display") ? spr.get("display").object : null;
				if (!pixiSpr) continue;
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
						x: pixiSpr.anchor ? pixiSpr.anchor.x : 0,
						y: pixiSpr.anchor ? pixiSpr.anchor.y : 0
					},
					tint: this.getBaseTint(pixiSpr),
					bright: this.getBright(pixiSpr),
					blur: this.getBlur(pixiSpr),
					gray: this.getGray(pixiSpr)
				};
				newOne.displays.push(display);
				continue;
			} else if (spr.template == "vnt-spine") {
				let pixiSpr = spr.get("display") ? spr.get("display").object : null;
				if (!pixiSpr) continue;
				newOne.displays.push(this.captureSpineDisplay(spr, pixiSpr));
				continue;
			}
			
		}
		this.scene.game.components["snapshot"] = newOne;
		this.autoSavePending = !this.replay; // a replayed plot is not a new one
		return newOne;
	}

	getSnapshot() {
		return this.scene.game.components.snapshot;
	}

	// "music" is the track still playing when a rollback comes from another scene.
	restoreSnapshot(oldOne: any, rollback: boolean = false, music?: string) {
		//console.log(oldOne);
		if (!this.scene || !oldOne) return;
		if (!rollback) this.forgetRollback(); // a load starts a different story line
		this.setUiHidden(false);
		this.closeConfirm();
		this.waitTimer = null;
		this.cancelShake();
		this.cancelFlash();
		this.flushBgmFades();
		if (this.replay) {
			this.replay.voice = "";
			this.finishReplay();
		}
		this.stopSound();
		this.stopVoice();
		this.stopMovie(undefined, false);
		this.stopSkip();
		this.stopAuto();
		this.holdon = false;
		this.pendingPlot = false;
		this.autoSavePending = false;
		this.currentPlotKey = "";
		this.plotLineIndex = -1;
		this.currentLineRead = false;
		this.weatherState = oldOne.weather && oldOne.weather.kind ? {
			kind: oldOne.weather.kind,
			count: oldOne.weather.count,
			speed: oldOne.weather.speed,
			wind: oldOne.weather.wind
		} : null;
		if (oldOne.scene && oldOne.scene != this.scene.name) {
			let current = this.vnt ? this.vnt.bgm : "";
			if (!rollback) {
				this.stopBgm();
				// Hold this scene until the saved one has replayed to the saved line.
				this.freezeFrame();
			}
			this.closeAllPlots();
			if (rollback) this.rewindScene(this.getSnapshot());
			this.scene.game.loadScene(oldOne.scene, (sceneObj) => {
				if (sceneObj) sceneObj.game.scene = sceneObj;
				let vntx = sceneObj && sceneObj.sys("vnt") as any;
				if (vntx) vntx.restoreSnapshot(oldOne, rollback, current);
				else this.dropReplayCover();
			});
			return;
		}
		if (!rollback) this.freezeFrame();
		let playing = music !== undefined ? music : (this.vnt ? this.vnt.bgm : "");
		this.resetDialogState();
		if (this.scene) this.scene.reset();
		let restored = oldOne.vnt || this.vnt;
		if (restored) this.monologueMode = !!restored.monologue;
		if (restored && restored.dialogFont) this.dialogFont = this.normalizeDialogFont(restored.dialogFont);
		this.applyDialogFont();
		this.applyDialogChrome();
		if (!rollback) {
			if (oldOne.bgm) this.playBgm(oldOne.bgm);
			else this.stopBgm();
		}
		this.restoreDisplays(oldOne.displays);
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
			this.vnt.voice = ""; // Nothing is playing yet, so let the same voice start again.
			if (rollback) this.vnt.bgm = playing;
			for (let name of this.vnt.buttons || []) this.activateButton(name);
			this.ensureHistory();
		}
		if (oldOne.gvnt) {
			// Settings belong to the player, not to the story: keep the present ones.
			let present: any = this.scene.game.components["vnt"];
			let settings = ["bgmVolume", "soundVolume", "voiceVolume", "textSpeed", "autoSpeed", "skipUnread"];
			for (let key of settings) {
				if (present && present[key] !== undefined) oldOne.gvnt[key] = present[key];
			}
			this.scene.game.components["vnt"] = oldOne.gvnt;
		}
		if (oldOne.vars) {
			// Saves from before play variables moved onto the game.
			this.scene.game.components["vars"] = oldOne.vars;
			this.vars = oldOne.vars;
			if (oldOne.gvars) this.importGlobals(oldOne.gvars);
		} else if (oldOne.gvars) {
			this.scene.game.components["vars"] = oldOne.gvars;
			this.vars = oldOne.gvars;
		}
		// The saved plot runs again from its beginning (then replays up to the saved
		// line), so drop in-plot lines; scene history from the snapshot is kept.
		this.clearPlotHistory();
		if (activeBg) {
			activeBg.active = true;
			activeBg.get("display").object.alpha = 1.0;
			activeBg.get("display").object.visible = true;
			this.setBackgroundImageName(activeBg.name);
			this.unlockCgFromSprite(activeBg);
		} else {
			this.setBackgroundImageName("");
		}
		if (activePlot) {
			this.startReplay(oldOne.position, rollback ? { bgm: oldOne.bgm || "" } : null);
			this.scene.timeout(100, () => activePlot.active = true);
		}
		if (!this.replay) this.dropReplayCover();
		this.applyWeather();
	}

	private restoreDisplays(displays: Array<any>) {
		let tween: any = this.scene.sys("tween");
		for (let display of displays || []) {
			let spr = this.scene.spr(display.spr);
			let pixiSpr = spr && spr.get("display") ? spr.get("display").object : null;
			// A tween still running would overwrite the restored values.
			if (tween && pixiSpr) {
				tween.clear(pixiSpr);
				if (pixiSpr.scale) tween.clear(pixiSpr.scale);
			}
			if (pixiSpr && spr && (spr.template == "vnt-spine" || display.kind == "spine")) {
				this.restoreSpineDisplay(pixiSpr, display);
			} else if (pixiSpr) {
				pixiSpr.x = display.x;
				pixiSpr.y = display.y;
				pixiSpr.angle = display.angle;
				pixiSpr.alpha = display.alpha;
				pixiSpr.zIndex = display.zIndex;
				pixiSpr.visible = display.visible;
				if (display.scale && pixiSpr.scale) {
					pixiSpr.scale.x = display.scale.x;
					pixiSpr.scale.y = display.scale.y;
				}
				if (display.anchor && pixiSpr.anchor) {
					pixiSpr.anchor.x = display.anchor.x;
					pixiSpr.anchor.y = display.anchor.y;
				}
				this.setBaseTint(pixiSpr, typeof display.tint === "number" ? display.tint : 0xffffff);
				this.setBright(pixiSpr, typeof display.bright === "number" ? display.bright : 1);
				this.setBlur(pixiSpr, typeof display.blur === "number" ? display.blur : 0);
				this.setGray(pixiSpr, typeof display.gray === "number" ? display.gray : 0);
			}
			if (spr) spr.active = display.active;
			
		}
	}

	// Puts a scene that a rollback leaves back to how it was entered, so that
	// going forward into it again starts clean.
	private rewindScene(entry: any) {
		this.resetDialogState();
		if (!entry || entry.scene !== this.scene.name) return;
		this.restoreDisplays(entry.displays);
		if (entry.gvars && this.scene.game && this.scene.game.components) {
			this.scene.game.components["vars"] = JSON.parse(JSON.stringify(entry.gvars));
			this.vars = this.scene.game.components["vars"];
		} else if (entry.vars && this.scene.game && this.scene.game.components) {
			this.scene.game.components["vars"] = JSON.parse(JSON.stringify(entry.vars));
			this.vars = this.scene.game.components["vars"];
		}
		if (entry.vnt && entry.vnt.history && this.vnt) {
			this.vnt.history = Object.assign({}, entry.vnt.history, { plot: "" });
		}
	}

	getDialog() {
		return this.dialog;
	}

	isMonologue(): boolean {
		return this.monologueMode;
	}

	private dialogButtonNames(): string[] {
		return ["vnt-button-save1", "vnt-button-load1", "vnt-button-settings1", "vnt-button-history1", "vnt-button-skip1", "vnt-button-auto1", "vnt-button-hide1", "vnt-button-back1", "vnt-button-qsave1", "vnt-button-qload1"];
	}

	private blankPanelTexture(): any {
		if (this._blankPanelTex) return this._blankPanelTex;
		let canv = document.createElement("canvas");
		canv.width = 64;
		canv.height = 64;
		let ctx = canv.getContext("2d");
		if (ctx) ctx.clearRect(0, 0, 64, 64);
		this._blankPanelTex = PIXI.Texture.from(canv as any, true);
		return this._blankPanelTex;
	}

	applyDialogChrome() {
		if (!this.scene) return;
		let box: any = this.scene.sprites["vnt-dialog-box1"];
		let speaker = this.scene.sprites["vnt-dialog-speaker1"];
		let boxObj = box && box.get("display") ? box.get("display").object : null;
		if (box && boxObj) {
			if (!box.custom) box.custom = {};
			if (!box.custom.panelTexture) box.custom.panelTexture = boxObj.texture;
			boxObj.texture = this.monologueMode ? this.blankPanelTexture() : box.custom.panelTexture;
		}
		if (speaker && this.monologueMode) speaker.active = false;
		else if (speaker && box && box.active) speaker.active = true;
		let buttons = this.dialogButtonNames();
		for (let i = 0; i < buttons.length; i++) {
			let btn = this.scene.sprites[buttons[i]];
			if (btn) btn.active = !this.monologueMode;
		}
		let text = this.scene.sprites["vnt-dialog-text1"];
		if (text && text.code && text.code.relayout) text.code.relayout();
		this.placeDialogCursor();
	}

	placeDialogCursor() {
		if (!this.scene) return;
		let cursor = this.scene.sprites["vnt-dialog-cursor1"];
		let box = this.scene.sprites["vnt-dialog-box1"];
		let text = this.scene.sprites["vnt-dialog-text1"];
		let cursorObj = cursor && cursor.get("display") ? cursor.get("display").object : null;
		let boxObj = box && box.get("display") ? box.get("display").object : null;
		if (!cursorObj || !boxObj) return;
		if (!this.monologueMode) {
			cursorObj.x = 889;
			cursorObj.y = 140;
			return;
		}
		let gamew = this.scene.game.width;
		let gameh = this.scene.game.height;
		let blockBottom = text && text.code && text.code.blockBottom != undefined ? text.code.blockBottom : gameh / 2;
		cursorObj.x = gamew / 2 - boxObj.x;
		cursorObj.y = blockBottom + 28 - boxObj.y;
	}

	private normalizeDialogFont(font: any) {
		let next = {
			family: "Verdana",
			size: 16,
			color: "#ffffff",
			x: 35,
			y: 45
		};
		if (!font) return next;
		if (font.family) next.family = String(font.family);
		if (typeof font.size === "number" && !isNaN(font.size) && font.size > 0) next.size = font.size;
		if (font.color) next.color = String(font.color);
		if (typeof font.x === "number" && !isNaN(font.x)) next.x = font.x;
		if (typeof font.y === "number" && !isNaN(font.y)) next.y = font.y;
		return next;
	}

	getDialogFont() {
		return this.dialogFont;
	}

	private isDialogTextSprite(spr: OGE2D.Sprite): boolean {
		if (!spr) return false;
		if (spr.name === "vnt-dialog-text1") return true;
		let origin: any = (spr as any).origin;
		return !!(origin && origin.name === "vnt-dialog-text1");
	}

	applyDialogFont() {
		if (!this.scene || !this.dialogFont) return;
		for (let spr of this.scene.spriteList) {
			if (!this.isDialogTextSprite(spr)) continue;
			let obj = spr.get("display") ? spr.get("display").object : null;
			if (!obj || !obj.style) continue;
			obj.style.fontFamily = this.dialogFont.family;
			obj.style.fontSize = this.dialogFont.size;
		}
		let text = this.scene.sprites["vnt-dialog-text1"];
		if (text && text.code && text.code.relayout) text.code.relayout();
	}

	setDialogFont(font: any) {
		let next = this.normalizeDialogFont(this.dialogFont);
		if (font) {
			if (font.family) next.family = String(font.family);
			if (typeof font.size === "number" && !isNaN(font.size) && font.size > 0) next.size = font.size;
			if (font.color) next.color = String(font.color);
			if (typeof font.x === "number" && !isNaN(font.x)) next.x = font.x;
			if (typeof font.y === "number" && !isNaN(font.y)) next.y = font.y;
		}
		this.dialogFont = next;
		if (this.vnt) this.vnt.dialogFont = this.normalizeDialogFont(next);
		this.applyDialogFont();
		if (this.scene) {
			let text: any = this.scene.sprites["vnt-dialog-text1"];
			if (text && text.code && text.code.applyFontColor) text.code.applyFontColor();
		}
	}

	showButtons(names: Array<string>) {
		if (!this.scene) return;
		for (let name of names) {
			this.activateButton(name);
			// Remembered so that loading and rolling back show them again.
			if (this.vnt) {
				if (!this.vnt.buttons) this.vnt.buttons = [];
				if (this.vnt.buttons.indexOf(name) < 0) this.vnt.buttons.push(name);
			}
		}
	}

	private activateButton(name: string) {
		let button = this.scene.spr(name);
		let text = this.scene.spr(name + "-text");
		if (button) button.active = true;
		if (text) text.active = true;
		if (button) this.applyButtonRequirement(button);
	}

	hideButtons(names: Array<string>) {
		if (!this.scene) return;
		for (let name of names) {
			this.deactivateButton(name);
			// Drop it from the shown list, or loading and rolling back would show it again.
			if (this.vnt && this.vnt.buttons) {
				let idx = this.vnt.buttons.indexOf(name);
				if (idx >= 0) this.vnt.buttons.splice(idx, 1);
			}
		}
	}

	private deactivateButton(name: string) {
		let button = this.scene.spr(name);
		let text = this.scene.spr(name + "-text");
		if (button) button.active = false;
		if (text) text.active = false;
	}

	// "requires = auto-save" on a button grays it out while there is nothing to load.
	// The click needs no guard: loading a missing record does nothing.
	private applyButtonRequirement(button: any) {
		let needs = button.components["vnt"];
		let obj = button.get("display") ? button.get("display").object : null;
		if (!needs || needs.requires !== "auto-save" || !obj) return;
		let available = !!localStorage.getItem(this.getDataNamePrefix() + this.autoSaveRecord + "-plot");
		this.setGray(obj, available ? 0 : 1); // the text is a child of the box
		obj.alpha = available ? 1.0 : 0.5;
	}

	hideDialog() {
		this.monologueMode = true;
		if (this.vnt) this.vnt.monologue = true;
		this.applyDialogChrome();
	}

	showDialog() {
		this.monologueMode = false;
		if (this.vnt) this.vnt.monologue = false;
		this.applyDialogChrome();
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

	// The save/load form shows 4 slots at a time; vnt-save-item1..4 are the
	// boxes on screen, and the page decides which save records they stand for.
	private readonly saveSlotsPerPage = 4;
	private readonly savePageCount = 5;
	private savePage = 0;
	// The 21st record belongs to QSave / QLoad; the form does not list it.
	private readonly quickSaveRecord = "vnt-save-item21";
	// The 22nd is written by itself as each plot starts; "Continue" loads it.
	private readonly autoSaveRecord = "vnt-save-item22";
	private autoSavePending = false;
	// what the popup's buttons do while it is open
	private confirmActions: { yes: () => void, no: () => void } = null;

	// "vnt-save-item6" for the second box of the second page
	private saveRecordName(item: any): string {
		let box = parseInt(item.name.replace("vnt-save-item", ""), 10);
		return "vnt-save-item" + (this.savePage * this.saveSlotsPerPage + box);
	}

	private refreshSaveItems() {
		for (let i=1; i<=this.saveSlotsPerPage; i++) {
			let number = this.savePage * this.saveSlotsPerPage + i;
			let savedt = localStorage.getItem(this.getDataNamePrefix() + "vnt-save-item" + number + "-datetime");
			savedt = savedt ? this.formatSaveTime(savedt) : this.t("ui.save.empty");
			this.setSaveItemSelected(this.scene.spr("vnt-save-item" + i), false);
			this.setSpriteText("vnt-save-item" + i + "-text1", this.t("ui.save.slot").replace("{n}", String(number)));
			this.setSpriteText("vnt-save-item" + i + "-text2", savedt);
		}
		let prevSpr = this.scene.spr("vnt-save-prev1");
		let nextSpr = this.scene.spr("vnt-save-next1");
		if (prevSpr) prevSpr.get("display").object.alpha = this.savePage > 0 ? 1.0 : 0.4;
		if (nextSpr) nextSpr.get("display").object.alpha = this.savePage < this.savePageCount - 1 ? 1.0 : 0.4;
	}

	turnSavePage(delta: number) {
		if (!this.scene || !this.savebox || !this.savebox.active) return;
		let page = Math.max(0, Math.min(this.savePageCount - 1, this.savePage + delta));
		if (page === this.savePage) return;
		this.savePage = page;
		// the selected slot belongs to the page being left
		this.saveitem = null;
		let preview = document.getElementById("temp-canvas");
		if (preview) document.getElementById("game").removeChild(preview);
		this.refreshSaveItems();
	}

	clearSavedRecords() {
		let total = this.saveSlotsPerPage * this.savePageCount;
		for (let i=1; i<=total; i++) {
			let prefix = this.getDataNamePrefix() + "vnt-save-item" + i;
			localStorage.setItem(prefix + "-screenshot", "");
			localStorage.setItem(prefix + "-datetime", "");
			localStorage.setItem(prefix + "-plot", "");
		}
		for (let record of [this.quickSaveRecord, this.autoSaveRecord]) {
			for (let part of ["-screenshot", "-datetime", "-plot"]) {
				localStorage.setItem(this.getDataNamePrefix() + record + part, "");
			}
		}
	}

	// Tints the slot's box, not its text: the text is dark, and tinting a dark
	// colour yellow is invisible.
	setSaveItemSelected(item: any, selected: boolean) {
		let obj = item && item.get("display") ? item.get("display").object : null;
		if (obj) obj.tint = selected ? this.saveHighlightColor : 0xffffff;
	}

	// "saveHighlightColor" in txt/config.json
	private readSaveHighlightColor(value: any): number {
		let fallback = 0xffff66;
		if (value === undefined || value === null || value === "") return fallback;
		let text = String(value).trim().toLowerCase();
		let isHex = /^(#|0x)([0-9a-f]{3}){1,2}$/.test(text);
		let isName = /^(white|black|red|green|blue|yellow|cyan|magenta|orange|pink|purple|gold|crimson|gray|grey)$/.test(text);
		if (isHex || isName) return this.parseFlashColor(text);
		console.warn("vnt: unknown saveHighlightColor \"" + value + "\", using #ffff66");
		return fallback;
	}

	// Save times are stored as ISO (UTC) strings and shown in local time.
	private formatSaveTime(value: string): string {
		let date = new Date(value);
		if (isNaN(date.getTime())) return value;
		let pad = (n: number) => (n < 10 ? "0" : "") + n;
		return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate())
			+ " " + pad(date.getHours()) + ":" + pad(date.getMinutes());
	}

	showSaveLoad(wantToSave: boolean = true, visible: boolean = true) {
		if (visible) {
			this.setUiHidden(false);
			this.stopSkip();
			this.stopAuto();
		}
		if (this.scene && this.savebox && visible) {
			this.loadsave = !wantToSave;
			if (wantToSave) this.screenshot();
			this.refreshSaveItems();
			this.setSpriteText("vnt-save-title1", this.t(this.loadsave ? "ui.load.title" : "ui.save.title"));
		}
		this.saveitem = null;
		if (visible) this.centerPopup(this.savebox);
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
			this.centerPopup(this.histbox);
		}
		if (this.histbox) this.histbox.active = visible;
	}

	private setSpriteText(name: string, text: string) {
		if (!this.scene) return;
		let spr: any = this.scene.spr(name);
		if (spr && spr.custom) spr.custom.i18nText = null;
		if (spr && spr.components && spr.components["text"] && typeof spr.components["text"].content === "string") {
			spr.components["text"].content = text;
		}
		if (spr && spr.get("display") && spr.get("display").object) {
			spr.get("display").object.text = text;
		}
	}

	private loadSavedLanguage() {
		if (!this.settingsStorageKey) return;
		try {
			let raw = window.localStorage.getItem(this.settingsStorageKey);
			if (!raw) return;
			let data = JSON.parse(raw);
			if (data && typeof data.language === "string") this.setLanguage(data.language);
		} catch (e) {}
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
				skipUnread: this.isSkipUnreadAllowed(),
				language: this.language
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
		this.setSpriteText("vnt-settings-skipunread-val1", this.t(this.isSkipUnreadAllowed() ? "ui.settings.on" : "ui.settings.off"));
		this.setSpriteText("vnt-settings-fullscreen-val1", this.t(this.isFullscreen() ? "ui.settings.on" : "ui.settings.off"));
		this.setSpriteText("vnt-settings-language-val1", this.languageDisplayName());
	}

	setWeather(kind: string, count: number = null, speed: number = null, wind: number = null) {
		let name = kind ? String(kind).trim().toLowerCase() : "";
		if (!name || name === "off" || name === "none" || name === "stop") {
			this.weatherState = null;
			this.hideWeather();
			return;
		}
		if (name !== "snow" && name !== "rain") return;
		let pool = name === "rain" ? this.rainPool() : this.snowPool();
		let poolSize = pool.length;
		let defaultCount = poolSize > 0 ? poolSize : (name === "rain" ? 160 : 128);
		let dropCount = count == null || isNaN(Number(count)) ? defaultCount : Math.round(Number(count));
		if (dropCount <= 0) {
			this.weatherState = null;
			this.hideWeather();
			return;
		}
		let fallSpeed = speed == null || isNaN(Number(speed)) ? (name === "rain" ? 560 : 80) : Number(speed);
		let drift = wind == null || isNaN(Number(wind)) ? (name === "rain" ? 36 : 16) : Number(wind);
		this.weatherState = {
			kind: name,
			count: Math.max(1, poolSize > 0 ? Math.min(poolSize, dropCount) : dropCount),
			speed: Math.max(8, fallSpeed),
			wind: drift
		};
		this.applyWeather();
	}

	private snowPool(): Array<OGE2D.Sprite> {
		return this.weatherPool("vnt-snow1");
	}

	private rainPool(): Array<OGE2D.Sprite> {
		return this.weatherPool("vnt-rain1");
	}

	private weatherPool(poolName: string): Array<OGE2D.Sprite> {
		if (!this.scene || !this.scene.pools) return [];
		let pool = this.scene.pools[poolName];
		return pool && pool.length > 0 ? pool : [];
	}

	private hidePool(pool: Array<OGE2D.Sprite>) {
		for (let spr of pool) {
			if (spr && spr.active) spr.active = false;
		}
	}

	private hideWeather() {
		this.hidePool(this.snowPool());
		this.hidePool(this.rainPool());
		this.snowFlakes = [];
		this.rainDrops = [];
	}

	private applyWeather() {
		this.hideWeather();
		if (!this.weatherState) return;
		let width = this.scene.game && this.scene.game.width ? this.scene.game.width : 1280;
		let height = this.scene.game && this.scene.game.height ? this.scene.game.height : 720;
		if (this.weatherState.kind === "snow") {
			let pool = this.snowPool();
			if (pool.length <= 0) return;
			let count = Math.min(this.weatherState.count, pool.length);
			for (let i = 0; i < count; i++) {
				let spr = pool[i];
				if (!spr) continue;
				this.spawnSnowFlake(spr, width, height, true);
			}
			return;
		}
		if (this.weatherState.kind !== "rain") return;
		let pool = this.rainPool();
		if (pool.length <= 0) return;
		let count = Math.min(this.weatherState.count, pool.length);
		for (let i = 0; i < count; i++) {
			let spr = pool[i];
			if (!spr) continue;
			this.spawnRainDrop(spr, width, height, true);
		}
	}

	private spawnSnowFlake(spr: OGE2D.Sprite, width: number, height: number, scatter: boolean) {
		let display = spr.get ? spr.get("display") : null;
		let obj = display ? display.object : null;
		if (!obj) return;
		let speed = this.weatherState ? this.weatherState.speed : 80;
		let scale = 0.45 + Math.random() * 0.95;
		let baseX = Math.random() * (width + 40) - 20;
		obj.x = baseX;
		obj.y = scatter ? (Math.random() * (height + 20) - 10) : (-8 - Math.random() * 40);
		obj.scale.x = scale;
		obj.scale.y = scale;
		obj.alpha = 0.4 + Math.random() * 0.55;
		obj.rotation = Math.random() * Math.PI * 2;
		spr.active = true;
		this.snowFlakes.push({
			spr: spr,
			baseX: baseX,
			phase: Math.random() * Math.PI * 2,
			sway: 6 + Math.random() * 16,
			spin: 0.6 + Math.random() * 1.4,
			vy: speed * (0.55 + Math.random() * 0.8) * (0.7 + scale * 0.4)
		});
	}

	private spawnRainDrop(spr: OGE2D.Sprite, width: number, height: number, scatter: boolean) {
		let display = spr.get ? spr.get("display") : null;
		let obj = display ? display.object : null;
		if (!obj) return;
		let speed = this.weatherState ? this.weatherState.speed : 560;
		let wind = this.weatherState ? this.weatherState.wind : 36;
		let length = 0.75 + Math.random() * 0.9;
		obj.x = Math.random() * (width + 80) - 40;
		obj.y = scatter ? (Math.random() * (height + 30) - 16) : (-16 - Math.random() * 80);
		obj.scale.x = 0.7 + Math.random() * 0.6;
		obj.scale.y = length;
		obj.alpha = 0.45 + Math.random() * 0.4;
		let vy = speed * (0.75 + Math.random() * 0.5) * (0.85 + length * 0.2);
		obj.rotation = -Math.atan2(wind, vy);
		spr.active = true;
		this.rainDrops.push({ spr: spr, vy: vy });
	}

	private updateWeather(scene: OGE2D.Scene, time: number) {
		if (!this.weatherState) return;
		if (!scene || scene !== this.scene || scene.paused) return;
		if (this.weatherState.kind === "rain") {
			this.updateRain(scene, time);
			return;
		}
		if (this.weatherState.kind !== "snow") return;
		if (!this.snowFlakes || this.snowFlakes.length <= 0) return;
		let dt = Math.max(0, time) / 1000;
		if (dt <= 0) return;
		let width = scene.game && scene.game.width ? scene.game.width : 1280;
		let height = scene.game && scene.game.height ? scene.game.height : 720;
		let wind = this.weatherState.wind;
		for (let flake of this.snowFlakes) {
			let spr = flake.spr;
			let display = spr && spr.get ? spr.get("display") : null;
			let obj = display ? display.object : null;
			if (!spr || !spr.active || !obj) continue;
			flake.phase += flake.spin * dt;
			flake.baseX += wind * dt;
			obj.y += flake.vy * dt;
			obj.x = flake.baseX + Math.sin(flake.phase) * flake.sway;
			obj.rotation += flake.spin * 0.15 * dt;
			if (obj.y > height + 12 || obj.x < -28 || obj.x > width + 28) {
				flake.baseX = Math.random() * (width + 40) - 20;
				flake.phase = Math.random() * Math.PI * 2;
				obj.x = flake.baseX;
				obj.y = -8 - Math.random() * 36;
			}
		}
	}

	private updateRain(scene: OGE2D.Scene, time: number) {
		if (!this.rainDrops || this.rainDrops.length <= 0) return;
		let dt = Math.max(0, time) / 1000;
		if (dt <= 0) return;
		let width = scene.game && scene.game.width ? scene.game.width : 1280;
		let height = scene.game && scene.game.height ? scene.game.height : 720;
		let wind = this.weatherState ? this.weatherState.wind : 0;
		for (let drop of this.rainDrops) {
			let spr = drop.spr;
			let display = spr && spr.get ? spr.get("display") : null;
			let obj = display ? display.object : null;
			if (!spr || !spr.active || !obj) continue;
			obj.x += wind * dt;
			obj.y += drop.vy * dt;
			obj.rotation = -Math.atan2(wind, drop.vy);
			if (obj.y > height + 20 || obj.x < -48 || obj.x > width + 48) {
				obj.x = Math.random() * (width + 80) - 40;
				obj.y = -16 - Math.random() * 70;
			}
		}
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
				fullscreen: this.isFullscreen(),
				language: this.language
			};
			this.refreshSettingsUI();
			this.centerPopup(this.settingsbox);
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
		this.forgetRollback();
		this.stopSkip();
		this.stopAuto();
		this.stopVoice();
		this.stopSound();
		this.showDialog();
		this.dialogFont = this.normalizeDialogFont(null);
		if (this.vnt) this.vnt.dialogFont = this.normalizeDialogFont(null);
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
			if (this.settingsBackup.language && this.settingsBackup.language !== this.language) {
				this.setLanguage(this.settingsBackup.language);
			}
			this.settingsBackup = null;
		}
		this.showSettingsBox(false);
	}

	selectSaveItem(item) {
		if (!item) return;
		for (let i=1; i<=this.saveSlotsPerPage; i++) {
			this.setSaveItemSelected(item.scene.spr("vnt-save-item" + i), false);
		}
		this.setSaveItemSelected(item, true);
		this.saveitem = item;

		let record = this.saveRecordName(item);
		let saveimg = localStorage.getItem(this.getDataNamePrefix() + record + "-screenshot");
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
			this.placePreviewCanvas();

		} else {
			console.log("Data not found: " + this.getDataNamePrefix() + record + "-screenshot");
			let oldOne = document.getElementById("temp-canvas");
			if (oldOne) document.getElementById("game").removeChild(oldOne);
		}
	}

	private writeSaveRecord(record: string, imgData: string) {
		let prefix = this.getDataNamePrefix();
		localStorage.setItem(prefix + record + "-screenshot", imgData);
		localStorage.setItem(prefix + record + "-plot", JSON.stringify(this.getSnapshot()));
		localStorage.setItem(prefix + record + "-datetime", new Date().toISOString());
		console.log("Saved game to " + record);
	}

	private readSaveRecord(record: string): any {
		let plotData = record ? localStorage.getItem(this.getDataNamePrefix() + record + "-plot") : null;
		return plotData ? JSON.parse(plotData) : null;
	}

	saveToItem() {
		let item = this.saveitem;
		if (item) {
			let imgData = localStorage.getItem(this.getDataNamePrefix() + "current-screenshot");
			this.writeSaveRecord(this.saveRecordName(item), imgData);
		}
	}

	loadFromItem() {
		let item = this.saveitem;
		let record = item ? this.saveRecordName(item) : "";
		let plotState = this.readSaveRecord(record);
		if (plotState) {
			this.restoreSnapshot(plotState);
			console.log("Loaded game from " + record);
		} else {
			console.log("No game record loaded");
		}
	}

	quickSave() {
		if (!this.scene || !this.savebox || !this.getSnapshot()) return;
		// not screenshot(): an open save form keeps the picture it was opened with
		this.writeSaveRecord(this.quickSaveRecord, this.captureScreen());
		this.showMessage(this.t("ui.confirm.quicksave"));
	}

	quickLoad() {
		this.loadAtOnce(this.quickSaveRecord);
	}

	continueGame() {
		this.loadAtOnce(this.autoSaveRecord);
	}

	// Saves a new plot once it has something to show. Plots that only run commands,
	// like the title menu's, must not replace the story's record.
	private autoSave() {
		if (!this.autoSavePending) return;
		this.autoSavePending = false;
		if (!this.savebox) return;
		try {
			this.writeSaveRecord(this.autoSaveRecord, this.captureScreen());
		} catch (err) {
			console.warn("auto save failed:", err); // the story goes on
		}
	}

	// Loads a record without going through the load form.
	private loadAtOnce(record: string) {
		if (!this.scene) return;
		let plotState = this.readSaveRecord(record);
		if (!plotState) {
			console.log("No game record in " + record);
			return;
		}
		if (this.savebox && this.savebox.active) this.showSaveBox(false);
		if (this.histbox && this.histbox.active) this.showHistoryBox(false);
		if (this.settingsbox && this.settingsbox.active) this.cancelSettings();
		this.restoreSnapshot(plotState);
		console.log("Loaded game from " + record);
	}

	// The OK button of the save/load form.
	runSaveLoad() {
		if (this.loadsave) this.loadFromItem();
		else {
			let record = this.saveitem ? this.saveRecordName(this.saveitem) : "";
			if (record && localStorage.getItem(this.getDataNamePrefix() + record + "-plot")) {
				let number = record.replace("vnt-save-item", "");
				// "No" goes back to the form, to pick another slot
				this.showConfirm(this.t("ui.confirm.overwrite").replace("{n}", String(number)), () => {
					this.saveToItem();
					this.showSaveBox(false);
				});
				return;
			}
			this.saveToItem();
		}
		this.showSaveBox(false);
	}

	// The system popup: one message with an OK button,
	showMessage(message: string, onClose?: () => void) {
		this.openConfirm(message, false, onClose, onClose);
	}

	// or a question with Yes and No.
	showConfirm(message: string, onYes: () => void, onNo?: () => void) {
		this.openConfirm(message, true, onYes, onNo);
	}

	isConfirmOpen(): boolean {
		return !!this.confirmActions;
	}

	answerConfirm(yes: boolean) {
		let actions = this.confirmActions;
		this.closeConfirm();
		let action = actions ? (yes ? actions.yes : actions.no) : null;
		if (action) action();
	}

	private closeConfirm() {
		this.confirmActions = null;
		let shade = this.scene ? this.scene.spr("vnt-confirm-shade1") : null;
		if (shade) shade.active = false;
		this.setSavePreviewVisible(true);
	}

	private openConfirm(message: string, question: boolean, yes: () => void, no: () => void) {
		if (!this.scene) return;
		let shade = this.scene.spr("vnt-confirm-shade1");
		let box = this.scene.spr("vnt-confirm-box1");
		let text = this.scene.spr("vnt-confirm-message1");
		if (!shade || !box || !text) {
			// a game without the popup goes on as if the player had agreed
			if (yes) yes();
			return;
		}
		this.setUiHidden(false);
		this.stopSkip();
		this.stopAuto();
		this.scene.spr("vnt-confirm-yes1").active = question;
		this.scene.spr("vnt-confirm-no1").active = question;
		this.scene.spr("vnt-confirm-ok1").active = !question;
		text.get("display").object.text = message;
		this.centerPopup(box);
		shade.active = true;
		// last child: over whatever was opened before, both on screen and for clicks
		let obj = shade.get("display").object;
		if (obj.parent) obj.parent.addChild(obj);
		this.confirmActions = { yes: yes, no: no };
		this.setSavePreviewVisible(false);
	}

	// The save form's thumbnail is an HTML element over the game canvas, so it
	// would cover the popup.
	private setSavePreviewVisible(visible: boolean) {
		let preview = document.getElementById("temp-canvas");
		if (preview) preview.style.visibility = visible ? "" : "hidden";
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

	private loadCgUnlocks() {
		this.cgUnlocked = {};
		if (!this.cgStorageKey) return;
		try {
			let raw = localStorage.getItem(this.cgStorageKey);
			if (!raw) return;
			let parsed = JSON.parse(raw);
			if (parsed && typeof parsed === "object") this.cgUnlocked = parsed;
		} catch (e) { /* ignore corrupt storage */ }
	}

	private saveCgUnlocks() {
		if (!this.cgStorageKey) return;
		try {
			localStorage.setItem(this.cgStorageKey, JSON.stringify(this.cgUnlocked));
		} catch (e) { /* ignore quota errors */ }
	}

	private cgFileName(file: string): string {
		if (!file) return "";
		let name = String(file).replace(/\\/g, "/");
		let slash = name.lastIndexOf("/");
		return slash >= 0 ? name.substring(slash + 1) : name;
	}

	private isGalleryCg(file: string): boolean {
		let name = this.cgFileName(file);
		if (!name) return false;
		for (let i = 0; i < this.galleryCgs.length; i++) {
			if (this.cgFileName(this.galleryCgs[i]) === name) return true;
		}
		return false;
	}

	isCgUnlocked(file: string): boolean {
		let name = this.cgFileName(file);
		return !!(name && this.cgUnlocked[name]);
	}

	private unlockCg(file: string) {
		let name = this.cgFileName(file);
		if (!name || !this.isGalleryCg(name) || this.cgUnlocked[name]) return;
		this.cgUnlocked[name] = true;
		this.saveCgUnlocks();
	}

	private unlockCgFromSprite(spr: any) {
		if (!spr || !spr.get) return;
		let graphic = spr.get("graphic");
		let image = graphic && graphic.image ? String(graphic.image) : "";
		this.unlockCg(image);
	}

	private gallerySprite(name: string): any {
		return this.scene ? this.scene.spr(name) : null;
	}

	private setGalleryActive(name: string, active: boolean) {
		let spr = this.gallerySprite(name);
		if (spr) spr.active = active;
	}

	private galleryImageUrl(file: string): string {
		if (!file) return "";
		if (file.indexOf("http://") === 0 || file.indexOf("https://") === 0) return file;
		return "img/" + this.cgFileName(file);
	}

	private loadGalleryTexture(file: string, done: (tex: any) => void) {
		let game = this.scene && this.scene.game ? this.scene.game : null;
		let lib = game && game.lib ? game.lib("image") : null;
		if (!lib || !file) {
			done(null);
			return;
		}
		let url = this.galleryImageUrl(file);
		if (lib.loadTexture) lib.loadTexture(url, null, (tex) => done(tex));
		else done(lib.getTexture ? lib.getTexture(url) : null);
	}

	private fitGallerySprite(spr: any, tex: any, maxW: number, maxH: number) {
		if (!spr || !tex || !spr.get || !spr.get("display")) return;
		let obj = spr.get("display").object;
		if (!obj) return;
		obj.texture = tex;
		let tw = tex.width > 0 ? tex.width : 1;
		let th = tex.height > 0 ? tex.height : 1;
		let scale = Math.min(maxW / tw, maxH / th);
		if (obj.scale) {
			obj.scale.x = scale;
			obj.scale.y = scale;
		}
	}

	private galleryPageCount(): number {
		return Math.max(1, Math.ceil(this.galleryCgs.length / this.gallerySlots));
	}

	openGallery() {
		if (!this.scene || this.scene.name !== "vnt-gallery") return;
		this.galleryView = -1;
		if (this.galleryPage < 0) this.galleryPage = 0;
		let pages = this.galleryPageCount();
		if (this.galleryPage >= pages) this.galleryPage = pages - 1;
		this.renderGallery();
	}

	private renderGallery() {
		if (!this.scene || this.scene.name !== "vnt-gallery") return;
		this.galleryToken++;
		let token = this.galleryToken;
		this.galleryView = -1;
		this.setGalleryActive("vnt-gallery-title1", true);
		this.setGalleryActive("vnt-gallery-back1", true);
		this.setGalleryActive("vnt-gallery-back1-text1", true);
		this.setGalleryActive("vnt-gallery-view1", false);
		this.setGalleryActive("vnt-gallery-view-prev1", false);
		this.setGalleryActive("vnt-gallery-view-prev1-text1", false);
		this.setGalleryActive("vnt-gallery-view-next1", false);
		this.setGalleryActive("vnt-gallery-view-next1-text1", false);
		this.setGalleryActive("vnt-gallery-view-back1", false);
		this.setGalleryActive("vnt-gallery-view-back1-text1", false);
		this.setGalleryActive("vnt-gallery-view-hide1", false);
		this.setGalleryActive("vnt-gallery-view-hide1-text1", false);
		this.galleryUiHidden = false;
		this.setGalleryViewClickRestore(false);

		let pages = this.galleryPageCount();
		this.setGalleryActive("vnt-gallery-page-prev1", true);
		this.setGalleryActive("vnt-gallery-page-prev1-text1", true);
		this.setGalleryActive("vnt-gallery-page-next1", true);
		this.setGalleryActive("vnt-gallery-page-next1-text1", true);
		let prevBtn = this.gallerySprite("vnt-gallery-page-prev1");
		let nextBtn = this.gallerySprite("vnt-gallery-page-next1");
		if (prevBtn && prevBtn.get("display") && prevBtn.get("display").object)
			prevBtn.get("display").object.alpha = this.galleryPage > 0 ? 1 : 0.4;
		if (nextBtn && nextBtn.get("display") && nextBtn.get("display").object)
			nextBtn.get("display").object.alpha = this.galleryPage < pages - 1 ? 1 : 0.4;

		for (let i = 0; i < this.gallerySlots; i++) {
			let slotName = "vnt-gallery-slot" + (i + 1);
			let thumbName = "vnt-gallery-thumb" + (i + 1);
			let cgIndex = this.galleryPage * this.gallerySlots + i;
			let file = cgIndex < this.galleryCgs.length ? this.galleryCgs[cgIndex] : "";
			let slot = this.gallerySprite(slotName);
			let thumb = this.gallerySprite(thumbName);
			if (!file) {
				if (slot) slot.active = false;
				if (thumb) thumb.active = false;
				continue;
			}
			if (slot) slot.active = true;
			let unlocked = this.isCgUnlocked(file);
			if (!unlocked) {
				if (thumb) thumb.active = false;
				continue;
			}
			if (thumb) thumb.active = false;
			this.loadGalleryTexture(file, (tex) => {
				if (token !== this.galleryToken || !this.scene || this.scene.name !== "vnt-gallery") return;
				if (!tex || !thumb) return;
				this.fitGallerySprite(thumb, tex, 248, 140);
				thumb.active = true;
			});
		}
	}

	openGallerySlot(slotIndex: number) {
		if (!this.scene || this.scene.name !== "vnt-gallery" || this.galleryView >= 0) return;
		let cgIndex = this.galleryPage * this.gallerySlots + slotIndex;
		if (cgIndex < 0 || cgIndex >= this.galleryCgs.length) return;
		let file = this.galleryCgs[cgIndex];
		if (!this.isCgUnlocked(file)) return;
		this.showGalleryCg(cgIndex);
	}

	private unlockedGalleryIndexes(): Array<number> {
		let indexes: Array<number> = [];
		for (let i = 0; i < this.galleryCgs.length; i++) {
			if (this.isCgUnlocked(this.galleryCgs[i])) indexes.push(i);
		}
		return indexes;
	}

	showGalleryCg(cgIndex: number) {
		if (!this.scene || this.scene.name !== "vnt-gallery") return;
		if (cgIndex < 0 || cgIndex >= this.galleryCgs.length) return;
		let file = this.galleryCgs[cgIndex];
		if (!this.isCgUnlocked(file)) return;
		this.galleryToken++;
		let token = this.galleryToken;
		this.galleryView = cgIndex;
		this.galleryUiHidden = false;
		this.setGalleryViewClickRestore(false);
		this.setGalleryActive("vnt-gallery-title1", false);
		this.setGalleryActive("vnt-gallery-back1", false);
		this.setGalleryActive("vnt-gallery-back1-text1", false);
		this.setGalleryActive("vnt-gallery-page-prev1", false);
		this.setGalleryActive("vnt-gallery-page-prev1-text1", false);
		this.setGalleryActive("vnt-gallery-page-next1", false);
		this.setGalleryActive("vnt-gallery-page-next1-text1", false);
		for (let i = 0; i < this.gallerySlots; i++) {
			this.setGalleryActive("vnt-gallery-slot" + (i + 1), false);
			this.setGalleryActive("vnt-gallery-thumb" + (i + 1), false);
		}
		this.setGalleryViewControls(true);

		let view = this.gallerySprite("vnt-gallery-view1");
		if (view) view.active = false;
		this.loadGalleryTexture(file, (tex) => {
			if (token !== this.galleryToken || !this.scene || this.scene.name !== "vnt-gallery") return;
			if (!tex || !view) return;
			this.fitGallerySprite(view, tex, 1280, 720);
			let obj = view.get("display").object;
			if (obj) {
				obj.x = 640;
				obj.y = 360;
			}
			view.active = true;
			if (this.galleryUiHidden) this.setGalleryViewClickRestore(true);
		});
	}

	private setGalleryViewControls(visible: boolean) {
		let show = visible && this.galleryView >= 0 && !this.galleryUiHidden;
		this.setGalleryActive("vnt-gallery-view-back1", show);
		this.setGalleryActive("vnt-gallery-view-back1-text1", show);
		this.setGalleryActive("vnt-gallery-view-hide1", show);
		this.setGalleryActive("vnt-gallery-view-hide1-text1", show);
		this.setGalleryActive("vnt-gallery-view-prev1", show);
		this.setGalleryActive("vnt-gallery-view-prev1-text1", show);
		this.setGalleryActive("vnt-gallery-view-next1", show);
		this.setGalleryActive("vnt-gallery-view-next1-text1", show);
		if (!show) return;
		let unlocked = this.unlockedGalleryIndexes();
		let pos = unlocked.indexOf(this.galleryView);
		let canPrev = pos > 0;
		let canNext = pos >= 0 && pos < unlocked.length - 1;
		let prevBtn = this.gallerySprite("vnt-gallery-view-prev1");
		let nextBtn = this.gallerySprite("vnt-gallery-view-next1");
		if (prevBtn && prevBtn.get("display") && prevBtn.get("display").object)
			prevBtn.get("display").object.alpha = canPrev ? 1 : 0.4;
		if (nextBtn && nextBtn.get("display") && nextBtn.get("display").object)
			nextBtn.get("display").object.alpha = canNext ? 1 : 0.4;
	}

	private galleryUiJustRestored(): boolean {
		return Date.now() - this.galleryUiRestoreTime < 250;
	}

	private setGalleryViewClickRestore(enabled: boolean) {
		let view = this.gallerySprite("vnt-gallery-view1");
		if (!view || !view.get) return;
		let mouse = view.get("mouse");
		if (mouse) mouse.enabled = enabled;
		if (!this.scene) return;
		let mouseSys: any = this.scene.sys("mouse");
		if (!mouseSys) return;
		if (enabled && view.active && mouseSys.enable) mouseSys.enable(view);
		else if (mouseSys.disable) mouseSys.disable(view);
	}

	hideGalleryViewUi() {
		if (!this.scene || this.scene.name !== "vnt-gallery" || this.galleryView < 0) return;
		if (this.galleryUiHidden || this.galleryUiJustRestored()) return;
		this.galleryUiHidden = true;
		this.setGalleryViewControls(false);
		this.setGalleryViewClickRestore(true);
	}

	restoreGalleryViewUi() {
		if (!this.scene || this.scene.name !== "vnt-gallery" || this.galleryView < 0 || !this.galleryUiHidden) return;
		this.galleryUiHidden = false;
		this.galleryUiRestoreTime = Date.now();
		this.setGalleryViewClickRestore(false);
		this.setGalleryViewControls(true);
	}

	galleryStep(delta: number) {
		if (this.galleryView < 0 || this.galleryUiJustRestored()) return;
		let unlocked = this.unlockedGalleryIndexes();
		let pos = unlocked.indexOf(this.galleryView);
		let next = pos + delta;
		if (pos < 0 || next < 0 || next >= unlocked.length) return;
		this.showGalleryCg(unlocked[next]);
	}

	galleryPageStep(delta: number) {
		if (!this.scene || this.scene.name !== "vnt-gallery" || this.galleryView >= 0) return;
		let pages = this.galleryPageCount();
		let next = this.galleryPage + delta;
		if (next < 0 || next >= pages) return;
		this.galleryPage = next;
		this.renderGallery();
	}

	closeGalleryView() {
		if (this.galleryView < 0 || this.galleryUiJustRestored()) return;
		this.galleryUiHidden = false;
		this.renderGallery();
	}

	leaveGallery() {
		if (!this.scene || this.scene.name !== "vnt-gallery") return;
		if (this.galleryUiJustRestored()) return;
		if (this.galleryView >= 0) {
			this.closeGalleryView();
			return;
		}
		this.returnToTitle("title1");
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
		let newObj = newBg.get("display") ? newBg.get("display").object : null;
		if (!newObj) return false;
		let oldBgName = this.getBackgroundImageName();
		let oldBg = (oldBgName && oldBgName !== target) ? this.scene.spr(oldBgName) : null;
		let hasOld = !!(oldBg && oldBg.active);
		this.setBackgroundImageName(target);
		this.unlockCgFromSprite(newBg);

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

	private isImageButton(spr: any): boolean {
		if (!spr || spr.template !== "vnt-img") return false;
		let vnt = spr.get ? spr.get("vnt") : null;
		if (vnt && vnt.imageButton) return true;
		let mouse = spr.get ? spr.get("mouse") : null;
		return !!(mouse && mouse.enabled);
	}

	private resolveShowImgCoord(value: any, fallback: number): number {
		if (typeof value === "number" && !isNaN(value)) return value;
		return fallback;
	}

	private getSpineTrack(obj: any): any {
		return obj && obj.state && obj.state.tracks ? obj.state.tracks[0] : null;
	}

	private getSpineAnimation(obj: any): string {
		let track = this.getSpineTrack(obj);
		return track && track.animation && track.animation.name ? track.animation.name : "";
	}

	private setSpineAnimation(obj: any, animation: string) {
		this.applySpineAnimation(obj, animation, true);
	}

	private applySpineAnimation(obj: any, animation: string, loop: boolean, trackTime?: number) {
		if (!obj || !animation || !obj.state || typeof obj.state.setAnimation !== "function") return;
		let data = obj.skeleton && obj.skeleton.data ? obj.skeleton.data : null;
		if (data && typeof data.findAnimation === "function" && !data.findAnimation(animation)) return;
		let track = this.getSpineTrack(obj);
		let current = track && track.animation && track.animation.name ? track.animation.name : "";
		let currentLoop = track ? !!track.loop : true;
		if (current !== animation || currentLoop !== !!loop) {
			obj.state.setAnimation(0, animation, !!loop);
			track = this.getSpineTrack(obj);
		}
		if (track && typeof trackTime === "number" && !isNaN(trackTime)) track.trackTime = Math.max(0, trackTime);
		if (typeof obj.update === "function") obj.update(0);
	}

	// Spine is a Container: it has pivot and scale, but no Sprite anchor.
	private captureSpineDisplay(spr: any, obj: any): any {
		let track = this.getSpineTrack(obj);
		let skeleton = obj && obj.skeleton ? obj.skeleton : null;
		return {
			spr: spr.name,
			kind: "spine",
			active: spr.active,
			x: obj.x,
			y: obj.y,
			angle: obj.angle,
			alpha: obj.alpha,
			zIndex: obj.zIndex,
			visible: obj.visible,
			scale: {
				x: obj.scale ? obj.scale.x : 1,
				y: obj.scale ? obj.scale.y : 1
			},
			pivot: {
				x: obj.pivot ? obj.pivot.x : 0,
				y: obj.pivot ? obj.pivot.y : 0
			},
			tint: this.getBaseTint(obj),
			bright: this.getBright(obj),
			blur: this.getBlur(obj),
			gray: this.getGray(obj),
			animation: track && track.animation && track.animation.name ? track.animation.name : "",
			loop: track ? !!track.loop : true,
			trackTime: track && typeof track.trackTime === "number" ? track.trackTime : 0,
			timeScale: obj.state && typeof obj.state.timeScale === "number" ? obj.state.timeScale : 1,
			skeletonScale: {
				x: skeleton && typeof skeleton.scaleX === "number" ? skeleton.scaleX : 1,
				y: skeleton && typeof skeleton.scaleY === "number" ? skeleton.scaleY : -1,
				// spine-pixi getter multiplies by yDir, but the setter writes the raw value.
				rawY: skeleton && typeof skeleton._scaleY === "number" ? skeleton._scaleY : 1
			},
			skin: skeleton && skeleton.skin && skeleton.skin.name ? skeleton.skin.name : ""
		};
	}

	private restoreSpineDisplay(obj: any, display: any) {
		if (!obj || !display) return;
		if (typeof display.x === "number") obj.x = display.x;
		if (typeof display.y === "number") obj.y = display.y;
		if (typeof display.angle === "number") obj.angle = display.angle;
		if (typeof display.alpha === "number") obj.alpha = display.alpha;
		if (typeof display.zIndex === "number") obj.zIndex = display.zIndex;
		if (typeof display.visible === "boolean") obj.visible = display.visible;
		if (display.scale && obj.scale) {
			if (typeof display.scale.x === "number") obj.scale.x = display.scale.x;
			if (typeof display.scale.y === "number") obj.scale.y = display.scale.y;
		}
		if (display.pivot && obj.pivot) {
			if (typeof display.pivot.x === "number") obj.pivot.x = display.pivot.x;
			if (typeof display.pivot.y === "number") obj.pivot.y = display.pivot.y;
		}
		this.setBaseTint(obj, typeof display.tint === "number" ? display.tint : 0xffffff);
		this.setBright(obj, typeof display.bright === "number" ? display.bright : 1);
		this.setBlur(obj, typeof display.blur === "number" ? display.blur : 0);
		this.setGray(obj, typeof display.gray === "number" ? display.gray : 0);
		let skeleton = obj.skeleton;
		if (skeleton && display.skeletonScale) {
			if (typeof display.skeletonScale.x === "number") skeleton.scaleX = display.skeletonScale.x;
			if (typeof skeleton._scaleY === "number") {
				if (typeof display.skeletonScale.rawY === "number") skeleton._scaleY = display.skeletonScale.rawY;
				else if (typeof display.skeletonScale.y === "number") {
					let yDir = skeleton._scaleY !== 0 && typeof skeleton.scaleY === "number" ? skeleton.scaleY / skeleton._scaleY : -1;
					if (!yDir) yDir = -1;
					skeleton._scaleY = display.skeletonScale.y / yDir;
				}
			} else if (typeof display.skeletonScale.y === "number") {
				skeleton.scaleY = display.skeletonScale.y;
			}
		}
		if (skeleton && display.skin && typeof skeleton.setSkinByName === "function") {
			let currentSkin = skeleton.skin && skeleton.skin.name ? skeleton.skin.name : "";
			if (currentSkin !== display.skin) {
				skeleton.setSkinByName(display.skin);
				if (typeof skeleton.setupPoseSlots === "function") skeleton.setupPoseSlots();
			}
		}
		if (obj.state && typeof display.timeScale === "number") obj.state.timeScale = display.timeScale;
		if (display.animation) this.applySpineAnimation(obj, display.animation, display.loop !== false, display.trackTime);
	}

	showSpine(plotspr: any, target: string, x: number, y: number, effect: string = "", duration: number = 0, startX: number = 0, easeName?: string, animation: string = ""): boolean {
		if (!this.scene || !target) return false;
		let spineSpr = this.scene.spr(target);
		if (!spineSpr || spineSpr.template !== "vnt-spine") return false;
		let display = spineSpr.get("display");
		if (!display || !display.object) return false;
		let obj = display.object;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);
		let posX = this.resolveShowImgCoord(x, obj.x);
		let posY = this.resolveShowImgCoord(y, obj.y);
		if (animation) this.setSpineAnimation(obj, animation);
		spineSpr.active = true;

		if (ms <= 0 || !tween || skip || !effect) {
			tween && tween.get(obj);
			obj.alpha = 1.0;
			obj.x = posX;
			obj.y = posY;
			return false;
		}

		let ease = this.resolveEase(easeName);
		if (effect === "from-left-right") {
			obj.alpha = 0.0;
			obj.x = startX;
			obj.y = posY;
			tween.get(obj).to({ x: posX, alpha: 1.0 }, ms, ease).call(() => this.signalFx(plotspr));
			return true;
		} else if (effect === "fade") {
			obj.alpha = 0.0;
			obj.x = posX;
			obj.y = posY;
			tween.get(obj).to({ alpha: 1.0 }, ms, ease).call(() => this.signalFx(plotspr));
			return true;
		}

		obj.alpha = 1.0;
		obj.x = posX;
		obj.y = posY;
		return false;
	}

	hideSpine(plotspr: any, target: string, effect: string = "", duration: number = 0, endX: number = -200, easeName?: string): boolean {
		if (!this.scene || !target) return false;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);

		let targets = [];
		if (target === "all") {
			for (let spr of this.scene.spriteList) {
				if (spr.template === "vnt-spine" && spr.active) targets.push(spr);
			}
		} else {
			let spr = this.scene.spr(target);
			if (spr && spr.template === "vnt-spine" && spr.active && spr.get && spr.get("display")) targets.push(spr);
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

	showImg(plotspr: any, target: string, x: number, y: number, effect: string = "", duration: number = 0, startX: number = 0, easeName?: string): boolean {
		if (!this.scene || !target) return false;
		let newImg = this.scene.spr(target);
		if (!newImg) return false;
		this.bindLanguageImage(newImg);
		let display = newImg.get("display");
		if (!display || !display.object) return false;
		let obj = display.object;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);
		let keepPos = this.isImageButton(newImg);
		let posX = this.resolveShowImgCoord(x, keepPos ? obj.x : 0);
		let posY = this.resolveShowImgCoord(y, keepPos ? obj.y : 0);
		newImg.active = true;

		if (ms <= 0 || !tween || skip || !effect) {
			tween && tween.get(obj);
			obj.alpha = 1.0;
			obj.x = posX;
			obj.y = posY;
			return false;
		}

		let ease = this.resolveEase(easeName);
		if (effect === "from-left-right") {
			obj.alpha = 0.0;
			obj.x = startX;
			obj.y = posY;
			tween.get(obj).to({ x: posX, alpha: 1.0 }, ms, ease).call(() => this.signalFx(plotspr));
			return true;
		} else if (effect === "fade") {
			obj.alpha = 0.0;
			obj.x = posX;
			obj.y = posY;
			tween.get(obj).to({ alpha: 1.0 }, ms, ease).call(() => this.signalFx(plotspr));
			return true;
		}

		obj.alpha = 1.0;
		obj.x = posX;
		obj.y = posY;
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
		newObj.scale.x = oldObj.scale.x;
		newObj.scale.y = oldObj.scale.y;
		this.setBaseTint(newObj, this.getBaseTint(oldObj));
		this.setBright(newObj, this.getBright(oldObj));
		this.setBlur(newObj, this.getBlur(oldObj));
		this.setGray(newObj, this.getGray(oldObj));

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

	private getTransformTarget(target: string): any {
		if (!this.scene || !target) return null;
		let spr = this.scene.spr(target);
		if (!spr || !spr.template) return null;
		if (spr.template !== "vnt-img" && spr.template !== "vnt-bg" && spr.template !== "vnt-spine") return null;
		let obj = spr.get("display") ? spr.get("display").object : null;
		return obj || null;
	}

	private rgbOfTint(tint: number): { r: number, g: number, b: number } {
		let n = (typeof tint === "number" && !isNaN(tint)) ? (tint & 0xffffff) : 0xffffff;
		return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
	}

	private applyTintRgb(obj: any, rgb: { r: number, g: number, b: number }) {
		if (!obj || !rgb) return;
		let r = Math.max(0, Math.min(255, Math.round(rgb.r)));
		let g = Math.max(0, Math.min(255, Math.round(rgb.g)));
		let b = Math.max(0, Math.min(255, Math.round(rgb.b)));
		obj.tint = (r << 16) | (g << 8) | b;
	}

	private xfState(obj: any): any {
		if (!obj.__vntXf) {
			obj.__vntXf = {
				tint: typeof obj.tint === "number" ? (obj.tint & 0xffffff) : 0xffffff,
				bright: 1,
				blur: 0,
				filter: null,
				blurOn: false,
				gray: 0,
				grayFilter: null
			};
		}
		return obj.__vntXf;
	}

	getBaseTint(obj: any): number {
		if (!obj) return 0xffffff;
		let st = obj.__vntXf;
		if (st && typeof st.tint === "number") return st.tint & 0xffffff;
		return typeof obj.tint === "number" ? (obj.tint & 0xffffff) : 0xffffff;
	}

	private getBright(obj: any): number {
		let st = obj && obj.__vntXf;
		return st && typeof st.bright === "number" ? st.bright : 1;
	}

	private getBlur(obj: any): number {
		let st = obj && obj.__vntXf;
		if (st && typeof st.blur === "number") return st.blur;
		let filter = obj && obj.__vntXf && obj.__vntXf.filter;
		return filter && typeof filter.strength === "number" ? filter.strength : 0;
	}

	private normalizeBright(level: number): number {
		if (typeof level !== "number" || isNaN(level)) return 1;
		if (level > 1.5) level = level / 100;
		if (level < 0) level = 0;
		if (level > 1.5) level = 1.5;
		return level;
	}

	private paintTint(obj: any) {
		if (!obj) return;
		let st = this.xfState(obj);
		let rgb = this.rgbOfTint(st.tint);
		let bright = typeof st.bright === "number" ? st.bright : 1;
		this.applyTintRgb(obj, { r: rgb.r * bright, g: rgb.g * bright, b: rgb.b * bright });
	}

	setBaseTint(obj: any, tint: number) {
		let st = this.xfState(obj);
		st.tint = (typeof tint === "number" && !isNaN(tint)) ? (tint & 0xffffff) : 0xffffff;
		this.paintTint(obj);
	}

	setBright(obj: any, level: number) {
		let st = this.xfState(obj);
		st.bright = this.normalizeBright(level);
		this.paintTint(obj);
	}

	private ensureBlurFilter(obj: any): any {
		let pixiNs: any = (window as any).PIXI;
		if (!obj || !pixiNs || !pixiNs.BlurFilter) return null;
		let st = this.xfState(obj);
		if (!st.filter) {
			st.filter = new pixiNs.BlurFilter({ strength: 0, quality: 3 });
		}
		st.blurOn = true;
		this.attachFilters(obj);
		return st.filter;
	}

	// Grayscale and blur are both filters: this is the only place that sets obj.filters.
	private attachFilters(obj: any) {
		let st = this.xfState(obj);
		let wanted: Array<any> = [];
		if (st.gray > 0 && st.grayFilter) wanted.push(st.grayFilter);
		if (st.blurOn && st.filter) wanted.push(st.filter);
		let filters = obj.filters || [];
		if (filters.length === wanted.length && wanted.every((filter, i) => filters[i] === filter)) return;
		obj.filters = wanted;
	}

	private getGray(obj: any): number {
		let st = obj && obj.__vntXf;
		return st && typeof st.gray === "number" ? st.gray : 0;
	}

	// 0 keeps the colors, 1 is black and white.
	setGray(obj: any, amount: number) {
		if (!obj) return;
		let st = this.xfState(obj);
		let value = typeof amount === "number" && !isNaN(amount) ? Math.max(0, Math.min(1, amount)) : 0;
		let pixiNs: any = (window as any).PIXI;
		if (value > 0 && !st.grayFilter && pixiNs && pixiNs.ColorMatrixFilter) {
			st.grayFilter = new pixiNs.ColorMatrixFilter();
		}
		st.gray = value;
		if (value > 0 && st.grayFilter) {
			// each channel moves from itself towards the brightness of the pixel
			let r = 0.299 * value, g = 0.587 * value, b = 0.114 * value, k = 1 - value;
			st.grayFilter.matrix = [
				k + r, g, b, 0, 0,
				r, k + g, b, 0, 0,
				r, g, k + b, 0, 0,
				0, 0, 0, 1, 0
			];
		}
		this.attachFilters(obj);
	}

	setBlur(obj: any, strength: number) {
		if (!obj) return;
		let st = this.xfState(obj);
		let value = typeof strength === "number" && !isNaN(strength) ? strength : 0;
		if (value < 0) value = 0;
		if (value > 32) value = 32;
		st.blur = value;
		if (value <= 0) {
			if (st.filter) st.filter.strength = 0;
			st.blurOn = false;
			this.attachFilters(obj);
			return;
		}
		let filter = this.ensureBlurFilter(obj);
		if (filter) filter.strength = value;
	}

	private listTransformTargets(target: string, includeBg: boolean): Array<any> {
		let list = [];
		if (!this.scene || !target) return list;
		if (target === "all") {
			for (let spr of this.scene.spriteList) {
				if (!spr.template || !spr.active) continue;
				if (spr.template === "vnt-img" || spr.template === "vnt-spine" || (includeBg && spr.template === "vnt-bg")) {
					let obj = spr.get("display") ? spr.get("display").object : null;
					if (obj) list.push({ spr: spr, obj: obj });
				}
			}
			return list;
		}
		let obj = this.getTransformTarget(target);
		let spr = this.scene.spr(target);
		if (obj && spr) list.push({ spr: spr, obj: obj });
		return list;
	}

	private waitGroup(plotspr: any, total: number, shouldWait: boolean): { left: number, done: () => void } {
		let group = {
			left: total,
			done: () => {
				group.left--;
				if (group.left <= 0 && shouldWait && plotspr && plotspr.active && plotspr.plot) {
					plotspr.plot.signal("vnt-xf");
				}
			}
		};
		return group;
	}

	transformScale(plotspr: any, target: string, sx: number, sy: number, duration: number = 0, easeName: string = "", shouldWait: boolean = true): boolean {
		let obj = this.getTransformTarget(target);
		if (!obj || !obj.scale) return false;
		if (typeof sx !== "number" || isNaN(sx)) return false;
		if (typeof sy !== "number" || isNaN(sy)) sy = sx;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);
		if (ms <= 0 || !tween || skip) {
			tween && tween.get(obj.scale);
			obj.scale.x = sx;
			obj.scale.y = sy;
			return false;
		}
		let ease = this.resolveEase(easeName);
		let waiting = !!(shouldWait && plotspr && plotspr.plot);
		tween.get(obj.scale).to({ x: sx, y: sy }, ms, ease).call(() => {
			obj.scale.x = sx;
			obj.scale.y = sy;
			if (waiting) plotspr.plot.signal("vnt-xf");
		});
		return waiting;
	}

	transformTint(plotspr: any, target: string, color: string | number, duration: number = 0, easeName: string = "", shouldWait: boolean = true): boolean {
		let obj = this.getTransformTarget(target);
		if (!obj) return false;
		let to = this.parseFlashColor(color === "none" || color === "reset" ? "#ffffff" : color);
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);
		if (ms <= 0 || !tween || skip) {
			this.setBaseTint(obj, to);
			return false;
		}
		let from = this.rgbOfTint(this.getBaseTint(obj));
		let dest = this.rgbOfTint(to);
		let rgb = { r: from.r, g: from.g, b: from.b };
		let ease = this.resolveEase(easeName);
		let waiting = !!(shouldWait && plotspr && plotspr.plot);
		let tw = tween.get(rgb).to({ r: dest.r, g: dest.g, b: dest.b }, ms, ease);
		let onChange = () => {
			let st = this.xfState(obj);
			st.tint = ((Math.round(rgb.r) & 255) << 16) | ((Math.round(rgb.g) & 255) << 8) | (Math.round(rgb.b) & 255);
			this.paintTint(obj);
		};
		if (tw && typeof tw.on === "function") tw.on("change", onChange);
		else if (tw && typeof tw.addEventListener === "function") tw.addEventListener("change", onChange);
		tw.call(() => {
			this.setBaseTint(obj, to);
			if (waiting) plotspr.plot.signal("vnt-xf");
		});
		return waiting;
	}

	transformFlip(plotspr: any, target: string, axis: string = "x", mode: string = "toggle", duration: number = 0, easeName: string = "", shouldWait: boolean = true): boolean {
		let obj = this.getTransformTarget(target);
		if (!obj || !obj.scale) return false;
		let key = axis === "y" ? "y" : "x";
		let cur = obj.scale[key];
		if (typeof cur !== "number" || cur === 0) cur = key === "x" ? 1 : 1;
		let mag = Math.abs(cur);
		let next = cur;
		if (mode === "on") next = -mag;
		else if (mode === "off") next = mag;
		else next = -cur;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);
		if (next === cur || ms <= 0 || !tween || skip) {
			obj.scale[key] = next;
			return false;
		}
		let ease = this.resolveEase(easeName);
		let waiting = !!(shouldWait && plotspr && plotspr.plot);
		let props: any = {};
		props[key] = next;
		tween.get(obj.scale).to(props, ms, ease).call(() => {
			obj.scale[key] = next;
			if (waiting) plotspr.plot.signal("vnt-xf");
		});
		return waiting;
	}

	transformBright(plotspr: any, target: string, level: number, duration: number = 0, easeName: string = "", shouldWait: boolean = true): boolean {
		let items = this.listTransformTargets(target, target === "all" ? false : true);
		if (target !== "all") items = this.listTransformTargets(target, true);
		if (items.length <= 0) return false;
		let bright = this.normalizeBright(level);
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);
		if (ms <= 0 || !tween || skip) {
			for (let item of items) this.setBright(item.obj, bright);
			return false;
		}
		let ease = this.resolveEase(easeName);
		let waiting = !!(shouldWait && plotspr && plotspr.plot);
		let group = this.waitGroup(plotspr, items.length, waiting);
		for (let item of items) {
			let obj = item.obj;
			let holder = { v: this.getBright(obj) };
			let tw = tween.get(holder).to({ v: bright }, ms, ease);
			let onChange = () => this.setBright(obj, holder.v);
			if (tw && typeof tw.on === "function") tw.on("change", onChange);
			else if (tw && typeof tw.addEventListener === "function") tw.addEventListener("change", onChange);
			tw.call(() => {
				this.setBright(obj, bright);
				group.done();
			});
		}
		return waiting;
	}

	transformFocus(plotspr: any, target: string, dim: number = 0.55, duration: number = 0, easeName: string = "", shouldWait: boolean = true): boolean {
		if (!this.scene) return false;
		let dimLevel = this.normalizeBright(dim);
		if (target === "none" || target === "off" || target === "reset") {
			return this.transformBright(plotspr, "all", 1, duration, easeName, shouldWait);
		}
		let focusSpr = this.scene.spr(target);
		if (!focusSpr || (focusSpr.template !== "vnt-img" && focusSpr.template !== "vnt-spine")) return false;
		let pending = 0;
		let jobs: Array<{ name: string, level: number }> = [];
		for (let spr of this.scene.spriteList) {
			if ((spr.template !== "vnt-img" && spr.template !== "vnt-spine") || !spr.active) continue;
			jobs.push({ name: spr.name, level: spr.name === target ? 1 : dimLevel });
		}
		if (jobs.length <= 0) return false;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);
		if (ms <= 0 || !tween || skip) {
			for (let job of jobs) {
				let obj = this.getTransformTarget(job.name);
				if (obj) this.setBright(obj, job.level);
			}
			return false;
		}
		let waiting = !!(shouldWait && plotspr && plotspr.plot);
		let group = this.waitGroup(plotspr, jobs.length, waiting);
		let ease = this.resolveEase(easeName);
		for (let job of jobs) {
			let obj = this.getTransformTarget(job.name);
			if (!obj) {
				group.done();
				continue;
			}
			let holder = { v: this.getBright(obj) };
			let tw = tween.get(holder).to({ v: job.level }, ms, ease);
			let onChange = () => this.setBright(obj, holder.v);
			if (tw && typeof tw.on === "function") tw.on("change", onChange);
			else if (tw && typeof tw.addEventListener === "function") tw.addEventListener("change", onChange);
			tw.call(() => {
				this.setBright(obj, job.level);
				group.done();
			});
		}
		pending = jobs.length;
		return waiting && pending > 0;
	}

	applySpeakerFocus(speaker: string) {
		if (!this.scene) return;
		let bound = [];
		for (let spr of this.scene.spriteList) {
			if (spr.template !== "vnt-img" || !spr.active) continue;
			let meta = spr.components && spr.components["vnt"] ? spr.components["vnt"] : null;
			if (!meta || (!meta.speaker && !meta.speakerName)) continue;
			bound.push(spr);
		}
		if (bound.length <= 0) return;
		let matched = false;
		// The speaker arrives with variables filled in, so fill in the bound name too.
		let isBoundTo = (spr: any) => {
			let meta = spr.components["vnt"];
			return !!speaker && (speaker === this.formatText(meta.speakerName) || speaker === meta.speaker || speaker === spr.name);
		};
		for (let spr of bound) {
			if (isBoundTo(spr)) matched = true;
		}
		for (let spr of bound) {
			let obj = spr.get("display") ? spr.get("display").object : null;
			if (!obj) continue;
			let isSpeaker = isBoundTo(spr);
			this.setBright(obj, !matched || isSpeaker ? 1 : 0.55);
		}
	}

	transformGray(plotspr: any, target: string, amount: number, duration: number = 0, easeName: string = "", shouldWait: boolean = true): boolean {
		let items = this.listTransformTargets(target, true);
		if (items.length <= 0) return false;
		let to = typeof amount === "number" && !isNaN(amount) ? Math.max(0, Math.min(1, amount)) : 1;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);
		if (ms <= 0 || !tween || skip) {
			for (let item of items) this.setGray(item.obj, to);
			return false;
		}
		let ease = this.resolveEase(easeName);
		let waiting = !!(shouldWait && plotspr && plotspr.plot);
		let group = this.waitGroup(plotspr, items.length, waiting);
		for (let item of items) {
			let obj = item.obj;
			let holder = { v: this.getGray(obj) };
			let tw = tween.get(holder).to({ v: to }, ms, ease);
			let onChange = () => this.setGray(obj, holder.v);
			if (tw && typeof tw.on === "function") tw.on("change", onChange);
			else if (tw && typeof tw.addEventListener === "function") tw.addEventListener("change", onChange);
			tw.call(() => {
				this.setGray(obj, to);
				group.done();
			});
		}
		return waiting;
	}

	transformBlur(plotspr: any, target: string, strength: number, duration: number = 0, easeName: string = "", shouldWait: boolean = true): boolean {
		let items = this.listTransformTargets(target, true);
		if (items.length <= 0) return false;
		let to = typeof strength === "number" && !isNaN(strength) ? strength : 0;
		if (to < 0) to = 0;
		if (to > 32) to = 32;
		let tween: any = this.scene.sys("tween");
		let skip = this.canSkipWait(plotspr);
		let ms = Math.max(0, duration || 0);
		if (ms <= 0 || !tween || skip) {
			for (let item of items) this.setBlur(item.obj, to);
			return false;
		}
		let ease = this.resolveEase(easeName);
		let waiting = !!(shouldWait && plotspr && plotspr.plot);
		let group = this.waitGroup(plotspr, items.length, waiting);
		for (let item of items) {
			let obj = item.obj;
			let from = this.getBlur(obj);
			if (to > 0) this.ensureBlurFilter(obj);
			let holder = { v: from };
			let tw = tween.get(holder).to({ v: to }, ms, ease);
			let onChange = () => {
				if (holder.v > 0) {
					let filter = this.ensureBlurFilter(obj);
					if (filter) filter.strength = holder.v;
					this.xfState(obj).blur = holder.v;
				}
			};
			if (tw && typeof tw.on === "function") tw.on("change", onChange);
			else if (tw && typeof tw.addEventListener === "function") tw.addEventListener("change", onChange);
			tw.call(() => {
				this.setBlur(obj, to);
				group.done();
			});
		}
		return waiting;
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
			if (spr && spr.active && spr.get && spr.get("display")) targets.push(spr);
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
		if (this.replay) return true;
		if (!this.isSkipping()) return false;
		if (this.isSkipUnreadAllowed()) return true;
		let key = plotspr ? this.getPlotKey(plotspr) : this.currentPlotKey;
		let nextIdx = key === this.currentPlotKey ? this.plotLineIndex + 1 : 0;
		return this.isLineRead(key, nextIdx);
	}

	wait(plotspr: any, ms?: number): boolean {
		if (!this.scene || !plotspr || !plotspr.plot) return false;
		let clickWait = ms == undefined || ms == null;
		if (!clickWait && (!ms || ms <= 0)) return false;
		if (this.canSkipWait(plotspr)) return false;
		this.waitTimer = clickWait ? { sprite: plotspr, remaining: 0, click: true } : { sprite: plotspr, remaining: ms };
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
			|| (this.settingsbox && this.settingsbox.active) || this.isConfirmOpen()) {
			return;
		}
		if (this.canSkipWait(spr)) {
			this.finishWait();
			return;
		}
		if (this.waitTimer.click) return;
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
			|| (this.settingsbox && this.settingsbox.active) || this.isConfirmOpen()) {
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
			orange: 0xff8800, pink: 0xff88cc, purple: 0x9933ff, gold: 0xffd700, crimson: 0xdc143c,
			gray: 0x808080, grey: 0x808080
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
			|| (this.settingsbox && this.settingsbox.active) || this.isConfirmOpen()) {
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

	private bindMovieUnlockGesture() {
		let win: any = window as any;
		if (win.__vntMovieUnlockBound) return;
		win.__vntMovieUnlockBound = true;
		let mark = () => {
			let activeScene = this.scene;
			let game = activeScene ? activeScene.game : null;
			let scene = game ? game.scene : activeScene;
			let vntSys: any = scene ? scene.sys("vnt") : this;
			if (vntSys && vntSys.movieNeedsGesture && vntSys.movieNeedsGesture()) vntSys.movieSkipBlocked = true;
		};
		window.addEventListener("pointerdown", mark, true);
		window.addEventListener("touchstart", mark, true);
		window.addEventListener("keydown", (event) => {
			if (event.key === " " || event.key === "Enter") mark();
		}, true);
	}

	private movieNeedsGesture(): boolean {
		let clip = this.movieState ? this.movieState.clip : null;
		if (!clip) return false;
		if (clip.isWaitingForGesture && clip.isWaitingForGesture()) return true;
		let video = clip.video;
		return !!(video && video.paused && clip.isPlaying && clip.isPlaying());
	}

	private movieNameFromFile(file: string): string {
		if (!file) return "";
		let startPos = file.lastIndexOf("/"), endPos = file.lastIndexOf(".");
		if (endPos > startPos && endPos > 0) {
			if (startPos < 0) startPos = -1;
			return file.substring(startPos + 1, endPos);
		}
		return file;
	}

	private movieUrl(file: string): string {
		if (!file) return "";
		if (file.startsWith("http://") || file.startsWith("https://")) return file;
		let path = file.replace(/\\/g, "/");
		if (path.indexOf("/") >= 0) return path;
		return "movie/" + (path.indexOf(".") >= 0 ? path : path + ".mp4");
	}

	private resolveMovieCarrier(carrierName: string): any {
		if (!this.scene) return null;
		let name = carrierName || this.getBackgroundImageName();
		if (!name) return null;
		let spr = this.scene.spr(name);
		if (!spr || !spr.get("display") || !spr.get("display").object) return null;
		let obj = spr.get("display").object;
		if (!obj.texture) return null;
		return spr;
	}

	private restoreMovieCarrier(state: any) {
		if (!state || !state.sprite) return;
		let spr = state.sprite;
		let obj = spr.get && spr.get("display") ? spr.get("display").object : null;
		if (obj) {
			if (state.texture) obj.texture = state.texture;
			if (obj.scale) {
				obj.scale.x = state.scaleX;
				obj.scale.y = state.scaleY;
			}
		}
		if (state.wasActive === false) spr.active = false;
	}

	private finishMovie(signalWait: boolean) {
		let state = this.movieState;
		if (!state) return;
		this.movieState = null;
		if (state.clip && state.clip.stop) state.clip.stop();
		this.restoreMovieCarrier(state);
		if (signalWait && state.waiting && state.plotspr && state.plotspr.active && state.plotspr.plot) {
			state.plotspr.plot.signal("vnt-movie");
		}
	}

	private bindMovie(state: any, clip: any) {
		if (!state || !clip || !clip.texture || !state.sprite) return false;
		let obj = state.sprite.get("display") ? state.sprite.get("display").object : null;
		if (!obj) return false;
		let width = obj.width;
		let height = obj.height;
		state.texture = obj.texture;
		state.scaleX = obj.scale ? obj.scale.x : 1;
		state.scaleY = obj.scale ? obj.scale.y : 1;
		state.wasActive = !!state.sprite.active;
		state.sprite.active = true;
		state.clip = clip;
		obj.texture = clip.texture;
		if (width > 0 && height > 0) {
			obj.width = width;
			obj.height = height;
		}
		clip.volume = this.getSoundVolume();
		clip.play(() => {
			if (this.movieState && this.movieState.token === state.token) this.finishMovie(true);
		});
		return true;
	}

	playMovie(plotspr: any, alias: string, file: string, carrierName: string = "", shouldWait: boolean = true): boolean {
		if (!this.scene || !alias || !file) return false;
		if (shouldWait && this.canSkipWait(plotspr)) return false;
		let lib = this.scene.game ? this.scene.game.lib("movie") : null;
		if (!lib) return false;
		let carrier = this.resolveMovieCarrier(carrierName);
		if (!carrier) {
			console.log("play-movie needs a background or image sprite as the texture carrier");
			return false;
		}
		if (this.movieState) this.finishMovie(true);

		let name = this.movieNameFromFile(file);
		let token = ++this.movieToken;
		let waiting = !!(shouldWait && plotspr && plotspr.plot);
		this.movieState = {
			token: token,
			alias: alias,
			name: name,
			file: file,
			clip: null,
			sprite: carrier,
			texture: null,
			scaleX: 1,
			scaleY: 1,
			wasActive: !!carrier.active,
			plotspr: plotspr,
			waiting: waiting,
			paused: false
		};

		let start = (clip: any) => {
			if (!this.movieState || this.movieState.token !== token) return;
			if (!clip || !this.bindMovie(this.movieState, clip)) {
				console.log("play-movie failed to start: " + alias);
				this.finishMovie(true);
			}
		};

		let clip = lib.movies ? lib.movies[name] : null;
		if (clip && clip.texture) start(clip);
		else lib.loadMovie(this.movieUrl(file), (loaded: any) => start(loaded));
		return waiting;
	}

	stopMovie(movieName?: string, signalWait: boolean = true) {
		if (!this.movieState) return;
		if (movieName && movieName !== this.movieState.alias && movieName !== this.movieState.name) return;
		this.finishMovie(signalWait);
	}

	private updateMovie(scene: OGE2D.Scene) {
		let state = this.movieState;
		if (!state) return;
		if (!scene || state.sprite && state.sprite.scene && state.sprite.scene !== scene) {
			this.finishMovie(false);
			return;
		}
		if (state.waiting && state.plotspr && this.canSkipWait(state.plotspr)) {
			this.finishMovie(true);
			return;
		}
		if (!state.waiting && this.isSkipping()) {
			this.finishMovie(false);
			return;
		}
		let clip = state.clip;
		if (!clip) return;
		clip.volume = this.getSoundVolume();
		let blocked = !scene || scene.paused
			|| (this.savebox && this.savebox.active)
			|| (this.histbox && this.histbox.active)
			|| (this.settingsbox && this.settingsbox.active) || this.isConfirmOpen();
		if (blocked) {
			if (!state.paused && clip.pause) {
				clip.pause();
				state.paused = true;
			}
			return;
		}
		if (state.paused && clip.resume) {
			clip.resume();
			state.paused = false;
		}
	}

	playBgm(bgmName: string, fadeMs: number = 0) {
		if (!this.scene || !this.vnt || !bgmName) return;
		let audio = this.scene.game ? this.scene.game.lib("audio") : null;
		if (!audio || !audio.musics || !audio.musics[bgmName]) return;
		if (this.replay && this.replay.rollback) {
			this.replay.bgm = bgmName;
			this.replay.bgmFade = fadeMs;
			return;
		}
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
		if (this.replay && this.replay.rollback) {
			this.replay.bgm = "";
			this.replay.bgmFade = fadeMs;
			return;
		}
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

	// A voice alias may be a file id, or a "<t>key</t>" whose language-pack
	// value is the file name. The pack value is resolved when the line plays.
	private resolveVoiceFile(voiceName: string): string {
		if (!voiceName) return "";
		if (voiceName.indexOf("<t>") < 0) return voiceName;
		let match = voiceName.match(/<t>\s*([^<]+?)\s*<\/t>/);
		if (!match) return "";
		let key = String(match[1]).trim();
		let current = this.dictionaries[this.language];
		if (current && typeof current[key] === "string" && current[key]) return current[key];
		if (this.language !== this.defaultLanguage) {
			let fallback = this.dictionaries[this.defaultLanguage];
			if (fallback && typeof fallback[key] === "string" && fallback[key]) return fallback[key];
		}
		return "";
	}

	private voiceSoundId(file: string): string {
		let name = String(file || "").trim().replace(/\\/g, "/");
		if (!name) return "";
		let slash = name.lastIndexOf("/");
		if (slash >= 0) name = name.substring(slash + 1);
		let dot = name.lastIndexOf(".");
		if (dot > 0) name = name.substring(0, dot);
		return name;
	}

	private voiceSoundUrl(file: string): string {
		let url = String(file || "").trim().replace(/\\/g, "/");
		if (!url) return "";
		if (url.indexOf(".") < 0) url += ".mp3";
		if (url.indexOf("http://") === 0 || url.indexOf("https://") === 0 || url.indexOf("audio/sounds/") === 0) return url;
		return "audio/sounds/" + url;
	}

	playVoice(voiceName: string) {
		if (this.replay) {
			this.replay.voice = voiceName;
			return;
		}
		// playVoice runs right before the next dialog.open; keep voice if the
		// upcoming line is unread and skip is about to stop on it.
		if (this.isSkipping()) {
			if (this.isSkipUnreadAllowed() || this.isLineRead(this.currentPlotKey, this.plotLineIndex + 1)) {
				return;
			}
		}
		let file = this.resolveVoiceFile(voiceName);
		let soundName = this.voiceSoundId(file);
		if (!this.scene || !this.vnt || !soundName) return;
		let audio = this.scene.game.lib("audio");
		let sound = audio && audio.sounds ? audio.sounds[soundName] : null;
		if (!sound) {
			let url = this.voiceSoundUrl(file);
			if (!audio || !audio.loadSound || !url) return;
			audio.loadSound(url, (loaded) => {
				if (loaded) this.playVoice(voiceName);
			});
			return;
		}
		let vol = this.getVoiceVolume();
		if (this.vnt.voice && this.vnt.voice != soundName) {
			let previous = audio.sounds[this.vnt.voice];
			if (previous) previous.stop();
			sound.volume = vol;
			sound.play();
			this.vnt.voice = soundName;
		} else if (!this.vnt.voice) {
			sound.volume = vol;
			sound.play();
			this.vnt.voice = soundName;
		}
	}

	stopVoice() {
		if (this.replay) this.replay.voice = "";
		if (this.scene && this.vnt && this.vnt.voice) {
			this.scene.game.lib("audio").sounds[this.vnt.voice].stop();
			this.vnt.voice = "";
		}
	}

	playSound(soundName: string, volume: number = 1.0) {
		if (this.replay) return;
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
		if (this.isConfirmOpen()) return;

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
			} else if (this.movieState && this.movieState.waiting) {
				let unlockGesture = this.movieSkipBlocked;
				this.movieSkipBlocked = false;
				if (!unlockGesture && !this.movieNeedsGesture()) this.finishMovie(true);
				this.holdon = true;
				scene.timeout(500, () => this.holdon = false);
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

class VarExprParser {
	private src: string;
	private pos: number = 0;
	private readVar: (name: string) => any;

	constructor(src: string, readVar: (name: string) => any) {
		this.src = src;
		this.readVar = readVar;
	}

	parse(): any {
		let value = this.parseTernary();
		this.skipSpace();
		if (this.pos < this.src.length) throw new Error("unexpected token");
		return value;
	}

	private parseTernary(): any {
		let cond = this.parseOr();
		if (!this.match("?")) return cond;
		let yes = this.parseTernary();
		if (!this.match(":")) throw new Error("missing :");
		let no = this.parseTernary();
		return cond ? yes : no;
	}

	private parseOr(): any {
		let left = this.parseAnd();
		while (this.match("||")) {
			let right = this.parseAnd();
			left = !!left || !!right;
		}
		return left;
	}

	private parseAnd(): any {
		let left = this.parseCmp();
		while (this.match("&&")) {
			let right = this.parseCmp();
			left = !!left && !!right;
		}
		return left;
	}

	private parseCmp(): any {
		let left = this.parseAdd();
		let op = this.readCmpOp();
		if (!op) return left;
		let right = this.parseAdd();
		if (op === ">") return left > right;
		if (op === ">=") return left >= right;
		if (op === "<") return left < right;
		if (op === "<=") return left <= right;
		if (op === "==" || op === "===") return left == right;
		if (op === "!=" || op === "!==") return left != right;
		return false;
	}

	private parseAdd(): any {
		let left = this.parseMul();
		while (true) {
			if (this.match("+")) left = left + this.parseMul();
			else if (this.isBinaryMinus()) {
				this.pos++;
				left = left - this.parseMul();
			} else break;
		}
		return left;
	}

	private parseMul(): any {
		let left = this.parseUnary();
		while (true) {
			if (this.match("*")) left = left * this.parseUnary();
			else if (this.match("/")) left = left / this.parseUnary();
			else break;
		}
		return left;
	}

	private parseUnary(): any {
		if (this.match("!")) return !this.parseUnary();
		if (this.match("-")) return -this.parseUnary();
		return this.parsePrimary();
	}

	private isBinaryMinus(): boolean {
		this.skipSpace();
		return this.src.charAt(this.pos) === "-";
	}

	private parsePrimary(): any {
		this.skipSpace();
		if (this.match("(")) {
			let value = this.parseTernary();
			if (!this.match(")")) throw new Error("missing )");
			return value;
		}
		let ch = this.src.charAt(this.pos);
		if (ch === '"' || ch === "'") return this.readString(ch);
		if ((ch >= "0" && ch <= "9") || (ch === "-" && this.src.charAt(this.pos + 1) >= "0" && this.src.charAt(this.pos + 1) <= "9")) {
			return this.readNumber();
		}
		let name = this.readName();
		if (!name) throw new Error("expected value");
		if (name === "true") return true;
		if (name === "false") return false;
		if (name === "null") return null;
		return this.readVar(name);
	}

	private readCmpOp(): string {
		this.skipSpace();
		let ops = ["===", "!==", "==", "!=", ">=", "<=", ">", "<"];
		for (let op of ops) {
			if (this.src.startsWith(op, this.pos)) {
				this.pos += op.length;
				return op;
			}
		}
		return "";
	}

	private readString(quote: string): string {
		this.pos++;
		let out = "";
		while (this.pos < this.src.length) {
			let ch = this.src.charAt(this.pos++);
			if (ch === quote) return out;
			if (ch === "\\" && this.pos < this.src.length) out += this.src.charAt(this.pos++);
			else out += ch;
		}
		throw new Error("unterminated string");
	}

	private readNumber(): number {
		let start = this.pos;
		if (this.src.charAt(this.pos) === "-") this.pos++;
		while (this.pos < this.src.length && this.src.charAt(this.pos) >= "0" && this.src.charAt(this.pos) <= "9") this.pos++;
		if (this.src.charAt(this.pos) === ".") {
			this.pos++;
			while (this.pos < this.src.length && this.src.charAt(this.pos) >= "0" && this.src.charAt(this.pos) <= "9") this.pos++;
		}
		return Number(this.src.substring(start, this.pos));
	}

	private readName(): string {
		this.skipSpace();
		let start = this.pos;
		let ch = this.src.charAt(this.pos);
		if (!this.isNameStart(ch)) return "";
		this.pos++;
		while (this.pos < this.src.length && this.isNamePart(this.src.charAt(this.pos))) this.pos++;
		return this.src.substring(start, this.pos);
	}

	private match(token: string): boolean {
		this.skipSpace();
		if (!this.src.startsWith(token, this.pos)) return false;
		this.pos += token.length;
		return true;
	}

	private skipSpace() {
		while (this.pos < this.src.length && /\s/.test(this.src.charAt(this.pos))) this.pos++;
	}

	private isNameStart(ch: string): boolean {
		return (ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z") || ch === "_";
	}

	private isNamePart(ch: string): boolean {
		return this.isNameStart(ch) || (ch >= "0" && ch <= "9");
	}
}

