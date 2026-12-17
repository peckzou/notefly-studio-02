// Exercises check the same controls and transport clock used in a free performance.
// When entering mid-chapter, prepare the earlier moves without granting credit.
const djCourse=(()=>{
  const groups=[],steps=[]
  let group
  function chapter(title,icon,setup=()=>{}){
    group={title,icon,setup,index:groups.length,items:[]};groups.push(group)
  }
  function task(key,title,action,tip,check=()=>true,prepare=()=>{}){
    const item={key,title,action,tip,check,prepare,group,index:steps.length,number:group.items.length+1}
    steps.push(item);group.items.push(item)
  }
  const runA=m=>{m.cross(0);m.decks[0].play()}
  const pair=m=>{
    const [a,b]=m.decks
    const t=m.ctx.currentTime
    a.play(t,0);b.changeSpeed(a.bpm);b.play(t,0);m.cross(50)
  }
  const cross=(v)=>m=>m.cross(v)
  const bass=(i,v)=>m=>{m.decks[i].eq[0]=v;m.decks[i].syncAudio()}
  const wait=(key,title,action,tip,n,i=0)=>{task(key,title,action,tip,(m,event,stats)=>m.decks[i].running&&stats.heard>=n);steps.at(-1).checkListen=n}
  chapter('认识双盘','disc-3')
  task('cross','先只听 A 盘','把中央最下方的横推子拖到最左边的 A。','横推子决定两首歌各占多少。最左只送出 A，最右只送出 B。',m=>m.x<=3,cross(0))
  task('play0','放第一张唱片','按 A 盘下方的绿色播放键。','A 和 B 是两台独立播放器。先把耳机音量调低一些。',m=>m.decks[0].running,runA)
  wait('play0','数出一小节','看 A 盘四个拍灯，跟着底鼓数 1、2、3、4。','这两首练习曲都是 4/4 拍，四拍合成一小节。',4)
  task('level0','试着拉低音量','把中间 A 通道的竖推子降到 40 到 60。','竖推子只控制自己的通道。速度不会跟着音量变化。',m=>Math.abs(m.decks[0].level-50)<=10,m=>{m.decks[0].level=50;m.decks[0].syncAudio()})
  task('level0','回到正常响度','把 A 竖推子推回 80 到 90，观察电平。','绿色电平在跳，说明通道里有声音。避免长期顶到红色。',m=>Math.abs(m.decks[0].level-85)<=5)
  task('cue0','回到起点','按 A 的 CUE，确认唱片停在起点。','本台的 CUE 会停下并回到标记。还没设标记时，它指向开头。',m=>!m.decks[0].playing)

  chapter('听拍测速','metronome',runA)
  task('tap','跟着底鼓打拍子','听 A 盘的“咚”，按同样的间隔连续点 TAP 至少 5 下。','每一拍点一下。估计速度接近 120 BPM 就对了，停两秒可重试。',(m,e,s)=>s.tapCount>=5&&Math.abs(s.tapBpm-120)<=12)
  task('phones1','只监听 B 盘','点 B 通道的耳机键，先体验一下安静。','当前用同一个输出切换耳机预听与主混音。B 尚未播放，主混音里的 A 仍在走。',m=>m.pfl===1,m=>m.headphones(1))
  task('play1','听第二首的速度','按 B 的播放键，留意它的底鼓。','B 的原速是 126 BPM，连续听几拍，比 A 略快。',m=>m.decks[1].running,m=>m.decks[1].play())
  wait('play1','用耳朵记住 B','跟着 B 盘数八拍，留意两个小节的开头。','先熟悉准备接入的曲子，观众听到的主混音仍是 A。',8,1)
  task('phones1','切回主混音','再点一次 B 的耳机，听速度如何变慢。','预听不会改变录音。离开耳机模式后，听到的是横推子分配的结果。',m=>m.pfl===-1,m=>m.headphones(-1))
  task('cue1','把新曲备好','按 B 的 CUE，让它停在开头。','先准备好第一拍，稍后就能准确进入。',m=>!m.decks[1].playing)

  chapter('找点打点','clock-3',m=>m.cross(100))
  task('wave1','找到第二小节','点 B 波形上标着 2 的粗线，定位到第 2 小节。','波形的粗线是每小节的第一拍，点波形会吸附到整拍。',m=>Math.round(m.decks[1].beats())===4,m=>m.decks[1].seek(m.decks[1].beat*4))
  task('mark1','存一个返回点','点 B 的 SET，把这个位置存为 CUE 点。','标记能让你在反复尝试时回到同一处。',m=>Math.abs(m.decks[1].cue/m.decks[1].beat-4)<.05,m=>{m.decks[1].cue=4*m.decks[1].beat})
  task('play1','检查标记的起音','播放 B，听开头有没有踩在底鼓上。','如果先听到半个音，可以用微调键或唱盘重新定位。',m=>m.decks[1].running,m=>m.decks[1].play())
  task('cue1','验证返回点','点 B 的 CUE，观察光标是否回到 2.1。','2.1 表示第 2 小节第 1 拍。',m=>!m.decks[1].playing&&Math.abs(m.decks[1].beats()-4)<.05,m=>m.decks[1].seek(m.decks[1].cue,false))
  task('hot1','一键重新起拍','点 B 的 HOT，从标记处立即播放。','HOT 会跳回你存好的位置并继续播放。',m=>m.decks[1].running)
  task('home1','回到整首开头','按 B 的归零键，停在第 1 小节。','归零保留打点，之后仍可用 HOT 触发它。',m=>!m.decks[1].playing&&m.decks[1].position()<.02)

  chapter('手动搓碟','audio-lines',m=>{m.cross(0);m.decks[0].seek(m.decks[0].beat*.12)})
  task('disc0','向前推碟','按住 A 的黑胶边缘，顺时针推过一点。','手指带着音频往前走。慢推会降调，快推会升调。',(m,e)=>e.delta>.001)
  task('disc0','把声音拉回来','在 A 盘上逆时针拖动，听声音倒放。','轻轻往回拉，试着找到刚才那一下鼓。',(m,e)=>e.delta<-.001)
  task('cue0','对准鼓头','按 A 的 CUE，回到第一记底鼓。','搓碟先找一个短而清晰的起音，这样更容易听出方向。')
  task('disc0','做一次来回搓碟','在 A 盘上先顺时针推，再逆时针拉。','这是基础的 Baby Scratch。推拉幅度尽量接近，让鼓头能重复出现。',(m,e,s)=>s.forward&&e.delta<-.001)
  task('play0','回到正常播放','按 A 的播放键，听唱片恢复速度。','播放中也能按住唱盘。松手后，音乐会从手停的位置接着走。',m=>m.decks[0].running,runA)
  task('disc0','边放边搓','按住转动的 A 盘，前后搓动，松手让它继续播。','试着在拍子的开头松手。搓碟改变了位置，下一节会学如何把两首重新对齐。',(m,e,s)=>e.release&&m.decks[0].running&&s.forward&&s.backward)

  chapter('对速对拍','repeat',m=>{runA(m);m.decks[1].play();m.cross(50)})
  task('tempo1','先把速度调一样','拖 B 盘的速度条，让 126.0 降到 120.0 BPM，可用两侧的加减键。','速度相同后，两首歌的节拍才不会越走越远。这里调速也会改变音高。',m=>Math.abs(m.decks[1].bpm-120)<.11,m=>m.decks[1].changeSpeed(120))
  task('sync1','让两首的重拍重合','按 B 的 SYNC，使 B 跟上 A 的小节位置。','看中央对拍指针。指针居中时，两盘的第一拍对齐。',m=>Math.abs(m.phase())<.04,m=>m.decks[1].sync(m.decks[0]))
  task('ahead1','故意推快一点','点 B 的右移键，让它提前八分之一拍。','听底鼓有没有从一下变成挨得很近的两下。这就是重拍错开。',m=>m.phase()>.08,m=>m.decks[1].seek(m.decks[1].position()+m.decks[1].beat/8))
  task('behind1','手动拉回节拍','点 B 的左移键，让对拍指针回中。','微移只校正位置，速度值保持不变。',m=>Math.abs(m.phase())<.04,m=>m.decks[1].sync(m.decks[0]))
  wait('sync1','保持对齐','让两首同时播放八拍，听底鼓是否一直合在一起。','稳定对齐后再开始过渡。偏开时可用 B 的 SYNC 重新对齐。',8)
  task('cross','把 B 留在后台','把横推子拉回最左边，只保留 A。','B 还在播放，随时可以重新推入。',m=>m.x<=3)

  chapter('循环乐句','waves',m=>{m.cross(100);m.decks[1].play()})
  for(const [size,title] of [[4,'锁住一个小节'],[2,'缩短成两拍'],[1,'缩到一拍'],[8,'扩展到八拍']]){
    task('loop1x'+size,title,'点 B 盘的 '+size+' 拍循环键。',({4:'循环会从当前拍的开头开始，回到起点时听听是否顺畅。',2:'两拍相当于半个小节，重复感更强。',1:'只重复一拍能制造紧张感，别停留太久。',8:'两小节能保留更完整的乐句，适合等候下一首进入。'})[size],m=>m.decks[1].loop?.beats===size,m=>m.decks[1].setLoop(size))
    if(size===4)wait('loop1x4','听一次循环接缝','让 B 播放超过四拍，观察波形上的循环框。','接缝顺畅时，听起来会像同一个节奏一直在持续。',5,1)
  }
  task('loop1x8','放开循环','再点亮着的 8 拍键，让歌曲继续往前。','退出循环后，音乐从当前位置继续播放。',m=>!m.decks[1].loop)

  chapter('均衡转场','sliders-horizontal',m=>{pair(m);m.cross(0)})
  task('filter0','扫掉一些低频','向上拖 A 的 FILTER 旋钮，调到右侧 35 以上。','向右是高通，低音会变薄。向左是低通，高音会变暗。',m=>m.decks[0].filter>=35,m=>{m.decks[0].filter=55;m.decks[0].syncAudio()})
  task('filter0','恢复清晰度','把 FILTER 拖回正中，或双击旋钮复位。','归中后听听底鼓恢复了多少。',m=>Math.abs(m.decks[0].filter)<5,m=>{m.decks[0].filter=0;m.decks[0].syncAudio()})
  task('low1','先收 B 的低音','把 B 的 LOW 往下拖到 −18 dB 或更低。','两首重低音同时很响时容易打架。先留出空间再推入 B。',m=>m.decks[1].eq[0]<=-18,bass(1,-24))
  task('cross','把 B 的上半部推入','缓慢把横推子推到正中附近。','现在能听到 B 的高音，但低音主要来自 A。',m=>Math.abs(m.x-50)<=6,cross(50))
  task('low0','让出低频位置','把 A 的 LOW 降到 −18 dB 以下。','趁着下一拍交接低音，让两条贝斯少重叠。',m=>m.decks[0].eq[0]<=-18,bass(0,-24))
  task('low1','换上 B 的低音','双击 B 的 LOW 复位，或拖到 0 dB。','低音中心已经换到 B。留意律动重心发生的变化。',m=>Math.abs(m.decks[1].eq[0])<=1,bass(1,0))
  task('cross','完全交给 B','把横推子平稳推到最右侧。','此时 A 已经听不见，可以安全停下。',m=>m.x>=97,cross(100))
  task('cue0','收掉上一首','按 A 的 CUE，让上一首停下来。','一轮完整的低音交换完成。用耳朵判断效果，推子的数值只适用于这次练习。',m=>!m.decks[0].playing)

  chapter('实战录音','circle',m=>m.cross(0))
  task('record','开始录一段现场','按顶部红色录音键，开始收录主混音。','只录双盘混音，不需要麦克风。最长 3 分钟。',m=>!!m.take)
  task('play0','让 A 开场','按 A 的播放键，从第一拍开始。','先稳住自己的节奏，再准备下一首。',m=>m.decks[0].running)
  task('low1','预先收低音','把 B 的 LOW 降到 −18 dB 以下。','这次把所有动作连起来，录音会一直继续。',m=>m.decks[1].eq[0]<=-18)
  task('launch1','在下个小节接入 B','按 B 的 IN，等它在 A 的下一小节第 1 拍启动。','IN 会匹配速度，并在下个小节从标记处起播。留意两盘的拍灯。',m=>m.decks[1].running&&m.decks[0].running&&Math.abs(m.phase())<.08)
  task('cross','打开混合','用四拍的时间把横推子移到中央。','用均匀的速度过渡，别让两首歌突然挤在一起。',m=>Math.abs(m.x-50)<=8)
  task('low0','收走 A 的低音','降低 A 的 LOW 到 −18 dB 以下。','留意主混音的低频变化。',m=>m.decks[0].eq[0]<=-18)
  task('low1','恢复 B 的低音','把 B 的 LOW 调回 0 dB。','听新底鼓接住上一首的节奏。',m=>Math.abs(m.decks[1].eq[0])<=1)
  task('cross','交接完成','把横推子推到 B 端，留两拍收尾。','等尾巴稳定后，再停录音。',m=>m.x>=97)
  task('record','结束录制','再按顶部录音键，保留这一段混音。','停止后会自动暂停双盘，方便回放。',(m,e,s)=>s.hasTake&&!m.take)
  task('replay','检查你的转场','点回放键，留意接入时有没有双重底鼓或突然变小。','如果不满意，重新练习这一章。满意后下载本次录音。')
  task('download','保存 DJ Set','点下载键，保存立体声 WAV。','完成后可切换自由打碟，导入自己的歌，或把 Studio 02 工程装进唱盘。')
  return {groups,steps}
})()
