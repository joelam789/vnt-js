
## background
bg1 = title_bg.jpeg

## music
bgm1 = First_Period_Bell.mp3

<!--
## button btn1
tpl = vnt-box vnt-text
rect = 200 320 180 60
text = New Start
click = start-new-game
-->

## button btn4
tpl = vnt-my-box vnt-my-text
rect = 865 270 180 60
text = <t>title1.btn4</t>
click = continue-game
requires = auto-save

## button btn1
tpl = vnt-my-box vnt-my-text
rect = 865 180 180 60
text = <t>title1.btn1</t>
click = start-new-game

## button btn2
tpl = vnt-my-box vnt-my-text
rect = 865 360 180 60
text = <t>title1.btn2</t>
click = load-old-ones

## button btn5
tpl = vnt-my-box vnt-my-text
rect = 865 450 180 60
text = <t>title1.btn5</t>
click = open-gallery

## button btn3
tpl = vnt-my-box vnt-my-text
rect = 865 540 180 60
text = <t>title1.btn3</t>
click = open-settings

## spine raptor
png = spine/raptor.png
json = spine/raptor-pro.json
atlas = spine/raptor-pma.atlas
animation = walk
pos = 650 350
scale = 0.5 0.5

### plot show-main-title no-wait no-save

# show-bg bg1
# play-bgm bgm1 fade 1200

<!-- # show-spine raptor roar 530 500 -->

# show-btn btn4 btn1 btn2 btn5 btn3

# jump common-end

### plot continue-game no-save

# continue-game

# jump common-end

### plot load-old-ones

# show-load-games

# jump common-end

### plot open-settings

# show-settings

# jump common-end

### plot open-gallery no-save

# call vnt-gallery fade

# jump common-end

### plot start-new-game

# call scene1

### plot common-end no-save
