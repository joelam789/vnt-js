# vnt-js 指令參考

[English](commands.en.md)

劇本是 `txt/` 目錄裡的 Markdown 檔。本文說明所有可用的段落和指令。

**記法**：`<必填>`、`[可選]`、`a|b` 表示擇一。時間單位一律是毫秒 (ms)。

## 目錄

1. [劇本結構](#1-劇本結構)
2. [台詞](#2-台詞)
3. [宣告](#3-宣告)
4. [劇情流程與變數](#4-劇情流程與變數)
5. [畫面](#5-畫面)
6. [圖片變換](#6-圖片變換)
7. [特效與等待](#7-特效與等待)
8. [聲音與影片](#8-聲音與影片)
9. [介面](#9-介面)
10. [緩動名稱](#10-緩動名稱)
11. [建置與檢查](#11-建置與檢查)
12. [多語言](#12-多語言)

---

## 1. 劇本結構

- 每個 `txt/<名稱>.md` 是一個**場景**，檔名就是場景名稱。
- 內容以**空行**分成段落。
  - `## <類型>` 開頭的段落是宣告或區塊指令。區塊內不可以有空行。
  - `### plot <名稱>` 開始一段劇情。
  - `# <指令>` 是一行指令。
  - 其他文字是台詞。
- 遊戲設定在 `txt/config.json`，其中 `first` 指定第一個場景。

### 劇情的執行順序

- 進入場景時，執行檔案中的**第一個** plot。
- 一個 plot 執行完，會接著執行**下一個** plot。
- `jump`、`check-var`、選項和 `call` 會離開目前的 plot，它們後面的內容不會執行。
- 要讓劇情停下來，可以跳到檔尾的空白 plot，例如 `### plot common-end`。

### 名稱

同一個場景裡，plot、背景、圖片、按鈕和 spine 的名稱**不可重複**。建議使用英文字母、數字、`_` 和 `-`，並以字母開頭。

### 註解

```markdown
<!-- 單行註解 -->

<!--
多行註解
-->

[//]: # (這也是註解)
```

`<!--` 要放在行首，`-->` 要放在行尾。

### JavaScript 區塊

用三個反引號包住的程式碼會原樣插入目前的 plot (以 TypeScript 編譯)。可用的物件有 `sprite`、`scene`、`game`、`tween` 和 `dialog`。

````markdown
```js
console.log("current plot - " + sprite.name);
```
````

---

## 2. 台詞

```markdown
c1
"Hello~"
"How are you?"
# play-voice v1
```

- 段落**第一行**如果是角色代號 (見 [character](#character))，就作為說話者。否則整段是旁白。
- 每 4 行顯示為一頁，點擊後顯示下一頁。一行太長、超出對話框寬度時會自動換行；換行後若超過這一頁放得下的行數，多出來的行會接到下一頁。
- **同一段落裡的指令會先於台詞執行**，即使寫在台詞下面。上例的語音會和台詞同時出現。
- 行首的 `#` 會被當成指令。要顯示 `#`，請寫 `\#`。
- 用 `<t>鍵</t>` 顯示語言包裡的文字。台詞的鍵建議用 `場景.plot.序號`。

### 顯示變數

台詞、角色名稱和選項裡的 `{運算式}` 會換成運算結果。`{{` 和 `}}` 顯示大括號本身。無法運算的內容會原樣顯示。

```markdown
你已經來過 {times} 次了。
{times > 1 ? "又見面了" : "初次見面"}
```

### 文字樣式

```markdown
這裡有<style name=red>紅色粗體</style>文字。
```

樣式名稱要先用 [`## style`](#style) 宣告。

---

## 3. 宣告

多數宣告是一行一個 `名稱 = 值`。

**作用範圍**：宣告只在**所在的檔案**內有效。`character`、`style`、`music`、`sound`、`voice`、`movie` 和 `macro` 必須**先宣告、後使用**。例外：`style` 會沿用到之後處理的檔案，`variable` 和 `global` 全遊戲有效。

### background

```markdown
## background
bg1 = school_front_morning.jpg
bg2 = black.png 1.0 1.0
cg1 = cg1.jpeg cg
```

格式：`<名稱> = <圖檔> [scaleX scaleY] [cg]`。圖檔放在 `img/`。圖片置中顯示。檔案中**第一個**背景在進入場景時自動顯示。加上 `cg` 的圖會登記進 CG 鑑賞；劇情裡用 `# show-bg` 顯示過之後，畫廊才會解鎖這張圖。

### image

```markdown
## image
miki1 = Miki_Casual.png 0.5 0.5
miki2 = Miki_Smile.png 0.5 0.5 c1
```

格式：`<名稱> = <圖檔> [scaleX scaleY [角色代號]]`。預設隱藏。

圖檔可以寫成 `<t>鍵</t>`。語言包裡這個鍵的值是該語言要顯示的圖檔，例如 `image.preload1.start` 對應 `start_btn_zh.png`。顯示時依目前語言選擇圖片；該語言沒有這個鍵時，改用預設語言的圖檔。

指定角色代號後，該角色說話時，它的圖片保持原亮度，其他已指定角色的圖片會變暗。

### character

```markdown
## character
c1 = <t>char.c1</t>
? = ???
```

格式：`<代號> = <顯示名稱>`。顯示名稱可以寫成 `<t>char.c1</t>`。

### style

```markdown
## style
red = #FF0000 bold
blue = #0000FF
```

格式：`<名稱> = <顏色> [normal|bold]`。

### music、sound、voice

```markdown
## music
bgm1 = easy-lemon.mp3

## sound
s1 = knocking.mp3

## voice
v1 = v-01.wav
classroom_v2 = <t>voice.scene1.classroom.v2</t>
```

`music` 的檔案放在 `audio/musics/`，`sound` 和 `voice` 放在 `audio/sounds/`。省略副檔名時視為 `.mp3`。不同別名請使用不同的檔名 (不含副檔名)。

`voice` 的檔名可以寫成 `<t>鍵</t>`。語言包裡這個鍵的值是該語言要播放的檔名，例如 `voice.scene1.classroom.v2` 對應 `scene1_classroom_v2.mp3`。播放時依目前語言選擇檔案；該語言沒有這個鍵時，改用預設語言的檔名。

### movie

```markdown
## movie
open1 = open1.mp4
```

影片放在 `movie/`。

### macro

把一行指令取一個名稱，再用 `run-macro` 呼叫。

```markdown
## macro
show-miki = # show-img miki1 160 520 from-left-right 60 400 easeOut
```

```markdown
# run-macro show-miki
```

### variable、global

```markdown
## variable
times = 0
name = "Alice"

## global
cleared = false
```

- `variable` 是這一輪遊戲的變數，所有場景共用，會寫進存檔。從標題開始新遊戲時回到宣告的初值。
- `global` 直接存在瀏覽器的 localStorage，關掉遊戲或開始新遊戲都會保留，讀檔不會改它。
- 值可以是數字、`true`、`false`、`null` 或用引號包住的字串。
- 讀取時先找 `variable`，找不到再找 `global`。

### button

有文字的按鈕。預設隱藏，用 [`show-btn`](#show-btn) 顯示，用 [`hide-btn`](#hide-btn) 隱藏。

```markdown
## button btn1
tpl = vnt-my-box vnt-my-text
rect = 865 270 180 60
text = <t>title1.btn1</t>
click = start-new-game
```

| 欄位 | 說明 |
|---|---|
| `tpl` | 必填。按鈕底框和文字使用的模板 |
| `rect` | `x y 寬 高`，`x y` 是左上角。預設 `0 0 120 60` |
| `text` | 按鈕文字，也可以寫成 `<t>場景.按鈕名</t>` |
| `click` | 點擊後啟動的 plot |

### image-button

以圖片作按鈕。預設隱藏，用 [`show-img`](#show-img) 顯示。

```markdown
## image-button btn1
img = start-button.png
pos = 650 350
scale = 0.5 0.5
click = start-game
```

| 欄位 | 說明 |
|---|---|
| `img` | 必填。`img/` 裡的圖檔，也可以寫成 `<t>鍵</t>` |
| `pos` | 圖片中心的 `x y` |
| `scale` | `x y` 縮放，預設 `1 1` |
| `click` | 可選。點擊後啟動的 plot；省略則不可點擊 |

`img` 寫成 `<t>鍵</t>` 時，語言包的值是該語言的圖檔。寫法和 `## image` 相同。

`image-button` 也可以用在 `show-img`、`hide-img` 等圖片指令上。

### spine

Spine 骨骼動畫。預設隱藏，用 [`show-spine`](#show-spine) 顯示。

```markdown
## spine raptor
png = spine/raptor.png
json = spine/raptor-pro.json
atlas = spine/raptor-pma.atlas
animation = walk
pos = 650 350
scale = 0.5 0.5
```

`png`、`json`、`atlas` 必填，路徑相對於遊戲根目錄。`animation`、`pos`、`scale` 可省略。

### open-preload

顯示載入畫面，先載入 `packs` 指定的 pack，再預先載入 `scenes` 指定的場景。載入完成後，繼續執行下一句命令。這個區塊要寫在某個 plot 裡面。沒寫 `packs` 時，預設載入 `pack1.pack`、`pack2.pack`、`pack3.pack`。

```markdown
### plot first-preload

## open-preload
scenes = vnt-dialog vnt-save intro1 title1
packs = pack1.pack pack2.pack pack3.pack

# close-preload
```

用 [`close-preload`](#close-preload) 關閉載入畫面。

語言包在 `pack3` 這類較晚載入的 pack 裡。`## open-preload` 完成後，再用 [`load-language`](#load-language) 讀取語言包。

---

## 4. 劇情流程與變數

### plot

```
### plot <名稱> [no-save] [no-wait]
```

- `no-save`：不在這個 plot 開頭建立存檔點。
- `no-wait`：只對檔案的第一個 plot 有作用。不等轉場淡入完成就開始執行。

### jump

跳到同一場景的另一個 plot。

```
# jump <plot>
```

要到其他場景請用 `call`。

### choice-and-branch

顯示選項。標題列依序寫出每個選項要跳到的 plot，之後每行一個選項文字。

```markdown
## choice-and-branch a1 a2 a3(times > 1)
<t>scene3.overlook.17</t>
<t>scene3.overlook.18</t>
<t>scene3.overlook.19</t>
```

- plot 名稱後的 `(條件)` 表示條件成立時才顯示該選項。
- 選項數目要和 plot 名稱數目相同。
- 所有選項都被隱藏時，劇情直接往下執行。

### check-var

依條件跳到兩個 plot 之一。

```
# check-var (<運算式>) <成立時的 plot> <不成立時的 plot>
```

```markdown
# check-var (times > 0) q1 q2
```

### set-var

```
# set-var <變數> = <運算式>
# set-var <變數> += | -= | *= | /= <運算式>
# set-var <變數>++
# set-var <變數>--
```

```markdown
# set-var times++
# set-var score += 10
# set-var title = score >= 60 ? "pass" : "fail"
```

- 名稱若是 `global`，就寫回 localStorage。
- 名稱若還不存在，就新增到這一輪的 `variable`。

### 運算式

| 優先次序 (高到低) | 運算子 |
|---|---|
| 1 | `( )` |
| 2 | `!`、`-` (負號) |
| 3 | `*`、`/` |
| 4 | `+`、`-` |
| 5 | `==`、`!=`、`===`、`!==`、`>`、`<`、`>=`、`<=` (不可連寫) |
| 6 | `&&` |
| 7 | `\|\|` |
| 8 | `條件 ? 值1 : 值2` |

可使用數字、引號字串、`true`、`false`、`null` 和變數名稱。

### call

切換到另一個場景。

```
# call <場景> [轉場] [方向] [時間]
```

| 轉場 | 效果 | 預設時間 |
|---|---|---|
| `fade` (預設) | 淡出到黑，再淡入 | 1000 + 1000 |
| `no-effect`、`cut`、`none` | 直接切換 | — |
| `fade-in` | 只有淡入 | 1000 |
| `fade-out` | 只有淡出 | 1000 |
| `crossfade`、`dissolve` | 交叉淡化 | 1000 |
| `slide` | 滑動 | 1000 |
| `wipe` | 擦除 | 1000 |
| `iris`、`circle` | 圓形擦除 | 1000 |

方向 `left` (預設)、`right`、`up`、`down` 用於 `slide` 和 `wipe`。`fade` 指定時間時，是淡出加淡入的總時間。呼叫目前所在的場景不會有任何效果。

```markdown
# call scene1 wipe left 700
# call title1 fade-in
```

---

## 5. 畫面

座標以舞台左上角為原點，圖片的 `x y` 指**圖片中心**。

### show-bg

```
# show-bg <背景|none> [no-effect | fade [時間] [緩動] | <時間> [緩動]]
```

- 換背景時預設交叉淡化 1000。
- 原本沒有背景時預設直接顯示。
- `none` 隱藏背景，預設直接隱藏。

```markdown
# show-bg bg2 fade 500 easeOut
```

### show-img

```
# show-img <圖片|none> [x [y]] [fade [時間] [緩動] | <時間> [緩動] | from-left-right [起點x] [時間] [緩動]]
```

- **一般圖片請指定 `x y`。** 省略時視為 `0 0`，即左上角。`image-button` 省略時保持原位置。
- `fade` 預設 400。
- `from-left-right` 從起點 x (預設 -200) 滑入並淡入，預設 1000。
- `none` 隱藏全部圖片，等同 `hide-img all`。

```markdown
# show-img miki1 160 520 from-left-right 60 400 easeOut
```

### hide-img

```
# hide-img <圖片|all> [fade [時間] [緩動] | <時間> [緩動] | to-left-right [終點x] [時間] [緩動]]
```

預設直接隱藏。`to-left-right` 的終點 x 預設 -200。`all` 包括 `image-button`。

### change-img

把一張圖片換成另一張。新圖片沿用舊圖片的位置、縮放、色調、亮度、模糊和黑白程度。

```
# change-img from <舊圖片> to <新圖片> [no-effect | fade [時間] [緩動] | <時間> [緩動]]
```

預設交叉淡化 1000。

### show-spine

```
# show-spine <spine|none> [動畫] [x [y]] [fade [時間] [緩動] | <時間> [緩動] | from-left-right [起點x] [時間] [緩動]]
```

動畫會循環播放。省略 `x y` 時保持目前位置。效果的用法和 `show-img` 相同。

```markdown
# show-spine raptor roar 530 500
```

### hide-spine

```
# hide-spine <spine|all> [fade [時間] [緩動] | <時間> [緩動] | to-left-right [終點x] [時間] [緩動]]
```

### show-btn

```
# show-btn <按鈕> [按鈕 ...]
```

### hide-btn

隱藏已經用 [`show-btn`](#show-btn) 顯示的按鈕。按鈕要先在這個場景宣告。

```
# hide-btn <按鈕> [按鈕 ...]
```

---

## 6. 圖片變換

```
# transform <操作> <目標> <參數> [時間] [緩動] [nowait]
```

目標可以是背景、圖片、`image-button` 或 spine。有指定時間時，劇情會等動畫完成；加上 `nowait` (或 `async`) 則不等待。

| 操作 | 格式 | 說明 |
|---|---|---|
| `scale` | `scale <目標> <sx> [sy] [fade <時間> [緩動]]` | 縮放。**時間前面要寫 `fade`** |
| `tint` | `tint <目標> <顏色\|none> [時間] [緩動]` | 色調。`none` 或 `reset` 還原 |
| `flip` | `flip <目標> [x\|y] [toggle\|on\|off] [時間] [緩動]` | 翻轉。預設 `x toggle` |
| `bright` | `bright <目標\|all> <亮度> [時間] [緩動]` | 1 是原亮度，越小越暗 |
| `focus` | `focus <圖片\|spine\|none> [暗度] [時間] [緩動]` | 突出一張圖片或一個 spine，其他顯示中的圖片和 spine 變暗。暗度預設 0.55 |
| `blur` | `blur <目標\|all> <強度\|none> [時間] [緩動]` | 模糊，強度 0 至 32 |
| `grayscale` | `grayscale <目標\|all> [程度\|none] [時間] [緩動]` | 黑白 (回憶畫面)。程度 0 至 1，預設 1 即全黑白。也可寫 `greyscale` |

- `grayscale` 後面的數字不大於 1 時是程度，大於 1 時是時間，例如 `grayscale bg1 800`。
- `all` 包括當時顯示中的圖片和 spine；`blur` 和 `grayscale` 也包括背景，`bright` 不包括。之後才顯示的圖片不受影響 (`change-img` 會沿用)。
- spine 的 `scale` 是直接取代宣告裡的 `scale`，例如宣告 `scale = 0.5 0.5` 時，`transform scale raptor 1` 會放大為兩倍。
- `grayscale` 在色調之後套用，所以色調的顏色也會變成黑白。

- **顏色**：`#RGB`、`#RRGGBB`、`0xRRGGBB`，或 `white`、`black`、`red`、`green`、`blue`、`yellow`、`cyan`、`magenta`、`orange`、`pink`、`purple`、`gold`、`crimson`、`gray` (或 `grey`)。
- **色調是與原圖顏色相乘**，所以只會變暗或偏色。例如 `gray` 會讓圖片變暗一半，不會變成黑白。
- **亮度**超過 1.5 時視為百分比，例如 `55` 等於 `0.55`。
- `focus` 後的第一個數字是暗度，不是時間。要指定時間請寫成 `focus miki1 0.55 500`。
- `focus` 的目標只能是圖片、`image-button` 或 spine。`focus none` (或 `off`、`reset`) 還原亮度。

```markdown
# transform grayscale all 800
# transform grayscale all none 800
# transform tint bg1 #ffccaa
# transform flip miki2 on fade 300
# transform scale miki2 0.7 0.6 fade 500 easeOut
# transform blur bg3 8
```

---

## 7. 特效與等待

### flash

```
# flash [顏色] [時間] [nowait]
```

畫面閃光。預設白色、400。顏色格式同 `tint`。

### shake

```
# shake [強度] [時間] [x|y|both] [nowait]
```

畫面震動。預設強度 10、時間 400、方向 `both`。第一個數字是強度，第二個是時間。

### weather

```
# weather snow|rain [數量] [速度] [風力]
# weather off
```

| | 預設數量 (上限) | 預設速度 | 預設風力 |
|---|---|---|---|
| `snow` | 128 | 80 | 16 |
| `rain` | 160 | 560 | 36 |

天氣持續到 `weather off` (或 `none`、`stop`)，切換場景後不保留。

### wait

```
# wait [時間]
```

有寫時間時，等待指定的毫秒數。不寫任何參數時，等到玩家點擊一下才繼續。

---

## 8. 聲音與影片

| 指令 | 說明 |
|---|---|
| `# play-bgm <音樂> [fade [時間] \| <時間>]` | 播放背景音樂 (循環)。換曲時可交叉淡化 |
| `# stop-bgm [fade [時間] \| <時間>]` | 停止背景音樂 |
| `# play-sound <音效> [音量]` | 播放一次音效。音量 0 至 1 |
| `# stop-sound [音效]` | 停止指定音效；省略則停止全部 |
| `# play-voice <語音>` | 播放語音 |
| `# stop-voice` | 停止語音 |
| `# play-movie <影片> [載體] [nowait]` | 播放影片 |
| `# stop-movie [影片]` | 停止影片 |

- `fade` 省略時間時為 1000。
- 重播同一段語音前，要先 `stop-voice`。
- **影片載體**是用來顯示影片的背景或圖片，省略時使用目前的背景。
- 預設等影片播完才繼續，玩家點擊可以跳過。加上 `nowait` (或 `async`) 則不等待。

```markdown
# play-bgm bgm2 fade 2000
# play-movie open1 bg1
```

---

## 9. 介面

| 指令 | 說明 |
|---|---|
| `# hide-dialog` | 隱藏對話框、說話者名稱和下方按鈕，只顯示文字 |
| `# show-dialog` | 恢復對話框 |
| `# show-load-games` | 打開讀檔畫面 |
| `# continue-game` | 讀取自動存檔 (用於標題畫面的 `Continue` 按鈕) |
| `# show-settings` | 打開設定畫面 |
| <a id="close-preload"></a>`# close-preload` | 關閉載入畫面 |
| <a id="load-language"></a>`# load-language` | 讀取語言包，並套用設定裡記住的語言。要寫在 `## open-preload` 之後 |
| `# run-macro <macro>` | 執行 [macro](#macro) |

### dialog-font

設定對話文字。可以按順序寫，或用 `名稱=值` 只改部分項目。

```
# dialog-font <字型> [大小] [顏色] [x] [y]
# dialog-font [family=..] [size=..] [color=..] [x=..] [y=..] [position=x,y]
```

預設是 `Verdana`、16、`#ffffff`，文字位置 `35 45` (相對於對話框)。字型名稱含空格時請用 `family=` 寫法。

```markdown
# dialog-font family=Times New Roman size=20 color=#ffff00
```

### 存讀檔畫面

共有 5 頁，每頁 4 格，合計 20 個存檔位置。用標題右邊的 ⯇、⯈ 按鈕翻頁。存到已有記錄的位置時，會先彈窗詢問是否覆蓋；`QSave` 完成後也會彈窗通知。彈窗來自 `vnt-confirm` 子場景，需列在 `txt/config.json` 的 `scene.scenes` 中。

對話框下方的 `QSave` 和 `QLoad` 是快速存檔和快速讀檔，按下後直接執行，不打開視窗。快速存檔只有一個位置 (第 21 筆)，每次覆蓋上一次，不會列在存讀檔畫面中。

每個新的 plot 顯示第一句台詞或第一組選項時，會自動存檔一次 (第 22 筆)，每次覆蓋上一次，同樣不列在存讀檔畫面中。只執行指令、沒有台詞的 plot (例如標題選單) 和 `no-save` 的 plot 不會觸發。`# continue-game` 直接讀取這筆記錄；還沒有記錄時沒有反應。在按鈕定義中加上 `requires = auto-save`，沒有自動存檔時該按鈕會顯示為灰色。讀檔期間畫面停在讀檔前的那一幀，還原完成後才換成存檔時的畫面。

### 存讀檔畫面的高亮顏色

存檔和讀檔畫面中，選中欄位的顏色在 `txt/config.json` 的 `game.components.vnt` 設定：

```json
"saveHighlightColor": "#ffff66"
```

可用 `#RGB`、`#RRGGBB`、`0xRRGGBB` 或[顏色名稱](#6-圖片變換)。這個顏色是與欄位原本的顏色相乘，建議用淺色，深色會讓文字看不清。改完要重新產生腳本。

---

## 10. 緩動名稱

`linear`、`easeIn`、`easeOut`、`easeInOut` (預設)、`cubicIn`、`cubicOut`、`cubicInOut`。

其他 [CreateJS Ease](https://createjs.com/docs/tweenjs/classes/Ease.html) 的名稱 (例如 `bounceOut`、`backOut`) 也可以使用。認不出的名稱會使用 `easeInOut`。

---

## 11. 建置與檢查

| 指令 | 用途 |
|---|---|
| `npm run build` | 產生腳本、建置，並監看修改 |
| `npx gulp gen-game` | 只從 `tpl/` 和 `txt/` 重新產生 `src/` |
| `npx gulp start` | 啟動測試伺服器 (port 9090) |
| `npx gulp build-and-bundle` | 打包發佈版。它使用現有的 `src/`，請先產生腳本 |

產生腳本時會檢查用到的名稱，有錯誤會列出檔名和行號：

```
txt/scene1.md:148: undefined plot "nowhere" in # jump
```

會檢查跳轉和場景目標、各種別名、變數、運算式、打錯的指令和缺少的參數。也會檢查 `languages` 裡每一份語言包：劇本用到的鍵、以及預設語言包裡的介面鍵，缺了就列出。劇本宣告的圖、音樂、音效、語音、影片，以及 spine 的 png、json、atlas，若不在 `res/` 對應的位置，也會列出檔名和行號。不檢查 JavaScript 區塊裡引用的名稱。

---

## 12. 多語言

語言包放在 `txt/i18n/<語言>.json`，內容依鍵裡的點號巢狀存放。預設語言寫在 `txt/config.json` 的 `game.components.vnt.language`，可選語言寫在 `languages`。沒寫 `language` 時，預設是 `en`。進入遊戲時會先用這個預設語言；若設定裡已存過語言，則改用存檔的語言。目前不會依瀏覽器語言自動選擇。語言包要等預載頁面載入 pack 之後，由 [`# load-language`](#load-language) 讀入。

```json
"language": "en",
"languages": ["zh-TW", "en", "ja"]
```

```json
{
    "char": { "c1": "小晴", "c2": "翔太" },
    "scene1": {
        "classroom": {
            "1": "夕陽斜斜地照進教室。"
        }
    }
}
```

劇本裡仍用 `<t>鍵</t>` 引用語言包，鍵維持 `char.c1`、`scene1.classroom.1` 這種寫法。執行時會換成目前語言的文字。目前語言沒有這個鍵時，改用預設語言；兩邊都沒有時，顯示鍵本身。

```markdown
## character
c1 = <t>char.c1</t>

### plot classroom

<t>scene1.classroom.1</t>

c2
<t>scene1.classroom.2</t>
```

- 台詞、選項：`場景.plot.序號`，同一個 plot 裡從 1 開始。
- 角色名：`char.c1`。
- 劇本按鈕：`場景.按鈕名`，例如 `title1.btn1`。
- 介面：`ui.settings.title` 這類鍵。模板畫面的按鈕、設定、存檔、鑑賞與確認文字也使用這些鍵。
- 語音檔名：`## voice` 裡可以寫 `<t>鍵</t>`，語言包的值是音檔檔名。
- 圖片檔名：`## image` 和 `## image-button` 的圖檔可以寫 `<t>鍵</t>`，語言包的值是圖檔檔名。

預設語言的文字寫在對應的語言包裡，例如 `txt/i18n/en.json`。

設定頁可以切換語言。左右箭頭依 `languages` 輪替，畫面上顯示該語言自己的名稱，例如 `en` 顯示 `English`，`zh-TW` 顯示 `繁體中文`，`ja` 顯示 `日本語`。確定後會記住這次選擇；取消會回到開啟設定前的語言。換語言後，歷史記錄裡已經出現過的台詞也會改成新語言。
