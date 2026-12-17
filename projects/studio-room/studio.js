'use strict'
const $=id=>document.getElementById(id)
const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+glyphs[name]+'</svg>'
const bind=(id,fn)=>$(id).addEventListener('click',fn)
const toggle=(el,val)=>el.setAttribute('aria-pressed',String(val))
const pad2=x=>String(x).padStart(2,'0')
const getTrack=()=>p.tracks[row]
const cells=()=>getTrack().banks[bank]
const validStep=()=>step>=0&&cells()[step]
const historyBack=[],historyNext=[]
let p=project(),row=5,step=-1,bank=0,octave=4,chain=false,loop=true,click=false,rec=false
let db=null,dirty=false,saveTimer,toastTimer,revision=0,lastVolume=82
const keyCodes=['a','w','s','e','d','f','t','g','y','h','u','j','k','o','l','p',';']
const ranges=[
  ['level','音量',0,100,x=>x+'%'],
  ['pan','声像',-100,100,x=>x===0?'中':(x<0?'L ':'R ')+Math.abs(x)],
  ['cut','低通',80,20000,x=>x<1000?x+' Hz':(x/1000).toFixed(1)+' kHz'],
  ['send','延迟',0,80,x=>x+'%']
]
const clone=s=>({...s,order:[...s.order],rack:{...s.rack},tracks:s.tracks.map(t=>({...t,banks:structuredClone(t.banks)}))})
function remember(){
  historyBack.push(clone(p));historyNext.length=0
  if(historyBack.length>48)historyBack.shift()
}
function report(text){
  $('toast').innerText=text;$('toast').classList.add('show')
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800)
}
function restore(from,to){
  if(!from.length)return
  halt(false);to.push(clone(p));p=from.pop();step=-1
  if(chain){songBar=0;bank=p.order[0];clock(0)}
  changed()
}
function storage(){
  $('state').textContent='本地工程'
  try{
    const req=indexedDB.open('studio-room-v1',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('drafts')
    req.onsuccess=()=>{
      db=req.result
      const r=db.transaction('drafts').objectStore('drafts').get('active')
      r.onsuccess=()=>{
        if(dirty){autoSave();return}
        if(revision||!r.result||playing)return
        try{p=readProject(r.result);refresh();$('state').textContent='已恢复草稿'}
        catch{$('state').textContent='草稿不可用'}
      }
    }
    req.onerror=()=>{$('state').textContent='仅本次会话'}
  }catch{$('state').textContent='仅本次会话'}
}
function autoSave(){
  if(!db||!dirty)return
  try{
    const tx=db.transaction('drafts','readwrite'),id=revision
    tx.objectStore('drafts').put(p,'active')
    tx.oncomplete=()=>{if(revision===id){dirty=false;$('state').textContent='已自动保存'}}
    tx.onabort=()=>{$('state').textContent='请手动保存'}
  }catch{$('state').textContent='请手动保存'}
}
function changed(redraw=true){
  dirty=true;revision++;$('state').textContent=db?'正在保存…':'请手动保存'
  clearTimeout(saveTimer);saveTimer=setTimeout(autoSave,220)
  if(redraw)refresh()
  else {graph?.sync(p);buttons()}
}
function mutate(fn){
  remember();fn();changed()
}
function buttons(){
  $('undo').disabled=!historyBack.length;$('redo').disabled=!historyNext.length
  $('down').disabled=octave===0;$('up').disabled=octave===6
  $('slower').disabled=p.bpm<=40;$('faster').disabled=p.bpm>=240
  toggle($('rec'),rec);toggle($('loop'),loop);toggle($('chain'),chain);toggle($('click'),click)
  $('play').innerHTML=svg(playing?'pause':'play');$('play').classList.toggle('on',playing)
  $('play').setAttribute('aria-label',playing?'暂停':'播放')
  $('mute').innerHTML=svg(p.master?'volume-2':'volume-x')
  toggle($('mute'),!p.master)
  $('oct').textContent='C'+octave+' – C'+(octave+2)
  $('bpm').value=p.bpm
  if(!$('lounge').hidden)window.roomSync?.()
}
function activate(id,val,label){
  const f=$(id)
  f.value=val
  f.style.setProperty('--pct',100*(val-f.min)/(f.max-f.min)+'%')
  $(id+'Out').textContent=label
}
function drawWave(){
  const can=$('wave'),ctx=can.getContext('2d'),t=getTrack()
  const data=dataFor(validStep()?.voice?{...t,voice:validStep().voice}:t,validStep()?.notes?.[0]??t.note)
  const len=isDrum(t)||t.voice==='sample'?data.length:Math.min(data.length,SR*1.2)
  ctx.clearRect(0,0,600,138)
  ctx.strokeStyle=channels[row][2];ctx.lineWidth=2
  ctx.beginPath()
  let peak=0
  for(let i=0;i<len;i++)peak=Math.max(peak,Math.abs(data[i]))
  for(let x=0;x<600;x+=3){
    let lo=0,hi=0
    for(let j=Math.floor(x/600*len);j<(x+3)/600*len;j++){
      lo=Math.min(lo,data[j]);hi=Math.max(hi,data[j])
    }
    const scale=57/(peak||1)
    ctx.moveTo(x,69-hi*scale-.6);ctx.lineTo(x,69-lo*scale+.6)
  }
  ctx.stroke()
}
function refresh(){
  const t=getTrack(),event=validStep(),instrument=event?.voice?{...t,voice:event.voice}:t
  $('studio').style.setProperty('--accent',channels[row][2])
  if(document.activeElement!==$('title'))$('title').value=p.name
  buttons()
  activate('swing',p.swing,p.swing+'%');activate('master',p.master,p.master+'%')
  for(const [id,,, ,format] of ranges)activate(id,t[id],format(t[id]))
  for(let i=0;i<4;i++)toggle($('bank'+i),i===bank)
  for(let i=0;i<8;i++){
    const track=p.tracks[i],name=channels[i][0]
    $('lane'+i).classList.toggle('chosen',row===i)
    $('lane'+i).classList.toggle('quiet',!audible(p,i))
    toggle($('track'+i),i===row);toggle($('mute'+i),track.mute);toggle($('solo'+i),track.solo)
    $('pad'+i).classList.toggle('selected',i===row)
    $('voice'+i).textContent=track.voice==='sample'?track.sample.name:voices[track.voice]
    track.banks[bank].forEach((e,s)=>{
      const key=$('s'+i+'-'+s)
      toggle(key,!!e)
      key.classList.toggle('edit',row===i&&step===s)
      key.style.setProperty('--vel',e?e.velocity/127:0)
      key.innerText=e&&!isDrum(track)?nameOf(e.notes[0])+(e.notes.length>1?'⁺':''):''
      key.setAttribute('aria-label',name+' 第 '+(s+1)+' 步'+(e?' '+e.notes.map(nameOf).join(' '):' 空'))
    })
  }
  $('editing').textContent=event?'第 '+(step+1)+' 步'+(event.notes.length>1?' · '+event.notes.length+' 音':''):'新音符'
  $('channel').textContent=channels[row][0]
  $('liveTrack').textContent=channels[row][0]+' · '+(t.voice==='sample'?t.sample.name:voices[t.voice])
  $('pitch').value=event?event.notes[0]:t.note
  const chord=event?.notes||[t.note]
  const low=12+chord[0]-Math.min(...chord),high=108+chord[0]-Math.max(...chord)
  for(const opt of $('pitch').options)opt.disabled=+opt.value<low||+opt.value>high
  $('pitch').title=event&&event.notes.length>1?event.notes.map(nameOf).join(' · '):'音符音高'
  $('velocity').value=event?event.velocity:(t.velocity??100)
  $('gate').value=event?event.gate:t.gate
  $('gate').disabled=isDrum(instrument)
  $('gate').title=isDrum(instrument)?'鼓声按完整单次采样播放':'延音步数'
  $('clearRow').disabled=!cells().some(Boolean)
  $('wipe').disabled=!p.tracks.some(track=>track.banks[bank].some(Boolean))
  const list=$('voice')
  list.replaceChildren(...Object.entries(voices).map(([k,v])=>new Option(v,k)))
  if(t.sample)list.add(new Option(t.sample.name,'sample'))
  list.value=instrument.voice
  drawWave();graph?.sync(p);window.roomSync?.()
}
function makeGrid(){
  $('grid').innerHTML='<div class="lane ruler"><div class="lane-title">轨道 <span>4 / 4</span></div></div>'
  const ruler=$('grid').firstElementChild
  for(let s=0;s<16;s++){
    const b=document.createElement('button')
    b.className='tick';b.id='tick'+s;b.textContent=pad2(s+1);b.title='从第 '+(s+1)+' 步开始'
    b.onclick=()=>seek(s)
    ruler.append(b)
  }
  channels.forEach(([name,icon,color],i)=>{
    const lane=document.createElement('div')
    lane.id='lane'+i;lane.className='lane'
    lane.style.setProperty('--hue',color)
    lane.innerHTML='<div class="lane-title"><button class="track" id="track'+i+'" title="选择 '+name+'"><i>'+svg(icon)+'</i><span>'+name+'<small id="voice'+i+'"></small></span></button><button class="mute" id="mute'+i+'" title="静音 '+name+'">M</button><button class="solo" id="solo'+i+'" title="独奏 '+name+'">S</button></div>'
    $('grid').append(lane)
    bind('track'+i,()=>{row=i;step=-1;refresh()})
    for(const action of ['mute','solo'])bind(action+i,()=>mutate(()=>{const t=p.tracks[i];t[action]=!t[action]}))
    for(let s=0;s<16;s++){
      const key=document.createElement('button')
      key.id='s'+i+'-'+s;key.className='cell'
      key.title=name+' · '+(s+1)+'，Shift + 点击编辑'
      let pressedAt=null,inspected=false
      key.onpointerdown=e=>{pressedAt=e.pointerType==='touch'?performance.now():null;inspected=false}
      key.onclick=e=>{
        if(!inspected||e.detail===0)edit(i,s,e.shiftKey||(e.detail&&pressedAt!==null&&performance.now()-pressedAt>=420))
        pressedAt=null;inspected=false
      }
      key.oncontextmenu=e=>{e.preventDefault();inspected=true;edit(i,s,true)}
      lane.append(key)
    }
    const pad=document.createElement('button')
    pad.id='pad'+i;pad.className='pad';pad.style.setProperty('--hue',color)
    pad.innerHTML='<kbd>'+(i+1)+'</kbd>'+name
    playButton(pad,()=>trigger(i,p.tracks[i].note,110,true))
    $('pads').append(pad)
  })
  for(let i=0;i<4;i++){
    const b=document.createElement('button');b.id='bank'+i;b.innerText=banks[i]
    b.title='小节 '+banks[i]
    b.onclick=()=>{bank=i;songBar=p.order.indexOf(i);if(songBar<0){chain=false;songBar=0}step=-1;refresh();seek(0)}
    $('banks').append(b)
  }
}
function edit(i,s,inspect){
  row=i;step=s
  const t=getTrack(),old=cells()[s]
  if(inspect&&old){refresh();audition(old);return}
  mutate(()=>{cells()[s]=old?null:{notes:[t.note],velocity:t.velocity??100,gate:t.gate}})
  if(!old&&!playing)audition(cells()[s])
}
function piano(){
  $('keys').replaceChildren()
  let whites=0
  for(let n=0;n<=24;n++){
    const note=12*(octave+1)+n,black=nameOf(note).includes('#')
    const k=document.createElement('button')
    k.className=black?'black':'white';k.id='key'+note
    k.setAttribute('aria-label',nameOf(note))
    if(black)k.style.left=(100*whites/15)+'%'
    else whites++
    k.innerHTML=(n%12===0?'<b>'+nameOf(note)+'</b>':'')+'<kbd>'+(keyCodes[n]?.toUpperCase()||'')+'</kbd>'
    playButton(k,()=>trigger(row,note,105,false))
    $('keys').append(k)
  }
  buttons()
}
function playButton(el,fn){
  el.onpointerdown=e=>{
    if(e.button!==0)return
    e.preventDefault();el.setPointerCapture(e.pointerId)
    const off=fn()
    const end=evt=>{
      if(evt.pointerId===e.pointerId){
        off();el.removeEventListener('lostpointercapture',end)
      }
    }
    el.addEventListener('lostpointercapture',end)
  }
  el.onclick=e=>{if(e.detail===0){const off=fn();setTimeout(off,310)}}
}

// Schedule against the audio clock. DOM repainting never decides when a note starts.
let songBar=0,nextSongBar=0
let audio,graph,playing=false,next=0,nextBank=0,nextTime=0,endTime=null,timer
let queue=[],cursor=0,shown=-1,previous=null
const meterBuffer=new Float32Array(1024),meterInsets=[100,100]
function audioContext(){
  if(!audio)audio=new AudioContext({latencyHint:'interactive'})
  if(audio.state==='suspended')void audio.resume().catch(()=>report('请再次点播放，允许浏览器发声'))
  return audio
}
function unlock(){
  audioContext()
  if(!graph)graph=mix(audio,p,true)
  return graph
}
function schedule(){
  if(!playing)return
  const now=audio.currentTime
  if(endTime!==null){if(now>=endTime)halt(true);return}
  if(nextTime<now-.1)nextTime=now+.008
  while(nextTime<now+.084){
    graph.play(p,nextBank,next,nextTime,click,!previous&&!queue.length,chain?nextSongBar:nextBank)
    queue.push({s:next,b:nextBank,at:nextTime,slot:nextSongBar})
    nextTime+=positionTime(p,next+1)-positionTime(p,next)
    if(++next===16){
      next=0
      if(chain&&nextSongBar+1<p.order.length)nextBank=p.order[++nextSongBar]
      else if(!loop){endTime=nextTime;break}
      else if(chain){nextSongBar=0;nextBank=p.order[0]}
    }
  }
}
function mark(s){
  if(shown===s)return
  for(const [n,active] of [[shown,false],[s,true]])if(n>=0){
    $('tick'+n).classList.toggle('now',active)
    for(let i=0;i<8;i++)$('s'+i+'-'+n).classList.toggle('now',active)
  }
  shown=s
}
function clock(s){
  $('clock').textContent=pad2((chain?songBar:bank)+1)+'.'+(1+Math.floor(s/4))+'.'+(s%4+1)
  const elapsed=(chain?songBar*16*stepTime(p):0)+positionTime(p,s)
  $('time').textContent=pad2(Math.floor(elapsed/60))+':'+pad2(Math.floor(elapsed%60))+'.'+pad2(Math.floor(elapsed%1*100))
}
function frame(){
  if(playing)while(queue.length&&queue[0].at<=audio.currentTime){
    previous=queue.shift();cursor=previous.s;songBar=previous.slot
    if(previous.b!==bank){bank=previous.b;step=-1;refresh()}
    mark(cursor);clock(cursor)
  }
  for(let j=0;j<2;j++){
    let peak=0
    if(graph){
      graph.meters[j].getFloatTimeDomainData(meterBuffer)
      for(let x of meterBuffer)peak=Math.max(peak,Math.abs(x))
    }
    meterInsets[j]=clamp(-35*Math.log10(peak||.0001),0,100)
    $(j?'right':'left').style.clipPath='inset(0 '+meterInsets[j]+'% 0 0)'
  }
  window.roomFrame?.()
  requestAnimationFrame(frame)
}
function start(){
  unlock();playing=true;endTime=null
  if(chain&&p.order[songBar]!==bank){
    songBar=Math.max(0,p.order.indexOf(bank));bank=p.order[songBar];refresh()
  }
  nextSongBar=songBar;next=cursor;nextBank=bank;nextTime=audio.currentTime+.025
  previous=null;queue=[];schedule()
  clearInterval(timer);timer=setInterval(schedule,20);buttons()
}
function halt(reset,keepRec=false){
  playing=false;clearInterval(timer);endTime=null;queue=[];previous=null
  if(!keepRec)rec=false
  graph?.close();graph=null
  if(reset){cursor=0;songBar=0;if(chain){bank=p.order[0];step=-1;refresh()}}
  mark(reset?-1:cursor);clock(cursor);buttons()
}
function seek(s){
  const resume=playing
  halt(false,true);cursor=s;clock(cursor);mark(s)
  if(resume)start()
}
function audition(event){
  const t=event?.voice?{...getTrack(),voice:event.voice}:getTrack(),g=unlock()
  for(const n of event?.notes||[t.note])g.sound(t,row,n,event?.velocity||t.velocity||104,audio.currentTime+.004,t.voice==='sample'?8:.62)
  if(!audible(p,row)||!p.master||!t.level)report('当前通道已静音或音量为零')
}
function trigger(i,n,vel,pad,voice,offset=0){
  const t=p.tracks[i],g=unlock(),now=audio.currentTime
  const source=voice?{...t,voice}:t
  const key=$(pad?'pad'+i:'key'+n)
  key?.classList.add('active')
  const stop=g.sound(source,i,n,vel,now+.002+offset,source.voice==='sample'?8:3.2)
  window.roomHit?.(i,n,pad,voice)
  const once=isDrum(source)||source.voice==='sample'
  if(!audible(p,i)||!p.master||!t.level)report('当前通道已静音或音量为零')
  let entry=null
  if(rec&&playing){
    const before=previous||{s:cursor,b:bank,at:now}
    const after=queue[0]||{b:nextBank,s:next,at:nextTime}
    const pos=Math.abs(now-before.at)<=Math.abs(after.at-now)?before:after
    const arr=t.banks[pos.b],old=arr[pos.s]
    const notes=old&&!isDrum(source)&&old.voice===voice?[...new Set([...old.notes,n])].slice(0,8):[n]
    entry={notes,velocity:vel,gate:t.gate,...(voice?{voice}:{})}
    mutate(()=>{arr[pos.s]=entry})
  }else if(!pad&&row===i&&!isDrum(t)&&!voice&&!$('studio').hidden){
    if(validStep())mutate(()=>{cells()[step].notes=[n]})
    else if(t.note!==n)mutate(()=>{t.note=n})
  }
  return ()=>{
    key?.classList.remove('active')
    if(!once)stop()
    if(!isDrum(source)&&entry&&p.tracks[i]===t){
      entry.gate=clamp(Math.round((audio.currentTime-now)/stepTime(p)),1,16)
      changed()
    }
  }
}
function playPause(){if(playing)halt(false);else start()}
function setTempo(v){
  const bpm=clamp(Math.round(v||p.bpm),40,240)
  if(p.bpm!==bpm)mutate(()=>{p.bpm=bpm})
  buttons();clock(cursor)
}
function controls(){
  bind('play',playPause);bind('stop',()=>halt(true))
  bind('start',()=>{if(chain){songBar=0;bank=p.order[0];step=-1;refresh()}seek(0)})
  bind('loop',()=>{loop=!loop;buttons()})
  bind('click',()=>{click=!click;buttons()})
  bind('chain',()=>{chain=!chain;if(chain){songBar=Math.max(0,p.order.indexOf(bank));bank=p.order[songBar];refresh()}seek(cursor)})
  bind('rec',()=>{
    rec=!rec
    if(rec&&!playing)start()
    buttons();report(rec?'正在录入演奏 · 自动对齐到十六分音符':'演奏录入已关闭')
  })
  bind('slower',()=>setTempo(p.bpm-1));bind('faster',()=>setTempo(p.bpm+1))
  $('bpm').onchange=e=>setTempo(+e.target.value)
  bind('mute',()=>mutate(()=>{if(p.master){lastVolume=p.master;p.master=0}else p.master=lastVolume}))
  bind('undo',()=>restore(historyBack,historyNext));bind('redo',()=>restore(historyNext,historyBack))
  bind('preview',()=>audition(validStep()))
  bind('up',()=>{octave=Math.min(6,octave+1);piano()})
  bind('down',()=>{octave=Math.max(0,octave-1);piano()})
  $('title').onchange=e=>mutate(()=>{p.name=e.target.value.trim().slice(0,64)||'未命名工程';e.target.value=p.name})
  $('voice').onchange=e=>{
    mutate(()=>{getTrack().voice=e.target.value;if(validStep()?.voice)delete validStep().voice})
    audition(validStep())
  }
  bind('reset',()=>mutate(()=>{
    const t=getTrack()
    Object.assign(t,project(false).tracks[row],{banks:t.banks,sample:t.sample})
    step=-1
  }))
  for(const [id,label,lo,hi] of ranges){
    $('mixer').insertAdjacentHTML('beforeend','<label>'+label+'<input type="range" id="'+id+'" min="'+lo+'" max="'+hi+'"><output id="'+id+'Out"></output></label>')
  }
  for(const [id,,,,format] of [...ranges,['swing'],['master']]){
    const el=$(id)
    let moving=false
    el.oninput=()=>{
      if(!moving)remember()
      moving=true
      const val=+el.value
      if(format)getTrack()[id]=val
      else p[id]=val
      activate(id,val,format?format(val):val+'%')
      changed(false)
    }
    el.onchange=el.onblur=()=>{moving=false}
  }
  for(let n=12;n<=108;n++)$('pitch').add(new Option(nameOf(n),n))
  for(const id of ['pitch','velocity','gate'])$(id).onchange=e=>{
    const el=e.target,t=getTrack()
    const val=id==='pitch'?+el.value:clamp(Math.round(+el.value),1,+el.max)
    mutate(()=>{
      const event=validStep()
      if(id==='pitch'){
        if(event)event.notes=event.notes.map(n=>n+val-event.notes[0])
        else t.note=val
      }else (event||t)[id]=val
    })
    if(!playing)audition(validStep())
  }
}
const held=new Map()
function release(k){held.get(k)?.();held.delete(k)}
function releaseAll(){for(const k of [...held.keys()])release(k)}
function keys(){
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||$('dialog').open||$('academy').open||$('dj').open||e.isComposing||e.altKey||(['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName)&&e.target.type!=='range'))return
    if(e.key==='Escape'&&!$('focusTray').hidden){$('closeTray').click();return}
    const ch=e.key.toLowerCase()
    const action=(e.ctrlKey||e.metaKey)?({s:'save',z:e.shiftKey?'redo':'undo',y:'redo'}[ch]):({r:'rec',z:'down',x:'up',' ':'play',l:e.shiftKey?'loop':null,escape:'stop'}[ch])
    if(action){
      e.preventDefault()
      if(!e.repeat)$(action).click()
      return
    }
    if(e.ctrlKey||e.metaKey||e.repeat||held.has(e.code))return
    if(/^[1-8]$/.test(ch)){
      const i=Number(ch)-1
      held.set(e.code,trigger(i,p.tracks[i].note,110,true))
    }else if(keyCodes.includes(ch)){
      const n=12*(octave+1)+keyCodes.indexOf(ch)
      held.set(e.code,window.roomNote&&!$('lounge').hidden?window.roomNote(n,100):trigger(row,n,100,false))
    }
  })
  window.addEventListener('keyup',e=>release(e.code))
  window.addEventListener('blur',()=>{releaseAll();window.gear?.pedal(false)})
  window.addEventListener('pagehide',()=>{releaseAll();halt(false);autoSave();endCapture(false)})
  document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseAll();autoSave();endCapture(false)}})
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.target.blur()})
}
let access=null
function midiEvent(e){
  const [status,n,v]=e.data,k='midi:'+e.target.id+'-'+(status&15)+'-'+n
  if($('dj').open)return
  if($('academy').open){
    if((status&240)===144&&v>0)window.lessons?.note(n)
    return
  }
  if((status&240)===176&&n===64){window.gear?.pedal(v>=64);return}
  if((status&240)===144&&v>0){
    if($('dialog').open||n<12||n>108)return
    release(k);held.set(k,window.roomNote&&!$('lounge').hidden?window.roomNote(n,v):trigger(row,n,v,false))
  }else if((status&240)===128||((status&240)===144&&!v))release(k)
}
function rescan(){
  if(!access)return
  for(const k of held.keys())if(k.startsWith('midi:'))release(k)
  const items=[...access.inputs.values()].filter(input=>input.state==='connected')
  for(const item of items)item.onmidimessage=midiEvent
  toggle($('midi'),true)
  $('midi').title=items.length?'断开 MIDI · '+items.map(i=>i.name).join(', '):'等待 MIDI 设备，点击断开'
  report(items.length?'MIDI 已连接 · '+items.length+' 台设备':'正在等待 MIDI 键盘接入')
}
bind('midi',async()=>{
  if(access){
    for(const device of access.inputs.values())device.onmidimessage=null
    access.onstatechange=null;access=null;releaseAll()
    $('midi').title='连接 MIDI 键盘';toggle($('midi'),false);report('MIDI 已断开');window.roomSync?.()
    return
  }
  if(!navigator.requestMIDIAccess){report('请在支持 Web MIDI 的安全浏览器中连接');return}
  try{
    unlock();$('midi').disabled=true
    access=await navigator.requestMIDIAccess({sysex:false})
    access.onstatechange=rescan;rescan()
  }catch{report('无法获取 MIDI 权限，请检查浏览器设置')}
  finally{$('midi').disabled=false;window.roomSync?.()}
})

function modal(title,html,options){
  const dlg=$('dialog')
  releaseAll()
  dlg.innerHTML='<div class="panelhead"><h2 id="dialogTitle">'+title+'</h2><button aria-label="关闭" title="关闭">'+svg('x')+'</button></div><section>'+html+'</section><footer></footer>'
  dlg.setAttribute('aria-labelledby','dialogTitle')
  dlg.querySelector('button').onclick=()=>dlg.close()
  for(const [text,cls,fn] of options){
    const b=document.createElement('button')
    b.className=cls;b.textContent=text
    b.onclick=()=>{dlg.close();fn?.()}
    dlg.querySelector('footer').append(b)
  }
  dlg.showModal()
}
function confirmChange(title,text,action){
  modal(title,'<p>'+text+'</p>',[['取消',''],['确定','primary',action]])
}
function download(blob,suffix,name=p.name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name.replace(/[^\w\u4e00-\u9fff. -]/g,'_')+suffix
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
let rendering=false
async function exportMix(order,tail,whole=true){
  if(rendering)return
  const copy=clone(p),suffix=whole?'-Mix.wav':'-'+banks[order[0]]+'.wav'
  rendering=true;$('export').disabled=true
  try{
    report('正在渲染立体声波形…')
    const blob=await bounce(copy,order,tail,whole)
    download(blob,suffix,copy.name)
    report('WAV 已生成 · 44.1 kHz / 16 bit')
    return blob.size
  }catch{report('无法导出，请检查设备的可用内存')}
  finally{rendering=false;$('export').disabled=false;window.workflowUI?.sync()}
}
function replaceProject(next){
  halt(true)
  bank=0
  row=5
  step=-1
  chain=false
  cursor=0
  mutate(()=>{p=next})
  clock(0)
  window.workflowUI?.switched()
}
function files(){
  bind('copy',()=>{
    const src=bank
    modal('复制小节 '+banks[src],'<p>将八条轨道的音符复制到所选小节，替换该小节的原有内容。可以撤销。</p>',
      banks.flatMap((name,b)=>b===src?[]:[['复制到 '+name,'primary',()=>{
        mutate(()=>{p.tracks.forEach(t=>{t.banks[b]=structuredClone(t.banks[src])});step=-1})
        report('已复制到小节 '+name)
      }]]))
  })
  bind('clearRow',()=>{
    const i=row,b=bank
    confirmChange('清空 '+channels[i][0],'仅移除小节 '+banks[b]+' 的这条轨道上的音符。可以撤销。',()=>mutate(()=>{p.tracks[i].banks[b].fill(null);step=-1}))
  })
  bind('wipe',()=>{
    const b=bank
    confirmChange('清空小节 '+banks[b],'移除该小节内的全部音符，保留其他小节和混音参数。可以撤销。',()=>mutate(()=>{p.tracks.forEach(t=>t.banks[b].fill(null));step=-1}))
  })
  const replace=replaceProject
  bind('new',()=>$('flowNew')?window.workflowUI.newSession(replace):modal('新建工程','<p>当前草稿会被替换。需要留存时，请先关闭此窗口并保存工程。</p>',[
    ['载入示例','',()=>replace(project())],['新建空白工程','primary',()=>replace(project(false))]
  ]))
  bind('save',()=>download(new Blob([JSON.stringify(p)],{type:'application/json'}),'.studio.json'))
  bind('open',()=>$('projectFile').click())
  $('projectFile').onchange=async e=>{
    const file=e.target.files[0]
    e.target.value=''
    if(!file)return
    try{
      if(file.size>15000000)throw Error()
      const result=readProject(JSON.parse(await file.text()))
      if($('flowOpen'))return window.workflowUI.confirmReplace('当前草稿',result.name,()=>replace(result))
      confirmChange('打开工程','将替换当前草稿。打开后可以撤销，需长期保留的工程请先保存。',()=>replace(result))
    }catch{report('未能读取工程，请选择有效的 .studio.json 文件')}
  }
  bind('export',()=>{
    const b=bank
    modal('导出 WAV','<p>立体声 · 44.1 kHz · 16 bit PCM</p><p>包含混音设置和静音状态，不导出节拍器。关闭尾音可生成整小节循环。</p><label class="tail"><input type="checkbox" id="tail"> 保留额外 2.5 秒尾音</label>',[
      ['当前小节 '+banks[b],'',()=>exportMix([b],$('tail').checked,false)],
      ['整曲 · '+p.order.length+' 小节','primary',()=>exportMix(p.order,$('tail').checked)]
    ])
  })
  bind('help',()=>modal('工作室快捷键','<p><b>编曲</b>　点亮或关闭方格。右键、长按或 Shift + 点击选中已有音符。在通道设置里调整音高、力度和步长。和弦会整体移调。点轨道名返回新音符设置。</p><p><b>演奏</b>　数字 1–8 触发各轨。A W S E D F T G Y H U J K O L P 和分号弹琴，Z / X 切换八度。选中已有音符后，弹琴可替换它的音高。单次鼓声没有延音设置。</p><p><b>录入</b>　R 开关按键录入，实时演奏对齐到最近一步。空格播放或暂停，Shift + L 循环，Esc 停止归位。串联按制作流程中的歌曲顺序播放。</p><p><b>混音</b>　M 静音，S 独奏。上传或用麦克风采集最长八秒的单声道采样，C4 播放原音。</p><p><b>工程</b>　Ctrl / ⌘ + Z 撤销，Shift + Ctrl / ⌘ + Z 重做，Ctrl / ⌘ + S 保存。草稿和采样仅保存在本机。</p>',[['知道了','primary']]))
}
let capture=null
function installSample(track,sample){
  halt(false)
  mutate(()=>{
    row=track;step=-1
    const t=getTrack()
    t.sample=sample;t.voice='sample';t.note=60;t.cut=18000
    t.gate=Math.min(16,Math.ceil(atob(sample.data).length/(2*SR*stepTime(p))))
  })
  report('已载入采样 · C4 为原调')
  window.workflowUI?.sampleReady(track)
}
async function decode(blob,name,i){
  if(!blob.size||blob.size>25000000){report('请选择非空且小于 25 MB 的音频');return}
  const atRevision=revision
  try{
    unlock()
    const buffer=await audio.decodeAudioData(await blob.arrayBuffer())
    const sample={name:name.slice(0,64),data:toSample(buffer)}
    if(atRevision!==revision||p.tracks[i].sample||buffer.duration>8){
      if($('flowImport'))return window.workflowUI.confirmReplace(channels[i][0]+' 采样',sample.name+(buffer.duration>8?' · 前 8 秒':''),()=>installSample(i,sample),true)
      confirmChange('载入采样','将覆盖 '+channels[i][0]+' 轨的采样槽。仅保留前 8 秒，原音频文件不受影响。',()=>installSample(i,sample))
    }else installSample(i,sample)
  }catch{report('音频解码失败或没有有效信号，请尝试其他文件')}
}
function endCapture(keep){
  const c=capture
  if(!c)return
  capture=null
  clearTimeout(c.timer);c.keep=keep
  c.input?.disconnect();cancelAnimationFrame(c.frame)
  if(c.recorder.state!=='inactive')c.recorder.stop()
  c.stream.getTracks().forEach(t=>t.stop())
  if($('dialog').open)$('dialog').close()
}
$('dialog').addEventListener('close',()=>{if(capture&&!$('dialog').open)endCapture(false)})
bind('mic',()=>{
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
    report('麦克风采样需要 HTTPS、本机环境与支持录音的浏览器')
    return
  }
  const i=row,trigger=$('flowCapture'),projectAtStart=p
  halt(false)
  async function record(){
    let stream
    $('mic').disabled=true
    if(trigger)trigger.disabled=true
    try{
      unlock()
      stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
      if(document.hidden||$('dialog').open||projectAtStart!==p||(trigger&&!trigger.isConnected)){
        stream.getTracks().forEach(t=>t.stop());return
      }
      halt(false)
      const recorder=new MediaRecorder(stream),chunks=[]
      const c=capture={stream,recorder,keep:false}
      recorder.ondataavailable=e=>chunks.push(e.data)
      recorder.onstop=()=>{
        stream.getTracks().forEach(t=>t.stop())
        if(capture===c)endCapture(false)
        if(c.keep&&projectAtStart===p)void decode(new Blob(chunks,{type:recorder.mimeType}),'Mic Take',i)
      }
      recorder.onerror=()=>{if(capture===c)endCapture(false);report('麦克风录音中断')}
      if(trigger)window.workflowUI.recording(c,i)
      else modal('采样中','<p>正在录制 '+channels[i][0]+' · 最多 8 秒</p><div class="recording"></div>',[['放弃','',()=>endCapture(false)],['停止并使用','primary',()=>endCapture(true)]])
      c.timer=setTimeout(()=>endCapture(true),8000)
      recorder.start()
    }catch{
      stream?.getTracks().forEach(t=>t.stop())
      endCapture(false);report('未能获取麦克风，请检查设备和录音权限')
    }finally{
      $('mic').disabled=false;window.workflowUI?.sync()
    }
  }
  if(trigger)void record()
  else modal('麦克风采样','<p>录入 '+channels[i][0]+' 轨，最多 8 秒。声音仅在本机处理。请用耳机避免回声。</p>',[
    ['取消',''],['开始采样','primary',record]
  ])
})
bind('import',()=>$('audioFile').click())
$('audioFile').onchange=e=>{
  const f=e.target.files[0];e.target.value=''
  if(f)void decode(f,f.name,row)
}
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',svg(el.dataset.i)))
makeGrid();controls();piano();files();keys();refresh();storage();frame()
document.querySelectorAll('button[title]').forEach(el=>{if(!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.title)})
