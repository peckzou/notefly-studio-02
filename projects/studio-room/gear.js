;(()=>{
  'use strict'
  const {make,iconButton,button,panel,wired}=desk
  const stations={
    grand:['三角钢琴','piano',['grand','felt'],5,'#edbb76'],
    stage:['舞台电钢琴','piano',['tine','reed'],5,'#ff8372'],
    analogue:['模拟合成器','keyboard',['analog','square'],6,'#78ddc4'],
    modular:['模块合成器','audio-lines',['orbit','prism','bell'],7,'#c3a1ff']
  }
  const dials={
    low:['低频 140 Hz','dB'],mid:['中频 1.2 kHz','dB'],high:['高频 6.5 kHz','dB'],
    threshold:['压缩阈值','dB'],ratio:['压缩比','∶1'],attack:['启动','ms'],release:['释放','ms'],
    space:['房间混响','%'],feedback:['延迟反馈','%'],beats:['延迟拍值','/16'],vocal:['人声电平','%']
  }
  let panelId='',voice='',pedalOn=false,heldOff=[],keyboardStart=-1,keyboardWidth=0,instrumentRow=5
  let gain=104,recording=null,preview=null,trackRef=null,processing=false
  const presets={},originalNote=window.roomNote
  const isKeys=()=>!!stations[panelId]
  function pedal(down){
    if(!isKeys())return
    pedalOn=down
    if(!down){heldOff.forEach(stop=>stop());heldOff=[]}
    if($('sustain'))toggle($('sustain'),down)
  }
  function leave(){
    if(!panelId)return
    pedal(false);releaseAll()
    if(recording)finish(false)
    pausePreview()
    panelId='';keyboardStart=-1;trackRef=null
  }
  function open(id){
    if(stations[id])keyboard(id)
    else if(id==='booth')booth()
    else rack(id)
  }
  function gearNote(n,velocity){
    const key=$('ivory'+n),end=trigger(instrumentRow,n,velocity,false,voice)
    key?.classList.add('pressed')
    if($('playedNote'))$('playedNote').textContent=nameOf(n)
    return ()=>{
      key?.classList.remove('pressed')
      if(pedalOn&&isKeys())heldOff.push(end)
      else end()
    }
  }
  window.roomNote=(n,v)=>isKeys()?gearNote(n,v):originalNote(n,v)
  function keybed(){
    const el=$('keybed')
    if(!el)return
    const count=innerWidth<700?25:37
    const start=clamp((octave+1)*12,21,109-count)
    if(keyboardStart===start&&keyboardWidth===count)return
    keyboardStart=start;keyboardWidth=count
    const notes=Array.from({length:count},(_,i)=>i+start)
    const whites=notes.filter(n=>!nameOf(n).includes('#')).length
    el.replaceChildren()
    let index=0
    for(const n of notes){
      const black=nameOf(n).includes('#')
      const b=make('button',black?'sharp':'ivory',el,'ivory'+n)
      if(black){b.style.left=(100*index/whites)+'%';b.style.width=(64/whites)+'%'}
      else index++
      b.setAttribute('aria-label',nameOf(n))
      if(n%12===0||n===21)make('strong','',b).textContent=nameOf(n)
      const ch=keyCodes[n-(octave+1)*12]
      if(ch)make('kbd','',b).textContent=ch.toUpperCase()
      playButton(b,()=>gearNote(n,gain))
    }
    $('keyRange').textContent=nameOf(notes[0])+' – '+nameOf(notes.at(-1))
  }
  function keyboard(id){
    const [title,icon,timbres,tr,accent]=stations[id]
    const el=panel('synth',title,icon,'可连接 MIDI · 录入至 '+channels[tr][0]+' 轨')
    panelId=id;instrumentRow=tr;voice=presets[id]||timbres[0]
    el.style.setProperty('--keyAccent',accent)
    const top=make('div','gear-line',el)
    const select=make('select','',top,'patch')
    select.setAttribute('aria-label','音色')
    for(const preset of timbres)select.add(new Option(voices[preset],preset))
    select.value=voice
    select.onchange=()=>{voice=presets[id]=select.value;select.blur();const off=gearNote(60,gain);setTimeout(off,420)}
    const label=make('label','touchLevel',top)
    label.textContent='力度'
    const knob=make('input','',label,'touchLevel')
    knob.type='range';knob.min=1;knob.max=127;knob.value=gain
    const out=make('output','',label)
    knob.oninput=()=>{gain=+knob.value;out.textContent=gain;knob.style.setProperty('--pct',gain/127*100+'%')}
    knob.oninput()
    const sustain=button(top,'延音',()=>pedal(!pedalOn))
    sustain.id='sustain';toggle(sustain,false)
    wired(top,'midi','MIDI','cable')
    const oct=make('div','gearOct',top)
    wired(oct,'down','','minus').setAttribute('aria-label','降低八度')
    make('span','',oct,'keyRange')
    wired(oct,'up','','plus').setAttribute('aria-label','升高八度')
    make('output','',top,'playedNote').textContent='—'
    make('div','',el,'keybed')
    desk.selectTrack(tr)
    keybed();roomSync()
  }
  function makeDial(parent,key){
    const [min,max]=rackRanges[key]
    const lab=make('label','rackDial',parent)
    make('span','',lab).textContent=dials[key][0]
    make('output','',lab).dataset.reading=key
    const input=make('input','',lab,'rack-'+key)
    input.type='range';input.min=min;input.max=max
    let adjusting=false
    input.oninput=()=>{
      if(!adjusting)remember()
      adjusting=true;p.rack[key]=+input.value;changed(false)
    }
    input.onchange=input.onblur=()=>{adjusting=false}
  }
  function rack(id){
    const eq=id==='eq'
    const keys=eq?['low','mid','high','threshold','ratio','attack','release']:['space','feedback','beats']
    const el=panel('rack',eq?'均衡器与压缩器':'空间效果器','sliders-horizontal',eq?'立体声总线 · 三段 EQ 与动态压缩':'各轨的延迟发送量在编曲台调节')
    panelId=id
    const strip=make('div','rackGrid',el)
    keys.forEach(k=>makeDial(strip,k))
    const group=make('div','gear-line',el)
    wired(group,'play','播放','play')
    if(eq){
      make('output','',group,'reduction')
      button(group,'人声清晰',()=>mutate(()=>Object.assign(p.rack,{low:-2,mid:2,high:3,threshold:-13,ratio:3,attack:12,release:130})))
    }else{
      make('output','',group,'delayTime')
      button(group,'宽阔大厅',()=>mutate(()=>Object.assign(p.rack,{space:32,feedback:39,beats:4})))
    }
    iconButton(group,'rotate-ccw','复位',()=>mutate(()=>keys.forEach(k=>p.rack[k]=rackDefaults[k])))
    roomSync()
  }
  function sync(){
    if(!panelId)return
    if(isKeys())keybed()
    for(const output of document.querySelectorAll('#console [data-reading]')){
      const key=output.dataset.reading,value=p.rack[key],input=$('rack-'+key)
      input.value=value;input.style.setProperty('--pct',(value-input.min)/(input.max-input.min)*100+'%')
      output.textContent=value+' '+dials[key][1]
    }
    if($('delayTime'))$('delayTime').textContent=Math.round(p.rack.beats*stepTime(p)*1000)+' ms'
    if(panelId==='booth'&&!processing&&!recording){
      if(trackRef!==p.vocal){pausePreview();trackRef=p.vocal;drawTake()}
      const sec=p.vocal?dryData().length/SR:0
      $('takeStatus').textContent=sec?'人声轨 · '+sec.toFixed(1)+' 秒':'未录音 · 最长 '+(960/p.bpm).toFixed(1)+' 秒'
      $('takeRecord').innerHTML=svg('circle')+(p.vocal?'重录':'录人声')
      for(const b of ['takePlay','takeSave','takeRemove'])$(b).disabled=!p.vocal
    }
  }
  function frame(){
    if($('reduction'))$('reduction').textContent='GR '+(graph?.limit.reduction||0).toFixed(1)+' dB'
    if(recording?.analyser&&$('takeDisplay')){
      const {analyser,buffer,begin,duration}=recording
      analyser.getFloatTimeDomainData(buffer)
      let peak=0
      for(const v of buffer)peak=Math.max(peak,Math.abs(v))
      $('takeStatus').textContent=clamp(audio.currentTime-begin,0,duration).toFixed(1)+' / '+duration.toFixed(1)+' s　'+Math.max(-80,Math.round(20*Math.log10(peak||.00001)))+' dBFS'
      drawWaveform(buffer,peak>.97?'#ff8c73':'#7ceac2')
    }
  }
  function booth(){
    const el=panel('booth','人声录音棚','mic','独立人声轨 · 从歌曲开头录制，最多四小节')
    panelId='booth'
    const strip=make('div','take-strip',el)
    const info=make('div','takeInfo',strip)
    make('strong','',info,'takeStatus')
    const canvas=make('canvas','',info,'takeDisplay')
    canvas.width=850;canvas.height=98
    const controls=make('div','takeSettings',strip)
    makeDial(controls,'vocal')
    const label=make('label','backing',controls)
    const backing=make('input','',label,'backing')
    backing.type='checkbox'
    label.append('录音时播放伴奏，请戴耳机')
    const group=make('div','gear-line',el)
    iconButton(group,'circle','录人声',startTake).id='takeRecord'
    iconButton(group,'square','停止并保留',()=>finish(true)).id='takeFinish'
    button(group,'放弃',()=>finish(false)).id='takeCancel'
    iconButton(group,'play','试听干声',previewTake).id='takePlay'
    iconButton(group,'download','导出干声',saveVocal).id='takeSave'
    iconButton(group,'trash-2','删除人声',()=>confirmChange('移除人声轨','将从当前工程中移除这次录音。可以撤销。',()=>{halt(false);mutate(()=>{p.vocal=null})})).id='takeRemove'
    $('takeFinish').hidden=$('takeCancel').hidden=true
    drawTake();roomSync()
  }
  function drawWaveform(data,tint){
    const can=$('takeDisplay')
    if(!can)return
    const ctx=can.getContext('2d')
    ctx.clearRect(0,0,850,98);ctx.strokeStyle=tint;ctx.lineWidth=2;ctx.beginPath()
    for(let x=0;x<850;x+=3){
      let lo=0,hi=0
      if(data)for(let j=Math.floor(x*data.length/850);j<Math.min(data.length,(x+3)*data.length/850);j++){
        lo=Math.min(lo,data[j]);hi=Math.max(hi,data[j])
      }
      ctx.moveTo(x,48-47*hi);ctx.lineTo(x,50-47*lo)
    }
    ctx.stroke()
  }
  function dryData(){return dataFor({voice:'sample',sample:p.vocal})}
  function drawTake(){drawWaveform(p.vocal?dryData():null,'#8df1d4')}
  function pausePreview(){
    if(preview){preview.onended=null;preview.stop();preview=null}
    if($('takePlay'))$('takePlay').innerHTML=svg('play')+'试听干声'
  }
  function previewTake(){
    if(preview){pausePreview();return}
    if(!p.vocal)return
    halt(false);unlock()
    const data=dryData(),src=audio.createBufferSource()
    const b=audio.createBuffer(1,data.length,SR);b.copyToChannel(data,0)
    const gain=audio.createGain()
    gain.gain.value=p.master/100
    if(!p.master)report('总音量为零，请先解除静音')
    src.buffer=b;src.connect(gain).connect(audio.destination)
    src.onended=()=>{if(preview===src)pausePreview()}
    preview=src;src.start()
    $('takePlay').innerHTML=svg('square')+'停止试听'
  }
  function saveVocal(){
    const data=dryData()
    download(wave({length:data.length,getChannelData:()=>data}),'-Vocal.wav')
  }
  function locks(active){
    if(panelId!=='booth')return
    for(const id of ['takeRecord','takePlay','takeSave','takeRemove'])$(id).hidden=active
    for(const id of ['takeFinish','takeCancel'])$(id).hidden=!active
    $('takeFinish').disabled=!recording?.recorder
    $('lounge').classList.toggle('taking',active)
    $('backing').disabled=$('rack-vocal').disabled=active
    $('focusTray').classList.toggle('isRecording',active)
  }
  async function startTake(){
    if(recording||processing)return
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
      report('请使用 HTTPS 或本机环境，并允许浏览器访问麦克风');return
    }
    pausePreview();halt(false);unlock()
    const job=recording={duration:960/p.bpm,project:p,accompany:$('backing').checked}
    $('takeStatus').textContent='等待麦克风权限…';locks(true)
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
      if(recording!==job||document.hidden){stream.getTracks().forEach(t=>t.stop());if(recording===job)finish(false);return}
      job.stream=stream
      const analyser=audio.createAnalyser()
      analyser.fftSize=2048
      job.source=audio.createMediaStreamSource(stream)
      job.source.connect(analyser)
      job.analyser=analyser;job.buffer=new Float32Array(2048)
      const recorder=job.recorder=new MediaRecorder(stream),parts=[]
      recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
      recorder.onerror=()=>{if(recording===job)finish(false);report('录音中断')}
      recorder.onstop=async()=>{
        if(recording===job)finish(false)
        if(!job.keep)return
        try{
          const audioData=await new Blob(parts,{type:recorder.mimeType}).arrayBuffer()
          const decoded=await audio.decodeAudioData(audioData)
          const data=toSample(decoded,job.duration)
          if(p===job.project){
            halt(false);mutate(()=>{p.vocal={data}})
            report('人声已加入工程 · 可导出干声或混音')
          }else report('工程已切换，本次录音未写入')
        }catch{report('录音太短或未检测到声音，原有录音已保留')}
        finally{
          processing=false
          if(panelId==='booth'){$('takeRecord').disabled=false;drawTake();sync()}
        }
      }
      if(job.accompany){
        job.backing=mix(audio,{...p,vocal:null})
        // Warm synth buffers before the capture clock starts.
        for(const t of p.tracks)for(const event of t.banks.flat()){
          if(event)for(const n of event.notes)dataFor(event.voice?{...t,voice:event.voice}:t,n,event.gate*stepTime(p)*.94>3.2)
        }
      }
      recorder.start();job.begin=audio.currentTime
      if(job.accompany){
        const song={...p,vocal:null}
        for(let b=0;b<4;b++)for(let s=0;s<16;s++)job.backing.play(song,p.order[b%p.order.length],s,job.begin+b*16*stepTime(song)+positionTime(song,s),false)
      }
      job.timer=setTimeout(()=>{if(recording===job)finish(true)},Math.max(0,(job.begin+job.duration-audio.currentTime)*1000))
      locks(true)
    }catch{
      if(recording===job){finish(false);report('无法启用麦克风，请检查录音设备和浏览器权限')}
    }
  }
  function finish(keep){
    const job=recording
    if(!job)return
    recording=null;clearTimeout(job.timer)
    job.keep=!!(keep&&job.recorder?.state==='recording')
    processing=job.keep
    if(job.recorder?.state==='recording')job.recorder.stop()
    job.backing?.close()
    job.source?.disconnect()
    job.stream?.getTracks().forEach(t=>t.stop())
    locks(false)
    if(panelId==='booth'){
      $('takeRecord').disabled=processing
      if(processing)$('takeStatus').textContent='正在写入人声…'
      else {drawTake();sync()}
    }
  }
  window.addEventListener('resize',()=>{if(isKeys())keybed()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden){finish(false);pausePreview()}})
  window.addEventListener('pagehide',()=>{finish(false);pausePreview()})
  window.addEventListener('keydown',e=>{
    if(!recording)return
    if(e.key==='Escape')finish(false)
    if(e.key!=='Tab'&&e.key!=='Enter')e.preventDefault()
    e.stopImmediatePropagation()
  },true)
  window.gear={open,leave,sync,frame,pedal,get recording(){return recording}}
})()
