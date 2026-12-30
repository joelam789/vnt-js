## character
c1 = <t>char.c1</t>
c2 = <t>char.c2</t>

## background
bg2 = bg2.jpeg
cg2 = cg2.jpeg cg

## image
boy1 = boy1.png 1.55 1.55 c2
girl1 = girl1.png 1.42 1.42 c1

## music
bgm2 = Petals_on_the_Platform.mp3

### plot station

# show-bg bg2
# play-bgm bgm2 fade 1200
# show-img boy1 340 640 fade 400
# show-img girl1 940 640 fade 400

<t>scene2.station.1</t>

c1
<t>scene2.station.2</t>

c2
<t>scene2.station.3</t>

# hide-img all fade 300
# show-bg cg2 fade 600

<t>scene2.station.4</t>

c1
<t>scene2.station.5</t>

c2
<t>scene2.station.6</t>

c1
<t>scene2.station.7</t>

c2
<t>scene2.station.8</t>

# hide-img all fade 300
# call scene3 fade
