
## background
bg1 = loading_bg.jpg

## image-button btn1
img = <t>image.preload1.start</t>
pos = 650 350
scale = 0.5 0.5
click = start-game

### plot first-preload

# show-bg bg1

## open-preload
scenes = vnt-weather vnt-info vnt-dialog vnt-save vnt-history vnt-settings vnt-confirm vnt-gallery intro1 title1

# load-language

# close-preload

# show-img btn1

# jump common-end

### plot start-game

# call intro1 no-effect

### plot common-end
