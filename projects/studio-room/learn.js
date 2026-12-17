// A practice session owns its own choices and audio graph. The free room is only
// updated by the explicit, undoable hand-off at the end.
;(()=>{
  const {chapters,steps,byId,builtin,pcm,samplesOf,transients,crop,compose,plan}=firstSong
  const root=$('academy'),key='studio02.firstSong.1'
  const {make,button}=desk
  const tag=(parent,cls,s='',type='div')=>{
    const e=make(type,cls,parent);e.textContent=s;return e
  }
  function btn(parent,cls,id,icon,label,fn){
    const e=button(parent,'',fn,cls)
    if(id)e.id=id
    if(icon)e.innerHTML=svg(icon)
    if(label)tag(e,'',label,'span')
    return e
  }
  const mark=(e,label)=>{e.title=label;e.setAttribute('aria-label',label);return e}
  const visual=(parent,i,delivery=false)=>{
    const frame=make('span','artwork',parent)
    const img=$(delivery?'deliveryArt':'devicesArt').cloneNode()
    img.removeAttribute('id');img.draggable=false
    img.style.left=i%2?'-100%':'0';img.style.top=i<2?'0':'-100%'
    frame.append(img)
  }
  function range(parent,id,label,lo,hi,value,fn){
    const el=mark(make('input','learnRange',parent,id),label)
    el.type='range';el.min=lo;el.max=hi;el.value=value
    el.oninput=()=>fn(+el.value)
    return el
  }
  let state={index:0,answers:{}},stored=true
  try{
    const saved=JSON.parse(localStorage.getItem(key))
    if(saved&&steps[saved.index]&&saved.answers&&typeof saved.answers==='object'){
      if(saved.take?.data) samplesOf(saved.take)
      state=saved
    }
  }catch{stored=false}
  let a=state.answers,stepNow,stage,feedback,nextBtn,version=0,dispose,frameHook,noteInput,activePart
  let playingJob=null,recording=null,clipMemo,offlineCache
  const done=step=>Object.hasOwn(a,step.id)
  const completed=()=>steps.filter(done).length
  const source=()=>state.take||builtin
  const material=()=>{
    const data=samplesOf(source())
    const hits=transients(data),hit=hits[a.pick]||hits[0]
    const start=a.in??hit.lo,end=a.out??hit.hi
    return {data,hits,hit,start,end}
  }
  function clip(){
    if(!clipMemo){
      const {data,start,end}=material()
      clipMemo={name:source().name,data:pcm(crop(data,start,end,a.fade||24))}
    }
    return clipMemo
  }
  const piece=(index=stepNow.index)=>compose(a,clip(),index)
  const fullSong=()=>piece(Infinity)
  function save(){
    try{localStorage.setItem(key,JSON.stringify(state));stored=true}
    catch{stored=false}
    if($('lessonSave'))$('lessonSave').textContent=stored?'进度存于本机':'仅本次有效'
  }
  function resetResults(){
    offlineCache=null
    for(const id of ['peak','review','wav','save','finish'])delete a[id]
  }
  function storeChoice(id,val){
    if(a[id]!==val){
      if(['source','pick','in','out','fade'].includes(id)){
        clipMemo=null
        const order=['source','raw','pick','in','out','compare','fade','cut','pad']
        for(const name of order.slice(order.indexOf(id)+1))delete a[name]
      }
      if(id==='name'){delete a.save;delete a.wav;delete a.finish}
      else if(!['save','wav','peak','review','finish'].includes(id))resetResults()
      a[id]=val
    }
  }
  function hint(message,bad=false){
    feedback.textContent=message;feedback.classList.toggle('warn',bad)
  }
  function complete(value=true,message){
    storeChoice(stepNow.id,value)
    save();progress()
    hint(message||stepNow.why)
  }
  function progress(){
    const total=completed(),ready=done(stepNow)
    $('lessonTotal').textContent=total+' / '+steps.length
    $('lessonProgress').style.width=total/steps.length*100+'%'
    for(const c of chapters){
      const n=c.items.filter(done).length,el=$('lessonChapter'+c.index)
      el.classList.toggle('complete',n===c.items.length)
      el.style.setProperty('--filled',n/c.items.length*100+'%')
      el.querySelector('small').textContent=n+' / '+c.items.length
    }
    if(nextBtn){
      nextBtn.disabled=!ready
      root.classList.toggle('achieved',ready)
      for(const dot of root.querySelectorAll('[data-lesson]'))dot.classList.toggle('done',done(steps[+dot.dataset.lesson]))
    }
  }
  function unlockAudio(){
    const ctx=audioContext()
    if(ctx.state==='suspended')void ctx.resume()
    return ctx
  }
  function stop(){
    const j=playingJob
    if(!j)return
    playingJob=null;cancelAnimationFrame(j.frame)
    j.cleanup()
    j.control?.classList.remove('auditioning')
    if(j.control)toggle(j.control,false)
    root.classList.remove('hearing')
    frameHook?.(-1,0,null)
  }
  function monitor(control,ctx,start,duration,cleanup,after,graph,onFrame){
    const job=playingJob={control,cleanup,graph}
    if(control){control.classList.add('auditioning');toggle(control,true)}
    root.classList.add('hearing')
    function tick(){
      if(playingJob!==job)return
      const time=Math.max(0,ctx.currentTime-start)
      const ratio=Math.min(1,time/duration)
      root.style.setProperty('--time',ratio*100+'%')
      onFrame?.(time,ratio)
      frameHook?.(time,ratio,graph)
      if(time>=duration){stop();after?.()}
      else job.frame=requestAnimationFrame(tick)
    }
    tick()
  }
  function bufferSound(data,control,after){
    stop()
    const ctx=unlockAudio(),node=ctx.createBufferSource(),gain=ctx.createGain()
    const buffer=ctx.createBuffer(1,data.length,SR)
    buffer.copyToChannel(data,0);node.buffer=buffer
    gain.gain.value=.58;node.connect(gain).connect(ctx.destination)
    const time=ctx.currentTime
    node.start(time)
    monitor(control,ctx,time,data.length/SR,()=>{node.stop();node.disconnect()},after)
  }
  function audition(song,order,control,after,clicks=false){
    stop()
    const ctx=unlockAudio(),graph=mix(ctx,song,true)
    const start=ctx.currentTime+.045,bar=240/song.bpm
    order.forEach((b,i)=>{
      for(let s=0;s<16;s++)graph.play(song,b,s,start+i*bar+positionTime(song,s),clicks)
    })
    monitor(control,ctx,start,bar*order.length,()=>graph.close(),after,graph)
    return graph
  }
  function triggerNote(track,notes,duration=.65){
    stop()
    const ctx=unlockAudio(),song=fullSong(),graph=mix(ctx,song,true)
    const at=ctx.currentTime+.005
    notes.forEach(n=>graph.sound(song.tracks[track],track,n,100,at,duration))
    monitor(null,ctx,at,duration+.2,()=>graph.close(),null,graph)
  }
  function playButton(parent,caption,play,id='tryPlay'){
    const b=btn(parent,'hear',id,'play',caption,()=>{
      if(playingJob?.control===b)stop()
      else play(b)
    })
    return b
  }
  function listenLoop(parent,index=stepNow.index){
    return playButton(parent,'听这一小节',b=>audition(piece(index),[2],b))
  }
  function scaleTime(n){return (n/SR).toFixed(2)+' s'}
  function waveform(parent,data,start=0,end=data.length){
    const wrap=make('div','takeWave',parent)
    const canvas=make('canvas','',wrap)
    canvas.width=1320;canvas.height=230
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#96ecd4'
    for(let i=0;i<330;i++){
      let peak=0
      for(let j=start+Math.floor(i*(end-start)/330);j<start+(i+1)*(end-start)/330;j++)peak=Math.max(peak,Math.abs(data[j]))
      const size=peak*132+1
      ctx.fillRect(i*4,115-size,3,size*2)
    }
    return wrap
  }
  function playLine(wrap){
    const marker=make('i','learnHead',wrap)
    marker.hidden=true
    frameHook=(time,ratio)=>{
      marker.hidden=time<0
      marker.style.left=ratio*100+'%'
    }
  }
  function grooveBars(parent,song,order){
    const bars=make('div','grooveBars',parent)
    order.forEach((b,i)=>{
      const col=make('div','part'+b,bars)
      tag(col,'',banks[b],'b')
      song.tracks.forEach(t=>{
        const lane=make('div','',col)
        t.banks[b].forEach((event,n)=>{
          if(!event)return
          const line=make('i','',lane)
          line.style.left=n*6.25+'%';line.style.width=Math.min(100-n*6.25,Math.min(4,event.gate)*5.6)+'%'
        })
      })
    })
    playLine(bars)
    return bars
  }

  function drawListen(s){
    const song=s.reference?fullSong():piece()
    const order=s.reference?[1,2]:s.transition?[1,2]:s.whole?song.order:s.twice?[2,2]:[2]
    const box=make('div','listenUnit',stage)
    const record=btn(box,'record','listenRecord',null,null,()=>start.click())
    mark(record,'播放或停止');visual(record,3)
    const display=make('div','listenDisplay',box)
    tag(display,'displayLabel',s.clicks?'节拍器':s.reference?'参考片段':song.name)
    if(s.clicks){
      const count=make('div','countLights',display)
      for(let i=1;i<=4;i++)tag(count,'',i,'b')
      frameHook=(time,ratio)=>Array.from(count.children).forEach((el,j)=>el.classList.toggle('now',time>=0&&j===Math.floor(ratio*4)))
    }else grooveBars(display,song,order)
    const row=make('div','learnActions',display)
    const start=playButton(row,s.clicks?'听四拍':s.whole?'听整首':'播放',b=>audition(song,order,b,()=>complete(),!!s.clicks))
    tag(row,'readout',song.bpm+' BPM  ·  '+(order.length*240/song.bpm).toFixed(1)+' s')
  }
  function tempo(){
    const parent=make('div','choiceGrid',stage)
    for(const [bpm,name] of [[88,'松弛'],[100,'轻快'],[112,'活泼']]){
      const b=btn(parent,'tempoChoice','choose'+bpm,'metronome',null,()=>{
        const song=project(false);song.bpm=bpm
        Array.from(parent.children).forEach(el=>el.classList.toggle('chosen',el===b))
        audition(song,[0],b,()=>complete(bpm,'选好 '+bpm+' BPM。后面的鼓、低音和旋律都会跟着这个速度走。'),true)
      })
      tag(b,'',bpm,'strong');tag(b,'','BPM · '+name,'small')
      b.classList.toggle('chosen',a.tempo===bpm)
    }
  }
  function install(take){
    stop()
    delete a.source
    state.take=take
    complete(take?'own':'builtin','已保留原声。下一步先听，找出最干净的一下。')
    const result=make('div','selectedTake',stage)
    stage.replaceChildren(result)
    tag(result,'displayLabel',source().name)
    const data=samplesOf(source())
    waveform(result,data)
    btn(result,'quietKey','changeSource','rotate-ccw','换一个声音',()=>go(stepNow.index))
  }
  async function loadFile(file,number){
    if(!file||number!==version)return
    if(file.size>25000000||!file.size)return hint('请选择一段小于 25 MB 的非空音频。',true)
    try{
      const audio=await unlockAudio().decodeAudioData(await file.arrayBuffer())
      if(number!==version)return
      if(audio.duration<.08)throw Error()
      install({name:(file.name||'麦克风录音').slice(0,54)+(audio.duration>8?' · 前 8 秒':''),data:toSample(audio)})
    }catch{if(number===version){drawSource();hint('没有听清。换一段有明显敲击声的音频，或直接使用练习素材。',true)}}
  }
  function stopMic(keep=false){
    const job=recording
    if(!job)return
    recording=null;job.keep=keep
    cancelAnimationFrame(job.frame);clearTimeout(job.timer)
    job.input?.disconnect()
    if(job.recorder?.state==='recording')job.recorder.stop()
    job.stream?.getTracks().forEach(t=>t.stop())
  }
  async function prepareMic(){
    stop()
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return hint('这里无法录音。请使用练习素材或导入文件。',true)
    const job=recording={keep:false},number=version
    stage.replaceChildren()
    const box=make('div','micPractice',stage)
    const heading=tag(box,'displayLabel','正在请求麦克风权限…')
    const line=make('div','micLevel',box),level=make('i','',line)
    const row=make('div','learnActions',box)
    btn(row,'quietKey','cancelTake','back','重选',()=>{stopMic();drawSource()})
    try{
      const ctx=unlockAudio()
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,autoGainControl:false,noiseSuppression:false}})
      if(recording!==job||number!==version||document.hidden){stream.getTracks().forEach(t=>t.stop());return}
      job.stream=stream;job.input=ctx.createMediaStreamSource(stream)
      const analyser=ctx.createAnalyser(),data=new Float32Array(1024)
      analyser.fftSize=data.length;job.input.connect(analyser)
      heading.textContent='试敲一下，观察电平条'
      hint('关掉背景音乐。把麦克风放在一臂以内，电平冲到红色时就离远一点。')
      const start=btn(row,'hear','startTake','circle','开始录音',()=>{
        const chunks=[]
        const recorder=job.recorder=new MediaRecorder(stream)
        recorder.ondataavailable=e=>chunks.push(e.data)
        recorder.onstop=()=>{
          if(recording===job)stopMic()
          if(job.keep)void loadFile(new Blob(chunks,{type:recorder.mimeType}),number)
        }
        recorder.onerror=()=>{if(recording===job){stopMic();drawSource();hint('录音中断，请重新录制。',true)}}
        recorder.start()
        job.started=performance.now();job.timer=setTimeout(()=>stopMic(true),8000)
        start.remove()
        btn(row,'hear','keepTake','square','停止并保留',()=>stopMic(true))
        hint('先安静半秒，再敲三次。每次间隔约一秒，让尾音自己消失。')
      })
      start.disabled=true
      const read=()=>{
        if(recording!==job)return
        analyser.getFloatTimeDomainData(data)
        let peak=0
        for(const x of data)peak=Math.max(peak,Math.abs(x))
        level.style.clipPath='inset(0 '+clamp(-36*Math.log10(peak||.0001),0,100)+'% 0 0)'
        if(peak>.006)start.disabled=false
        if(job.started)heading.textContent='录音中 · '+((performance.now()-job.started)/1000).toFixed(1)+' / 8 s'
        else if(peak>.94)heading.textContent='太响了，试着离远一些'
        else if(!start.disabled)heading.textContent='收到声音，可以开始录音'
        job.frame=requestAnimationFrame(read)
      }
      read()
    }catch{
      if(recording!==job)return
      stopMic();drawSource();hint('麦克风不可用。可以换用内置素材，或导入已有的录音。',true)
    }
  }
  function drawSource(){
    stage.replaceChildren()
    const row=make('div','choiceGrid',stage)
    const builtinKey=btn(row,'takeChoice','useDemo',null,null,()=>install(null))
    visual(builtinKey,0)
    tag(builtinKey,'','练习素材','b');tag(builtinKey,'','三下敲击 · 推荐','small')
    const rec=btn(row,'takeChoice','recordSource','mic','自己录',prepareMic)
    tag(rec,'','试音后录制','small')
    const input=make('input','',stage,'lessonFile')
    input.type='file';input.accept='audio/*';input.hidden=true
    const number=version
    input.onchange=()=>{void loadFile(input.files[0],number);input.value=''}
    const upload=btn(row,'takeChoice','loadSource','upload','导入音频',()=>input.click())
    tag(upload,'','取前 8 秒','small')
  }

  function drawSample(s){
    const {data,hits,hit,start,end}=material()
    if(s.id==='pad'){
      let count=0
      const button=btn(stage,'learnPad','strike','audio-lines','Perc',()=>{
        bufferSound(samplesOf(clip()),button)
        if(++count>=2)complete()
        else hint('再敲一次，听它从同一个起点重新响起。')
      })
      return
    }
    const box=make('div','samplePractice',stage)
    const label=make('div','sampleTitle',box)
    tag(label,'displayLabel',source().name)
    const timing=tag(label,'readout',scaleTime(data.length))
    const editing=['in','out'].includes(s.id)
    const lo=editing?hit.start:0,hi=editing?hit.end:data.length
    const wrap=waveform(box,data,lo,hi)
    const actions=make('div','learnActions',box)
    const percent=v=>100*(v-lo)/(hi-lo)+'%'
    if(s.id==='raw'){
      playLine(wrap)
      playButton(actions,'听原声',b=>bufferSound(data,b,()=>complete()))
      return
    }
    if(s.id==='pick'){
      hits.forEach((h,i)=>{
        const b=btn(wrap,'pickRegion','hit'+i,null,''+(i+1),()=>{
          bufferSound(data.slice(h.start,h.end),b)
          for(const el of wrap.querySelectorAll('button'))toggle(el,el===b)
          complete(i,'已选第 '+(i+1)+' 段。下一步会放大这段波形。')
        })
        b.style.left=percent(h.start);b.style.width=percent(h.end-h.start)
        toggle(b,a.pick===i)
      })
      tag(actions,'readout',hits.length+' 段可选 · 点波形试听')
      return
    }
    const selection=make('div','learnSelection',make('div','trimMask',wrap))
    let left=start,right=s.id==='in'?hi:end
    function paint(){
      selection.style.left=percent(left);selection.style.right=(100-(right-lo)/(hi-lo)*100)+'%'
      timing.textContent=scaleTime(left)+' → '+scaleTime(right)
    }
    paint()
    if(editing){
      const isLeft=s.id==='in'
      const expected=isLeft?hit.lo:hit.hi
      const low=isLeft?lo:Math.max(start+1,hit.pos+1),high=isLeft?hit.pos:hi
      const min=isLeft?Math.max(low,hit.pos-Math.floor(SR*.06)):Math.max(low,Math.floor(hit.pos+(expected-hit.pos)*.42))
      const max=isLeft?high:Math.min(hi,Math.floor(expected+(hi-expected)*.8))
      function apply(x){
        stop()
        if(isLeft)left=x
        else right=x
        paint()
        if(x<min||x>max){
          if(done(s)){delete a[s.id];clipMemo=null;progress();save()}
          hint(x<min?(isLeft?'还有一段空白，再往右一点。':'尾音切得太短，往右留一点。'):'再向左一点，避开后面的空白。',true)
        }else complete(x,isLeft?'起点已对齐。点试听，确认敲击开头足够清晰。':'尾音保留下来了。点试听，检查收尾是否自然。')
      }
      const target=make('div','cutTarget',wrap)
      target.style.left=percent(min);target.style.width=Math.max(1,(max-min)*100/(hi-lo))+'%'
      const handle=range(wrap,'cutHandle',isLeft?'采样起点':'采样终点',lo,hi,a[s.id]??(isLeft?lo:hi),x=>{
        const limited=clamp(x,low,high);handle.value=limited;apply(limited)
      })
      handle.style.setProperty('--dir',isLeft?1:-1)
      if(!done(s)){if(isLeft)left=lo;else right=hi;paint()}
      playButton(actions,'试听',b=>bufferSound(data.slice(left,right),b))
      btn(actions,'quietKey','snapCut','scissors',isLeft?'贴近起音':'贴近尾音',()=>{handle.value=expected;apply(expected)})
      if(high-low<4)hint('录音已经紧贴边界。点下方的贴近按钮确认位置。')
    }else if(s.id==='compare'){
      selection.classList.add('static')
      compare(actions,['原声','选段'],(i,b,after)=>bufferSound(i?data.slice(start,end):data,b,after))
    }else if(s.id==='fade'){
      for(const ms of [8,48]){
        const b=playButton(actions,ms===8?'短淡出 · 8 ms':'柔和 · 48 ms',control=>{
          const smooth=crop(data,start,end,ms)
          bufferSound(smooth,control,()=>complete(ms))
          for(const item of actions.children)item.classList.toggle('chosen',item===b)
        },'fade'+ms)
        b.classList.toggle('chosen',a.fade===ms)
      }
    }else{
      btn(actions,'hear','applyCut','scissors','剪到打击垫',()=>{
        bufferSound(samplesOf(clip()),null)
        complete(true,'已放到 Perc。剪好的声音长 '+scaleTime(end-start)+'，可以反复敲响。')
      })
    }
  }
  function compare(parent,labels,play){
    const tried=new Set()
    labels.forEach((name,i)=>{
      playButton(parent,name,b=>play(i,b,()=>{
        tried.add(i);b.classList.add('chosen')
        if(tried.size===2)complete()
        else hint('再听一次「'+labels[1-i]+'」，留意两次的区别。')
      }),'compare'+i)
    })
  }
  function beats(s){
    const panel=make('div','beatLesson',stage)
    if(s.type==='divide'){
      const line=make('div','subdivisions',panel)
      for(let i=1;i<=4;i++){
        const beat=tag(line,'',i)
        for(let j=0;j<4;j++)make('i','',beat)
      }
      const b=btn(panel,'hear','divideBeats','layout-grid','每拍分成 4 格',()=>{line.classList.add('split');complete()})
      if(done(s))line.classList.add('split')
      return
    }
    function draw(){
      panel.replaceChildren()
      const song=piece(),strips=[]
      for(const i of [0,3,2]){
        const [name,icon,color]=channels[i]
        const row=make('div','lBeats',panel)
        row.style.setProperty('--track',color)
        const label=btn(row,'drumLabel',null,icon,name,()=>triggerNote(i,[60]))
        mark(label,'试听 '+name)
        const steps=[]
        for(let k=0;k<16;k++){
          const note=song.tracks[i].banks[2][k]
          const target=s.track===i&&s.cell===k
          const key=btn(row,'beatKey'+(target?' focusKey':''),'step'+i+'x'+k,null,null,()=>{
            triggerNote(i,[60])
            if(!target){hint('这是 '+name+' 第 '+(k+1)+' 格。试试发光的格子。',true);return}
            complete();draw()
          })
          mark(key,name+' 第 '+(k+1)+' 格')
          if(k%4===0)tag(key,'',k/4+1,'small')
          if(target&&!note)key.insertAdjacentHTML('beforeend',svg('plus'))
          toggle(key,!!note);steps.push(key)
          if(note)key.style.setProperty('--velocity',note.velocity/108)
        }
        strips.push(steps)
      }
      frameHook=time=>{
        const now=time<0?-1:Math.floor(time/stepTime(song))%16
        strips.forEach(strip=>strip.forEach((el,k)=>el.classList.toggle('tickOn',k===now)))
      }
      listenLoop(panel)
    }
    draw()
  }
  function pitch(s){
    if(s.type==='ear'){
      const lower=a.lower??(Math.random()<.5?0:1)
      const cards=make('div','earChoices',stage),tried=new Set()
      for(const i of [0,1]){
        const box=make('div','earCard',cards)
        const name=['A','B'][i]
        const play=btn(box,'earButton','tone'+i,'volume-2','听 '+name,()=>{
          triggerNote(4,[i===lower?36:48])
          tried.add(i);play.classList.add('chosen')
        })
        btn(box,'quietKey','lower'+i,null,name+' 更低',()=>{
          if(tried.size<2)return hint('先把 A 和 B 各听一遍。',true)
          if(i!==lower)return hint('这个音高了一个八度。试着哼另一个音。',true)
          box.classList.add('correct');complete(lower,'听出来了！低的是 C2，高的是 C3，它们相差一个八度。')
        })
      }
      return
    }
    if(s.type==='length'){
      const box=make('div','lengthEditor',stage)
      const row=make('div','noteLengths',box)
      const bars=['C2','G2'].map(name=>tag(row,'',name))
      const label=tag(box,'readout','')
      function paint(n){
        label.textContent=n+' 格'
        bars.forEach(bar=>bar.style.width=n*6.25+'%')
        $('gateHandle').style.setProperty('--position',n/8*100+'%')
      }
      const handle=range(row,'gateHandle','低音的音长',1,8,a.length||7,n=>{
        paint(n)
        const song=compose({...a,length:n},clip(),s.index)
        audition(song,[2],null)
        if(n>=2&&n<=4)complete(n)
        else{delete a.length;progress();save();hint(n<2?'稍微长一点，试试两格。':'听低音的尾巴，向左拖到 2 至 4 格。',true)}
      })
      paint(+handle.value)
      playButton(box,'听一小节',b=>audition(compose({...a,length:+handle.value},clip(),s.index),[2],b))
      return
    }
    const start=s.track===4?36:s.track===5?60:72,targets=s.pitches||[s.pitch]
    const box=make('div','keyLesson',stage)
    const row=make('div','smallPiano',box)
    const keys=[]
    const label=tag(box,'readout','')
    function paint(){
      const selected=piece().tracks[s.track].banks[2][s.cell]?.notes||[]
      keys.forEach(([b,n])=>toggle(b,selected.includes(n)))
      label.textContent=selected.length?selected.map(nameOf).join('   +   '):'♪  '+targets.map(nameOf).join('  /  ')
    }
    noteInput=n=>{
      if(!targets.includes(n)){
        triggerNote(s.track,[n])
        hint('你弹了 '+nameOf(n)+'。再试试 '+targets.map(nameOf).join('、')+'。',true)
        return
      }
      complete(n)
      const notes=piece().tracks[s.track].banks[2][s.cell].notes
      triggerNote(s.track,notes,.95);paint()
    }
    let whites=0
    for(let n=start;n<=start+12;n++){
      const sharp=nameOf(n).includes('#')
      const b=btn(row,sharp?'ebony':'ivory','learnKey'+n,null,sharp?'':nameOf(n),()=>noteInput(n))
      mark(b,nameOf(n))
      if(sharp)b.style.left=whites/8*100+'%'
      else whites++
      if(targets.includes(n))b.classList.add('targetNote')
      keys.push([b,n])
    }
    paint();listenLoop(box)
  }

  function layers(s){
    const grid=make('div','layerGrid',stage)
    for(const [i,name] of ['开头','律动','主题','结尾'].entries()){
      const part=make('div','layer part'+i,grid)
      btn(part,'partPlay','listenPart'+i,'play',banks[i]+' · '+name,()=>audition(piece(),[i],null))
      const rows=i===3?['收尾']:['鼓组','低音','旋律']
      for(const [n,label] of rows.entries()){
        const active=i===s.part&&(i===3||s.layer===n)
        const b=btn(part,'layerKey',active?'addLayer':'',null,label,()=>{
          if(!active)return hint('这次操作 '+banks[s.part]+' 列，点虚线框里的音块。')
          complete()
          b.classList.remove('target');toggle(b,true)
          audition(piece(),[s.part],null)
        })
        const on=(i<s.part||i===s.part&&(done(s)||n<s.layer))&&(n<=i||i===3)
        toggle(b,on);b.disabled=!active
        b.classList.toggle('target',active&&!done(s))
      }
    }
  }
  function arrange(s){
    const box=make('div','arrangeLesson',stage)
    const choices=make('div','clipLibrary',box)
    const slots=make('div','eightSlots',box)
    const song=piece()
    const tiles=[]
    function add(i){
      if(i!==s.part){hint('这是 '+banks[i]+'。听听它的层次，这一步要放的是 '+banks[s.part]+'。',true);audition(song,[i],null);return}
      complete()
      paint()
      audition(piece(),[i],null)
    }
    let drag
    function clear(){
      drag?.clone.remove();drag=null
      slots.classList.remove('dropping')
    }
    dispose=clear
    for(let i=0;i<4;i++){
      const b=btn(choices,'partCard part'+i,'pickPart'+i,null,banks[i],()=>add(i))
      const lanes=make('div','partLines',b)
      for(let n=0;n<(i===3?1:i+1);n++)make('i','',lanes)
      let suppress=false
      b.addEventListener('click',e=>{if(suppress&&e.detail)e.stopImmediatePropagation()},true)
      b.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return
        b.setPointerCapture(e.pointerId);suppress=false
        b.onpointermove=m=>{
          if(!drag&&Math.hypot(m.clientX-e.clientX,m.clientY-e.clientY)<6)return
          if(!drag){
            suppress=true;drag={clone:tag(root,'floatingPart part'+i,banks[i])}
          }
          drag.clone.style.left=m.clientX+'px';drag.clone.style.top=m.clientY+'px'
          slots.classList.toggle('dropping',slots.contains(document.elementFromPoint(m.clientX,m.clientY)))
        }
        b.onpointerup=u=>{
          b.onpointermove=null
          if(drag&&slots.contains(document.elementFromPoint(u.clientX,u.clientY)))add(i)
          clear()
        }
        b.onlostpointercapture=()=>{b.onpointermove=null;clear()}
      }
    }
    for(let i=0;i<8;i++)tiles.push(tag(slots,'orderTile',''))
    function paint(){
      tiles.forEach((t,i)=>{
        const active=i<s.slot||i===s.slot&&done(s)
        t.className='orderTile '+(active?'part'+plan[i]:i===s.slot?'slotTarget':'')
        t.textContent=active?banks[plan[i]]:i===s.slot?'+':''
        tag(t,'',i+1,'small')
      })
    }
    paint()
    playButton(box,'听已有段落',b=>audition(piece(),piece().order,b))
  }

  function mixDesk(s){
    const song=piece()
    const box=make('div','mixLesson',stage)
    if(s.id==='ab'){
      grooveBars(box,song,[2])
      const actions=make('div','learnActions',box)
      compare(actions,['混音前','混音后'],(i,b,next)=>audition(i?song:piece(byId.solo.index),[2],b,next))
      return
    }
    if(s.id==='peak'){
      const display=tag(box,'peakNumber','— dBFS')
      const meter=make('div','micLevel',box),level=make('i','',meter)
      const controls=make('div','learnActions',box)
      const out=tag(controls,'readout','总音量 '+song.master)
      const slider=range(controls,'masterPractice','总音量',10,100,song.master,v=>{
        song.master=v;a.master=v;out.textContent='总音量 '+v
        display.textContent='— dBFS';level.style.clipPath='inset(0 100% 0 0)';resetResults();save();progress()
      })
      const scan=btn(controls,'hear','measure','audio-lines','扫描',async()=>{
        const id=version
        slider.disabled=scan.disabled=true
        display.textContent='检测中…'
        try{
          const buffer=await renderBuffer(song,song.order,false)
          if(id!==version)return
          let peak=0
          for(let i=0;i<2;i++){
            const values=buffer.getChannelData(i)
            for(const n of values)peak=Math.max(peak,Math.abs(n))
          }
          const db=20*Math.log10(peak||1e-9)
          display.textContent=db.toFixed(1)+' dBFS'
          level.style.clipPath='inset(0 '+clamp(-db*3,0,100)+'% 0 0)'
          if(db>-1)hint('峰值偏高。把总音量调低一些，再扫描。',true)
          else if(db<-22)hint('声音很轻，把总音量调高一些再扫描。',true)
          else{offlineCache=buffer;complete(true,'峰值留有余量。下一步完整回听，最后用耳朵判断。')}
        }catch{if(id===version)hint('无法离线分析，请关闭其他音频页面后重试。',true)}
        finally{slider.disabled=scan.disabled=false}
      })
      return
    }
    const strips=make('div','learnStrips',box)
    const meters=[]
    const soloStep=s.id==='solo'||s.id==='together'
    song.tracks[3].solo=s.id==='solo'?done(s):s.id==='together'&&!done(s)
    function play(restart=false){
      if(restart||!playingJob)audition(song,[2,2,2,2],$('tryPlay'))
      else playingJob.graph?.sync(song)
    }
    const param=s.track===-1?song.rack:song.tracks[s.track]
    const columns=[0,3,2,4,5,6,-1]
    for(const i of columns){
      const t=song.tracks[i],focus=soloStep?i===3:i===s.track
      const strip=make('div','learnStrip'+(focus?' inFocus':''),strips)
      strip.style.setProperty('--track',i===-1?'#ffcd88':channels[i][2])
      tag(strip,'',i===-1?'混响':channels[i][0],'b')
      const fader=make('div','learnFader',strip)
      const pan=s.prop==='pan'&&focus
      const out=tag(strip,'channelRead',i===-1?song.rack.space:pan?t.pan:t.level,'output')
      if(soloStep&&focus){
        const solo=btn(fader,'soloKey','isolate',null,'S',()=>{
          song.tracks[3].solo=!song.tracks[3].solo
          toggle(solo,song.tracks[3].solo)
          play(true)
          if(song.tracks[3].solo===(s.id==='solo'))complete()
          else{delete a[s.id];save();progress();hint(s.action)}
        })
        toggle(solo,song.tracks[3].solo)
        mark(solo,'独奏采样')
      }else{
        const value=pan?t.pan:i===-1?song.rack.space:t.level
        const input=range(fader,focus?'practiceSlider':'',pan?'踩镲声像':i===-1?'混响':channels[i][0]+' 音量',pan?-100:0,i===-1?50:100,value,v=>{
          param[s.prop]=v
          out.textContent=pan?(v<0?'L ':'R ')+Math.abs(v):v
          if(pan)fader.style.setProperty('--rot',v*1.35+'deg')
          play()
          if(v>=s.min&&v<=s.max)complete(v)
          else{
            delete a[s.id];resetResults();progress();save()
            hint(v<s.min?(pan?'再往右一点。':'再推高一点。'):(pan?'往左回一点。':'再降一点。'),true)
          }
        })
        input.disabled=!focus
        if(pan){
          fader.classList.add('rotary')
          fader.style.setProperty('--rot',value*1.35+'deg')
          make('i','practiceKnob',fader)
          // The visible knob supports horizontal and vertical drags; the native
          // range behind it still provides arrow keys and screen reader control.
          const surface=make('div','rotarySurface',fader)
          surface.onpointerdown=e=>{
            if(e.button!==0||!e.isPrimary)return
            e.preventDefault();input.focus({preventScroll:true})
            surface.setPointerCapture(e.pointerId)
            const old=+input.value
            surface.onpointermove=move=>{
              if(move.pointerId!==e.pointerId)return
              input.value=clamp(old+Math.round(move.clientX-e.clientX+e.clientY-move.clientY),-100,100)
              input.oninput()
            }
            surface.onlostpointercapture=()=>{surface.onpointermove=null}
          }
        }
      }
      if(t)meters.push([i,make('i','',make('div','trackPeak',fader))])
    }
    const buf=new Float32Array(512)
    frameHook=(time,ratio,graph)=>{
      meters.forEach(([idx,meter])=>{
        let peak=0
        if(graph){
          graph.trackMeters[idx].getFloatTimeDomainData(buf)
          for(const n of buf)peak=Math.max(peak,Math.abs(n))
        }
        meter.style.clipPath='inset('+clamp(-35*Math.log10(peak||.0001),0,100)+'% 0 0)'
      })
    }
    playButton(box,'边听边调',b=>audition(song,[2,2,2,2],b))
  }
  function nameSong(){
    const box=make('div','nameSong',stage)
    const field=make('input','',box,'songTitle')
    field.placeholder='我的第一首歌';field.maxLength=48;field.value=a.name||''
    mark(field,'作品名')
    field.oninput=()=>{
      const title=field.value.trim()
      if(title)complete(title)
      else{delete a.name;delete a.save;delete a.wav;delete a.finish;progress();save();hint('作品名需要至少一个字。',true)}
    }
    const row=make('div','learnActions',box)
    for(const caption of ['桌上的节拍','雨后散步','午后八小节']){
      btn(row,'quietKey',null,'disc-3',caption,()=>{field.value=caption;field.oninput()})
    }
  }
  async function output(format,el){
    const song=fullSong(),id=version
    el.disabled=true
    try{
      let blob
      if(format===0){
        blob=offlineCache?wave(offlineCache):await bounce(song,song.order,false)
      }else if(format===1)blob=makeMidi(song)
      else if(format===2)blob=await packageSong(song,label=>{if(version===id)hint(label)})
      else blob=new Blob([JSON.stringify(song)],{type:'application/json'})
      if(id!==version)return
      download(blob,['-Mix.wav','.mid','-Session.zip','.studio.json'][format],song.name)
      const message='已生成 '+song.name+' · '+(blob.size>1048576?(blob.size/1048576).toFixed(1)+' MB':Math.ceil(blob.size/1024)+' KB')
      complete(true,message)
    }catch{if(id===version)hint('生成失败，请重试或先保存工程。',true)}
    finally{el.disabled=false}
  }
  function delivery(s){
    const group=make('div','deliveryLesson',stage)
    const song=fullSong()
    if(s.type==='export'){
      const card=btn(group,'singleDelivery','downloadWork',null,null,()=>output(s.format,card))
      visual(card,s.format,true)
      tag(card,'',song.name,'b')
      tag(card,'readout',s.format===0?'WAV · 44.1 kHz':'.studio.json')
      card.insertAdjacentHTML('beforeend',svg('download'))
      return
    }
    const shelf=make('div','finalShelf',group)
    for(const [i,title] of ['WAV','MIDI','分轨 ZIP','工程'].entries()){
      const card=btn(shelf,'finalCard','takeHome'+i,null,null,()=>output(i,card))
      visual(card,i,true);tag(card,'',title,'b')
    }
    const row=make('div','learnActions',group)
    playButton(row,'回听',b=>audition(song,song.order,b,()=>complete()))
    btn(row,'quietKey','toDecks','disc-3','去打碟',()=>{close();window.djStudio.open(song)})
    btn(row,'quietKey','tryEar','headphones','听辨自测',()=>earPractice())
    btn(row,'quietKey','transferSong','sliders-horizontal','去自由制作',()=>{
      ask('将作品带回工作台？','会替换自由制作里的当前草稿，可以撤销。练习进度会保留。','打开作品',()=>{
        complete();close();halt(true);rowReset()
        mutate(()=>{p=clone(song)})
        window.workflowUI.switched();window.workflowUI.open(1)
      })
    })
    if(steps.some(t=>t!==s&&!done(t)))hint('已有 '+completed()+' 步完成。跳过的步骤采用示范内容，点进度可以回来补练。')
  }
  function rowReset(){row=5;step=-1;bank=0;chain=false;songBar=0;cursor=0;clock(0)}

  // Separate ear practice has no access to the lesson completion flags.
  const exercises=[
    ['节奏','drum','敲击落在哪两拍？','听四下节拍器，选出有木桌敲击声的两拍。','先跟着数字数四拍，再听较厚、较低的敲击声。'],
    ['旋律','piano','把三个音弹回来','先听短句，然后按顺序弹出三个音。可以重复同一个音。','先哼第一个音，判断第二个音往上还是往下走。'],
    ['混音','sliders-horizontal','哪件乐器消失了？','先听完整的一小节，再听减掉一层的版本，选出消失的声音。','跟着一件乐器听到底。先找最亮的踩镲，再找低音和旋律。']
  ]
  const lastQuestion=[]
  function earPractice(kind=0){
    cleanup()
    const panel=$('lessonPanel')
    panel.replaceChildren();panel.dataset.step='ear'+kind
    const beat=kind===0,melody=kind===1,compareMix=kind===2
    const c=chapters[[2,4,6][kind]]
    setChapter(c);toggle($('openEar'),true)
    const tabs=make('div','earTabs',panel)
    const stats=state.drills||(state.drills=[0,0,0])
    for(const [index,[title,icon]] of exercises.entries()){
      const tab=btn(tabs,'earTab','earTab'+index,icon,title,()=>{if(index!==kind)earPractice(index)})
      toggle(tab,index===kind)
      tag(tab,'',stats[index]+' 题','small')
    }
    const lead=make('div','lessonLead',panel)
    tag(lead,'',exercises[kind][2],'h2');tag(lead,'',exercises[kind][3],'p')
    const box=make('div','learnStage earStage',panel)
    const actions=make('div','learnActions',box)
    const screen=make('div','earScreen',box)
    const input=make('div','drillInput',box)
    const area=make('div','coachNote',panel)
    area.innerHTML=svg('headphones')
    feedback=tag(area,'',exercises[kind][4],'span');feedback.setAttribute('role','status')
    const foot=make('div','lessonFoot',panel)
    btn(foot,'quietKey','backFromEar','back','回到跟练',()=>go(state.index))
    const clear=mark(btn(foot,'quietKey','clearEar','undo-2',null,reset),'清空这次答案')
    const check=btn(foot,'nextLesson','checkEar','check','核对',grade)
    const options=beat?[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]:melody?
      [[72,76,79],[79,76,72],[76,79,76],[72,72,79],[79,72,76],[76,72,79],[79,76,76],[72,79,72]]:[[2],[4],[6]]
    const pool=options.filter(v=>v.join()!==lastQuestion[kind])
    const target=pool[Math.floor(Math.random()*pool.length)]
    lastQuestion[kind]=target.join()
    const values=[],heard=new Set(),placeholders=[],controls=[]
    let solved=false,attempts=0
    const max=target.length
    function playTest(control,name,slow=false){
      const guess=name==='mine',pattern=guess?values:target
      const bpm=slow?66:100
      let song
      if(compareMix){
        song=fullSong()
        if(name==='less'||guess)song.tracks[pattern[0]].mute=true
      }else{
        song=project(false)
        if(beat){
          const data=samplesOf(builtin),h=transients(data)[1]
          Object.assign(song.tracks[3],{voice:'sample',pan:0,level:80,sample:{name:'木桌',data:pcm(crop(data,h.lo,h.hi,24))}})
        }
        pattern.forEach((value,j)=>{
          song.tracks[beat?3:5].banks[2][4*(beat?value:j)]={notes:[beat?60:value],velocity:110,gate:3}
        })
      }
      song.bpm=bpm;song.swing=0
      audition(song,[2],control,()=>{
        if(!guess)heard.add(name)
        control.classList.add('chosen')
        update()
      },beat)
    }
    playButton(actions,compareMix?'完整版本':'听题',b=>playTest(b,'full'),'hearFull')
    if(compareMix)playButton(actions,'少一层',b=>playTest(b,'less'),'hearLess')
    else playButton(actions,'慢放',b=>playTest(b,'full',true),'hearSlow')
    const mine=playButton(actions,compareMix?'试听选择':'听我的',b=>playTest(b,'mine'),'hearMine')
    if(melody){
      for(let i=0;i<3;i++)placeholders.push(tag(screen,'notePlace','?'))
      noteInput=n=>{
        if([72,76,79].includes(n))choose(n)
        else hint('这题只用 C5、E5 和 G5。',true)
      }
    }else{
      for(let i=0;i<4;i++)placeholders.push(tag(screen,'beatPlace',String(i+1)))
    }
    frameHook=(time,ratio)=>placeholders.forEach((el,j)=>el.classList.toggle('sounding',time>=0&&!!playingJob?.control&&j===Math.floor(ratio*4)))
    const choices=beat?[0,1,2,3]:melody?[72,76,79]:[2,4,6]
    for(const value of choices){
      const label=beat?'第 '+(value+1)+' 拍':melody?nameOf(value):['踩镲','低音','旋律'][choices.indexOf(value)]
      const el=btn(input,'earKey','earChoice'+value,compareMix?channels[value][1]:null,label,()=>choose(value))
      controls.push(el)
    }
    function choose(v){
      if(solved)return
      if(!heard.has('full')||compareMix&&!heard.has('less')){
        hint(compareMix?'先把两个版本从头听完。':'先把题目听完，听完就能作答。',true)
        return
      }
      if(beat){
        if(values.includes(v))values.splice(values.indexOf(v),1)
        else if(values.length<max)values.push(v)
        else{hint('点已经亮起的拍子可以取消选择。');return}
        values.sort((x,y)=>x-y)
      }else if(melody){
        if(values.length===max)values.length=0
        values.push(v);triggerNote(5,[v],.36)
      }else{values[0]=v;triggerNote(v,[v===4?36:v===6?76:60],.5)}
      hint(values.length===max?'可以先试听你的选择，再核对。':exercises[kind][4]);update()
    }
    function update(){
      clear.disabled=solved||!values.length
      check.disabled=!solved&&values.length!==max
      mine.disabled=values.length!==max
      controls.forEach((el,i)=>{
        toggle(el,!melody&&values.includes(choices[i]))
        el.disabled=solved
      })
      if(melody)placeholders.forEach((el,j)=>el.textContent=values[j]?nameOf(values[j]):'?')
    }
    function reset(){
      stop();values.length=0;update();hint(exercises[kind][4])
    }
    function grade(){
      if(solved){earPractice(kind);return}
      stop()
      const wrong=values.findIndex((v,i)=>v!==target[i])
      if(wrong<0){
        solved=true;stats[kind]++;save()
        tabs.children[kind].querySelector('small').textContent=stats[kind]+' 题'
        hint(['对了！换一次组合，看看能否一遍就听出来。','旋律完全一致。试着先唱，再用琴键验证。','找到了！把注意力放在单独一层，就是分轨聆听。'][kind])
        check.innerHTML=svg('rotate-ccw')+'再来一题'
        screen.classList.add('passed');update()
      }else{
        attempts++
        const advice=beat?'再听第 '+(values[wrong]+1)+' 拍，那里只有节拍器。':melody?'第 '+(wrong+1)+' 个音要再'+(values[wrong]>target[wrong]?'低':'高')+'一点。重新弹三个音试试。':'这个声部还在。试着跟它哼一遍，再找少掉的一层。'
        hint(advice+(attempts>=2&&compareMix?' 留意'+({2:'高处短促的“呲”',4:'最下面持续的低频',6:'后半句的明亮高音'})[target[0]]+'。':''),true)
      }
    }
    update();panel.scrollTop=0
  }

  const draw={listen:drawListen,tempo,source:drawSource,raw:drawSample,pick:drawSample,wave:drawSample,compare:drawSample,fade:drawSample,cut:drawSample,pad:drawSample,divide:beats,hit:beats,ear:pitch,note:pitch,length:pitch,layers,order:arrange,mix:mixDesk,ab:mixDesk,peak:mixDesk,name:nameSong,export:delivery,finish:delivery}
  function cleanup(){
    version++
    stop();stopMic();dispose?.()
    frameHook=noteInput=dispose=nextBtn=null
    root.classList.remove('achieved')
  }
  function ask(title,body,label,fn){
    stop()
    const shade=make('div','lessonAsk',root)
    const box=make('div','askBox',shade)
    tag(box,'',title,'h3');tag(box,'',body,'p')
    const actions=make('div','learnActions',box)
    btn(actions,'quietKey','decline',null,'取消',()=>shade.remove())
    btn(actions,'hear','accept',null,label,()=>{shade.remove();fn()})
    $('decline').focus()
  }
  function setChapter(c){
    activePart=c;toggle($('openEar'),false)
    root.style.setProperty('--tone',c.color)
    for(const ch of chapters)toggle($('lessonChapter'+ch.index),ch===c)
  }
  function map(c){
    cleanup()
    setChapter(c)
    const panel=$('lessonPanel')
    panel.replaceChildren();panel.scrollTop=0
    const head=make('div','mapTop',panel)
    tag(head,'',pad2(c.index+1)+'　'+c.name,'h2')
    btn(head,'quietKey','resumeLesson','back','回到练习',()=>go(state.index))
    tag(panel,'mapHint','点任意一步开始。未练的部分使用示范声部，进度只记录亲手完成的步骤。')
    const list=make('div','mapList',panel)
    for(const step of c.items){
      const item=btn(list,'mapItem','jump-'+step.id,null,null,()=>go(step.index))
      const icon=tag(item,'',pad2(step.number),'b')
      if(done(step)){icon.innerHTML=svg('check');item.classList.add('done')}
      tag(item,'',step.title,'span')
      item.insertAdjacentHTML('beforeend',svg('forward'))
      if(step.index===state.index)item.classList.add('current')
    }
    btn(panel,'quietKey','restartLesson','rotate-ccw','从头再练',()=>ask('重新开始这次练习？','这会清空本次跟练的进度和练习素材。自由制作的草稿会保留。','重新开始',()=>{
      state={index:0,answers:{}};a=state.answers;clipMemo=offlineCache=null;go(0)
    }))
    progress()
  }
  function go(index){
    cleanup()
    state.index=index
    const s=stepNow=steps[index],c=s.chapter
    setChapter(c)
    const panel=$('lessonPanel')
    panel.replaceChildren()
    panel.dataset.step=s.id
    const lead=make('div','lessonLead',panel)
    const kicker=make('div','lessonKicker',lead)
    tag(kicker,'',c.name+'   ·   '+pad2(s.number)+' / '+pad2(c.items.length),'span')
    const dots=make('div','stepDots',kicker)
    c.items.forEach(other=>{
      const dot=mark(btn(dots,'stepDot',null,null,null,()=>go(other.index)),other.title)
      dot.dataset.lesson=other.index
      toggle(dot,other===s)
    })
    tag(lead,'',s.title,'h2')
    tag(lead,'',s.action,'p')
    stage=make('div','learnStage '+s.type+'Stage',panel)
    const help=make('div','coachNote',panel)
    help.innerHTML=svg('headphones')
    feedback=tag(help,'',s.why,'span');feedback.setAttribute('role','status')
    const actions=make('div','lessonFoot',panel)
    const prev=btn(actions,'quietKey','previousLesson','back','上一步',()=>go(index-1))
    prev.disabled=index===0
    const cue=tag(actions,'doneCue','')
    cue.innerHTML=svg('check')+'完成'
    const next=steps[index+1]
    nextBtn=btn(actions,'nextLesson','nextLesson',null,next?(next.chapter===c?'下一步':next.chapter.name):'课程地图',()=>{
      if(next)go(index+1)
      else map(chapters.find(ch=>ch.items.some(t=>!done(t)))||chapters[0])
    })
    nextBtn.insertAdjacentHTML('beforeend',svg('forward'))
    draw[s.type](s)
    save();progress()
    panel.scrollTop=0
    root.scrollTop=0
  }
  function open(){
    if(root.open||capture||gear.recording||$('dialog').open)return
    explorer.stop();releaseAll();halt(false)
    if(desk.tool==='flow')window.workflowUI.silence()
    const header=make('div','courseTop',root)
    header.innerHTML='<i>'+svg('audio-lines')+'</i><div class="courseTitle"><b>第一首作品</b><small id="lessonSave"></small></div>'
    mark(btn(header,'djLessonLink','lessonDJ','disc-3','DJ',()=>{close();window.djStudio.open()}),'DJ 跟练')
    mark(btn(header,'earEntry','openEar','headphones','听辨自测',()=>earPractice()),'听辨自测')
    const overview=btn(header,'courseOverall','showLessonMap','layout-grid','课程地图',()=>map(activePart))
    tag(overview,'','','b').id='lessonTotal'
    make('i','',make('span','overallRail',overview),'lessonProgress')
    mark(btn(header,'courseClose','exitLesson','x',null,close),'退出跟练，保留进度')
    const body=make('div','lessonBody',root)
    const nav=make('nav','chapterRail',body)
    nav.setAttribute('aria-label','选择章节')
    for(const c of chapters){
      const b=btn(nav,'chapterKey','lessonChapter'+c.index,null,null,()=>map(c))
      b.style.setProperty('--hue',c.color)
      b.innerHTML='<i>'+svg(c.icon)+'</i><b>'+c.name+'</b><small></small><span></span>'
      b.title='查看'+c.name+'的所有步骤'
    }
    const panel=make('div','',body,'lessonPanel')
    panel.setAttribute('aria-live','polite')
    header.tabIndex=-1;header.autofocus=true
    root.showModal()
    go(state.index)
  }
  function close(){
    cleanup()
    root.close();root.replaceChildren()
    if(location.hash==='#learn')history.replaceState(null,'',location.pathname+location.search)
  }
  root.addEventListener('cancel',e=>{
    e.preventDefault()
    if($('decline'))$('decline').click()
    else close()
  })
  root.addEventListener('keydown',e=>{
    if(e.key===' '&&e.target===root&&$('tryPlay')){e.preventDefault();$('tryPlay').click()}
    if(e.key==='Enter'&&e.target.id==='songTitle'&&!e.isComposing)nextBtn?.click()
  })
  document.addEventListener('visibilitychange',()=>{
    if(!root.open||!document.hidden)return
    stop()
    if(recording){stopMic();drawSource();hint('切到后台时已关闭麦克风，可以重新录制。')}
  })
  window.addEventListener('pagehide',()=>{stop();stopMic()})
  window.lessons={open,note:n=>{if(n>=12&&n<=108)noteInput?.(n)}}
  addEventListener('hashchange',()=>{if(location.hash==='#learn')open()})
  if(document.body.hasAttribute('data-learn')||location.hash==='#learn')open()
})()
