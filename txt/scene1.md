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

# run-macro show-girl

c1
<t>scene1.classroom.3</t>

# change-img from boy1 to boy2 fade 280

c2
<t>scene1.classroom.4</t>

c1
<t>scene1.classroom.5</t>

# hide-img all fade 300
# show-bg cg1 fade 600

<t>scene1.classroom.6</t>

c1
<t>scene1.classroom.7</t>

c2
<t>scene1.classroom.8</t>

c1
<t>scene1.classroom.9</t>

# show-bg bg1 fade 500
# show-img boy2 340 640 fade 400
# show-img girl1 940 640 fade 400

<t>scene1.classroom.10</t>

c2
<t>scene1.classroom.11</t>

c1
<t>scene1.classroom.12</t>

# hide-img all fade 300
# call scene2 fade
