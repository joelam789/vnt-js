## character
c1 = <t>char.c1</t>
c2 = <t>char.c2</t>

## background
bg1 = bg1.jpeg
cg1 = cg1.jpeg cg

## image
boy1 = boy1.png 1.55 1.55 c2
boy2 = boy2.png 1.55 1.55 c2
girl1 = girl1.png 1.42 1.42 c1

## music
bgm1 = Chalkboard_Sunsets.mp3

## voice
classroom_v2 = <t>voice.scene1.classroom.v2</t>
classroom_v3 = <t>voice.scene1.classroom.v3</t>
classroom_v4 = <t>voice.scene1.classroom.v4</t>
classroom_v5 = <t>voice.scene1.classroom.v5</t>
classroom_v7 = <t>voice.scene1.classroom.v7</t>
classroom_v8 = <t>voice.scene1.classroom.v8</t>
classroom_v9 = <t>voice.scene1.classroom.v9</t>
classroom_v11 = <t>voice.scene1.classroom.v11</t>
classroom_v12 = <t>voice.scene1.classroom.v12</t>


## macro
show-boy = # show-img boy1 340 640 fade 400
show-girl = # show-img girl1 940 640 fade 500

### plot classroom

# show-bg bg1
# play-bgm bgm1 fade 1200
# run-macro show-boy

<t>scene1.classroom.1</t>

c2
<t>scene1.classroom.2</t>
# play-voice classroom_v2

# run-macro show-girl

c1
<t>scene1.classroom.3</t>
# play-voice classroom_v3

# change-img from boy1 to boy2 fade 280

c2
<t>scene1.classroom.4</t>
# play-voice classroom_v4

c1
<t>scene1.classroom.5</t>
# play-voice classroom_v5

# hide-img all fade 300
# show-bg cg1 fade 600

<t>scene1.classroom.6</t>

c1
<t>scene1.classroom.7</t>
# play-voice classroom_v7

c2
<t>scene1.classroom.8</t>
# play-voice classroom_v8

c1
<t>scene1.classroom.9</t>
# play-voice classroom_v9

# show-bg bg1 fade 500
# show-img boy2 340 640 fade 400
# show-img girl1 940 640 fade 400

<t>scene1.classroom.10</t>

c2
<t>scene1.classroom.11</t>
# play-voice classroom_v11

c1
<t>scene1.classroom.12</t>
# play-voice classroom_v12

# hide-img all fade 300
# call scene2 fade
