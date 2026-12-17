// Objects share an intrinsic coordinate system with the studio artwork.
;(()=>{
  'use strict'
  const devices=$('devices'), tray=$('console')
  const spots={
    mic:['麦克风','mic',102,241,'录制或导入人声采样'],
    guitar:['电吉他','guitar',318,521,'按琴颈换和弦 · 点琴身扫弦'],
    amp:['吉他音箱','audio-lines',171,550,'调节 Lead 轨'],
    vinyl:['黑胶唱机','disc-3',530,462,'点唱片播放或暂停'],
    mixer:['调音台','sliders-horizontal',844,473,'拖动推子 · M 静音 · S 独奏'],
    pads:['打击垫','layout-grid',1133,477,'上排乐器 · 下排鼓组'],
    piano:['MIDI 键盘','piano',831,624,'点击琴键或用电脑键盘弹奏'],
    screen:['编曲台','waves',830,267,'进入八轨工作区'],
    leftBox:['左监听','headphones',515,330,'左声道测试'],
    rightBox:['右监听','headphones',1155,330,'右声道测试'],
    kit:['爵士鼓','drum',1462,609,'点鼓面或镲片演奏'],
    tape:['开盘录音机','file-audio-2',1462,365,'录入演奏与管理工程'],
    shelf:['唱片架','list-music',1440,194,'选择并播放小节'],
    lamp:['氛围灯','settings-2',240,79,'切换灯光']
  }
  Object.entries({mic:[270,366],vinyl:[155,759],mixer:[796,620],pads:[1438,766],piano:[790,904],screen:[786,349],leftBox:[524,398],rightBox:[1056,398],tape:[1462,254],lamp:[90,75]}).forEach(([id,xy])=>spots[id].splice(2,2,...xy))
  let tool='',chord=0,mode=0,focusTrack=5,previousFrame='',pending=false
  const drumSet=[
    ['底鼓','kick',0,60],['军鼓','snare',1,60],['踩镲','hat',2,60],['吊镲','open',2,55],
    ['高嗵','tom',3,65],['中嗵','tom',3,60],['落地嗵','tom',3,53],['叮叮镲','open',2,69]
  ]
  const chords=[
    ['C',[48,55,60,64,67]],['Am',[45,52,57,60,64]],['F',[41,48,53,57,60]],['G',[43,50,55,59,62]],
    ['Em',[40,47,52,55,59]],['Dm',[50,57,62,65,69]],['Cmaj7',[48,55,59,64,67]],['G7',[43,53,59,62,67]]
  ]
  function make(tag,cls,parent,id){
    const el=document.createElement(tag)
    el.className=cls
    if(id)el.id=id
    if(parent)parent.append(el)
    return el
  }
  function button(parent,label,fn,cls=''){
    const b=make('button',cls,parent)
    b.textContent=label
    b.onclick=fn
    return b
  }
  function iconButton(parent,icon,text,fn){
    const b=button(parent,text,fn)
    b.insertAdjacentHTML('afterbegin',svg(icon))
    return b
  }
  function place(el,x,y,w,h){
    Object.assign(el.style,{left:100*x/1586+'%',top:100*y/992+'%',width:100*w/1586+'%',height:100*h/992+'%'})
    return el
  }
  function tip(el,label){
    const hint=$('hoverLabel')
    const show=()=>{
      if(!matchMedia('(hover:hover)').matches||$('lounge').hidden)return
      const rect=el.getBoundingClientRect()
      hint.textContent=typeof label==='function'?label():label
      hint.style.top=Math.max(10,rect.top-40)+'px'
      hint.style.left=clamp(rect.x+rect.width/2,87,innerWidth-87)+'px'
      hint.classList.add('visible')
    }
    el.addEventListener('pointerenter',show)
    el.addEventListener('pointerleave',()=>hint.classList.remove('visible'))
    el.addEventListener('pointerdown',()=>hint.classList.remove('visible'))
  }
  function spot(id,device,box,fn,label=spots[device][0],cls=''){
    const b=place(button(devices,'',fn,'object '+cls),...box)
    b.id='obj-'+id;b.dataset.device=device;b.setAttribute('aria-label',label)
    tip(b,label)
    return b
  }
  function hit(el){
    if(!el)return
    el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit')
    clearTimeout(el.flash)
    el.flash=setTimeout(()=>el.classList.remove('hit'),210)
  }
  const badge=make('div','note-badge',$('lounge'))
  function noteBadge(device,name){
    badge.textContent=device+'　'+name
    badge.classList.add('visible')
    clearTimeout(badge.timer)
    badge.timer=setTimeout(()=>badge.classList.remove('visible'),850)
  }
  function playKey(el,fn){
    playButton(el,()=>{hit(el);return fn()})
  }
  function showRoom(inRoom){
    window.explorer?.stop();releaseAll();closeTool()
    $('hoverLabel').classList.remove('visible')
    $('lounge').hidden=!inRoom;$('studio').hidden=inRoom
    if(inRoom){roomSync();centerScene();window.explorer?.center()}
    else refresh()
    window.scrollTo(0,0)
  }
  function centerScene(x=793,smooth=false){
    const pane=$('roomScroll')
    pane.scrollTo({left:$('scene').offsetWidth*x/1586-pane.clientWidth/2,behavior:smooth?'smooth':'instant'})
  }
  bind('enter',()=>showRoom(false))
  bind('backRoom',()=>showRoom(true))
  bind('roomHelp',()=>{if(!$('walkWorld').hidden)return window.explorer.help();modal('在录音室里制作音乐','<p>点琴键或彩色打击垫直接发声。点控制室玻璃回到楼下演奏吉他与鼓组。点亮点可放大设备，小屏左右滑动看房间，也能从设备导航定位。</p><p>点唱机播放或暂停，点音箱试听左右声道，拖调音台的推子改变响度。点红色录入键后演奏，音符会写进当前工程。点左侧麦克风采集人声。</p><p>点电脑屏幕进入编曲台，细调每个音符。点开盘机保存工程或导出 WAV。空格播放，R 录入，Esc 收起设备或停止。</p>',[['进入编曲台','',()=>showRoom(false)],['开始演奏','primary']])})
  bind('showTools',()=>tool==='nav'?closeTool():$('walkWorld').hidden?openTool('nav'):window.explorer.nav())
  bind('showPins',()=>{
    $('markers').hidden=!$('markers').hidden
    $('hallPins').hidden=$('markers').hidden
    toggle($('showPins'),!$('markers').hidden)
    $('showPins').setAttribute('aria-label',$('markers').hidden?'显示设备标记':'隐藏设备标记')
  })
  bind('closeTray',closeTool)
  for(const [b,id] of Object.entries({roomPlay:'play',roomRec:'rec',roomLoop:'loop',roomStart:'start',roomStop:'stop',roomMute:'mute'})){
    bind(b,()=>$(id).click())
  }
  bind('roomTempo',()=>openTool('vinyl'))
  function linkRange(el,source){
    const base=$(source)
    el.type='range';el.min=base.min;el.max=base.max;el.value=base.value
    el.oninput=()=>{base.value=el.value;base.dispatchEvent(new Event('input'))}
    el.onchange=()=>base.dispatchEvent(new Event('change'))
    el.dataset.range=source
  }
  linkRange($('roomVolume'),'master')
  function closeTool(){
    window.gear?.leave()
    window.workflowUI?.leave(tool)
    if($('keys').parentElement!==document.querySelector('.instruments'))document.querySelector('.instruments').append($('keys'))
    tool='';$('focusTray').hidden=true;tray.replaceChildren()
    document.querySelectorAll('.pin.current').forEach(el=>el.classList.remove('current'))
    toggle($('showTools'),false)
  }
  function lightSwitch(){
    mode=(mode+1)%3
    $('scene').dataset.light=mode;$('hall').dataset.light=mode
    report(['暖色灯光','深夜蓝调','金色黄昏'][mode])
  }
  function activateTool(id,navigate=false){
    if(navigate)centerScene(spots[id][2],true)
    if(id==='screen')return showRoom(false)
    if(id==='lamp'){closeTool();return lightSwitch()}
    if(id==='mic'){
      closeTool()
      row=7;step=-1;refresh();$('mic').click()
      return
    }
    if(id==='leftBox'||id==='rightBox')test(id==='leftBox'?-1:1)
    openTool(id)
  }
  function test(side){
    unlock().testSpeaker(side)
    hit($('obj-'+(side<0?'leftBox':'rightBox')))
    if(!p.master)report('总音量为零，请先解除静音')
  }
  function selectTrack(i){
    row=i;step=-1
    refresh()
  }
  function pianoNote(n,v=103){
    if(row!==focusTrack||step!==-1)selectTrack(focusTrack)
    noteBadge('键盘',nameOf(n))
    return trigger(focusTrack,n,v,false)
  }
  window.roomNote=pianoNote
  function drum(i){
    const [,voice,tr,n]=drumSet[i]
    const off=trigger(tr,n,114,true,voice)
    setTimeout(off,160)
    hit($('obj-drum'+i))
    noteBadge('爵士鼓',drumSet[i][0])
    hit($('roomPad'+(i+8)))
    hit($('largePad'+(i+8)))
  }
  function strum(i){
    chord=i
    const notes=chords[i][1]
    const offs=notes.map((n,k)=>trigger(6,n,104-k*3,true,'guitar',k*.017))
    setTimeout(()=>offs.forEach(fn=>fn()),1480)
    hit($('obj-guitar'))
    noteBadge('吉他',chords[i][0])
    for(const b of tray.querySelectorAll('[data-chord]'))toggle(b,+b.dataset.chord===chord)
  }
  function wired(parent,id,text,icon){
    const el=iconButton(parent,icon,text,()=>$(id).click());el.dataset.wire=id
    return el
  }
  function fader(el,i){
    el.type='range';el.min=0;el.max=100;el.value=p.tracks[i].level;el.dataset.fader=i
    el.setAttribute('aria-label',channels[i][0]+' 音量')
    el.style.setProperty('--accent',channels[i][2])
    let drag=false
    el.oninput=()=>{
      if(!drag)remember()
      drag=true;p.tracks[i].level=+el.value
      if(row===i)activate('level',+el.value,el.value+'%')
      noteBadge(channels[i][0],el.value+'%')
      changed(false)
    }
    el.onchange=el.onblur=()=>{drag=false}
  }
  function openTool(id){
    if(tool===id)return
    closeTool();tool=id
    const [name,icon,,,desc]=id==='nav'?['设备导航','layout-grid',0,0,'选择设备，快速定位']:spots[id]
    $('toolName').textContent=name;$('toolIcon').innerHTML=svg(icon);$('toolInfo').textContent=desc
    $('focusTray').hidden=false
    $('focusTray').dataset.tool=id
    $('pin-'+id)?.classList.add('current')
    toggle($('showTools'),id==='nav')
    if(id==='nav'){
      for(const [key,[label,glyph]] of Object.entries(spots)){
        if(key==='rightBox')continue
        iconButton(tray,glyph,key==='leftBox'?'监听音箱':label,()=>activateTool(key,true))
      }
      iconButton(tray,'circle-help','操作说明',()=>{closeTool();$('roomHelp').click()})
      iconButton(tray,'sliders-horizontal','压缩器',()=>gear.open('eq'))
      iconButton(tray,'waves','效果器',()=>gear.open('effects'))
      iconButton(tray,'mic','采样',()=>workflowUI.open(0))
    }else if(id==='piano'){
      selectTrack(focusTrack)
      const opts=make('div','piano-options',tray)
      const select=make('select','',opts,'roomVoice')
      select.setAttribute('aria-label','选择键盘轨道')
      for(let i=4;i<8;i++){
        const t=p.tracks[i]
        select.add(new Option(channels[i][0]+' · '+(t.voice==='sample'?t.sample.name:voices[t.voice]),i))
      }
      select.value=focusTrack
      select.onchange=()=>{focusTrack=+select.value;selectTrack(focusTrack);select.blur()}
      wired(opts,'down','八度','minus');wired(opts,'up','八度','plus');wired(opts,'midi','MIDI','cable')
      tray.append($('keys'))
    }else if(id==='pads'||id==='kit'){
      for(let i=id==='kit'?8:0;i<16;i++){
        const b=button(tray,i<8?channels[i][0]:drumSet[i-8][0],null,'instrument-pad')
        b.id='largePad'+i
        b.style.setProperty('--accent',channels[i%8][2])
        bindPad(b,i)
      }
    }else if(id==='guitar'){
      chords.forEach(([ch],i)=>{
        const b=button(tray,ch,()=>strum(i),'chord')
        b.dataset.chord=i;toggle(b,chord===i)
      })
    }else if(id==='amp'){
      selectTrack(6)
      for(const [key,label] of ranges){
        const lab=make('label','dial',tray)
        lab.textContent=label
        linkRange(make('input','',lab),key)
        make('output','',lab).dataset.out=key
      }
      iconButton(tray,'guitar','试音',()=>strum(chord))
    }else if(id==='mixer'){
      channels.forEach(([name,,color],i)=>{
        const strip=make('div','mini-strip',tray)
        strip.style.setProperty('--accent',color)
        const label=make('strong','',strip)
        label.textContent=name
        fader(make('input','rail',strip),i)
        make('output','',strip).dataset.level=i
        for(const key of ['mute','solo']){
          const b=button(strip,key==='mute'?'M':'S',()=>$(key+i).click())
          b.dataset.wire=key+i;b.title=$(key+i).title
        }
      })
    }else if(id==='tape'){
      iconButton(tray,'list-music','制作流程',()=>workflowUI.open(0))
      wired(tray,'rec','录入演奏','circle')
      iconButton(tray,'upload','导入采样',()=>{selectTrack(7);$('import').click()})
      wired(tray,'new','新建','file-plus')
      wired(tray,'open','打开','folder-open')
      wired(tray,'save','保存','save')
      wired(tray,'export','导出 WAV','download')
    }else if(id==='shelf'){
      banks.forEach((b,i)=>{
        const el=button(tray,'小节 '+b,()=>{$('bank'+i).click();if(!playing)start()})
        el.dataset.wire='bank'+i
      })
      wired(tray,'chain','串联','list-music')
    }else if(id==='vinyl'){
      iconButton(tray,'disc-3','DJ 双盘',()=>window.djStudio.open())
      wired(tray,'play','播放','play')
      const group=make('div','tempobox',tray)
      wired(group,'slower','','minus').title='减速'
      make('output','',group,'turnBpm')
      wired(group,'faster','','plus').title='加速'
      const lab=make('label','dial',tray);lab.textContent='摇摆'
      linkRange(make('input','',lab),'swing')
      make('output','',lab).dataset.out='swing'
      wired(tray,'click','节拍器','metronome')
      wired(tray,'loop','循环','repeat')
    }else{
      iconButton(tray,'headphones','试听左声道',()=>test(-1))
      iconButton(tray,'headphones','试听右声道',()=>test(1))
      const lab=make('label','dial',tray);lab.textContent='监听'
      linkRange(make('input','',lab),'master')
      make('output','',lab).dataset.out='master'
      wired(tray,'mute','总静音','volume-x')
    }
    roomSync()
  }
  function bindPad(el,i){
    if(i<8)playKey(el,()=>{noteBadge('打击垫',channels[i][0]);return trigger(i,p.tracks[i].note,110,true)})
    else playKey(el,()=>{drum(i-8);return ()=>{}})
  }
  // The monitor, tape reels and turntable follow the same transport as the editor.
  spot('screen','screen',[600,263,375,189],()=>showRoom(false),'打开八轨编曲台','rect-target')
  const monitor=place(make('div','monitor',devices,'monitor'),611,276,351,163)
  const lcd=make('div','lcd',monitor)
  const heading=make('div','lcd-heading',lcd)
  make('span','',heading,'screenTitle')
  make('span','',heading,'screenPosition')
  const timeline=make('div','timeline',lcd)
  const tracks=channels.map(([name,,hue])=>{
    const t=make('div','clip',timeline)
    t.style.setProperty('--hue',hue)
    make('span','',t).textContent=name
    return make('div','data',t)
  })
  const line=make('i','needle',timeline)
  spot('hall','screen',[460,30,672,227],()=>explorer.view(true),'返回录音大厅','rect-target')
  spot('mic','mic',[226,242,84,206],()=>activateTool('mic'),'麦克风 · 采样到 Pad 轨')
  spot('lamp','lamp',[39,3,158,121],lightSwitch)
  spot('lamp2','lamp',[1417,3,150,122],lightSwitch)
  for(const [id,left] of [['leftBox',464],['rightBox',1005]]){
    spot(id,id,[left,336,110,118],()=>activateTool(id),spots[id][0]+' · 试听','speaker rect-target')
    spot(id+'Main',id,[id==='leftBox'?287:1144,78,150,235],()=>activateTool(id),spots[id][0]+' · 试听','speaker rect-target')
  }
  spot('eq','mixer',[12,141,211,309],()=>gear.open('eq'),'均衡器和压缩器')
  spot('effects','mixer',[1362,369,223,168],()=>gear.open('effects'),'空间效果器')
  spot('headphones','leftBox',[381,728,172,93],()=>openTool('leftBox'),'耳机监听')
  spot('vinyl','vinyl',[3,703,338,145],playPause,'黑胶唱机 · 播放或暂停')
  place(make('div','vinylMotion',devices),35,711,251,95)
  spot('mixer','mixer',[201,460,1140,239],()=>openTool('mixer'))
  spot('leftWing','mixer',[158,541,444,182],()=>openTool('mixer'),'混音 · 轨道推子')
  spot('rightWing','mixer',[999,534,357,162],()=>openTool('mixer'),'混音 · 轨道推子')
  place(make('div','deskPlate',devices),611,661,400,147)
  const knobs=[]
  for(let i=0;i<8;i++){
    for(const [d,key] of ['mute','solo'].entries()){
      const btn=spot('mini'+key+i,'mixer',[626+i*46+d*20,634,18,18],()=>$(key+i).click(),$(key+i).title,'lit-button '+key)
      btn.dataset.wire=key+i;btn.textContent=key==='solo'?'S':'M';knobs.push(btn)
    }
    const slider=place(make('input','deskFader',devices,'deskFader'+i),631+i*46,674,33,116)
    fader(slider,i);tip(slider,()=>channels[i][0]+' · '+p.tracks[i].level+'%')
  }
  const mainSlider=place(make('input','deskFader',devices,'deskMaster'),1006,670,30,121)
  mainSlider.setAttribute('aria-label','调音台总音量')
  linkRange(mainSlider,'master');tip(mainSlider,()=>'总音量 · '+p.master+'%')
  const leds=['left','right'].map((channel,i)=>{
    const slot=place(make('div','leds',devices),1044+i*12,675,9,114)
    return make('i','',slot)
  })
  spot('pads','pads',[1283,697,275,138],()=>openTool('pads'))
  const pads=place(make('div','deskPads',devices),1417,727,110,78)
  for(let i=0;i<16;i++){
    const label=i<8?channels[i][0]:drumSet[i-8][0]
    const b=button(pads,'',null)
    b.id='roomPad'+i;b.setAttribute('aria-label',label);tip(b,label)
    b.style.setProperty('--accent',channels[i%8][2])
    bindPad(b,i)
  }
  spot('piano','piano',[437,842,728,130],()=>openTool('piano'),'键盘 · 放大演奏')
  const keyboard=place(make('div','deskKeys',devices),477,868,650,72)
  let white=0
  const whiteCount=43
  for(let n=24;n<=96;n++){
    const black=nameOf(n).includes('#')
    const key=make('button',black?'accidental':'natural',keyboard,'roomKey'+n)
    key.setAttribute('aria-label',nameOf(n))
    tip(key,nameOf(n))
    if(black)key.style.left=(100*white/whiteCount)+'%'
    else white++
    playKey(key,()=>pianoNote(n))
  }
  spot('tape','tape',[1353,137,225,224],()=>openTool('tape'),'开盘机 · 工程文件')
  for(const x of [1404,1521])place(make('div','wheel',devices),x-55,147,110,110)
  const pinPos={
    mic:[241,293],vinyl:[302,725],mixer:[956,478],pads:[1310,722],
    piano:[1158,889],screen:[963,268],leftBox:[472,352],rightBox:[1102,352],
    tape:[1550,158],lamp:[168,113]
  }
  for(const [id,[x,y]] of Object.entries(pinPos)){
    const label=spots[id][0]
    const pin=button($('markers'),'',()=>activateTool(id),'pin')
    pin.id='pin-'+id;pin.setAttribute('aria-label',label+' · 打开设备')
    pin.style.left=100*x/1586+'%';pin.style.top=100*y/992+'%'
    tip(pin,label)
  }
  function roomSync(){
    window.gear?.sync();window.workflowUI?.sync()
    const visible=!$('lounge').hidden
    if(!visible)return
    $('songName').textContent=p.name
    $('screenTitle').textContent=p.name
    $('roomPlay').innerHTML=svg(playing?'pause':'play')
    $('roomMute').innerHTML=svg(p.master?'volume-2':'volume-x')
    $('roomTempo').innerHTML=p.bpm+' <small>BPM</small>'
    $('roomPlay').setAttribute('aria-label',playing?'暂停':'播放')
    $('roomVolume').value=p.master
    $('lounge').classList.toggle('playing',playing)
    toggle($('roomLoop'),loop);toggle($('roomRec'),rec)
    if($('turnBpm'))$('turnBpm').textContent=p.bpm+' BPM'
    for(const el of [...knobs,...tray.querySelectorAll('[data-wire]')]){
      const source=$(el.dataset.wire)
      el.disabled=source.disabled
      toggle(el,source.getAttribute('aria-pressed')==='true')
      if(el.dataset.wire==='play')el.innerHTML=svg(playing?'pause':'play')+(playing?'暂停':'播放')
    }
    for(const f of document.querySelectorAll('#lounge [data-range]')){
      f.value=$(f.dataset.range).value;f.style.setProperty('--pct',$(f.dataset.range).style.getPropertyValue('--pct'))
    }
    for(const el of tray.querySelectorAll('[data-out]'))el.textContent=$(el.dataset.out+'Out').textContent
    for(const f of document.querySelectorAll('#lounge [data-fader]')){
      const level=p.tracks[+f.dataset.fader].level
      f.value=level;f.style.setProperty('--pct',level+'%')
    }
    for(const v of tray.querySelectorAll('[data-level]'))v.textContent=p.tracks[+v.dataset.level].level+'%'
    if(!pending){
      pending=true
      requestAnimationFrame(()=>{
        pending=false
        tracks.forEach((strip,i)=>{
          const track=p.tracks[i]
          strip.parentElement.style.opacity=audible(p,i)?1:.28
          strip.innerHTML=track.banks[bank].map((e,s)=>e?'<i style="left:'+s*6.25+'%;width:'+Math.min(100-s*6.25,(isDrum(track)?1:e.gate)*6.05)+'%;height:'+(28+e.velocity*.53)+'%"></i>':'').join('')
        })
      })
    }
    previousFrame=''
  }
  window.roomSync=roomSync
  window.roomFrame=()=>{
    if($('lounge').hidden)return
    window.gear?.frame();window.workflowUI?.frame()
    for(const [j,key] of ['left','right'].entries()){
      const clip=$(key).style.clipPath
      if(leds[j].style.clipPath!==clip)leds[j].style.clipPath=clip
    }
    const state=[playing,bank,cursor,chain,p.bpm,songBar].join('-')
    if(state===previousFrame)return
    previousFrame=state
    $('roomTime').textContent=(chain?(songBar+1)+'/'+p.order.length:'小节 '+banks[bank])+'　'+$('time').textContent
    $('screenPosition').textContent=banks[bank]+'　'+$('clock').textContent+'　'+p.bpm+' BPM'
    line.style.left=(15+85*cursor/16)+'%'
    if(playing){
      p.tracks.forEach((t,i)=>{
        const cell=t.banks[bank][cursor]
        if(!cell||!audible(p,i))return
        hit($('roomPad'+i))
        if(i===focusTrack)for(const n of cell.notes)hit($('roomKey'+n))
        if(cell.voice==='guitar')hit($('obj-guitar'))
        if(i<4){
          const k=drumSet.findIndex(([,voice,,n])=>voice===(cell.voice||t.voice)&&n===cell.notes[0])
          hit($('obj-drum'+(k<0?i:k)))
        }
      })
    }
  }
  window.roomHit=(i,n,pad,voice)=>{
    if($('lounge').hidden)return
    hit($('roomPad'+i));hit($('largePad'+i))
    if(!pad&&!voice)hit($('roomKey'+n))
  }
  window.addEventListener('resize',()=>{if(!$('lounge').hidden)centerScene(tool&&spots[tool]?spots[tool][2]:793)})
  window.desk={openTool,closeTool,showRoom,activateTool,lightSwitch,test,tip,button,make,iconButton,wired,selectTrack,
    get tool(){return tool},
    panel(id,name,icon,caption){
      closeTool();tool=id
      $('toolName').textContent=name;$('toolIcon').innerHTML=svg(icon);$('toolInfo').textContent=caption
      $('focusTray').hidden=false;$('focusTray').dataset.tool=id
      toggle($('showTools'),id==='nav')
      return tray
    }
  }
  centerScene();roomSync()
  document.querySelectorAll('#lounge button[title],#backRoom').forEach(el=>{if(!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.title)})
})()
