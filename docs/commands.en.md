# vnt-js Command Reference

[中文版](commands.zh-TW.md)

Scripts are Markdown files in `txt/`. This document covers every section type and command.

**Notation**: `<required>`, `[optional]`, `a|b` means one of the two. All times are in milliseconds (ms).

## Contents

1. [Script structure](#1-script-structure)
2. [Dialog](#2-dialog)
3. [Declarations](#3-declarations)
4. [Story flow and variables](#4-story-flow-and-variables)
5. [Stage](#5-stage)
6. [Transforms](#6-transforms)
7. [Effects and waiting](#7-effects-and-waiting)
8. [Audio and video](#8-audio-and-video)
9. [Interface](#9-interface)
10. [Easing names](#10-easing-names)
11. [Building and checking](#11-building-and-checking)
12. [Languages](#12-languages)

---

## 1. Script structure

- Each `txt/<name>.md` is a **scene**, named after the file.
- **Blank lines** split the content into blocks.
  - A block starting with `## <type>` is a declaration or a block command. It can't contain blank lines.
  - `### plot <name>` starts a plot.
  - `# <command>` is a one-line command.
  - Anything else is dialog.
- Game settings are in `txt/config.json`; `first` names the first scene.

### Order of execution

- Entering a scene runs the **first** plot in the file.
- When a plot finishes, the **next** plot runs.
- `jump`, `check-var`, choices and `call` leave the current plot. Anything after them is not run.
- To make the story stop, jump to an empty plot at the end of the file, such as `### plot common-end`.

### Names

Within a scene, plots, backgrounds, images, buttons and spines **can't share a name**. Use letters, digits, `_` and `-`, starting with a letter.

### Comments

```markdown
<!-- one line -->

<!--
several lines
-->

[//]: # (also a comment)
```

`<!--` must start a line and `-->` must end one.

### JavaScript blocks

Code between triple backticks is inserted as is into the current plot (compiled as TypeScript). `sprite`, `scene`, `game`, `tween` and `dialog` are available.

````markdown
```js
console.log("current plot - " + sprite.name);
```
````

---

## 2. Dialog

```markdown
c1
"Hello~"
"How are you?"
# play-voice v1
```

- If the **first line** of a block is a character key (see [character](#character)), that character is speaking. Otherwise the block is narration.
- Text is shown 4 lines per page. Click for the next page. A line that is wider than the dialog box wraps automatically. If wrapping makes more lines than the page can hold, the extra lines continue on the next page.
- **Commands in a dialog block run before its text**, even when written below it. In the example, the voice starts together with the text.
- A line starting with `#` is a command. To show a `#`, write `\#`.
- `<t>key</t>` shows text from the language pack. Dialog keys are usually `scene.plot.number`.

### Showing variables

`{expression}` in dialog, character names and choices is replaced by its value. `{{` and `}}` show literal braces. Text that can't be evaluated is shown as written.

```markdown
You have been here {times} time(s).
{times > 1 ? "Welcome back" : "Nice to meet you"}
```

### Text styles

```markdown
This is <style name=red>red and bold</style> text.
```

Declare the style first with [`## style`](#style).

---

## 3. Declarations

Most declarations are one `name = value` per line.

**Scope**: a declaration only works in **its own file**. `character`, `style`, `music`, `sound`, `voice`, `movie` and `macro` must be **declared before use**. Exceptions: a `style` carries over to files processed later, and a `variable` or `global` works in every scene.

### background

```markdown
## background
bg1 = school_front_morning.jpg
bg2 = black.png 1.0 1.0
cg1 = cg1.jpeg cg
```

`<name> = <image file> [scaleX scaleY] [cg]`. Files go in `img/`. Backgrounds are centered. The **first** background in the file is shown when the scene starts. A background marked `cg` is registered for the CG gallery, and it unlocks after the story shows it with `# show-bg`.

### image

```markdown
## image
miki1 = Miki_Casual.png 0.5 0.5
miki2 = Miki_Smile.png 0.5 0.5 c1
```

`<name> = <image file> [scaleX scaleY [character key]]`. Hidden by default.

The image file can be `<t>key</t>`. The language pack value for that key is the file to show in that language, for example `image.preload1.start` maps to `start_btn_zh.png`. Display uses the current language. If that language has no entry, the default language file is used.

With a character key, the image stays at full brightness while that character speaks, and other images bound to characters are dimmed.

### character

```markdown
## character
c1 = <t>char.c1</t>
? = ???
```

`<key> = <displayed name>`. The displayed name can be `<t>char.c1</t>`.

### style

```markdown
## style
red = #FF0000 bold
blue = #0000FF
```

`<name> = <color> [normal|bold]`.

### music, sound, voice

```markdown
## music
bgm1 = easy-lemon.mp3

## sound
s1 = knocking.mp3

## voice
v1 = v-01.wav
classroom_v2 = <t>voice.scene1.classroom.v2</t>
```

`music` files go in `audio/musics/`; `sound` and `voice` files go in `audio/sounds/`. Without an extension, `.mp3` is assumed. Give different aliases different file names (ignoring the extension).

A `voice` file name can be `<t>key</t>`. The language pack value for that key is the file to play in that language, for example `voice.scene1.classroom.v2` maps to `scene1_classroom_v2.mp3`. Playback uses the current language. If that language has no entry, the default language file is used.

### movie

```markdown
## movie
open1 = open1.mp4
```

Files go in `movie/`.

### macro

Names a one-line command, to be run with `run-macro`.

```markdown
## macro
show-miki = # show-img miki1 160 520 from-left-right 60 400 easeOut
```

```markdown
# run-macro show-miki
```

### variable, global

```markdown
## variable
times = 0
name = "Alice"

## global
cleared = false
```

- `variable` belongs to the current playthrough and is shared by every scene. It is stored in a save, and returns to the declared value when a new game starts from the title.
- `global` is stored directly in the browser's localStorage. It stays after the game is closed or a new game starts, and loading a save does not change it.
- A value is a number, `true`, `false`, `null`, or a quoted string.
- A read looks in `variable` first, then in `global`.

### button

A button with a text label. Hidden until [`show-btn`](#show-btn). [`hide-btn`](#hide-btn) hides it again.

```markdown
## button btn1
tpl = vnt-my-box vnt-my-text
rect = 865 270 180 60
text = <t>title1.btn1</t>
click = start-new-game
```

| Key | Meaning |
|---|---|
| `tpl` | Required. Templates for the box and the label |
| `rect` | `x y width height`; `x y` is the top-left corner. Default `0 0 120 60` |
| `text` | Label, or `<t>scene.button</t>` |
| `click` | Plot to start when clicked |

### image-button

A picture used as a button. Hidden until [`show-img`](#show-img).

```markdown
## image-button btn1
img = start-button.png
pos = 650 350
scale = 0.5 0.5
click = start-game
```

| Key | Meaning |
|---|---|
| `img` | Required. A file in `img/`, or `<t>key</t>` |
| `pos` | `x y` of the picture's center |
| `scale` | `x y` scale, default `1 1` |
| `click` | Optional. Plot to start when clicked; without it the picture isn't clickable |

When `img` is `<t>key</t>`, the language-pack value is the image file for that language. The same form works for `## image`.

Image commands such as `show-img` and `hide-img` also work on an `image-button`.

### spine

A Spine skeletal animation. Hidden until [`show-spine`](#show-spine).

```markdown
## spine raptor
png = spine/raptor.png
json = spine/raptor-pro.json
atlas = spine/raptor-pma.atlas
animation = walk
pos = 650 350
scale = 0.5 0.5
```

`png`, `json` and `atlas` are required, with paths relative to the game root. `animation`, `pos` and `scale` are optional.

### open-preload

Shows the loading screen, loads the packs named in `packs`, then preloads the scenes named in `scenes`. When loading finishes, the next command runs. Write it inside a plot. If `packs` is omitted, `pack1.pack`, `pack2.pack`, and `pack3.pack` are loaded.

```markdown
### plot first-preload

## open-preload
scenes = vnt-dialog vnt-save intro1 title1
packs = pack1.pack pack2.pack pack3.pack

# close-preload
```

Close the loading screen with [`close-preload`](#close-preload).

Language packs live in a later pack such as `pack3`. After `## open-preload` finishes, call [`load-language`](#load-language) to read them.

---

## 4. Story flow and variables

### plot

```
### plot <name> [no-save] [no-wait]
```

- `no-save`: don't create a save point at the start of this plot.
- `no-wait`: only affects the first plot of a file. It starts without waiting for the scene to fade in.

### jump

Goes to another plot in the same scene.

```
# jump <plot>
```

Use `call` to go to another scene.

### choice-and-branch

Shows choices. The header lists the plot for each choice, followed by one choice text per line.

```markdown
## choice-and-branch a1 a2 a3(times > 1)
<t>scene3.overlook.17</t>
<t>scene3.overlook.18</t>
<t>scene3.overlook.19</t>
```

- A `(condition)` after a plot name shows that choice only when the condition is true.
- The number of texts must match the number of plot names.
- If every choice is hidden, the plot just continues.

### check-var

Goes to one of two plots depending on a condition.

```
# check-var (<expression>) <plot if true> <plot if false>
```

```markdown
# check-var (times > 0) q1 q2
```

### set-var

```
# set-var <variable> = <expression>
# set-var <variable> += | -= | *= | /= <expression>
# set-var <variable>++
# set-var <variable>--
```

```markdown
# set-var times++
# set-var score += 10
# set-var title = score >= 60 ? "pass" : "fail"
```

- A `global` name is written back to localStorage.
- A name that does not exist yet is added to the playthrough `variable`s.

### Expressions

| Precedence (high to low) | Operators |
|---|---|
| 1 | `( )` |
| 2 | `!`, `-` (negation) |
| 3 | `*`, `/` |
| 4 | `+`, `-` |
| 5 | `==`, `!=`, `===`, `!==`, `>`, `<`, `>=`, `<=` (can't be chained) |
| 6 | `&&` |
| 7 | `\|\|` |
| 8 | `condition ? a : b` |

Operands are numbers, quoted strings, `true`, `false`, `null` and variable names.

### call

Changes to another scene.

```
# call <scene> [transition] [direction] [time]
```

| Transition | Effect | Default time |
|---|---|---|
| `fade` (default) | Fade out to black, then fade in | 1000 + 1000 |
| `no-effect`, `cut`, `none` | Switch immediately | — |
| `fade-in` | Fade in only | 1000 |
| `fade-out` | Fade out only | 1000 |
| `crossfade`, `dissolve` | Cross-fade | 1000 |
| `slide` | Slide | 1000 |
| `wipe` | Wipe | 1000 |
| `iris`, `circle` | Circular wipe | 1000 |

Directions `left` (default), `right`, `up` and `down` apply to `slide` and `wipe`. For `fade`, a given time covers the fade out and fade in together. Calling the current scene does nothing.

```markdown
# call scene1 wipe left 700
# call title1 fade-in
```

---

## 5. Stage

Coordinates start at the top-left corner of the stage. A picture's `x y` is the position of its **center**.

### show-bg

```
# show-bg <background|none> [no-effect | fade [time] [ease] | <time> [ease]]
```

- Changing backgrounds cross-fades over 1000 by default.
- With no background on screen, it appears immediately by default.
- `none` hides the background, immediately by default.

```markdown
# show-bg bg2 fade 500 easeOut
```

### show-img

```
# show-img <image|none> [x [y]] [fade [time] [ease] | <time> [ease] | from-left-right [start x] [time] [ease]]
```

- **Give `x y` for ordinary images.** Without them they are `0 0`, the top-left corner. An `image-button` keeps its position.
- `fade` defaults to 400.
- `from-left-right` slides and fades in from the start x (default -200), over 1000 by default.
- `none` hides all images, like `hide-img all`.

```markdown
# show-img miki1 160 520 from-left-right 60 400 easeOut
```

### hide-img

```
# hide-img <image|all> [fade [time] [ease] | <time> [ease] | to-left-right [end x] [time] [ease]]
```

Hides immediately by default. The end x of `to-left-right` defaults to -200. `all` includes image buttons.

### change-img

Replaces one image with another. The new one takes over the old one's position, scale, tint, brightness, blur and grayscale.

```
# change-img from <old image> to <new image> [no-effect | fade [time] [ease] | <time> [ease]]
```

Cross-fades over 1000 by default.

### show-spine

```
# show-spine <spine|none> [animation] [x [y]] [fade [time] [ease] | <time> [ease] | from-left-right [start x] [time] [ease]]
```

The animation loops. Without `x y` the spine stays where it is. Effects work as in `show-img`.

```markdown
# show-spine raptor roar 530 500
```

### hide-spine

```
# hide-spine <spine|all> [fade [time] [ease] | <time> [ease] | to-left-right [end x] [time] [ease]]
```

### show-btn

```
# show-btn <button> [button ...]
```

### hide-btn

Hides buttons that [`show-btn`](#show-btn) has shown. Each button must already be declared in this scene.

```
# hide-btn <button> [button ...]
```

---

## 6. Transforms

```
# transform <operation> <target> <arguments> [time] [ease] [nowait]
```

The target is a background, image, `image-button` or spine. With a time, the story waits for the animation to finish; add `nowait` (or `async`) to continue at once.

| Operation | Syntax | Meaning |
|---|---|---|
| `scale` | `scale <target> <sx> [sy] [fade <time> [ease]]` | Scale. **The time needs `fade` before it** |
| `tint` | `tint <target> <color\|none> [time] [ease]` | Tint. `none` or `reset` removes it |
| `flip` | `flip <target> [x\|y] [toggle\|on\|off] [time] [ease]` | Mirror. Default `x toggle` |
| `bright` | `bright <target\|all> <level> [time] [ease]` | 1 is normal, lower is darker |
| `focus` | `focus <image\|spine\|none> [dim level] [time] [ease]` | Dims every visible image and spine except this one. Dim level defaults to 0.55 |
| `blur` | `blur <target\|all> <strength\|none> [time] [ease]` | Blur, strength 0 to 32 |
| `grayscale` | `grayscale <target\|all> [amount\|none] [time] [ease]` | Black and white, for flashbacks. Amount 0 to 1, default 1. `greyscale` works too |

- A number after `grayscale` is the amount if it is 1 or less, and the time if it is larger, as in `grayscale bg1 800`.
- `all` covers the images and spines shown at that moment; for `blur` and `grayscale` it covers the background too, for `bright` it does not. Pictures shown later are not affected (`change-img` carries the effect over).
- `scale` on a spine replaces the `scale` in its declaration: with `scale = 0.5 0.5` declared, `transform scale raptor 1` doubles its size.
- `grayscale` is applied after the tint, so the tint's color turns gray as well.

- **Colors**: `#RGB`, `#RRGGBB`, `0xRRGGBB`, or `white`, `black`, `red`, `green`, `blue`, `yellow`, `cyan`, `magenta`, `orange`, `pink`, `purple`, `gold`, `crimson`, `gray` (or `grey`).
- **A tint is multiplied with the picture's colors**, so it can only darken or shift them. `gray`, for example, makes a picture half as bright; it does not turn it black and white.
- A **brightness** above 1.5 is read as a percentage, so `55` means `0.55`.
- The first number after `focus` is the dim level, not the time. To give a time, write `focus miki1 0.55 500`.
- `focus` only takes an image, `image-button` or spine. `focus none` (or `off`, `reset`) restores brightness.

```markdown
# transform grayscale all 800
# transform grayscale all none 800
# transform tint bg1 #ffccaa
# transform flip miki2 on fade 300
# transform scale miki2 0.7 0.6 fade 500 easeOut
# transform blur bg3 8
```

---

## 7. Effects and waiting

### flash

```
# flash [color] [time] [nowait]
```

Flashes the screen. Defaults: white, 400. Colors as for `tint`.

### shake

```
# shake [intensity] [time] [x|y|both] [nowait]
```

Shakes the screen. Defaults: intensity 10, time 400, `both`. The first number is the intensity, the second the time.

### weather

```
# weather snow|rain [count] [speed] [wind]
# weather off
```

| | Default count (maximum) | Default speed | Default wind |
|---|---|---|---|
| `snow` | 128 | 80 | 16 |
| `rain` | 160 | 560 | 36 |

Weather lasts until `weather off` (or `none`, `stop`) and is not carried to another scene.

### wait

```
# wait [time]
```

With a time, wait that many milliseconds. With no argument, wait until the player clicks.

---

## 8. Audio and video

| Command | Meaning |
|---|---|
| `# play-bgm <music> [fade [time] \| <time>]` | Play background music (loops). Can cross-fade from the previous track |
| `# stop-bgm [fade [time] \| <time>]` | Stop background music |
| `# play-sound <sound> [volume]` | Play a sound once. Volume 0 to 1 |
| `# stop-sound [sound]` | Stop one sound, or all of them |
| `# play-voice <voice>` | Play a voice line |
| `# stop-voice` | Stop the voice |
| `# play-movie <movie> [carrier] [nowait]` | Play a movie |
| `# stop-movie [movie]` | Stop the movie |

- `fade` without a time means 1000.
- To replay the same voice line, `stop-voice` first.
- The **carrier** is the background or image that displays the movie; the current background by default.
- By default the story waits for the movie to end, and a click skips it. Add `nowait` (or `async`) to continue at once.

```markdown
# play-bgm bgm2 fade 2000
# play-movie open1 bg1
```

---

## 9. Interface

| Command | Meaning |
|---|---|
| `# hide-dialog` | Hide the dialog box, speaker name and its buttons, leaving only the text |
| `# show-dialog` | Bring the dialog box back |
| `# show-load-games` | Open the load screen |
| `# continue-game` | Load the auto save (for a `Continue` button on the title screen) |
| `# show-settings` | Open the settings screen |
| <a id="close-preload"></a>`# close-preload` | Close the loading screen |
| <a id="load-language"></a>`# load-language` | Read the language packs and apply the language saved in settings. Write it after `## open-preload` |
| `# run-macro <macro>` | Run a [macro](#macro) |

### dialog-font

Sets the dialog text. Give values in order, or use `name=value` to change only some.

```
# dialog-font <family> [size] [color] [x] [y]
# dialog-font [family=..] [size=..] [color=..] [x=..] [y=..] [position=x,y]
```

Defaults: `Verdana`, 16, `#ffffff`, text position `35 45` (relative to the dialog box). Use the `family=` form for font names containing spaces.

```markdown
# dialog-font family=Times New Roman size=20 color=#ffff00
```

### Save/load screen

There are 5 pages of 4 slots, 20 save slots in all. Turn pages with the ⯇ and ⯈ buttons to the right of the title. Saving into a slot that already has a record asks before overwriting it, and `QSave` reports when it is done. That popup is the `vnt-confirm` sub-scene, which must be listed in `scene.scenes` in `txt/config.json`.

`QSave` and `QLoad` under the dialog box save and load at once, without opening a window. There is a single quick save (record 21); each one replaces the last, and it is not listed on the save/load screen.

The game also saves by itself (record 22) when a new plot shows its first line or first set of choices, replacing the previous auto save. Plots that only run commands, such as a title menu, and `no-save` plots do not trigger it. `# continue-game` loads this record, and does nothing if there is none yet. Add `requires = auto-save` to a button definition to gray it out while there is no auto save. While a game loads, the screen holds the picture from before the load, then switches to the saved picture once the restore finishes.

### Highlight color on the save/load screen

The color of the selected slot on the save and load screens is set in `game.components.vnt` in `txt/config.json`:

```json
"saveHighlightColor": "#ffff66"
```

Use `#RGB`, `#RRGGBB`, `0xRRGGBB` or a [color name](#6-transforms). The color is multiplied with the slot's own color, so pick a light one; a dark one makes the text hard to read. Regenerate the scripts after changing it.

---

## 10. Easing names

`linear`, `easeIn`, `easeOut`, `easeInOut` (default), `cubicIn`, `cubicOut`, `cubicInOut`.

Other [CreateJS Ease](https://createjs.com/docs/tweenjs/classes/Ease.html) names such as `bounceOut` and `backOut` work too. An unknown name means `easeInOut`.

---

## 11. Building and checking

| Command | Purpose |
|---|---|
| `npm run build` | Generate scripts, build, and watch for changes |
| `npx gulp gen-game` | Only regenerate `src/` from `tpl/` and `txt/` |
| `npx gulp start` | Start the test server (port 9090) |
| `npx gulp build-and-bundle` | Build the release bundle. It uses the existing `src/`, so generate scripts first |

Script generation checks the names you use and reports errors with file and line:

```
txt/scene1.md:148: undefined plot "nowhere" in # jump
```

It checks jump and scene targets, aliases, variables, expressions, mistyped commands and missing arguments. It also checks every language pack listed in `languages`: keys used by the scripts, and interface keys from the default pack. Declared images, music, sounds, voices and movies, and the png, json and atlas files of a spine, are checked under `res/`. A missing file is reported with its path and the line that names it. Names used inside JavaScript blocks are not checked.

---

## 12. Languages

Language packs live in `txt/i18n/<language>.json`, nested by the dots in each key. The default language is `game.components.vnt.language` in `txt/config.json`, and the available languages are listed in `languages`. If `language` is omitted, the default is `en`. The game starts in this default language, unless settings already saved a language. The browser language is not used. Language packs are read by [`# load-language`](#load-language) after the preload page has loaded the packs.

```json
"language": "en",
"languages": ["zh-TW", "en", "ja"]
```

```json
{
    "char": { "c1": "Haru", "c2": "Shota" },
    "scene1": {
        "classroom": {
            "1": "The setting sun slanted into the classroom."
        }
    }
}
```

Scripts still refer to the language pack with `<t>key</t>`, and the key stays in dotted form such as `char.c1` or `scene1.classroom.1`. At runtime the tag is replaced with the text for the current language. If that language has no entry, the default language is used. If neither has the key, the key itself is shown.

```markdown
## character
c1 = <t>char.c1</t>

### plot classroom

<t>scene1.classroom.1</t>

c2
<t>scene1.classroom.2</t>
```

- Dialog and choices: `scene.plot.number`, starting at 1 in each plot.
- Character names: `char.c1`.
- Script buttons: `scene.button`, such as `title1.btn1`.
- Interface text: keys such as `ui.settings.title`. Template buttons, settings, save slots, gallery, and confirm text use these keys too.
- Voice files: a `## voice` entry can be `<t>key</t>`, and the language-pack value is the audio file name.
- Image files: `## image` and `## image-button` can use `<t>key</t>`, and the language-pack value is the image file name.

The default-language strings live in the matching pack, for example `txt/i18n/en.json`.

The settings page can change the language. The left and right arrows cycle through `languages`, and the page shows each language's own name, for example `English` for `en`, `繁體中文` for `zh-TW`, and `日本語` for `ja`. OK keeps the choice; Cancel restores the language from before the page was opened. After a language change, lines already in the history log are shown in the new language too.
