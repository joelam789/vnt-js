
## background
bg1 = loading_bg.jpg

## image-button btn1
img = start-button.png
pos = 650 350
scale = 0.5 0.5
click = start-game

### plot first-preload

# show-bg bg1

# hide-img btn1

## open-preload
scenes = vnt-weather vnt-info vnt-dialog vnt-save vnt-history vnt-settings vnt-confirm intro1 title1 scene1 scene2
finish = finish-preloading

# jump common-end

### plot finish-preloading

# close-preload

# show-img btn1

# jump common-end

### plot start-game

# call intro1 no-effect

### plot common-end
