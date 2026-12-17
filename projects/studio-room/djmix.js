// The rehearsal and live set share the actual decks, meters and audio clock.
// Jumping into a lesson reconstructs earlier moves but never grants credit.
const djMix=(()=>{
  const groups=[],steps=[]
  let group
  const startA=m=>{m.cross(0);m.decks[0].play()}
  const gainDiff=m=>{
    const [a,b]=m.decks
    return b.track.rmsDb+b.trim-a.track.rmsDb-a.trim
  }
  function set(m,key,value){
    if(key==='cross')return m.cross(value)
    const d=m.decks[+key.slice(-1)],name=key.slice(0,-1)
    if(name==='tempo')return d.changeSpeed(value)
    if(name==='offset')return d.seek(d.beat*value,false)
    const i=['low','mid','high'].indexOf(name)
    if(i>=0)d.eq[i]=value
    else d[name]=value
    d.syncAudio()
  }
  const match=m=>set(m,'trim1',Math.round((m.decks[1].trim-gainDiff(m))*2)/2)
  function pair(m,x=0,matched=true){
    const [a,b]=m.decks,t=m.ctx.currentTime
    if(matched)match(m)
    b.changeSpeed(a.bpm);a.play(t,0);b.play(t,0);m.cross(x)
  }
  const tight=m=>m.decks.every(d=>d.running)&&Math.abs(m.phase())<.04&&Math.abs(m.decks[0].bpm-m.decks[1].bpm)<.11
  const phrase=m=>tight(m)&&Math.abs(DjAudio.wrap(m.decks[1].beats()-m.decks[0].beats()+8,16)-8)<.05
  const main=m=>m.pfl===-1
  const both=m=>tight(m)&&main(m)&&m.decks.every(d=>d.level>40)&&m.x>=12&&m.x<=85
  function chapter(title,setup){
    group={title,index:groups.length,setup,items:[]};groups.push(group)
  }
  function task(key,title,action,tip,check,prepare=()=>{},extra={}){
    const step={key,title,action,tip,check,prepare,group,index:steps.length,number:group.items.length+1,...extra}
    steps.push(step);group.items.push(step)
  }
  function hear(i,n,title,action,tip,fits=main){
    task('play'+i,title,action,tip,(m,e,s)=>s.heard>=n,undefined,{checkListen:n,listenDeck:i,fits})
  }
  function phone(i,off,title,action,tip){
    const out=off?-1:i
    task('phones'+i,title,action,tip,m=>m.pfl===out,m=>m.headphones(out))
  }
  function measure(key,m){
    if(key==='cross')return m.x
    if(key==='trim1')return gainDiff(m)
    const d=m.decks[+key.slice(-1)],name=key.slice(0,-1)
    if(name==='tempo')return d.bpm
    const i=['low','mid','high'].indexOf(name)
    return i>=0?d.eq[i]:d[name]
  }
  function move(key,target,margin,title,action,tip){
    const mode=key.slice(0,-1)
    const [label,min,max,unit]=key==='cross'?['横推',0,100,'']:
      key==='trim1'?['B − A',-12,12,' dB']:
      mode==='tempo'?['B 速度',100.8,151.2,' BPM']:
      mode==='level'?['B 音量',0,100,'']:
      mode==='filter'?['A 滤波',-100,100,'']:
      [key.endsWith('0')?'A '+mode.toUpperCase():'B '+mode.toUpperCase(),-30,9,' dB']
    const gauge={key,label,min,max,unit,target,margin}
    task(key,title,action,tip,m=>Math.abs(measure(key,m)-target)<=margin+1e-6,
      key==='trim1'?match:m=>set(m,key,target),{gauge})
  }
  const cross=(x,title,action,tip)=>move('cross',x,x===0||x===100?3:5,title,action,tip)
  const eq=(key,x,title,action,tip)=>move(key,x,x===0?1:x===-6?2:5,title,action,tip)
  const bassOff=(m,i)=>set(m,'low'+i,-24)
  const midOff=m=>set(m,'mid0',-6)
  const marked=(d,n)=>Math.abs(d.cue/d.beat-n)<.02
  const beat=(d,n)=>Math.abs(d.beats()-n)<.02

  chapter('听段选点',()=>{})
  cross(0,'留出主舞台','把横推子拉到 A 端，先隔离 B。','A 是正在播放的歌，B 是要接进来的歌。先把耳机音量调低。')
  task('play0','听 A 的开头','按绿色播放键，听 A 盘第一拍。','先听底鼓和贝斯，再听右侧的短促踩镲。',m=>m.decks[0].running,startA)
  hear(0,4,'数满一小节','跟拍灯数 1、2、3、4，让 A 播放四拍。','练习曲为 4/4 拍。数到下一个 1 时，就进入了新小节。',m=>main(m)&&m.x<=3)
  task('play0','停下来找乐句','再按一次 A 的播放键，暂停在原处。','本练习把八小节分成两句，每句四小节。图上的分隔线标出换句位置。',m=>!m.decks[0].playing,m=>m.decks[0].stop())
  task('wave0','找到第二句','点 A 波形上方的数字 5，停在 5.1。','5.1 表示第 5 小节的第 1 拍。听听新声部在哪一拍冒出来。',m=>beat(m.decks[0],16)&&!m.decks[0].playing,m=>set(m,'offset0',16))
  task('mark0','标出换句点','按 A 的 SET，保存第 5 小节开头。','这个标记供你反复试听。换歌前找一个容易听清的重拍。',m=>marked(m.decks[0],16),m=>{m.decks[0].cue=16*m.decks[0].beat})
  task('hot0','从标记起播','点 A 的 HOT，从刚找到的换句点播放。','HOT 直接播放。CUE 则回到相同位置并停下。',m=>m.decks[0].running&&marked(m.decks[0],16),m=>m.decks[0].seek(m.decks[0].cue,true))
  hear(0,4,'听旋律进来','听四拍，分辨底鼓上方的旋律和敲击。','把这个位置当作下一首歌进入的参照。不同歌曲的乐句长度可能不同。')
  task('cue0','返回验证','按 A 的 CUE，检查是否回到了 5.1。','标记只在这一段练习里生效。下一章会自动摆好主歌和候场曲。',m=>!m.decks[0].playing&&beat(m.decks[0],16))

  chapter('预听备歌',m=>{startA(m);set(m,'offset1',16)})
  phone(1,false,'切到 B 耳机','点橙色 B 的耳机键。暂时安静是正常的。','B 已经停在第 5 小节。预听只改变你现在听到的输出，不会挪动横推子。')
  task('play1','听 B 的后半句','播放 B，听旋律和较密的踩镲。','主混音仍在播放 A。此时只有耳机里能听到 B。',m=>m.pfl===1&&m.decks[1].running,m=>m.decks[1].play())
  hear(1,4,'找出拥挤的地方','听满四拍，留意 B 的高音旋律。','如果两条旋律同时进来，听感可能会挤。试试从伴奏简单的开头接入。',m=>m.pfl===1)
  task('play1','暂停候场曲','再按 B 的播放键，让它停下。','保留 A 的播放状态，只调整 B。',m=>!m.decks[1].playing,m=>m.decks[1].stop())
  task('wave1','选更干净的开头','点 B 波形最左端的 1，回到第 1 拍。','B 的开头没有主旋律。先用它的鼓和节奏铺底。',m=>beat(m.decks[1],0)&&!m.decks[1].playing,m=>set(m,'offset1',0))
  task('mark1','设定 B 的入口','点 B 的 SET，把 1.1 存为起播点。','进歌时会从这个标记开始。',m=>marked(m.decks[1],0)&&beat(m.decks[1],0),m=>{m.decks[1].cue=0})
  task('hot1','检查起音','按 B 的 HOT，确认第一下就是底鼓。','听到短促的鼓头，再听后面的踩镲。',m=>m.decks[1].running&&marked(m.decks[1],0),m=>m.decks[1].play())
  task('cue1','让 B 待命','按 B 的 CUE，回到 1.1 并暂停。','先备好入口，稍后再跟 A 的换句点接轨。',m=>!m.decks[1].playing&&beat(m.decks[1],0),m=>m.decks[1].seek(0,false))
  phone(1,true,'回到 A 的现场','再点 B 耳机，切回主混音。','耳机键熄灭时，听到的是横推子和通道推子合成的声音。')

  chapter('平衡电平',m=>{pair(m,0,false);set(m,'trim1',-8);set(m,'level1',54)})
  phone(0,false,'先取 A 作参考','点 A 的耳机键，记住底鼓的响度。','这次把 B 的输入增益预先调低了。预听在通道推子之前取声。')
  hear(0,4,'记住 A 的力度','听 A 四拍，保持耳机音量不变。','接下来只换监听对象，别动设备的总音量。',m=>m.pfl===0)
  phone(1,false,'换到 B 对比','点 B 耳机，听鼓声是否变轻。','同一个输出轮流监听，能避免两个声音相互掩盖。')
  hear(1,4,'听清差距','听满四拍，留意底鼓的重量和整体强弱。','B − A 以整曲双声道的平均能量估算。负值表示 B 的输入较轻。',m=>m.pfl===1)
  move('trim1',0,1,'校准输入增益','向右拖 B 的 TRIM，让 B − A 接近 0 dB，误差不超过 1 dB。','TRIM 同时改变预听和主混音。平均电平只是参考，接着要用耳朵判断。')
  phone(0,false,'切回 A 验证','点 A 耳机，检查响度跳变是否变小。','两首歌的音色不同，平均电平相近也可能听起来不一样。')
  phone(1,false,'再听一次 B','点 B 耳机，对比高频和低频的分量。','如果某一段特别响，接歌时可以让它稍微轻一点。')
  phone(1,true,'退出预听','再点 B 耳机，回到主混音。','横推子还在 A 端。接下来推高 B 通道也不会突然放出第二首歌。')
  move('level1',84,4,'备好 B 的通道','把 B 竖推子从 54 拉到 84 附近。','竖推子决定这条通道送入主混音的量。TRIM 保持刚才匹配好的位置。')

  chapter('乐句对拍',m=>{match(m);startA(m)})
  move('tempo1',120,.1,'先对速度','把 B 从 126 调到 120 BPM。用加减键微调。','速度相同是第一步，还要让两首的重拍和乐句起点相遇。')
  task('launch1','下一句再进入','点 B 的 IN，等 A 到下一句的第 1 拍。','本章 IN 会等到 A 的第 1 或第 5 小节，再从 B 的标记处进入。', (m,e,s)=>s.armed&&phrase(m),m=>pair(m),{period:16})
  cross(20,'给 B 一点空间','把横推子从 A 移到 20 附近，听双盘底鼓。','这次短暂叠放两套鼓，方便听清拍子是否贴合。')
  hear(0,4,'确认同一重拍','听四拍。观察两行小节条和居中的对拍指针。','小节编号可以相差四。检查两首是否同时来到每一句的第一拍。',m=>both(m)&&phrase(m))
  task('ahead1','制造一次错拍','点 B 最右边的微移键，故意让 B 提前 1/8 拍。','仔细听，一记底鼓会变成挨得很近的两下。',m=>m.phase()>.08&&m.phase()<.18,m=>{const b=m.decks[1];b.seek(b.position()+b.beat/8)})
  task('behind1','把双响拉回来','点 B 的左移键，让指针回到中央。','微移只改位置。若按多了，可用右移键往回修正，再试一次。',m=>tight(m),m=>m.decks[1].sync(m.decks[0]))
  hear(0,8,'听两小节是否漂移','让两盘重合八拍。偏离时可以用 B 的 SYNC。','如果每过几拍就越偏越远，先检查速度。如果一直差一点，用微移修正。',both)
  cross(0,'暂时藏回 B','横推子回到 A，B 继续走拍。','下一步会先清掉 B 的低音，让两首歌更容易叠放。')

  chapter('渐入叠歌',m=>pair(m))
  eq('low1',-24,'留出低频','向下拖 B 的 LOW 到 −24 dB 附近。','先保留 A 的底鼓与贝斯。B 的低频压下后，接入时不容易突然变重。')
  eq('mid1',-6,'收一点中频','把 B 的 MID 降到 −6 dB 附近。','中频里有键盘与旋律。先让 A 的主旋律留在前面。')
  cross(25,'铺一层踩镲','把横推子慢慢移到 25，停在目标区。','先听右边加进来的碎拍。横推子刻度代表位置，不是响度百分比。')
  hear(0,4,'听高频叠加','听四拍。跟住 A 的底鼓，找出 B 新增的踩镲。','如果高频太刺耳，可以在自由打碟时略收 B 的 HIGH。',m=>both(m)&&m.decks[1].eq[0]<=-18&&Math.abs(m.x-25)<=5)
  cross(50,'让两首平分空间','用一小节把横推子推到 50 附近。','按 1、2、3、4 平稳推进，听 B 怎样逐渐变清晰。')
  eq('mid0',-6,'腾出旋律位置','把 A 的 MID 降到 −6 dB 附近。','两条旋律都很满时，先把上一首的中频往后放。')
  eq('mid1',0,'把主旋律交给 B','双击 B 的 MID 归零，或往上拖到 0 dB。','B 的旋律接管了中频，但支撑节奏的低音仍然来自 A。')
  hear(0,4,'分辨两层声音','听满四拍，分别追踪 B 的旋律与 A 的低音。','此时先别把横推子推到底。要换的是低频的重心。',m=>both(m)&&Math.abs(m.x-50)<=5&&m.decks[1].eq[0]<=-18)

  chapter('低音交接',m=>{pair(m,50);midOff(m);bassOff(m,1)})
  eq('low1',0,'先听一次低音重叠','双击 B 的 LOW 回到 0 dB，让两条贝斯同时出现。','这是一次对比实验。先调小耳机音量，听低音有没有变得拥挤。')
  hear(0,2,'辨认低频冲突','听两拍，留意底鼓的边缘是否变模糊。','两段低音相加可能变响，也可能相互抵消。',m=>both(m)&&m.decks.every(d=>Math.abs(d.eq[0])<=1))
  eq('low1',-24,'恢复单一低音','把 B 的 LOW 拉回 −24 dB。','重新只留 A 的低音作参照。')
  hear(0,4,'数到换低音的位置','听一小节，在心里数 1、2、3、4。','先慢练动作。最后的连续合练会给出换低音的拍点。',m=>both(m)&&m.decks[1].eq[0]<=-18)
  eq('low0',-24,'收掉 A 的低音','把 A 的 LOW 往下拖到 −24 dB。','两盘的低音都被压低了，听低频变空的瞬间。下一步马上补上 B。')
  eq('low1',0,'接住下一记底鼓','双击 B 的 LOW 回到 0 dB，让 B 负责低频。','正式演出时把两个动作靠近，减少低音中断的时间。')
  hear(1,4,'确认新低音站稳','听四拍，跟着 B 的贝斯重新数拍。','比较刚才双低音、低音变空和现在的声音。清晰度比单纯响度更重要。',m=>both(m)&&m.decks[0].eq[0]<=-18&&Math.abs(m.decks[1].eq[0])<=1)

  chapter('退歌复位',m=>{pair(m,50);midOff(m);bassOff(m,0)})
  move('filter0',40,10,'淡化上一首','向上拖 A 的 FILTER 到 +40 附近。','高通滤波会削弱剩余的低频，让上一首的声音变轻。')
  cross(75,'退掉一半余音','把横推子从中央移到 75 附近。','听 A 的高频慢慢远去，B 的低音还要保持稳定。')
  hear(1,4,'听稳新歌','先停在这里听四拍，确认 B 还在走。','留意下一拍的底鼓。如果 B 没在播放，先恢复它再退出 A。',m=>both(m)&&Math.abs(m.x-75)<=5)
  cross(100,'全部交给 B','把横推子拉到最右边 B。','先把 A 的声音从主混音中完全移走，再停唱片。')
  task('cue0','安全停 A','按 A 的 CUE。听 B 的节奏有没有断。','A 已经离开主混音，现在可以安全地复位和换歌。',m=>m.x>=97&&!m.decks[0].playing&&m.decks[1].running,m=>m.decks[0].seek(0,false))
  move('filter0',0,3,'归中滤波','双击 A 的 FILTER 复位到 0。','没有复位的滤波器会让下一首听起来像缺了一层声音。')
  eq('low0',0,'归中低频','把 A 的 LOW 恢复到 0 dB。','先复位再装下一首，避免新歌没有底鼓。')
  eq('mid0',0,'归中中频','把 A 的 MID 恢复到 0 dB。','高频保持原位。每次换歌前都扫一眼增益、均衡、滤波和循环。')
  hear(1,4,'完成一次交接','听满四拍。确认只有 B 在响，A 已经停下。','下一章会把核心动作连成八小节。先看示范，再录自己的版本。',m=>main(m)&&m.x>=97&&!m.decks[0].playing)

  const bars=[
    ['A 独奏','cross',0,'先听 A，横推子留在最左边。'],
    ['轻推 B','cross',25,'横推子从 A 慢慢推到 25。'],
    ['推到中央','cross',50,'继续推到 50，停在中央。'],
    ['收 A 低音','low0',-24,'下拉 A 的 LOW 到 −24 dB。'],
    ['放 B 低音','low1',0,'双击 B 的 LOW，恢复到 0 dB。'],
    ['渐退 A','cross',75,'横推子从中央移到 75。'],
    ['交给 B','cross',100,'把横推子推到最右边。'],
    ['停 A','cue0',0,'按 A 的 CUE，留下 B 独奏。']
  ].map(([title,key,target,action],index)=>({title,key,target,action,index}))
  // Link each performed move back to its individual drill and starting state.
  const lessons=[0,4,4,5,5,6,6,6]
  for(const bar of bars){
    bar.drill=groups[lessons[bar.index]].items.findLast(step=>
      step.key===bar.key&&(!step.gauge||step.gauge.target===bar.target))
  }
  chapter('八小节合练',m=>{match(m);m.cross(0);m.decks[1].changeSpeed(120);bassOff(m,1)})
  task('mixStart','连续混八小节','先看示范，再跟着四声预备拍开始。每小节做一个动作。','每小节两秒，双盘会一起启动。结束时自动保留主混音，可按小节回听。',()=>false,undefined,{live:true})
  // Each checkpoint evaluates the audible state of the mix as well as the gesture.
  function assess(m,n,acted){
    const [a,b]=m.decks,x=[0,25,50,50,50,75,100,100][n],bar=bars[n]
    if(!main(m))return '退出耳机预听'
    if(!b.running||b.level<45||Math.abs(b.bpm-120)>.11)return '保持 B 在 120 BPM 播放'
    if(n<7&&(!tight(m)||a.level<45))return '保持双盘同步播放'
    if(n===7&&a.playing)return '最后按 A 的 CUE'
    if(n===3&&a.eq[0]>-18)return 'A 低音为 '+a.eq[0]+' dB，降到 −24'
    if(n===4&&Math.abs(b.eq[0])>2)return 'B 低音为 '+b.eq[0]+' dB，回到 0'
    if(Math.abs(m.x-x)>(x===0||x===100?3:7))return '横推到 '+x+'，实际 '+m.x
    if(n<3&&Math.abs(a.eq[0])>2)return '先留住 A 的低音'
    if(n>=3&&a.eq[0]>-18)return 'A 低音还剩 '+a.eq[0]+' dB，降到 −24'
    if(n<4&&b.eq[0]>-18)return '先收 B 的低音'
    if(n>=4&&Math.abs(b.eq[0])>2)return 'B 低音为 '+b.eq[0]+' dB，回到 0'
    if(n>0&&!acted)return '在本小节操作 · '+bar.title
    return ''
  }
  return {groups,steps,measure,bars,assess,set}
})()
