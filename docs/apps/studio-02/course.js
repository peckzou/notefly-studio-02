// Each exercise changes a single musical decision. Earlier unanswered decisions use
// the demonstration part when jumping ahead. They are never counted as completed.
const firstSong=(()=>{
  const chapters=[],steps=[]
  let chapter
  function section(name,icon,color){
    chapter={name,icon,color,items:[],index:chapters.length}
    chapters.push(chapter)
  }
  function task(id,type,title,action,why,options={}){
    const step={id,type,title,action,why,chapter,index:steps.length,number:chapter.items.length+1,...options}
    steps.push(step);chapter.items.push(step)
  }
  const listen=(id,title,action,why,options)=>task(id,'listen',title,action,why,options)
  const hit=(id,track,cell,title,action,why,velocity=96)=>task(id,'hit',title,action,why,{track,cell,velocity})
  const note=(id,track,pitch,cell,title,action,why)=>task(id,'note',title,action,why,{pitch,track,cell})
  const adjust=(id,title,action,why,track,prop,start,min,max,example)=>task(id,'mix',title,action,why,{track,prop,start,min,max,example})

  section('找声音','headphones','#f2c088')
  listen('reference','先听两小节成品','点唱片，跟着低沉的鼓声点头。找一找夹在鼓声之间的敲击声。','这是一份参考。先听想做出的效果，再决定需要哪些声音。',{reference:true})
  task('tempo','tempo','选一个想跟着动的速度','点一个速度听四拍。跟着轻拍桌面，留下最舒服的那组。','BPM 是每分钟的拍数。数字越大，四拍走得越快。')
  task('source','source','采一段有间隔的声音','第一次可以点开盘机用练习素材。也可以录下三次敲桌声，或导入自己的音频。','采样就是把一小段声音保存下来，当作能反复演奏的乐器。')
  task('raw','raw','从头听一遍原声','点播放，听哪里有空白，哪里有清晰的敲击。','波形越高，通常声音越响。短促的尖峰常常是敲击的起点。')
  task('pick','pick','只挑其中一下','点波形里最喜欢的一次敲击，听它有没有杂音。','同一件物品每次敲出来都不同。先选音色，再修边缘。')

  section('剪采样','scissors','#85e6c1')
  task('in','wave','让声音立刻响起','把左边的金色手柄拖到绿色区域，停在敲击开始之前。','开头的空白会让节奏拖后。留一点点余量，别切掉敲击的第一下。')
  task('out','wave','把下一下留在外面','把右边的手柄向左拖，给声音留一段自然消失的尾巴。','尾巴太短会突然中断，太长会带进下一次敲击。')
  task('compare','compare','听听剪掉了什么','分别点原声和选段。检查选段是否只留了一下，起音是否完整。','如果听到开头缺一截，退回去把左手柄往前挪一点。')
  task('fade','fade','让尾巴平滑收住','试听两种淡出，选一个听起来更自然的结尾。','淡出是在末尾逐渐减小音量，能减少硬切产生的咔哒声。')
  task('cut','cut','剪下这段声音','点剪刀，把选段放进 Perc 打击垫。','剪下来的声音会成为这首作品的打击乐音色。原始素材仍在练习里。')
  task('pad','pad','把采样当乐器弹','用手指点打击垫两次，一慢一快都可以。','每点一次，声音都从头开始。接下来要决定它在每一拍的什么位置响。')

  section('铺节奏','drum','#f69f85')
  listen('count','数出一小节','按播放，跟节拍器数 1、2、3、4。第一拍的提示音更高。','这首曲子用 4/4 拍，每小节四拍，数到四再回到一。',{clicks:true})
  task('divide','divide','把每拍分成四格','点亮分格键，看四拍展开成十六格。','每格是一个十六分音符。第 1、5、9、13 格分别是四拍的开头。')
  hit('back2',3,4,'让采样落在第 2 拍','点 Perc 行的第 5 格。','第一拍留空，第二拍才回答。先用这一下建立律动。')
  hit('back4',3,12,'在第 4 拍回应','点同一行的第 13 格。','第二拍和第四拍的重音叫反拍重音，常见于流行和摇滚音乐。')
  hit('kick1',0,0,'给第 1 拍放一记底鼓','点 Kick 行的第 1 格。','底鼓是低沉的“咚”。听它和较亮的敲击如何轮流出现。',108)
  hit('kick3',0,8,'让底鼓稳住第 3 拍','点 Kick 行的第 9 格。','现在四拍是“咚、嗒、咚、嗒”。')
  listen('pulse','听底鼓和采样交替','按播放，先跟底鼓点头，再跟采样拍手。','能一边听一条轨、一边感受另一条轨，是编曲的基础。')
  for(const [j,cell] of [2,6,10,14].entries()){
    hit('hat'+j,2,cell,['在两拍之间加踩镲','补第二个半拍','让第三拍也动起来','收好最后一个半拍'][j],
      '点 Hi-Hat 行的第 '+(cell+1)+' 格。'+(j%2?'这一下会轻一点。':''),
      ['踩镲是细短的“呲”。把它放在两拍中间，可以把节奏往前带。','两次敲击一强一弱，听起来会更像人手演奏。','重复前半小节的节奏，听众就能预测下一拍。','最后一下把第四拍和下一小节的第一拍连起来。'][j],j%2?54:78)
  }
  listen('groove','让节奏循环两次','按播放，跟着数“一、和、二、和”。踩镲应落在“和”上。','检查两次循环的接缝。能顺着数下去，就有了稳定的伴奏。',{twice:true})

  section('写低音','guitar','#75dacf')
  task('lower','ear','听辨低音','分别听两个音，选出音高较低的那个。','音高和响度是两件事。试着哼出来，感受哪一个音更低。')
  note('bassC',4,36,0,'让低音和底鼓一起进来','点 C2，把这个低音放在第 1 拍。','这里的 C 是主音，给这段音乐一个稳定的落脚点。')
  note('bassG',4,43,8,'第二记底鼓换一个音','点 G2，听低音从 C 向上走。','C 到 G 相隔纯五度，两个音能搭在一起，也能带来一点变化。')
  task('length','length','给低音留呼吸','拖动低音块的右边缘，把长度缩到 2 至 4 格。','低音停下来，下一拍才有空间。拉长和缩短都可以试听。')
  listen('lowListen','听低音和鼓有没有贴在一起','点播放。注意每次低音出现时，底鼓是否也响了。','听不清第二个音时，可以回上一步把第一个音缩短。')

  section('弹和声','piano','#93c6ff')
  note('keyC',5,60,0,'从中央 C 开始','点 C4。这个音和低音 C2 同名，高两个八度。','八度提高后音名不变。把和声放高一点，给低频留空间。')
  note('keyE',5,64,0,'叠上第三音','点 E4，听 C 和 E 同时响。','C 到 E 是大三度，能带来明亮的色彩。')
  note('keyG',5,67,0,'补全 C 大三和弦','点 G4，让 C、E、G 一起响。','三个音同时响，组成一个和弦。它像一层背景，托住接下来的旋律。')
  listen('chord','听和弦怎样托住节奏','播放这一小节，听前半段有和弦、后半段空出来的差别。','空出来的地方可以留给旋律回答。')
  note('leadE',6,76,6,'写旋律的第一个音','点 E5，在第 2 拍的后半拍进入。','旋律晚一点出现，能让听众先听清节奏与和声。')
  note('leadG',6,79,10,'让旋律往上走','点 G5，让第二个音比第一个更高。','只有两个音也可以构成一个容易记住的小动机。')
  task('answer','note','自己决定最后一个音','选 C5、E5 或 G5，给这句话一个自己的结尾。','回到 C 更安定，停在 E 或 G 会留下不同的余味。可以反复换着听。',{track:6,cell:14,pitches:[72,76,79]})
  listen('hook','跟着哼这句旋律','点播放，第二遍试着不看琴键哼出三个音。','如果第三个音唱起来不顺，可以退一步换掉它。',{twice:true})

  section('排段落','list-music','#c2aafa')
  task('intro','layers','从完整节奏里做一个开头','点 A 列的鼓组，让第一小节只留下底鼓和采样。','开头少放几样乐器，下一段加入低音时才听得出变化。',{part:0,layer:0})
  task('addBass','layers','让 B 段接进低音','点 B 列的低音块，为鼓组加上踩镲和低音。','同一个节奏，增加一层声音，就能提升能量。',{part:1,layer:1})
  task('lift','layers','把旋律留给 C 段','点 C 列的旋律块，加上刚才写好的和弦与旋律。','让最丰富的声音稍晚出现，给听众一个期待。',{part:2,layer:2})
  task('end','layers','做一个简短的收尾','点 D 列的收尾块，听第一拍之后的留白。','同一个和弦放在强拍上，再留一点安静，就能暗示乐句结束。',{part:3,layer:3})
  const plan=[0,1,1,2,2,1,2,3]
  for(const [slot,part] of plan.entries()){
    const title=['先把开头放进去','让低音进入','重复一次，建立预期','让主旋律第一次出现','让旋律多唱一遍','暂时拿掉旋律','把旋律请回来','用一个落点结束'][slot]
    const why=['从稀疏开始，留出增长的余地。','第二小节里，低音接过节奏。','听众常常要听第二遍才能记住一个节奏。','注意 C 比 B 多了哪些音。','重复是帮助听众记住旋律的办法。','短暂退回 B，制造对比。','熟悉的旋律再次出现时，听起来会更有力量。','八小节的小作品已经有了开头、发展、对比和结尾。'][slot]
    task('slot'+slot,'order',title,'把 '+banks[part]+' 拖到第 '+(slot+1)+' 小节，或直接点它。',why,{slot,part})
  }
  listen('transition','听 B 到 C 的变化','听第 3、4 小节。第一遍跟着低音，第二段留意旋律出现的位置。','每次增加一层声音，都在告诉听众音乐进入了新段落。',{transition:true})

  section('做混音','sliders-horizontal','#f0b3da')
  task('solo','mix','单独检查采样','点 Perc 下面的 S，只听这一条轨道。','Solo 是独奏。留意敲击前有没有多余空白，末尾有没有爆音。')
  task('together','mix','把它放回整首里','再点一次 S，恢复所有乐器。','单听很漂亮的声音，放回伴奏后也可能被盖住。最终要在一起判断。')
  adjust('balance','让底鼓穿过低音','边听边把 Bass 推子降到 58 至 72 之间。','这里的范围只适合这首练习曲。目标是听清底鼓的开头，也能跟上低音。',4,'level',86,58,72,67)
  adjust('keysLevel','让旋律站在和弦前面','把 Keys 推子降到 40 至 56 之间，听 Lead 有没有变清楚。','先试着降低挡住旋律的伴奏，给主角留出位置。',5,'level',76,40,56,49)
  adjust('pan','给踩镲一点横向空间','转动 Hi-Hat 上方的旋钮，让它向右偏 15 到 40。','声像决定声音偏左还是偏右。戴耳机会比较容易听出差别。',2,'pan',0,15,40,26)
  adjust('space','给乐器一点房间感','推高混响到 8 至 20，留意短音后面的回声尾巴。','少量混响能让不同乐器听起来像在同一间房间。过多会模糊节奏。',-1,'space',0,8,20,14)
  task('ab','ab','切换混音前后','依次点两个版本，比较底鼓、旋律和空间。','留意你能否同时哼出低音和旋律。不要只根据哪个更响来判断。')
  task('peak','peak','检查最响的瞬间','点扫描，量整曲的最高电平。若超过 −1 dBFS，按提示降低总推子再测。','这里测量数字采样峰值。留一点余量能降低后续处理时削波的风险。')

  section('出作品','disc-3','#ffca85')
  listen('review','从第一拍听到最后','播放完整八小节。听开头、旋律进入的位置和结尾是否干净。','戴耳机听一遍，再用小音箱听一遍。发现问题可回到对应章节修改。',{whole:true})
  task('name','name','给第一首作品起个名字','输入一个名字，或点一张唱片标签作为灵感。','用作品名和版本区分不同的混音，日后更容易找到。')
  task('save','export','留一份能继续修改的工程','点软盘，下载可重新打开的工程。','工程保存音符、采样和混音设置。在自由制作里用文件夹图标重新打开它。',{format:3})
  task('wav','export','导出能直接播放的音乐','点唱片生成 WAV。浏览器会下载你的完整作品。','WAV 是混好的一条立体声音频。工程文件则保留每个可以修改的部分。',{format:0})
  task('finish','finish','你的第一首八小节作品','回听作品，带回工作台继续创作，或把分轨交给其他音乐软件。','下一次试着只换一个元素，比如把敲击改成拍手，再听整首的感觉怎样变化。')

  const byId=Object.fromEntries(steps.map(s=>[s.id,s]))
  const pcm=data=>toSample({duration:data.length/SR,sampleRate:SR,numberOfChannels:1,getChannelData:()=>data})
  // Three separate, original synthesized woody strikes with a little room decay.
  function demo(){
    const data=new Float32Array(SR*2.3|0)
    let seed=51
    for(const [start,hz,gain] of [[.27,389,.72],[1.02,327,1],[1.76,449,.82]]){
      for(let k=0;k<SR*.49;k++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0
        const t=k/SR,f=hz*Math.PI*2*t
        data[Math.floor(start*SR)+k]=gain*(.45*Math.sin(f)*Math.exp(-21*t)+.25*Math.sin(1.57*f)*Math.exp(-13*t)+.13*Math.sin(f*.51)*Math.exp(-10*t)+(seed/4294967296-.5)*Math.exp(-180*t))
      }
    }
    return {name:'木桌 · 三声',data:pcm(data)}
  }
  const builtin=demo()
  const samplesOf=sample=>dataFor({voice:'sample',sample})
  // Split on quiet gaps. The handles remain freely adjustable for sustained sources.
  function transients(data){
    const block=Math.round(SR*.01),peaks=[]
    for(let i=0;i<data.length;i+=block){
      let max=0
      for(let j=i;j<Math.min(data.length,i+block);j++)max=Math.max(max,Math.abs(data[j]))
      peaks.push(max)
    }
    const hits=[]
    let last=-20
    peaks.forEach((v,i)=>{
      if(v<.115)return
      if(i-last>=13&&hits.length<8)hits.push(i*block)
      last=i
    })
    if(!hits.length)hits.push(0)
    return hits.map((pos,i)=>{
      const start=i?(hits[i-1]+pos)/2|0:0
      const end=hits[i+1]?(pos+hits[i+1])/2|0:data.length
      const length=end-start
      const lo=Math.max(start,pos-Math.min(SR*.018,length*.08))|0
      const hi=Math.max(pos+1,Math.min(end,pos+SR*.33,pos+(end-pos)*.88))|0
      return {pos,start,end,lo,hi}
    })
  }
  function crop(data,start,end,ms){
    const out=data.slice(start,end)
    const tail=Math.min(Math.floor(ms*SR/1000),out.length)
    for(let n=0;n<tail;n++)out[out.length-1-n]*=n/tail
    return out
  }
  // Rebuild only the exercise project. A new sound or changed note propagates to
  // every later occurrence, including the rendered stems and the free studio.
  function compose(values,clip,index=Infinity){
    const s=project(false),tracks=s.tracks
    const passed=id=>index>byId[id].index||index===byId[id].index&&values[id]!=null
    s.order=[2];s.bpm=values.tempo||100;s.name=values.name||'第一首作品';s.swing=0
    const perc=tracks[3]
    Object.assign(perc,{voice:'sample',sample:clip,cut:18000,pan:0,send:0,level:84})
    tracks[2].pan=0;tracks[4].level=86;tracks[5].level=76
    const put=(track,at,notes,velocity,gate=1)=>{tracks[track].banks[2][at]={notes,velocity,gate}}
    for(const step of steps){
      if(!passed(step.id))continue
      if(step.type==='hit')put(step.track,step.cell,[60],step.velocity,step.track===3?Math.min(16,Math.ceil(samplesOf(clip).length/SR/stepTime(s))):1)
      if(step.type==='note'){
        const t=step.track,prev=tracks[t].banks[2][step.cell],n=step.pitch||values.answer||72
        put(t,step.cell,[...prev?.notes||[],n],t===5?78:100,t===5?7:t===4?(passed('length')?values.length||3:7):2)
      }
      if(step.prop)(step.track<0?s.rack:tracks[step.track])[step.prop]=values[step.id]??step.example
    }
    s.master=values.master??74
    tracks.forEach((t,i)=>{
      const part=t.banks[2]
      if(i===0||i===3)t.banks[0]=structuredClone(part)
      if(i<=4)t.banks[1]=structuredClone(part)
      if([0,4,5].includes(i)&&part[0])t.banks[3][0]=structuredClone(part[0])
    })
    if(index>=byId.slot0.index){
      const size=plan.filter((_,i)=>passed('slot'+i)).length
      s.order=plan.slice(0,Math.max(1,size))
    }
    return s
  }
  return {chapters,steps,byId,builtin,pcm,samplesOf,transients,crop,compose,plan}
})()
