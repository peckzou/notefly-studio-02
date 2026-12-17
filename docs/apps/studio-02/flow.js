// Direct manipulation views over the room's shared project, transport and undo stack.
;(()=>{
  const {make,button,tip}=desk
  const titles=['采样','编排','混音','导出']
  const colors=['#80e4c3','#ffb680','#9ec5ff','#e7aae4']
  let active=false,page=0,fromFlow=false,projectRef,view,selected=5,selectedSlot=0
  let preview=null,trim={source:null,lo:0,hi:1},cancelGesture
  const text=(tag,cls,parent,value,id)=>{
    const el=make(tag,cls,parent,id);el.textContent=value;return el
  }
  const describe=(el,label)=>{
    el.setAttribute('aria-label',label);tip(el,label);return el
  }
  function key(parent,id,icon,label,fn,cls=''){
    const el=button(parent,'',fn,cls)
    if(id)el.id=id
    if(icon)el.innerHTML=svg(icon)
    return describe(el,label)
  }
  function art(parent,i,delivery=false){
    const frame=make('span','artwork',parent)
    const img=$(delivery?'deliveryArt':'devicesArt').cloneNode()
    img.removeAttribute('id');img.draggable=false
    img.style.left=i%2?'-100%':'0';img.style.top=i<2?'0':'-100%'
    frame.append(img)
  }
  const accent=(el,color)=>el.style.setProperty('--tint',color)
  const secLabel=n=>pad2(Math.floor(n/60))+':'+pad2(Math.floor(n%60))
  const used=t=>p.order.some(b=>t.banks[b].some(Boolean))
  const quiet=()=>{
    if(!preview)return
    preview.stop();preview=null
    if($('previewSample'))toggle($('previewSample'),false)
    if($('sampleHead'))$('sampleHead').hidden=true
  }
  function leave(){
    active=false;quiet();cancelGesture?.();view?.dispose?.();view=null
    $('returnFlow').hidden=true;$('flowHeader')?.remove()
    $('hoverLabel').classList.remove('visible')
  }
  function bridge(goto){
    desk.closeTool();fromFlow=true;goto()
    if(!$('focusTray').hidden)$('returnFlow').hidden=false
  }
  function open(index=page){
    if(gear.recording||capture)return
    explorer.stop()
    if(!$('studio').hidden)desk.showRoom(true)
    page=index
    const el=desk.panel('flow','制作流程','reel',p.name)
    active=true;fromFlow=false;projectRef=p
    const head=make('div','',null,'flowHeader')
    $('closeTray').before(head)
    const name=make('label','sessionName',head)
    name.innerHTML=svg('reel')
    const field=make('input','',name,'exportName')
    field.value=p.name;field.maxLength=64;field.setAttribute('aria-label','工程名')
    field.onchange=()=>{
      const title=field.value.trim()||'未命名工程'
      if(title!==p.name)mutate(()=>{p.name=title})
      field.value=p.name
    }
    name.insertAdjacentHTML('beforeend',svg('pencil'))
    const learn=key(head,'startCourse','headphones','从零开始做一首歌',()=>{quiet();window.lessons.open()})
    text('span','',learn,'从零跟练')
    for(const [id,icon,label] of [['new','file-plus','新建工程'],['open','folder-open','打开工程'],['save','save','保存工程'],['undo','undo-2','撤销'],['redo','redo-2','重做']]){
      key(head,'flow'+id[0].toUpperCase()+id.slice(1),icon,label,()=>$(id).click())
    }
    const nav=make('nav','signal',el)
    nav.setAttribute('aria-label','制作流程')
    titles.forEach((title,i)=>{
      const station=key(nav,'phase'+i,null,title,()=>open(i),'station')
      accent(station,colors[i]);toggle(station,i===page)
      if(i===page)station.setAttribute('aria-current','step')
      if(i<3)station.innerHTML='<svg class="patch" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8 C28 8 33 22 52 22 S80 8 100 8"/><path d="M0 8 C28 8 33 22 52 22 S80 8 100 8"/></svg>'
      art(station,i)
      text('b','',station,title)
    })
    const area=make('div','bench bay'+page,el)
    view=[sample,arrange,mixer,deliver][page](area)
    const foot=make('div','transportRail',el)
    const prev=key(foot,'flowPrev','back',titles[page-1]||'回到房间',()=>page?open(page-1):desk.closeTool())
    prev.classList.add('edgeKey')
    key(foot,'flowStop','square','停止并回到开头',()=>{quiet();halt(true)})
    key(foot,'flowPlay','play','播放整曲',()=>playing?halt(false):playSong())
    key(foot,'flowLoop','repeat','循环播放',()=>$('loop').click())
    text('output','',foot,'','progressSummary')
    const progress=make('div','songStrip',foot)
    p.order.forEach((b,i)=>{
      const bar=key(progress,'',null,'第 '+(i+1)+' 小节 · '+banks[b],()=>jump(i,true))
      accent(bar,colors[b]);bar.dataset.bar=i
    })
    text('span','',foot,'','songLength')
    const tempo=make('div','tempoWheel',foot)
    key(tempo,'','minus','减速',()=>$('slower').click())
    const speed=describe(make('input','',tempo,'flowTempo'),'速度 · BPM')
    speed.type='number';speed.inputMode='numeric';speed.min=40;speed.max=240
    speed.onchange=()=>{setTempo(Number(speed.value));speed.value=p.bpm}
    text('span','',tempo,'BPM')
    key(tempo,'','plus','加速',()=>$('faster').click())
    key(foot,'flowNext',page<3?'forward':'check',titles[page+1]||'完成，回到房间',()=>page<3?open(page+1):desk.closeTool(),'edgeKey')
    $('focusTray').scrollTop=0
    sync();frame()
  }
  function jump(i,run){
    quiet();halt(false);chain=true;songBar=i;bank=p.order[i];step=-1
    seek(0);refresh()
    if(run)start()
  }
  function playSong(){
    quiet()
    if(!chain)jump(0,true)
    else start()
  }
  function sync(){
    if(!active||!view)return
    if(projectRef!==p){
      projectRef=p
      queueMicrotask(()=>{if(active)open(page)})
      return
    }
    $('flowUndo').disabled=!historyBack.length
    $('flowRedo').disabled=!historyNext.length
    $('flowPlay').innerHTML=svg(playing?'pause':'play')
    $('flowPlay').setAttribute('aria-label',playing?'暂停':'播放整曲')
    toggle($('flowLoop'),loop)
    if(document.activeElement!==$('flowTempo'))$('flowTempo').value=p.bpm
    $('songLength').textContent=secLabel(p.order.length*240/p.bpm)
    view.sync?.()
  }
  function frame(){
    if(!active||!view)return
    const i=chain?songBar:Math.max(0,p.order.indexOf(bank))
    const frac=playing&&previous?clamp((audio.currentTime-previous.at)/(positionTime(p,cursor+1)-positionTime(p,cursor)),0,1):0
    const ratio=(cursor+frac)/16
    const time=secLabel((i+ratio)*240/p.bpm)
    if($('progressSummary').textContent!==time)$('progressSummary').textContent=time
    const marker=$('console').querySelector('[data-bar="'+i+'"]')
    const last=$('console').querySelector('[data-bar].current')
    if(last!==marker){last?.classList.remove('current');marker?.classList.add('current')}
    marker?.style.setProperty('--head',ratio*100+'%')
    view.frame?.(i,ratio)
  }

  // Shared pointer capture keeps drags alive outside small targets on touch screens.
  function gesture(el,begin){
    el.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||cancelGesture)return
      const handlers=begin(e)
      if(!handlers)return
      const id=e.pointerId
      el.setPointerCapture(id)
      el.onpointermove=ev=>{if(ev.pointerId===id)handlers.move(ev)}
      const finish=ev=>{
        if(ev&&ev.pointerId!==id)return
        cancelGesture=null
        el.onpointerup=el.onpointercancel=el.onlostpointercapture=el.onpointermove=null
        if(el.hasPointerCapture(id))el.releasePointerCapture(id)
        handlers.end?.(ev?.type==='pointerup'?ev:null)
      }
      el.onpointerup=el.onlostpointercapture=el.onpointercancel=cancelGesture=finish
    }
  }
  function draggable(el,selector,label,color,drop){
    let suppress=false
    el.addEventListener('click',e=>{if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation()}},true)
    gesture(el,start=>{
      suppress=false
      let ghost,target
      const locate=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest(selector)
      return {
        move(e){
          if(!ghost){
            if(Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<6)return
            suppress=true;el.classList.add('held')
            ghost=text('div','ghostClip',document.body,label);accent(ghost,color)
          }
          ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'
          const next=locate(e)
          if(target!==next){target?.classList.remove('over');target=next;target?.classList.add('over')}
        },
        end(e){
          if(!ghost)return
          ghost.remove();el.classList.remove('held');target?.classList.remove('over')
          const destination=e&&locate(e)
          if(destination)drop(destination)
        }
      }
    })
  }
  function sliderKeys(el,min,max,step,read,write){
    el.tabIndex=0;el.setAttribute('role','slider')
    el.setAttribute('aria-valuemin',min);el.setAttribute('aria-valuemax',max)
    el.onkeydown=e=>{
      const value={Home:min,End:max,ArrowLeft:read()-step,ArrowDown:read()-step,ArrowRight:read()+step,ArrowUp:read()+step}[e.key]
      if(value===undefined)return
      e.preventDefault();write(clamp(value,min,max))
    }
  }

  function sample(el){
    const t=p.tracks[selected],source=t.voice==='sample'?t.sample.name:voices[t.voice]
    const data=dataFor(t,t.voice==='sample'?60:t.note),seconds=data.length/SR
    if(trim.source!==data||trim.track!==selected)trim={source:data,track:selected,lo:0,hi:1}
    const pads=make('div','padRow',el)
    channels.forEach(([name,icon,color],i)=>{
      const pad=key(pads,'sampleTrack'+i,icon,'试听 '+name,()=>{
        quiet();selected=i;desk.selectTrack(i);open(0);view.listen()
      },'soundPad')
      text('b','',pad,name);accent(pad,color);toggle(pad,i===selected)
    })
    const unit=make('div','sampleUnit',el)
    const captureKeys=make('div','captureKeys',unit)
    const select=fn=>{quiet();desk.selectTrack(selected);fn()}
    key(captureKeys,'flowCapture','mic','麦克风采样 · 最长 8 秒',()=>select(()=>$('mic').click()))
    key(captureKeys,'flowImport','upload','导入音频',()=>select(()=>$('import').click()))
    key(captureKeys,'flowBooth','headphones','录音棚 · 独立人声',()=>bridge(()=>gear.open('booth')))
    const screen=make('div','waveScreen',unit)
    const legend=make('div','waveLegend',screen)
    const clipLabel=key(legend,'sourceClip','grip','拖到节拍格 · 点按试听',()=>listen())
    text('span','',clipLabel,source)
    draggable(clipLabel,'[data-beat]',channels[selected][0],channels[selected][2],tile=>place(+tile.dataset.beat,true))
    const inTime=make('output','',legend),outTime=make('output','',legend)
    const wave=make('div','waveBed',screen)
    const canvas=make('canvas','',wave,'flowWave')
    canvas.width=1500;canvas.height=224
    const context=canvas.getContext('2d')
    const glow=context.createLinearGradient(0,0,0,224)
    glow.addColorStop(0,'#4fb297');glow.addColorStop(.5,'#a5f4db');glow.addColorStop(1,'#49b49f')
    context.fillStyle=glow
    let max=0
    for(const x of data)max=Math.max(max,Math.abs(x))
    // Use true positive and negative peaks. Quantize bars to screen pixels to avoid moiré.
    function plot(){
      const columns=Math.max(16,Math.floor(canvas.clientWidth/3))
      context.clearRect(0,0,canvas.width,canvas.height)
      const scale=104/(max||1),width=canvas.width/columns
      for(let i=0;i<columns;i++){
        let top=0,bottom=0
        for(let n=Math.floor(i*data.length/columns);n<(i+1)*data.length/columns;n++){
          top=Math.max(top,data[n]);bottom=Math.min(bottom,data[n])
        }
        context.fillRect(i*width,111-top*scale,.78*width,2+(top-bottom)*scale)
      }
    }
    const observer=new ResizeObserver(plot)
    observer.observe(canvas);plot()
    const region=make('div','cutRegion',wave)
    const left=describe(make('div','trim left',wave,'trimLeft'),'拖动起点')
    const right=describe(make('div','trim right',wave,'trimRight'),'拖动终点')
    const playhead=make('i','',wave,'sampleHead');playhead.hidden=true
    function paint(){
      const {lo,hi}=trim
      inTime.textContent=(seconds*lo).toFixed(2)+'s'
      outTime.textContent=(seconds*hi).toFixed(2)+'s'
      region.style.left=left.style.left=lo*100+'%'
      region.style.right=(1-hi)*100+'%';right.style.left=hi*100+'%'
      for(const [handle,v] of [[left,lo],[right,hi]]){
        handle.setAttribute('aria-valuenow',Math.round(1000*v))
        handle.setAttribute('aria-valuetext',(v*seconds).toFixed(3)+' 秒')
      }
      $('cutSample').disabled=lo===0&&hi===1
    }
    function setTrim(side,v){
      quiet()
      trim[side]=side==='lo'?clamp(v,0,trim.hi-.01):clamp(v,trim.lo+.01,1)
      paint()
    }
    for(const [handle,side] of [[left,'lo'],[right,'hi']]){
      sliderKeys(handle,0,1000,5,()=>trim[side]*1000,v=>setTrim(side,v/1000))
    }
    gesture(wave,e=>{
      const box=wave.getBoundingClientRect()
      const point=ev=>(ev.clientX-box.left)/box.width
      const side=e.target===left?'lo':e.target===right?'hi':point(e)<(trim.lo+trim.hi)/2?'lo':'hi'
      const offset=e.target===left||e.target===right?point(e)-trim[side]:0
      const move=ev=>setTrim(side,point(ev)-offset)
      if(!offset)move(e)
      return {move}
    })
    screen.ondragover=e=>{e.preventDefault();screen.classList.add('drop')}
    screen.ondragleave=()=>screen.classList.remove('drop')
    screen.ondrop=e=>{
      e.preventDefault();screen.classList.remove('drop')
      const f=e.dataTransfer.files[0]
      if(f)select(()=>decode(f,f.name,selected))
    }
    function cut(){
      if(!trim.lo&&trim.hi===1&&t.voice==='sample')return t.sample
      const piece=data.slice(Math.floor(data.length*trim.lo),Math.ceil(data.length*trim.hi))
      return {name:source,data:toSample({duration:piece.length/SR,sampleRate:SR,numberOfChannels:1,getChannelData:()=>piece})}
    }
    function listen(){
      if(preview){quiet();return}
      try{
        const clip={...t,voice:'sample',sample:cut()}
        const stop=unlock().sound(clip,selected,60,112,audio.currentTime+.002,8)
        preview={stop,start:audio.currentTime}
        toggle($('previewSample'),true);playhead.hidden=false
        if(!audible(p,selected)||!p.master||!t.level)report('请先取消静音或提高音量')
      }catch{report('选区内没有可用声音')}
    }
    // Committing a cut and inserting the note are a single undo operation.
    function place(s,replace=false){
      const existing=t.banks[bank][s]
      const remove=s!==null&&existing&&!replace
      let clip
      if(!remove&&(trim.lo||trim.hi<1)){
        try{clip=cut()}catch{return report('选区内没有可用声音')}
      }
      quiet()
      if(clip)halt(false)
      row=selected;step=-1
      mutate(()=>{
        if(clip){
          t.sample=clip;t.voice='sample';t.note=60
          t.gate=clamp(Math.ceil((trim.hi-trim.lo)*seconds/stepTime(p)),1,16)
        }
        if(s!==null)t.banks[bank][s]=remove?null:{notes:[t.note],velocity:108,gate:t.gate}
      })
      if(clip)open(0)
      if(s!==null&&!remove&&!playing)view.listen()
    }
    const edit=make('div','captureKeys',unit)
    key(edit,'previewSample','play','试听选区',listen)
    key(edit,'cutSample','scissors','裁切本轨采样',()=>place(null))
    key(edit,'resetTrim','rotate-ccw','重置选区',()=>{quiet();trim.lo=0;trim.hi=1;paint()})
    paint()
    const sequence=make('div','sequence',el)
    const bankBar=make('div','bankBar',sequence)
    const choices=banks.map((name,b)=>{
      const btn=key(bankBar,'sampleBank'+b,null,'小节 '+name,()=>{
        const run=playing;halt(false);bank=b;chain=false;step=-1;seek(0);refresh()
        if(run)start()
      })
      accent(btn,colors[b]);btn.textContent=name
      return btn
    })
    const grid=make('div','beatGrid',sequence)
    accent(grid,channels[selected][2])
    const steps=Array.from({length:16},(_,s)=>{
      const btn=key(grid,'beat'+s,null,'第 '+(s+1)+' 步',()=>place(s))
      btn.dataset.beat=s
      if(s%4===0)text('b','',btn,s/4+1)
      make('i','',btn)
      return btn
    })
    const add=key(sequence,'placeSample','plus','拖到节拍格，或点按放入空位',()=>{
      const s=t.banks[bank].indexOf(null)
      if(s<0)return report('本小节已满，点亮起的格子可以清除该音符')
      place(s)
    })
    add.insertAdjacentHTML('afterbegin',svg('grip'))
    draggable(add,'[data-beat]',channels[selected][0],channels[selected][2],tile=>place(+tile.dataset.beat,true))
    return {listen,dispose:()=>observer.disconnect(),sync(){
      choices.forEach((btn,b)=>toggle(btn,b===bank))
      steps.forEach((btn,s)=>toggle(btn,!!t.banks[bank][s]))
      $('flowCapture').disabled=$('mic').disabled
    },frame(){
      const prev=grid.querySelector('.now'),next=playing?steps[cursor]:null
      if(prev!==next){prev?.classList.remove('now');next?.classList.add('now')}
      if(!preview)return
      const head=trim.lo+(audio.currentTime-preview.start)/seconds
      if(head>=trim.hi)quiet()
      else playhead.style.left=head*100+'%'
    }}
  }

  // The same 8x16 project data draws the source clips and each timeline occurrence.
  function score(parent,b){
    const canvas=make('canvas','score',parent)
    canvas.width=320;canvas.height=104
    const ctx=canvas.getContext('2d')
    function draw(){
      ctx.clearRect(0,0,320,104)
      ctx.fillStyle='#0002'
      for(let s=0;s<16;s+=4)ctx.fillRect(20*s,0,2,104)
      p.tracks.forEach((t,r)=>{
        ctx.fillStyle='#080f1d'
        t.banks[b].forEach((note,s)=>{
          if(!note)return
          ctx.globalAlpha=.45+note.velocity/250
          ctx.fillRect(s*20,13*r+1,Math.min(4,isDrum(t)?1:note.gate)*20-3,9)
        })
      })
    }
    draw()
    return draw
  }
  function arrange(el){
    const library=make('div','clipShelf',el)
    const draws=[],slots=[]
    let drawnRevision=revision
    selectedSlot=clamp(selectedSlot,0,p.order.length-1)
    function change(list,index){
      if(!list.length||list.length>32)return
      halt(false);selectedSlot=clamp(index,0,list.length-1)
      songBar=0;bank=list[0];chain=true;step=-1
      mutate(()=>{p.order=list});seek(0);open(1)
      const destination=$('console').querySelector('[data-slot="'+selectedSlot+'"]')
      if(destination)destination.scrollIntoView({block:'nearest',inline:'nearest'})
    }
    function insert(b,index){
      const list=p.order.slice()
      list.splice(index,0,b)
      change(list,index)
    }
    function move(from,to){
      if(from===to||to<0||to>=p.order.length)return
      const list=p.order.slice()
      list.splice(to,0,list.splice(from,1)[0])
      change(list,to)
    }
    banks.forEach((name,b)=>{
      const card=key(library,'append'+name,null,'点按追加或拖入时间线 · '+name,()=>insert(b,p.order.length),'clipCard')
      accent(card,colors[b]);text('b','',card,name)
      draws.push(score(card,b))
      card.insertAdjacentHTML('beforeend',svg('plus'))
      card.disabled=p.order.length>=32
      draggable(card,'[data-slot],.endSlot',name,colors[b],target=>insert(b,Number(target.dataset.slot??p.order.length)))
    })
    const track=make('div','arranger',el)
    const list=make('div','arrangeList',track)
    const commands=make('div','arrangeTools',el)
    const presets=make('div','templates',commands)
    for(const plan of ['ABCD','AABBCBCD','AABBAABBCCDDBBCD']){
      const order=[...plan].map(c=>banks.indexOf(c))
      const btn=key(presets,'preset'+plan.length,null,plan.length+' 小节 · '+plan,()=>change(order,0))
      text('b','',btn,plan.length)
      const motif=make('span','motif',btn)
      order.forEach(b=>accent(make('i','',motif),colors[b]))
      toggle(btn,order.join()===p.order.join())
    }
    const back=key(commands,'moveLeft','back','左移',()=>move(selectedSlot,selectedSlot-1))
    const forward=key(commands,'moveRight','forward','右移',()=>move(selectedSlot,selectedSlot+1))
    key(commands,'copyBar','copy','重复选中小节',()=>insert(p.order[selectedSlot],selectedSlot+1)).disabled=p.order.length>=32
    key(commands,'removeBar','trash-2','移除选中小节',()=>change(p.order.filter((_,i)=>i!==selectedSlot),selectedSlot)).disabled=p.order.length<2
    key(commands,'flowEditor','layout-grid','编辑选中小节的音符',()=>{
      if(songBar!==selectedSlot||!chain)jump(selectedSlot,false)
      bridge(()=>desk.showRoom(false))
    })
    function select(i){
      selectedSlot=i
      slots.forEach((tile,k)=>toggle(tile,k===i))
      back.disabled=i===0;forward.disabled=i===slots.length-1
    }
    p.order.forEach((b,i)=>{
      const tile=key(list,'',null,'第 '+(i+1)+' 小节 · '+banks[b],()=>{select(i);jump(i,playing)},'orderClip')
      slots.push(tile);accent(tile,colors[b]);tile.dataset.slot=i;tile.dataset.pattern=b
      text('span','index',tile,pad2(i+1))
      const block=make('span','clipContent',tile)
      text('b','',block,banks[b]);block.insertAdjacentHTML('beforeend',svg('grip'))
      draws.push(score(block,b))
      draggable(tile,'[data-slot]',banks[b],colors[b],target=>move(i,+target.dataset.slot))
      tile.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight'].includes(e.key))return
        e.preventDefault()
        const target=clamp(i+(e.key==='ArrowRight'?1:-1),0,slots.length-1)
        if(e.shiftKey)move(i,target)
        else{select(target);jump(target,playing)}
        $('console').querySelector('[data-slot="'+target+'"]').focus()
      }
    })
    if(p.order.length%8&&p.order.length<32){
      key(list,'appendCopy','plus','在末尾重复选中小节，或拖入新小节',()=>insert(p.order[selectedSlot],p.order.length),'endSlot')
    }
    select(selectedSlot)
    let current
    return {
      sync(){
        if(drawnRevision!==revision){draws.forEach(draw=>draw());drawnRevision=revision}
      },
      frame(i,ratio){
        const tile=playing&&chain?slots[i]:null
        if(current!==tile){
          current?.classList.remove('sounding');current=tile
          current?.classList.add('sounding')
          if(current&&!cancelGesture)current.scrollIntoView({block:'nearest',inline:'nearest'})
        }
        tile?.style.setProperty('--head',ratio*100+'%')
      }
    }
  }

  function fader(parent,id,title,obj,prop){
    const rail=make('div','levelRail',parent)
    const input=describe(make('input','levelInput',rail,id),title)
    input.type='range';input.min=0;input.max=100;input.step=1
    input.setAttribute('aria-orientation','vertical')
    const out=make('output','levelOut',parent)
    out.htmlFor=id
    let moving=false
    input.oninput=()=>{
      if(!moving)remember()
      moving=true;obj[prop]=+input.value
      changed(false)
    }
    input.onchange=input.onblur=()=>{if(moving){moving=false;refresh()}}
    return ()=>{
      input.value=obj[prop];out.textContent=obj[prop]
      input.setAttribute('aria-valuetext',obj[prop]+'%')
    }
  }
  function knob(parent,i,t){
    const knob=describe(make('div','panKnob',parent,'panKnob'+i),channels[i][0]+' 声像 · 拖动调节')
    make('i','',knob)
    function update(){
      knob.style.setProperty('--angle',t.pan*1.4+'deg')
      knob.setAttribute('aria-valuenow',t.pan)
      knob.setAttribute('aria-valuetext',t.pan?(t.pan<0?'L ':'R ')+Math.abs(t.pan):'中')
    }
    const set=v=>{if(t.pan!==v)mutate(()=>{t.pan=v})}
    sliderKeys(knob,-100,100,2,()=>t.pan,set)
    knob.ondblclick=()=>set(0)
    gesture(knob,start=>{
      const initial=t.pan
      let moving=false
      return {move:e=>{
        const pan=clamp(initial+Math.round(e.clientX-start.clientX+start.clientY-e.clientY),-100,100)
        if(pan===t.pan)return
        if(!moving)remember()
        moving=true;t.pan=pan;changed(false)
      },end(){if(moving)refresh()}}
    })
    return update
  }
  function mixer(el){
    const deskArea=make('div','mixerDesk',el)
    const strips=make('div','channelRow',deskArea)
    const peaks=[],updates=[]
    channels.forEach(([name,icon,color],i)=>{
      const t=p.tracks[i]
      const strip=make('div','channelStrip',strips)
      accent(strip,color)
      text('b','channelTitle',strip,name).insertAdjacentHTML('afterbegin',svg(icon))
      updates.push(knob(strip,i,t),fader(strip,'flowLevel'+i,name+' 音量',t,'level'))
      peaks.push(make('i','led',make('div','peakTrack',strip.querySelector('.levelRail'))))
      const ms=make('div','channelButtons',strip)
      for(const [id,caption] of [['mute','静音'],['solo','独奏']]){
        const btn=key(ms,'flow'+id+i,null,caption+' · '+name,()=>$(id+i).click(),id)
        btn.textContent=id==='mute'?'M':'S'
        updates.push(()=>toggle(btn,t[id]))
      }
      updates.push(()=>strip.classList.toggle('muted',!audible(p,i)))
    })
    if(p.vocal){
      const v=make('div','channelStrip vocalStrip',strips)
      accent(v,'#ffe1ad');text('b','channelTitle',v,'Vox').insertAdjacentHTML('afterbegin',svg('mic'))
      key(v,'flowVoice','headphones','人声录音棚',()=>bridge(()=>gear.open('booth')))
      updates.push(fader(v,'flowVocal','人声音量',p.rack,'vocal'))
    }
    const master=make('div','channelStrip masterStrip',deskArea)
    accent(master,'#ffda9b');text('b','channelTitle',master,'MAIN')
    const fx=make('div','channelButtons',master)
    key(fx,'flowEQ','eq','均衡与压缩',()=>bridge(()=>gear.open('eq')))
    key(fx,'flowFX','waves','混响与延迟',()=>bridge(()=>gear.open('effects')))
    updates.push(fader(master,'flowMaster','总音量',p,'master'))
    const meters=['left','right'].map(side=>make('i','led',make('div','peakTrack '+side,master.querySelector('.levelRail')),'flow-'+side))
    const mute=key(master,'flowSilence','volume-2','总静音',()=>$('mute').click())
    // A pinned master remains reachable as the instrument bank scrolls on phones.
    const navigator=make('div','channelNav',el)
    const tracks=Array.from(strips.children)
    const shortcuts=tracks.map((strip,i)=>{
      const [name,icon,color]=channels[i]||['Vox','mic','#ffe1ad']
      const btn=key(navigator,'jumpTrack'+i,icon,name,()=>strip.scrollIntoView({block:'nearest',inline:'start'}))
      accent(btn,color)
      return btn
    })
    function syncScroll(){
      navigator.hidden=strips.scrollWidth<=strips.clientWidth+1
      if(navigator.hidden)return
      const box=strips.getBoundingClientRect()
      tracks.forEach((strip,i)=>{
        const bounds=strip.getBoundingClientRect()
        toggle(shortcuts[i],bounds.left>=box.left-2&&bounds.right<=box.right+2)
      })
    }
    const observer=new ResizeObserver(syncScroll)
    observer.observe(strips);strips.onscroll=syncScroll;syncScroll()
    const buffer=new Float32Array(512)
    return {
      dispose:()=>observer.disconnect(),
      sync(){
        updates.forEach(fn=>fn())
        mute.innerHTML=svg(p.master?'volume-2':'volume-x');toggle(mute,!p.master)
      },
      frame(){
        peaks.forEach((bar,i)=>{
          let peak=0
          if(graph){
            graph.trackMeters[i].getFloatTimeDomainData(buffer)
            for(const n of buffer)peak=Math.max(peak,Math.abs(n))
          }
          bar.style.clipPath='inset('+clamp(-35*Math.log10(peak||.0001),0,100)+'% 0 0)'
        })
        meters.forEach((bar,i)=>{
          bar.style.clipPath='inset('+meterInsets[i]+'% 0 0)'
        })
      }
    }
  }

  const outputs=[
    ['exportSong','WAV','整曲混音 · 44.1 kHz 立体声'],
    ['exportMidi','MIDI','音符与节奏 · MIDI'],
    ['exportBundle','ZIP','混音、分轨、采样、MIDI 与工程'],
    ['exportProject','工程','可重新打开的工程文件']
  ]
  const jobs=new Map()
  async function render(i){
    if(jobs.get(i)?.busy)return
    const job={busy:true,revision,progress:0}
    jobs.set(i,job);sync()
    try{
      if(i===0)job.size=await exportMix(p.order,false)
      else if(i===1){
        const midi=makeMidi(p)
        download(midi,'.mid');job.size=midi.size
      }else if(i===2){
        halt(false)
        const snapshot=clone(p)
        const count=1+p.tracks.filter(used).length+Number(!!p.vocal)
        const zip=await packageSong(snapshot,()=>{
          job.progress+=1/(count+1);sync()
        })
        download(zip,'-Session.zip',snapshot.name)
        job.size=zip.size
      }else{
        $('save').click();job.size=new Blob([JSON.stringify(p)]).size
      }
    }catch{report('生成失败，请缩短歌曲后重试')}
    finally{job.busy=false;sync()}
  }
  function deliver(el){
    const cards=make('div','outputShelf',el)
    const actions=outputs.map(([id,name,label],i)=>{
      const choice=key(cards,id,null,label,()=>render(i),'outputCard')
      accent(choice,colors[i]);art(choice,i,true)
      const caption=text('b','',choice,name)
      const badge=make('span','badge',caption)
      const detail=make('output','',choice)
      return {choice,badge,detail}
    })
    return {sync(){
      const notes=p.tracks.some(used)
      const audibleMix=p.master&&((p.vocal&&p.rack.vocal)||p.tracks.some((t,i)=>used(t)&&audible(p,i)&&t.level))
      const available=[audibleMix,notes,notes||p.vocal,true]
      const stats=['44.1 kHz · 16 bit',p.tracks.filter(used).length+' 轨',p.tracks.filter(used).length+Number(!!p.vocal)+' 分轨','.studio.json']
      actions.forEach(({choice,badge,detail},i)=>{
        const job=jobs.get(i),busy=job?.busy,done=job?.size&&job.revision===revision
        choice.disabled=!!busy||!available[i]||(!i&&rendering)
        choice.setAttribute('aria-busy',String(!!busy))
        choice.classList.toggle('done',!!done)
        choice.style.setProperty('--fill',(busy?job.progress:0)*100+'%')
        badge.innerHTML=svg(busy?'rotate-ccw':done?'check':'download')
        detail.textContent=busy?(job.progress?Math.round(job.progress*100)+'%':'…'):done?(job.size>1048576?(job.size/1048576).toFixed(1)+' MB':Math.ceil(job.size/1024)+' KB'):!available[i]?(i?'无音符':'静音'):stats[i]
      })
    }}
  }
  function newSession(replace){
    modal('新建工程','<div class="visualDecision">替换当前草稿，可撤销</div>',[
      ['示例','',()=>replace(project())],['空白','',()=>replace(project(false))]
    ])
    const [demo,empty]=$('dialog').querySelectorAll('footer button')
    art(demo,0,true);empty.insertAdjacentHTML('afterbegin',svg('file-plus'))
  }
  function confirmReplace(label,name,commit,clip=false){
    modal('替换'+label,'<div class="visualDecision"></div>',[
      ['取消','',null],['替换','primary',commit]
    ])
    const preview=$('dialog').querySelector('.visualDecision')
    art(preview,clip?0:3,!clip)
    text('b','',preview,name)
    const [cancel,accept]=$('dialog').querySelectorAll('footer button')
    cancel.insertAdjacentHTML('afterbegin',svg('x'));accept.insertAdjacentHTML('afterbegin',svg('check'))
  }
  function recording(c,i){
    const analyser=audio.createAnalyser()
    analyser.fftSize=2048
    c.input=audio.createMediaStreamSource(c.stream)
    c.input.connect(analyser)
    modal(channels[i][0]+' · REC','<canvas width="900" height="220" id="captureScope"></canvas><div class="recording"></div><output id="captureTime"></output>',[
      ['放弃','',()=>endCapture(false)],['停止并使用','primary',()=>endCapture(true)]
    ])
    $('dialog').querySelectorAll('footer button').forEach((b,j)=>{
      b.setAttribute('aria-label',b.textContent);b.title=b.textContent
      b.innerHTML=svg(j?'square':'trash-2')
    })
    const ctx=$('captureScope').getContext('2d'),samples=new Float32Array(analyser.fftSize)
    const start=performance.now()
    const draw=()=>{
      if(capture!==c)return
      analyser.getFloatTimeDomainData(samples)
      const elapsed=Math.min(8,(performance.now()-start)/1000)
      $('captureTime').textContent=elapsed.toFixed(1)+' / 8.0 s'
      ctx.clearRect(0,0,900,220);ctx.fillStyle='#8befcc'
      for(let x=0;x<900;x+=5){
        let peak=0
        for(let n=Math.floor(x*samples.length/900);n<(x+5)*samples.length/900;n++)peak=Math.max(peak,Math.abs(samples[n]))
        const size=Math.max(1,Math.min(109,260*peak))
        ctx.fillRect(x,110-size,3,size*2)
      }
      c.frame=requestAnimationFrame(draw)
    }
    draw()
  }
  bind('workflow',()=>active?desk.closeTool():open())
  bind('returnFlow',()=>open())
  bind('editFlow',()=>open(fromFlow?page:1))
  window.workflowUI={open,sync,leave,frame,silence:quiet,recording,newSession,confirmReplace,
    sampleReady(track){if(active&&page===0){selected=track;open(0)}},
    switched(){selectedSlot=0;selected=5;page=0;if(active)open(0)}
  }
  const direct=()=>{if(location.hash==='#workbench')open(0)}
  addEventListener('hashchange',direct)
  if(document.body.hasAttribute('data-workbench'))open(0)
  else direct()
})()
