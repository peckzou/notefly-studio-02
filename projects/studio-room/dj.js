;(()=>{
  const root=$('dj'),{wrap}=DjAudio,labels=['A','B']
  const finalGroup=djCourse.groups.at(-1)
  let mixing,steps,groups,storageKey,progress,coach,drill
  function selectCourse(mix){
    drill=null
    mixing=mix
    const course=mix?djMix:djCourse
    steps=course.steps;groups=course.groups
    storageKey=mix?'studio02.dj.mix.v1':'studio02.dj.v1'
    progress={index:0,done:[],best:0}
    try{
      const stored=JSON.parse(localStorage.getItem(storageKey))
      if(steps[stored?.index]&&Array.isArray(stored.done))progress=stored
    }catch{}
  }
  let mixer,records,free=false,frameId,current,passed=false,take,replay,session=0,dragEnd
  let stats={},tapTimes=[],view=[],phaseFrame=null,toastTimeout,overlay,freeTracks=[],lastFrame=0
  const meter=new Float32Array(1024)
  const decks=()=>mixer.decks
  const button=(box,id,label,fn,cls='',icon='',tip=label)=>{
    const b=desk.button(box,label,fn,cls)
    b.id=id;b.title=tip;b.setAttribute('aria-label',tip)
    if(icon)b.insertAdjacentHTML('afterbegin',svg(icon))
    return b
  }
  const block=(box,cls,text='',tag='div',id='')=>{
    const e=desk.make(tag,cls,box,id);e.textContent=text;return e
  }
  const format=seconds=>pad2(Math.floor(seconds/60))+':'+pad2(Math.floor(seconds%60))
  const tip=text=>{
    if(!$('djNotice'))return
    clearTimeout(toastTimeout)
    $('djNotice').textContent=text;$('djNotice').hidden=false
    toastTimeout=setTimeout(()=>{if($('djNotice'))$('djNotice').hidden=true},2700)
  }
  const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(progress))}catch{tip('进度仅在本次有效')}}
  const wake=()=>{if(mixer?.ctx.state==='suspended')void mixer.ctx.resume()}
  function range(box,id,title,min,max,step,value,set,cls=''){
    const input=block(box,cls,'','input',id)
    input.type='range';input.min=min;input.max=max;input.step=step;input.value=value
    input.title=title;input.setAttribute('aria-label',title)
    input.oninput=()=>{perform(id,()=>set(+input.value))}
    return input
  }
  function perform(key,fn){
    if(!mixer)return
    wake()
    if(replay&&key!=='replay')stopReplay()
    coach?.act(key)
    fn();sync();check(key.replace(/^(less|more)(?=[01]$)/,'tempo'))
  }
  function bindDrag(el,start){
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||dragEnd)return
      e.preventDefault();wake()
      el.setPointerCapture(e.pointerId)
      const drag=start(e)
      el.onpointermove=m=>{if(m.pointerId===e.pointerId)drag.move(m)}
      dragEnd=el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{
        dragEnd=el.onpointermove=el.onpointerup=el.onpointercancel=el.onlostpointercapture=null
        if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId)
        drag.end?.()
      }
    }
  }
  function shell(){
    const top=block(root,'djTop')
    top.tabIndex=-1;top.autofocus=true
    const brand=block(top,'djLogo')
    brand.innerHTML=svg('audio-lines')+'<b>STUDIO 02</b><span>DJ</span>'
    const modes=block(top,'djModes')
    button(modes,'guidedDJ','基础跟练',()=>mode(false,false))
    button(modes,'mixDJ','混音精练',()=>mode(false,true))
    button(modes,'freeDJ','自由打碟',()=>mode(true))
    const record=block(top,'recDock')
    button(record,'record','REC',()=>current?.live?coach.start(false):perform('record',recordToggle),'djRec','circle','开始或停止录制主混音')
    block(record,'recTime','00:00','output','recTime')
    button(record,'replay','',()=>perform('replay',playTake),'','headphones','回放录音')
    button(record,'download','',()=>perform('download',()=>download(take.blob,'.wav','Studio-02-DJ-Set')),'','download','下载最新混音 WAV')
    button(top,'djClose','',close,'','x','退出 DJ 台')
    const guideBox=block(root,'djGuide','','div','djGuide')
    block(guideBox,'djChapters','','nav','djChapters')
    chapters()
    const row=block(guideBox,'djLesson')
    button(row,'djMap','',()=>chapterMap(current.group),'','layout-grid','查看全部步骤')
    const desc=block(row,'djMission')
    const line=block(desc,'djMissionLine')
    block(line,'','','small','djCount');block(line,'','','b','djTitle')
    block(line,'','','output','djProgress')
    block(row,'','','div','djBeatBar')
    block(desc,'','','div','djAction')
    const pager=block(row,'djPager')
    button(pager,'djReset','',()=>go(current.index,true),'','rotate-ccw','恢复本步起始状态')
    button(pager,'djPrev','',()=>go(current.index-1,true),'','back','上一步')
    button(pager,'djNext','下一步',advance,'','forward')
    coach=makeMixCoach({
      root,mixer,parent:guideBox,block,button,wake,sync,popup,dismiss,tip,stopReplay,
      read:()=>({current,passed,progress,take}),reset:()=>go(current.index,true),
      rehearse(step){drill=step;go(step.index,true)},
      acquired(result,score){
        take=result
        archiveTake(result,"八小节合练",score)
        progress.best=Math.max(progress.best||0,score)
        passed=score===8
        if(passed&&!progress.done.includes(current.index))progress.done.push(current.index)
        save();sync();guide()
      }
    })
    const panel=block(root,'djPanel')
    buildDeck(panel,0);buildCenter(panel);buildDeck(panel,1)
    const bottom=block(root,'djBottom')
    bottom.insertAdjacentHTML('beforeend',svg('headphones'))
    block(bottom,'','','span','djHint')
    button(bottom,'djStop','全部停止',stopAll,'','square')
    const notice=block(root,'djNotice','','div','djNotice')
    notice.setAttribute('role','status');notice.hidden=true
    overlay=block(root,'djOverlay');overlay.hidden=true
  }
  function chapters(){
    const nav=$('djChapters');nav.replaceChildren()
    groups.forEach((g,i)=>{
      const b=button(nav,'djChapter'+i,'',()=>chapterMap(g),'','',g.title+' · '+g.items.length+' 步')
      block(b,'',pad2(i+1),'i');block(b,'',g.title,'span')
    })
  }
  function buildDeck(panel,i){
    const d=decks()[i],el=block(panel,'djDeck side'+i)
    const header=block(el,'djTrack')
    block(header,'deckLetter',labels[i],'b')
    const names=block(header,'djNames')
    block(names,'','','b','trackName'+i)
    block(names,'','','small','artist'+i)
    const bpm=block(header,'deckBPM')
    block(bpm,'','','b','bpmDJ'+i);block(bpm,'','BPM','small')
    button(header,'load'+i,'',()=>library(i),'','folder-open','装入曲目')
    const screen=block(el,'djScreen')
    const display=block(screen,'waveRead')
    block(display,'','','span','barDJ'+i)
    const beats=block(display,'beatLeds')
    for(let n=0;n<4;n++)block(beats,'','','i')
    block(display,'','','span','timeDJ'+i)
    const wave=block(screen,'djScope','','canvas','wave'+i)
    const trim=block(el,'djTrim')
    block(trim,'','TRIM','b')
    const trimInput=range(trim,'trim'+i,labels[i]+' 盘输入增益（dB）',-12,6,.5,0,v=>{d.trim=v;d.syncAudio()})
    trimInput.ondblclick=()=>perform('trim'+i,()=>{d.trim=0;d.syncAudio()})
    block(trim,'','','output','trimRead'+i)
    wave.width=880;wave.height=125;wave.tabIndex=0;wave.setAttribute('role','slider')
    wave.setAttribute('aria-label',labels[i]+' 盘波形 · 选择拍位');wave.setAttribute('aria-valuemin','0')
    wave.title='点波形跳到最近一拍，按住 Shift 可自由定位'
    const jump=(x,loose)=>perform('wave'+i,()=>{
      const n=loose?x:d.track.offset+Math.round((x-d.track.offset)/d.beat)*d.beat
      d.seek(clamp(n,0,d.duration-.0001))
    })
    wave.onclick=e=>{
      const box=wave.getBoundingClientRect()
      jump((e.clientX-box.x)/box.width*d.duration,e.shiftKey)
    }
    wave.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight','Home'].includes(e.key)){
        e.preventDefault();jump(e.key==='Home'?0:d.position()+(e.key==='ArrowLeft'?-1:1)*d.beat,false)
      }
    }
    view[i]={...view[i],angle:0,wave,ctx:wave.getContext('2d'),beats,position:0}
    const platter=block(el,'platterZone')
    const wheel=block(platter,'djWheel','','div','disc'+i)
    wheel.title='按住唱片，顺时针推或逆时针拉动'
    wheel.setAttribute('role','slider');wheel.tabIndex=0;wheel.setAttribute('aria-label',labels[i]+' 盘搓碟')
    wheel.setAttribute('aria-valuemin',0);wheel.setAttribute('aria-valuemax',100)
    const record=block(wheel,'blackWax')
    view[i].vinyl=record
    const art=block(record,'waxArt')
    art.innerHTML='<i></i><b>'+labels[i]+'</b><span>STUDIO • 02</span>'
    block(record,'positionNeedle','','i')
    block(wheel,'spindle','','i')
    const a=(e,box)=>Math.atan2(e.clientY-box.y-box.height/2,e.clientX-box.x-box.width/2)
    bindDrag(wheel,e=>{
      stopReplay()
      const box=wheel.getBoundingClientRect(),resume=d.running
      let angle=a(e,box),last=e.timeStamp
      d.stop();d.loop=null
      wheel.classList.add('held')
      return {move:m=>{
        const next=a(m,box),delta=(wrap(next-angle+Math.PI,Math.PI*2)-Math.PI)*1.8/(Math.PI*2)
        d.scrub(delta,delta*1000/Math.max(1,m.timeStamp-last))
        angle=next;last=m.timeStamp
        check('disc'+i,{delta})
      },end:()=>{
        wheel.classList.remove('held')
        if(resume)d.play()
        sync();check('disc'+i,{release:true})
      }}
    })
    wheel.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return
      e.preventDefault();wake()
      const delta=e.key==='ArrowRight'?.06:-.06,resume=d.running
      d.stop();d.loop=null;d.scrub(delta,delta*12)
      check('disc'+i,{delta})
      if(resume)d.play()
      check('disc'+i,{release:true});sync()
    }
    function action(parent,name,label,fn,icon='',title=label){
      const id=name+i
      return button(parent,id,label,()=>perform(id,fn),'',icon,labels[i]+' · '+title)
    }
    const pads=block(platter,'deckPads')
    action(pads,'home','',()=>d.seek(0,false),'skip-back','回到开头')
    action(pads,'mark','SET',()=>{d.cue=d.position();tip(labels[i]+' 盘标记已设在 '+format(d.cue))},'','设定返回点')
    action(pads,'hot','HOT',()=>d.seek(d.cue,true),'','从标记处播放')
    action(pads,'launch','IN',()=>{if(d.waiting)d.stop();else d.launch(decks()[1-i],current?.period)},'','排队在下个小节进入')
    const loops=block(platter,'loopPads')
    const loopLabel=block(loops,'loopIcon')
    loopLabel.innerHTML=svg('repeat')
    for(const n of [1,2,4,8]){
      const id='loop'+i+'x'+n
      button(loops,id,n+'',()=>perform(id,()=>d.setLoop(n)),'','',labels[i]+' · '+n+' 拍循环')
    }
    const pitch=block(el,'tempoBar')
    action(pitch,'less','',()=>d.changeSpeed(Math.round(d.bpm*10-1)/10),'minus','降速 0.1 BPM')
    const field=range(pitch,'tempo'+i,labels[i]+' 速度',80,160,.1,d.bpm,x=>d.changeSpeed(x))
    field.ondblclick=()=>perform('tempo'+i,()=>d.changeSpeed(d.track.base))
    action(pitch,'more','',()=>d.changeSpeed(Math.round(d.bpm*10+1)/10),'plus','加速 0.1 BPM')
    const ctrl=block(el,'deckControl')
    action(ctrl,'play','',()=>d.playing?d.stop():d.play(),'play','播放或暂停')
    action(ctrl,'cue','CUE',()=>d.seek(d.cue,false),'','暂停并返回标记')
    action(ctrl,'sync','SYNC',()=>{
      const peer=decks()[1-i];d.sync(peer)
      if(Math.abs(peer.bpm-d.bpm)>.05)tip('相差超过调速范围，先调整另一盘的速度。')
    },'','跟随另一盘的速度与小节')
    action(ctrl,'behind','',()=>d.seek(d.position()-d.beat/8),'back','向后微移 1/8 拍')
    action(ctrl,'ahead','',()=>d.seek(d.position()+d.beat/8),'forward','向前微移 1/8 拍')
  }
  function buildCenter(panel){
    const el=block(panel,'djCenter')
    const top=block(el,'phaseScope')
    const line=block(top,'phaseLine')
    block(line,'','A','b');block(line,'','对拍','output','phaseText');block(line,'','B','b')
    block(block(top,'phaseRail'),'','','i','phaseCursor')
    const eq=block(el,'eqGrid')
    for(const [j,name] of ['high','mid','low','filter'].entries()){
      const idx=2-j
      for(let i=0;i<2;i++){
        const d=decks()[i],isFilter=j===3
        if(i===1)block(eq,'eqLabel',name.toUpperCase())
        const dial=block(eq,'eqKnob side'+i,'','div',name+i)
        const cap=block(dial,'knobCap','','i')
        const num=block(dial,'knobValue','','span')
        const limit=isFilter?[-100,100]:[-30,9]
        dial.tabIndex=0;dial.setAttribute('role','slider')
        dial.setAttribute('aria-valuemin',limit[0]);dial.setAttribute('aria-valuemax',limit[1])
        dial.title=labels[i]+' 盘'+['高频','中频','低频','滤波'][j]+' · 上下拖动，双击复位'
        dial.setAttribute('aria-label',dial.title)
        const value=()=>isFilter?d.filter:d.eq[idx]
        const set=v=>perform(name+i,()=>{
          v=clamp(Math.round(v),...limit)
          if(isFilter)d.filter=v
          else d.eq[idx]=v
          d.syncAudio()
        })
        view[i]??={}
        ;(view[i].dials??=[]).push(()=>{
          const v=value()
          cap.style.setProperty('--angle',(v/(v<0?-limit[0]:limit[1])*135)+'deg')
          num.textContent=(v>0?'+':'')+v;dial.setAttribute('aria-valuenow',v)
        })
        bindDrag(dial,e=>{
          const v=value()
          return {move:m=>set(v+(e.clientY-m.clientY+m.clientX-e.clientX)*(isFilter?1.5:.46))}
        })
        dial.ondblclick=()=>set(0)
        dial.onkeydown=e=>{
          const next={ArrowLeft:value()-1,ArrowRight:value()+1,ArrowUp:value()+1,ArrowDown:value()-1,Home:limit[0],End:limit[1],Enter:0}[e.key]
          if(next!==undefined){e.preventDefault();set(next)}
        }
      }
    }
    const faders=block(el,'channelPair')
    for(let i=0;i<2;i++){
      const rail=block(faders,'volumeChannel side'+i)
      const field=range(rail,'level'+i,labels[i]+' 盘音量',0,100,1,84,v=>{decks()[i].level=v;decks()[i].syncAudio()},'djFader')
      field.setAttribute('aria-orientation','vertical')
      block(rail,'faderReading','','output','volume'+i)
      block(block(rail,'djMeter'),'','','i','vu'+i)
    }
    const band=block(el,'headphoneRow')
    for(let i=0;i<2;i++){
      if(i===1)button(band,'tap','TAP',tap,'','','跟拍测速')
      button(band,'phones'+i,labels[i],()=>perform('phones'+i,()=>mixer.headphones(mixer.pfl===i?-1:i)),'side'+i,'headphones','切换'+labels[i]+' 盘预听')
    }
    const cross=block(el,'crossZone')
    block(cross,'','A','b')
    range(cross,'cross','横推子 · A 到 B',0,100,1,50,v=>mixer.cross(v))
    block(cross,'','B','b')
    $('cross').ondblclick=()=>perform('cross',()=>mixer.cross(50))
  }
  function tap(){
    const now=performance.now()
    if(!tapTimes.length||now-tapTimes.at(-1)>1800)tapTimes=[]
    tapTimes.push(now);tapTimes=tapTimes.slice(-8)
    stats.tapCount=tapTimes.length
    stats.tapBpm=stats.tapCount>1?Math.round((stats.tapCount-1)*60000/(now-tapTimes[0])):0
    $('tap').textContent=stats.tapBpm||'•'
    if(current?.key==='tap'&&!passed)drillMeter()
    if(stats.tapCount>=5&&!free&&current.key==='tap'&&Math.abs(stats.tapBpm-120)>12)tip(stats.tapBpm>120?'有点快，跟着每一下底鼓点。':'有点慢，试着每半秒点一下。')
    check('tap')
  }
  function sync(){
    if(!root.open||!$('cross'))return
    $('cross').value=mixer.x
    root.classList.toggle('djFree',free)
    root.classList.toggle('djMixing',mixing&&!free)
    root.classList.toggle('djLive',!!current?.live)
    toggle($('guidedDJ'),!free&&!mixing);toggle($('mixDJ'),mixing&&!free);toggle($('freeDJ'),free)
    $('djGuide').hidden=free
    $('record').classList.toggle('on',!!mixer.take)
    $('djReset').disabled=!!mixer.take
    $('djPrev').disabled=!current?.index||!!mixer.take
    $('record').innerHTML=svg(mixer.take?'square':'circle')+(mixer.take?'停止':'REC')
    $('replay').disabled=$('download').disabled=!take||!!mixer.take||!!coach?.active
    $('replay').innerHTML=svg(replay?'square':'headphones')
    if(!mixer.take)$('recTime').textContent=format(take?.duration||0)
    for(const [i,d] of decks().entries()){
      $('trackName'+i).textContent=$('trackName'+i).title=d.track.name
      $('artist'+i).textContent=d.track.artist+' · '+d.track.base+' BPM'
      $('bpmDJ'+i).textContent=d.bpm.toFixed(1)
      const field=$('tempo'+i)
      field.min=(d.track.base*.8).toFixed(1);field.max=(d.track.base*1.2).toFixed(1);field.value=d.bpm
      $('level'+i).value=d.level;$('volume'+i).textContent=d.level
      $('trim'+i).value=d.trim;$('trimRead'+i).textContent=(d.trim>0?'+':'')+d.trim.toFixed(1)+' dB'
      $('launch'+i).title=current?.period?'下一句进入 · 每四小节':'排队在下个小节进入'
      $('play'+i).innerHTML=svg(d.playing?'pause':'play')
      toggle($('play'+i),d.playing);toggle($('phones'+i),mixer.pfl===i)
      toggle($('launch'+i),d.waiting)
      toggle($('mark'+i),d.cue>0)
      for(const size of [1,2,4,8])toggle($('loop'+i+'x'+size),d.loop?.beats===size)
      for(const dial of view[i].dials)dial()
      const v=view[i]
      if(v.track!==d.track||v.loop!==d.loop||v.cue!==d.cue||v.grid!==d.track.offset){
        v.static=null
        if(v.track!==d.track){v.angle=0;v.position=0}
        Object.assign(v,{track:d.track,loop:d.loop,cue:d.cue,grid:d.track.offset})
      }
      $('load'+i).disabled=!!mixer.take||!!coach?.active
    }
    if(mixing&&!free)$('djHint').textContent=current?.tip||''
    else if(mixer.pfl!==-1)$('djHint').textContent='预听 '+labels[mixer.pfl]+' 盘 · 点亮着的耳机键返回主混音，录音不受影响。'
    else $('djHint').textContent=free?'自由打碟 · 用文件夹换歌，拖唱片搓碟，双击旋钮归中。':current?.tip||''
  }
  function plot(v,d,i){
    const {wave,ctx}=v,w=wave.width,h=wave.height
    const {peaks,offset}=d.track
    const color=i?'#ffab79':'#63e5d5'
    if(!v.static){
      ctx.clearRect(0,0,w,h)
      ctx.fillStyle=color
      for(let k=0;k<w;k+=4){
        let peak=0
        for(let x=Math.floor(k*peaks.length/w);x<(k+4)*peaks.length/w;x++)peak=Math.max(peak,peaks[x]||0)
        const height=peak*52+1
        ctx.fillRect(k,h/2-height,3,2*height)
      }
      for(let n=-Math.floor(offset/d.beat);n<=(d.duration-offset)/d.beat;n++){
        const x=Math.round(w*(offset+n*d.beat)/d.duration)
        ctx.fillStyle=n%4?'#f7ffff33':'#ffffff99';ctx.fillRect(x,0,n%4?1:2,h)
        if(!(n%4)&&n>=0){
          ctx.font='17px monospace';ctx.fillStyle='#fef7de'
          if(d.duration/d.beat<=80||n%32===0)ctx.fillText(n/4+1,x+5,17)
        }
      }
      const flag=w*d.cue/d.duration
      ctx.fillStyle='#ffd382';ctx.fillRect(flag,0,4,h);ctx.fillRect(flag,h-13,15,13)
      if(d.loop){
        ctx.fillStyle='#eefca342';ctx.fillRect(w*d.loop.from/d.duration,0,w*(d.loop.to-d.loop.from)/d.duration,h)
      }
      v.static=document.createElement('canvas');v.static.width=w;v.static.height=h
      v.static.getContext('2d').drawImage(wave,0,0)
      wave.setAttribute('aria-valuemax',Math.floor(d.duration/d.beat))
    }
    ctx.clearRect(0,0,w,h);ctx.drawImage(v.static,0,0)
    const pos=d.position(),played=pos/d.duration,x=Math.round(w*played)
    ctx.fillStyle='#0b11127e';ctx.fillRect(0,0,x,h)
    ctx.fillStyle='#fffff6';ctx.fillRect(x-1,0,4,h)
    const beat=Math.floor(d.beats()+.0001)
    if(v.lastBeat!==beat||v.waiting!==d.waiting||v.lastPlay!==d.playing){
      $('barDJ'+i).textContent=d.waiting?'等待第 1 拍':(1+Math.floor(beat/4))+'.'+(1+wrap(beat,4))
      for(let j=0;j<4;j++)v.beats.children[j].classList.toggle('lit',j===wrap(beat,4)&&d.running)
      wave.setAttribute('aria-valuenow',Math.max(0,beat))
      v.lastBeat=beat;v.waiting=d.waiting;v.lastPlay=d.playing
      toggle($('launch'+i),d.waiting)
    }
    $('disc'+i).setAttribute('aria-valuenow',Math.round(played*100))
    const time=format(pos)+' / '+format(d.duration)
    if($('timeDJ'+i).textContent!==time)$('timeDJ'+i).textContent=time
    const span=d.loop?d.loop.to-d.loop.from:d.duration
    v.angle+=wrap(pos-v.position+span/2,span)-span/2
    v.vinyl.style.transform='rotate('+v.angle*200+'deg)'
    v.position=pos;v.wasRunning=d.running
    d.meter.getFloatTimeDomainData(meter)
    let peak=0
    for(const x of meter)peak=Math.max(peak,Math.abs(x))
    $('vu'+i).style.clipPath='inset('+clamp(-38*Math.log10(peak||.0001),0,100)+'% 0 0)'
  }
  function paint(now){
    if(!root.open||!mixer)return
    frameId=requestAnimationFrame(paint)
    if(now-lastFrame<24)return
    lastFrame=now
    const [a,b]=decks()
    if(mixer.take)$('recTime').textContent=format(mixer.take.size/mixer.ctx.sampleRate)
    for(const [i,d] of decks().entries())plot(view[i],d,i)
    const delta=mixer.phase(),near=Math.abs(delta)<.04
    const caption=!(a.running&&b.running)?'对拍':near?'已对齐':(delta>0?'B 提前 ':'B 落后 ')+Math.abs(delta).toFixed(2)+' 拍'
    if(phaseFrame!==caption){
      $('phaseText').textContent=caption
      $('phaseText').classList.toggle('aligned',caption==='已对齐');phaseFrame=caption
    }
    $('phaseCursor').style.left=(a.running&&b.running?clamp(50+delta*48,1,99):50)+'%'
    if(mixing&&!free&&current)coach.paint()
    if(!free&&!passed&&current&&!current.live&&overlay.hidden){
      const t=mixer.ctx.currentTime,dt=t-(stats.last??t)
      stats.last=t
      const waiting=current.group.index===4||current.group.index===5
      const deck=mixing?decks()[current.listenDeck??0]:current.group.index===1||current.group.index===5?b:a
      const fits=deck.running&&(mixing?(current.fits?.(mixer)??true):!waiting||(current.group.index===4?near&&b.running&&Math.abs(a.bpm-b.bpm)<.11:b.loop?.beats===4))
      stats.heard=fits?(stats.heard||0)+Math.min(dt,.25)*deck.bpm/60:0
      if(current.checkListen){drillMeter();check(current.key,{elapsed:true})}
      if(current.key==='launch1'&&stats.armed)check('launch1',{elapsed:true})
    }
  }
  function drillMeter(){
    const tapping=current.key==='tap'
    const total=tapping?5:current.checkListen
    if(!total)return
    const n=Math.min(total,Math.floor((tapping?stats.tapCount:stats.heard)||0))
    const text=n+' / '+total+(tapping?' 下':' 拍')
    if($('djProgress').textContent===text)return
    $('djProgress').textContent=text
    Array.from($('djBeatBar').children).forEach((bar,j)=>bar.classList.toggle('lit',j<n))
  }
  function stopReplay(){
    if(!replay)return
    replay.pause();URL.revokeObjectURL(replay.src);replay=null
    if($('replay'))$('replay').innerHTML=svg('headphones')
  }
  function playTake(){
    if(replay)return stopReplay()
    mixer.stop();mixer.headphones(-1)
    const sound=replay=new Audio(URL.createObjectURL(take.blob))
    sound.onended=()=>{if(replay===sound)stopReplay()}
    sound.play().catch(()=>{if(replay===sound){stopReplay();tip('无法回放，请下载录音。')}})
  }
  function recordToggle(){
    if(mixer.take){stopAll();return}
    mixer.headphones(-1)
    mixer.startTake(()=>{stopAll();if(stats.hasTake)tip('已到 3 分钟，录音已保留。')})
    tip('正在录主混音 · 最长 3 分钟')
  }
  function stopAll(){
    if(coach?.active)return coach.cancel()
    const recording=!!mixer.take
    stopReplay();mixer.stop()
    if(recording)finish()
    if(recording&&current?.group===finalGroup&&current.number<=9){
      if(current.number===9&&stats.hasTake)check('record')
      else{
        const kept=stats.hasTake
        go(finalGroup.items[0].index,true)
        tip(kept?'已保留这段录音。按 REC 重新挑战。':'本次没有声音，请重新录制。')
      }
    }
    sync()
  }
  function archiveTake(result,label,score){
    const savedSession=session
    const announce=message=>{
      if(root.open&&session===savedSession&&take===result)tip(message)
      else if(!root.open)report(message)
    }
    studioLibrary.saveRecording(result,label,score).then(
      ()=>announce('已存到房间底栏的「作品」 · '+result.duration.toFixed(1)+' 秒'),
      ()=>announce('本机保存失败，请用 DJ 台下载键保存 WAV。')
    )
  }
  function finish(){
    if(!mixer.take)return
    const result=mixer.finishTake()
    mixer.stop();stats.hasTake=!!result
    if(result){
      take=result
      archiveTake(result,'DJ 现场')
      tip('已录 '+result.duration.toFixed(1)+' 秒，可回放或下载 WAV。')
    }else tip('没有录到声音，先播放唱片并打开对应通道。')
  }
  function popup(title){
    overlay.replaceChildren();overlay.hidden=false
    for(const child of root.children)if(child!==overlay&&child.id!=='djNotice')child.inert=true
    const box=block(overlay,'djBox')
    const top=block(box,'boxHead')
    block(top,'',title,'b')
    button(top,'dismissDJ','',()=>$('resumeDJ')?close():dismiss(),'','x','关闭').focus({preventScroll:true})
    return box
  }
  let endPreview
  function dismiss(){
    endPreview?.()
    coach?.stopReview()
    overlay.hidden=true;overlay.replaceChildren()
    for(const child of root.children)child.inert=false
  }
  function savedTracks(box,put){
    const panel=block(box,'djSaved','','details')
    block(panel,'','我的作品 · 工程与录音','summary')
    const note=block(panel,'djSmall','正在读取作品…')
    note.setAttribute('role','status')
    let busy=false
    panel.ontoggle=async()=>{
      if(!panel.open||panel.querySelector('input')||busy)return
      busy=true
      try{
        const items=await studioLibrary.listWorks()
        if(!box.isConnected)return
        if(!items.length){note.textContent='在房间底栏保存工程，或完成一次 DJ 录音后再来。';return}
        items.sort((a,b)=>b.created-a.created)
        const search=block(panel,'','','input','crateSearch')
        search.type='search'
        search.placeholder='搜索作品名'
        search.setAttribute('aria-label',search.placeholder)
        const manual=items.some(item=>item.kind==='audio'&&!Number.isInteger(item.score)&&!item.bpm)
        const field=block(panel,'djBpmInput')
        const label=block(field,'','现场录音原速 BPM','label')
        const tempo=block(label,'','','input','crateTempo')
        tempo.type='number';tempo.min=50;tempo.max=220;tempo.value=120;tempo.step=.1
        if(!manual)field.remove()
        const list=block(panel,'djCrate')
        const hint=manual?'未测速的现场录音可先填估值，装盘后点文件夹跟拍测速。':'已自动带入作品原速。'
        note.textContent=hint
        const date=new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'})
        for(const item of items){
          const song=item.kind==='project'
          const bpm=item.bpm??(Number.isInteger(item.score)?120:null)
          const pick=desk.button(list,'',async()=>{
            if(busy)return
            const speed=bpm??Number(tempo.value)
            if(!bpm&&!(speed>=50&&speed<=220)){
              note.textContent='请输入 50 到 220 之间的原速。'
              tempo.focus()
              return
            }
            busy=true
            pick.disabled=true
            note.textContent=song?'正在合成工程…':'正在读取录音…'
            try{
              const data=await studioLibrary.readWork(item.id)
              if(!box.isConnected||!panel.open)return
              const copy=song?readProject(data):null
              const buffer=song?await renderBuffer(copy,copy.order,false):await mixer.ctx.decodeAudioData(await data.arrayBuffer())
              if(!box.isConnected||!panel.open)return
              const track=DjAudio.track(buffer,speed,item.name,'我的作品',song?2:3)
              if(!track.peaks.some(x=>x>.0001)){note.textContent='这份作品没有声音，请检查混音。';return}
              if(!song&&!Number.isInteger(item.score)){
                track.workId=item.id
                if(item.offset>=0&&item.offset<buffer.duration)track.offset=item.offset
              }
              put(track)
            }catch{note.textContent='无法载入，请重新打开曲库或选择其他作品。'}
            finally{busy=false;pick.disabled=false;if(!panel.open)note.textContent=hint}
          })
          pick.innerHTML=svg(song?'piano':'disc-3')
          const info=block(pick,'')
          block(info,'',item.name,'b')
          block(info,'',date.format(item.created)+' · '+(song?item.bars+' 小节':format(item.duration))+(bpm?' · '+bpm+' BPM':' · 手动原速'),'small')
        }
        search.oninput=()=>{
          let found=0
          for(const row of list.children){
            row.hidden=!row.querySelector('b').textContent.toLowerCase().includes(search.value.trim().toLowerCase())
            if(!row.hidden)found++
          }
          note.textContent=found?hint:'没有找到匹配的作品。'
        }
      }catch{note.textContent='无法读取作品，请检查浏览器的存储权限。'}
      finally{busy=false}
    }
  }
  function calibrate(i){
    const d=decks()[i],track=d.track
    const box=popup(labels[i]+' 盘 · 跟拍测速')
    block(box,'djSmall',track.name+' · 当前原速 '+track.base+' BPM')
    const pad=button(box,'tempoPad','TAP',beat,'tempoPad','','跟拍')
    const dots=block(pad,'tempoDots')
    for(let j=0;j<8;j++)block(dots,'','','i')
    const hint=block(box,'djSmall','正在原速预听。跟着底鼓点 4 到 8 下，停两秒重新测。')
    hint.setAttribute('role','status')
    const controls=block(box,'tempoTools')
    button(controls,'tempoHalf','÷ 2',()=>scale(.5))
    const value=block(controls,'','','input','measuredTempo')
    value.type='number';value.min=50;value.max=220;value.step=.1
    value.value=track.base;value.setAttribute('aria-label','原速 BPM')
    button(controls,'tempoDouble','× 2',()=>scale(2))
    const apply=button(box,'applyTempo','应用原速',()=>{
      const bpm=Number(value.value)
      if(!(bpm>=50&&bpm<=220)){hint.textContent='原速范围为 50 至 220 BPM。';return}
      const rate=d.rate
      if(d.loop)d.setLoop(0)
      d.track={...track,base:bpm}
      d.bpm=bpm*rate
      freeTracks[i]={...d.track}
      dismiss();sync()
      tip('已更新 '+labels[i]+' 盘拍网格 · '+bpm+' BPM')
      if(track.workId)studioLibrary.rememberGrid(track.workId,{bpm}).catch(()=>{
        if(root.open&&decks()[i]===d)tip('本次校准已应用，未能保存到作品。')
      })
    },'djResume')
    block(box,'djSmall','点 ÷ 2 或 × 2 修正倍速。应用后保留当前播放速度，退出循环。'+(track.workId?'原速会保存到这份录音。':''))
    let times=[]
    function update(n){
      value.value=Math.round(n*10)/10
      apply.disabled=n<50||n>220
      hint.textContent=apply.disabled?'超出 50–220 BPM，请修正倍速。':'原速 '+value.value+' BPM · 可继续跟拍或手动微调。'
    }
    function scale(k){if(+value.value>0)update(+value.value*k)}
    value.oninput=()=>{apply.disabled=false}
    function beat(){
      const t=performance.now()
      if(t-times.at(-1)>1800)times=[]
      if(t-times.at(-1)<110)return
      times.push(t)
      times=times.slice(-8)
      Array.from(dots.children).forEach((dot,j)=>dot.classList.toggle('lit',j<times.length))
      if(times.length<4){
        hint.textContent='再跟拍 '+(4-times.length)+' 下'
        apply.disabled=true
        return
      }
      const spans=times.slice(1).map((t,j)=>t-times[j]).sort((a,b)=>a-b)
      const mid=spans[Math.floor(spans.length/2)]
      const good=spans.filter(x=>Math.abs(x-mid)<mid*.18)
      if(good.length<Math.ceil(spans.length*.65)){
        hint.textContent='间隔不太稳定，试着跟稳底鼓。'
        apply.disabled=true
        return
      }
      update(60000*good.length/good.reduce((a,b)=>a+b,0))
    }
    stopReplay()
    const before=mixer.pfl,ctx=mixer.ctx
    const src=ctx.createBufferSource()
    src.buffer=track.buffer;src.loop=true
    const gain=ctx.createGain()
    gain.gain.value=.65
    src.connect(gain).connect(ctx.destination)
    mixer.headphones(2)
    src.start(0,d.position())
    endPreview=()=>{
      src.stop();src.disconnect();gain.disconnect()
      mixer.headphones(before)
      endPreview=null
    }
    pad.focus()
  }
  function commitGrid(i,offset){
    const d=decks()[i]
    d.cue=d.track.offset=offset
    freeTracks[i]={...d.track}
    dismiss();sync();tip('已更新 '+labels[i]+' 盘第一拍和 CUE。')
    if(d.track.workId)studioLibrary.rememberGrid(d.track.workId,{offset}).catch(()=>{
      if(root.open&&mixer?.decks[i]===d)tip('本次已应用，未能保存到录音。')
    })
  }
  function gridEditor(i){
    const d=decks()[i],{buffer,offset}=d.track
    const box=popup(labels[i]+' 盘 · 对齐第一拍')
    box.classList.add('gridEditor')
    const position=d.position(),beat=d.beat
    const max=Math.floor((buffer.length-1)*1000/buffer.sampleRate)
    let ms=Math.min(max,Math.round(offset*1000)),span=beat*4,drag
    const top=block(box,'gridRead')
    block(top,'',d.track.base+' BPM')
    const read=block(top,'','','b','gridTime')
    const zoom=button(top,'gridZoom','放大',()=>{
      span=span===beat*4 ? .25 : beat*4
      zoom.textContent=span===.25?'缩小':'放大'
      draw()
    })
    const wave=block(box,'','','canvas','gridWave')
    wave.width=840;wave.height=210
    wave.setAttribute('aria-label','拖动波形定位第一拍，左右键微调 5 毫秒')
    wave.setAttribute('role','slider');wave.tabIndex=0
    wave.setAttribute('aria-valuemin','0');wave.setAttribute('aria-valuemax',max)
    const c=wave.getContext('2d')
    const channels=Array.from({length:buffer.numberOfChannels},(_,n)=>buffer.getChannelData(n))
    function draw(){
      const scale=span/wave.width,start=ms/1000-span/2
      read.textContent=(ms/1000).toFixed(3)+' 秒'
      wave.setAttribute('aria-valuenow',ms)
      wave.setAttribute('aria-valuetext',read.textContent)
      c.fillStyle='#131b20';c.fillRect(0,0,840,210)
      for(let x=0;x<840;x+=3){
        const from=Math.max(0,Math.floor((start+x*scale)*buffer.sampleRate))
        const to=Math.min(buffer.length,Math.ceil((start+(x+3)*scale)*buffer.sampleRate))
        if(from>=to)continue
        let peak=0
        for(const data of channels)for(let j=from;j<to;j++)peak=Math.max(peak,Math.abs(data[j]))
        const h=Math.min(85,peak*110)+1
        c.fillStyle=x<420?'#63838c':'#79dfcd'
        c.fillRect(x,105-h,2,h*2)
      }
      c.fillStyle='#ffffff50'
      for(const n of [-1,1])c.fillRect(420+n*beat/scale,0,2,210)
      c.fillStyle='#ffcf83';c.fillRect(418,0,4,210)
      c.beginPath();c.moveTo(403,0);c.lineTo(437,0);c.lineTo(420,22);c.fill()
    }
    function move(next){
      endPreview?.()
      ms=Math.max(0,Math.min(max,Math.round(next)))
      draw()
    }
    wave.onpointerdown=e=>{
      wave.setPointerCapture(e.pointerId)
      drag={x:e.clientX,ms,id:e.pointerId}
    }
    wave.onpointermove=e=>{
      if(drag?.id===e.pointerId)move(drag.ms+(drag.x-e.clientX)*span*1000/wave.clientWidth)
    }
    wave.onlostpointercapture=()=>{drag=null}
    wave.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return
      e.preventDefault();move(ms+(e.key==='ArrowLeft'?-5:5))
    }
    const controls=block(box,'gridRow')
    button(controls,'gridMinus','−5 ms',()=>move(ms-5))
    button(controls,'gridHere','播放位置',()=>move(position*1000))
    button(controls,'gridPlus','+5 ms',()=>move(ms+5))
    const hint=block(box,'djSmall','拖动波形，把底鼓起点对准金线。听咔嗒声和鼓声是否重合。')
    const actions=block(box,'gridRow')
    const play=button(actions,'gridListen','听节拍',()=>{
      if(endPreview){endPreview();return}
      stopReplay()
      const ctx=mixer.ctx,before=mixer.pfl,at=ctx.currentTime+.045
      const bus=ctx.createGain(),src=ctx.createBufferSource()
      const lead=Math.min(.15,ms/1000),start=ms/1000-lead
      const duration=Math.min(buffer.duration-start,lead+4*beat)
      bus.gain.value=.7;bus.connect(ctx.destination)
      src.buffer=buffer;src.connect(bus)
      mixer.headphones(2)
      src.start(at,start,duration)
      for(let n=0;n<4&&lead+n*beat<duration;n++){
        const t=at+lead+n*beat,tick=ctx.createOscillator(),gain=ctx.createGain()
        tick.frequency.value=n?980:1540
        gain.gain.setValueAtTime(.36,t);gain.gain.exponentialRampToValueAtTime(.001,t+.055)
        tick.connect(gain).connect(bus);tick.start(t);tick.stop(t+.06)
      }
      play.textContent='停止预听'
      endPreview=()=>{
        src.onended=null;src.stop();bus.disconnect()
        mixer.headphones(before);play.textContent='听节拍';endPreview=null
      }
      src.onended=endPreview
    })
    button(actions,'gridReset','还原',()=>move(offset*1000))
    button(box,'gridSave','设为第一拍和 CUE',()=>commitGrid(i,ms/1000),'djResume')
    if(d.track.workId)hint.textContent+=' 保存后这份录音会记住位置。'
    draw()
  }
  function library(i){
    const d=decks()[i]
    const box=popup('装入 '+labels[i]+' 盘')
    if(d.track.kind===3)button(box,'measureTempo','跟拍测速 · '+d.track.base+' BPM',()=>calibrate(i),'djResume','metronome')
    if(d.track.kind===3)button(box,'gridEdit','波形校拍 · 对齐第一拍',()=>gridEditor(i),'','metronome')
    const grid=block(box,'djLib')
    const token=session
    function put(track,tempo){
      if(!box.isConnected||session!==token)return
      if(!free)mode(true)
      const custom={...track,base:tempo||track.base}
      freeTracks[i]=custom;d.load(custom);dismiss();sync()
      tip('已装入 '+labels[i]+' 盘 · '+custom.name)
    }
    for(const record of records){
      const b=button(grid,'pickSong'+record.kind,record.name,()=>put(record),'side'+record.kind,'disc-3')
      block(b,'',record.base+' BPM','small')
    }
    const song=clone(p)
    const studio=button(grid,'pickProject','工作台 · '+song.name,async()=>{
      studio.disabled=true
      try{
        const audio=await renderBuffer(song,song.order,false)
        const rec=DjAudio.track(audio,song.bpm,song.name,'Studio 02',2)
        if(!rec.peaks.some(x=>x>.0001))throw Error()
        put(rec)
      }catch{tip('工程中没有可播放的声音，或内存不足。')}
      finally{studio.disabled=false}
    },'','piano')
    savedTracks(box,put)
    const file=block(box,'','','input','djFile');file.type='file';file.accept='audio/*';file.hidden=true
    const fields=block(box,'djBpmInput')
    const label=block(fields,'','原曲 BPM','label')
    const input=block(label,'','','input','fileTempo')
    input.type='number';input.min=50;input.max=220;input.value=120;input.step=.1
    const choose=button(fields,'importDJ','本机音频',()=>file.click(),'','upload')
    file.onchange=async()=>{
      const raw=file.files?.[0];file.value=''
      if(!raw)return
      if(!raw.size||raw.size>30000000)return tip('请选择 30 MB 以内的音频。')
      const bpm=+input.value
      if(!(bpm>=50&&bpm<=220))return tip('请输入 50 至 220 之间的原曲 BPM。')
      choose.disabled=true
      try{
        const buffer=await mixer.ctx.decodeAudioData(await raw.arrayBuffer())
        if(buffer.duration>300||buffer.duration<2)throw Error()
        put(DjAudio.track(buffer,bpm,raw.name.slice(0,60),'本机音频',3))
      }catch{tip('请用浏览器能解码的 2 秒至 5 分钟音频。')}
      finally{choose.disabled=false}
    }
    if(d.track.kind===3){
      button(box,'setGrid','将当前位置定为第一拍',()=>commitGrid(i,d.position()),'','metronome')
    }
    block(box,'djSmall','换曲后进入自由打碟。原速未知可先装盘，再点文件夹跟拍测速，可转动唱盘后再打开这里设置第一拍。')
  }
  function mode(useFree,mix=mixing){
    if(coach?.active)return tip('先停止合练或示范。')
    if(useFree===free&&(free||mix===mixing))return
    if(mixer.take)return tip('先停止录音，再切换模式。')
    stopReplay();dragEnd?.()
    if(free)freeTracks=decks().map(d=>d.track)
    free=useFree
    if(free){
      freeTracks.forEach((t,i)=>{if(t&&t.buffer!==decks()[i].track.buffer)decks()[i].load(t)})
      root.querySelectorAll('.djTarget').forEach(el=>el.classList.remove('djTarget'))
      current=null;sync()
    }else{
      if(mix!==mixing){selectCourse(mix);chapters()}
      go(progress.index,true)
    }
  }
  function chapterMap(group){
    if(coach.active)return tip('先停止合练或示范。')
    if(mixer.take)return tip('录音中，请先停止录音。')
    const box=popup('第 '+(group.index+1)+' 章 · '+group.title)
    const summary=block(box,'djSmall',progress.done.length+' / '+steps.length+' 已完成 · 选择一步开始练习')
    if(group.items[0].live){
      summary.textContent='先听四声预备拍，然后每小节做一个动作。历史最好 '+(progress.best||0)+' / 8。'
      button(box,'djJump'+group.items[0].index,'进入八小节合练',()=>{dismiss();go(group.items[0].index,true)},'djResume','play')
      coach.outline(box)
      return
    }
    if(!mixing&&group.index===6)button(box,'moreMix','拆开练习混音与转场',()=>{dismiss();mode(false,true)},'djResume','sliders-horizontal')
    if(group===finalGroup){
      summary.textContent='实战需要连续录制。先看一遍下面的动作，再从第一步开始。'
      button(box,'djStartSet','准备录制',()=>{dismiss();go(group.items[0].index,true)},'djResume','play')
    }
    const list=block(box,'djStepList')
    for(const s of group.items){
      const b=button(list,'djJump'+s.index,s.title,()=>{dismiss();go(s.index,true)})
      if(group===finalGroup&&s.number>1)b.disabled=true
      const n=block(b,'',pad2(s.number),'small');b.prepend(n)
      if(progress.done.includes(s.index))b.insertAdjacentHTML('beforeend',svg('check'))
      toggle(b,current===s)
    }
  }
  function check(key,event={}){
    if(free||!current||current.live||current.key!==key)return
    if(passed){
      if(/^(level|tempo|cross|filter|low|mid|trim)/.test(key)&&!current.check(mixer,event,stats)){
        passed=false;guide()
      }
      return
    }
    if(key==='disc0'){
      if(event.delta>0)stats.forward=true
      if(event.delta<0)stats.backward=true
    }
    if(key==='launch1'&&!event.elapsed)stats.armed=true
    if(!current.check(mixer,event,stats))return
    if(current.group===finalGroup&&current.number>=2&&current.number<=8&&!mixer.take)return
    passed=true
    if(!progress.done.includes(current.index))progress.done.push(current.index)
    save();guide()
  }
  function guide(){
    if(!current)return
    const g=current.group
    for(const section of groups){
      const b=$('djChapter'+section.index)
      const n=section.items.filter(x=>progress.done.includes(x.index)).length
      b.style.setProperty('--progress',100*n/section.items.length+'%')
      toggle(b,g===section)
      b.classList.toggle('djDone',n===section.items.length)
    }
    $('djCount').innerHTML='<span>第 '+(g.index+1)+' 章 · </span>'+current.number+' / '+g.items.length
    $('djTitle').textContent=current.title
    $('djAction').textContent=current.action
    $('djBeatBar').replaceChildren()
    $('djProgress').textContent=''
    if(!passed){
      const beats=current.checkListen||(current.key==='tap'?5:0)
      for(let i=0;i<beats;i++)block($('djBeatBar'),'','','i')
      drillMeter()
    }
    $('djNext').disabled=!passed
    $('djPrev').disabled=current.index===0||!!mixer.take
    $('djReset').disabled=!!mixer.take
    const next=drill===current?'回合练':current.index===steps.length-1?'自由打碟':current.number===g.items.length?'下一章':'下一步'
    $('djNext').innerHTML=next+svg('forward')
    $('djNext').title=next;$('djNext').setAttribute('aria-label',next)
    $('djGuide').classList.toggle('passed',passed)
    root.querySelectorAll('.djTarget').forEach(el=>el.classList.remove('djTarget'))
    if(!passed&&!(mixing&&current.checkListen))$(current.key)?.classList.add('djTarget')
    $('djReset').hidden=$('djPrev').hidden=$('djNext').hidden=!!current.live
    if(mixing)coach.update()
    const el=$('djChapter'+g.index),nav=el.parentElement
    nav.scrollLeft=el.offsetLeft-nav.offsetLeft-(nav.clientWidth-el.clientWidth)/2
  }
  function go(index,prepare=false){
    if(coach?.active)return
    if(mixer.take&&prepare)return tip('先停止录音，再恢复练习。')
    dragEnd?.();stopReplay()
    let step=steps[index]
    if(step!==drill)drill=null
    if(prepare&&step.group===finalGroup)step=finalGroup.items[0]
    if(prepare||current?.group!==step.group){
      mixer.stop();mixer.headphones(-1);mixer.cross(50)
      decks().forEach((d,i)=>d.load(records[i]))
      step.group.setup(mixer)
      for(const previous of step.group.items){
        if(previous===step)break
        previous.prepare(mixer)
      }
    }
    current=step;passed=false;stats={};tapTimes=[];$('tap').textContent='TAP'
    progress.index=step.index;save();sync();guide()
    requestAnimationFrame(()=>{
      if(!root.open||current!==step||!overlay.hidden||root.scrollHeight<=root.clientHeight)return
      const control=$(step.key).getBoundingClientRect(),area=root.getBoundingClientRect()
      const top=area.top+$('djGuide').offsetHeight+12
      if(control.top<top||control.bottom>area.bottom-10){
        root.scrollTop+=control.top-(top+area.bottom-control.height)/2
      }
    })
  }
  function advance(){
    if(!passed||current.live)return
    if(drill===current)return go(steps.length-1,true)
    if(current.index===steps.length-1)return mode(true)
    if(current.group===finalGroup&&current.number<=8&&!mixer.take)return go(finalGroup.items[0],true)
    go(current.index+1)
  }
  async function open(song,mix=false){
    if(root.open||capture||gear.recording||$('dialog').open||$('academy').open)return
    if(!(song?.tracks))song=null
    const id=++session
    selectCourse(mix)
    explorer.stop();releaseAll();halt(false);desk.closeTool()
    const ctx=audioContext()
    root.replaceChildren()
    block(root,'djLoading','正在准备两张练习唱片…')
    root.showModal()
    try{
      records=await DjAudio.originals()
      if(!root.open||session!==id)return
      mixer=new DjAudio.Mixer(ctx,records)
      free=!!song;current=null;passed=false;phaseFrame=null;view=[];lastFrame=0
      if(song){
        const audio=await renderBuffer(song,song.order,false)
        if(!root.open||session!==id)return
        const custom=DjAudio.track(audio,song.bpm,song.name,'我的作品',2)
        freeTracks=[custom,records[1]]
        decks()[0].load(custom);mixer.cross(0)
      }
      root.replaceChildren();shell()
      if(song){
        sync()
      }else{
        const target=progress.index
        if(target===0)go(0,true)
        else{
          current=steps[0]
          sync()
          guide()
        }
        if(target>0){
          const box=popup(mixing?'继续混音精练':'继续 DJ 跟练')
          block(box,'djSmall',progress.done.length+' / '+steps.length+' 已完成 · 第 '+(steps[target].group.index+1)+' 章')
          button(box,'resumeDJ','继续 · '+steps[target].title,()=>{dismiss();go(target,true)},'djResume','play')
          button(box,'beginDJ','从第一步重练',()=>{dismiss();go(0,true)},'','rotate-ccw')
          button(box,'mixNow','自由打碟',()=>{dismiss();mode(true)},'','disc-3')

        }
      }
      frameId=requestAnimationFrame(paint)
    }catch(e){console.error(e);close();report('唱片准备失败，请重新进入 DJ 台。')}
  }
  function close(){
    if(!root.open)return
    if(free&&mixer&&$('cross'))freeTracks=decks().map(d=>d.track)
    endPreview?.();dragEnd?.();coach?.dispose();coach=null;stopReplay();cancelAnimationFrame(frameId);session++
    if(mixer){finish();mixer.close()}
    root.close();root.replaceChildren();mixer=null;current=null
    if(['#dj','#dj-mix'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)
  }
  root.addEventListener('cancel',e=>{
    e.preventDefault()
    if($('resumeDJ'))close()
    else if(overlay?.isConnected&&!overlay.hidden)dismiss()
    else close()
  })
  root.addEventListener('pointerdown',wake,true)
  root.addEventListener('keydown',e=>{
    wake()
    if(!mixer||e.target.matches('input')||!overlay.hidden||e.repeat)return
    const key={a:'play0',b:'play1',q:'cue0',w:'cue1',t:'tap'}[e.key.toLowerCase()]
    if(key){e.preventDefault();$(key).click()}
  })
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden||!mixer)return
    if(endPreview)dismiss()
    stopAll()
  })
  window.addEventListener('pagehide',close)
  bind('openDJ',()=>open())
  window.djStudio={open,close}
  addEventListener('hashchange',()=>{
    if(!['#dj','#dj-mix'].includes(location.hash))return
    const mix=location.hash==='#dj-mix'
    if(root.open&&mixer&&overlay.hidden)mode(false,mix)
    else open(null,mix)
  })
  if(location.hash==='#dj-mix'||document.body.hasAttribute('data-dj-mix'))open(null,true)
  else if(location.hash==='#dj'||document.body.hasAttribute('data-dj'))open()
})()
