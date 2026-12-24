## character
c1 = 小晴
c2 = 翔太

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

夕陽斜斜地照進教室。同學早就走光了，只剩粉筆灰還在光裡慢慢飄。

c2
「呼……今天的筆記總算抄完了。不知不覺，都已經這個時間了。」

# run-macro show-girl

c1
「翔太！太好了，你還沒走！」

# change-img from boy1 to boy2 fade 280

c2
「小晴？你今天不是有社團活動嗎？怎麼還在這裡？」

c1
「社團剛結束啦。對了，你看這個——」

# hide-img all fade 300
# show-bg cg1 fade 600

小晴快步走到書桌旁，雙手舉起兩張車票，眼睛亮得像窗外的海。

c1
「海濱線的車票！聽說海邊車站的櫻花今天正好滿開，傍晚的夕陽也特別漂亮。」

c2
「咦，這個時間去嗎？可是……」

c1
「拜託嘛。一個人去看，總覺得有點孤單。而且……我有一些話，想在那個地方跟你說。」

# show-bg bg1 fade 500
# show-img boy2 340 640 fade 400
# show-img girl1 940 640 fade 400

看著她微微泛紅的臉頰，翔太把桌上的課本輕輕合上。

c2
「真是拿你沒辦法。走吧，再不快一點，夕陽就要下山了。」

c1
「太好了！那我們現在就出發！」

# hide-img all fade 300
# call scene2 fade
