## character
c1 = <t>char.c1</t>
c2 = <t>char.c2</t>

## background
bg3 = bg3.jpeg
cg3 = cg3.jpeg cg

## image
boy1 = boy1.png 1.55 1.55 c2
boy2 = boy2.png 1.55 1.55 c2
girl1 = girl1.png 1.42 1.42 c1
girl2 = girl2.png 1.42 1.42 c1

## music
bgm3 = The_Quiet_Breath.mp3

### plot overlook

# show-bg bg3
# play-bgm bgm3 fade 1600
# show-img boy1 340 640 fade 400
# show-img girl2 940 640 fade 400

<t>scene3.overlook.1</t>

<t>scene3.overlook.2</t>

c2
<t>scene3.overlook.3</t>

c1
<t>scene3.overlook.4</t>

<t>scene3.overlook.5</t>

# hide-img all fade 300
# show-bg cg3 fade 700

c1
<t>scene3.overlook.6</t>

c2
<t>scene3.overlook.7</t>

c1
<t>scene3.overlook.8</t>

c1
<t>scene3.overlook.9</t>

<t>scene3.overlook.10</t>

c2
<t>scene3.overlook.11</t>

c1
<t>scene3.overlook.12</t>

c2
<t>scene3.overlook.13</t>

# show-bg bg3 fade 500
# show-img boy2 340 640 fade 400
# show-img girl1 940 640 fade 400

<t>scene3.overlook.14</t>

c1
<t>scene3.overlook.15</t>

c2
<t>scene3.overlook.16</t>

# hide-img all fade 300
# call scene4 fade
