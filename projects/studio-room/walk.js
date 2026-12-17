;(()=>{
  'use strict'
  const {button,make,iconButton,tip}=desk, floor=studioFloor()
  const world=$('walkWorld'),hall=$('hall'),actor=$('person'),figure=$('figure'),mark=$('waypoint')
  // Each prop has a clickable silhouette and a separate location for the musician's feet.
  const props={
    desk:['上楼 · 控制室','audio-lines',[248,149,341,367],[389,531],[407,310]],
    booth:['人声录音棚','mic',[799,234,264,219],[935,428],[941,299]],
    grand:['三角钢琴','piano',[0,445,476,480],[545,805],[306,745]],
    stage:['舞台电钢琴','piano',[1146,708,325,168],[1100,801],[1285,789]],
    analogue:['模拟合成器','keyboard',[1231,624,245,147],[1138,674],[1352,664]],
    modular:['模块合成器','audio-lines',[1472,557,114,336],[1353,580],[1520,651]],
    sample:['采样','mic',[391,526,90,159],[526,633],[425,568]],
    arrange:['歌曲顺序','list-music',[1174,556,101,111],[1145,589],[1225,596]],
    eq:['均衡器与压缩器','sliders-horizontal',[8,445,191,111],[414,534],[97,486]],
    effects:['空间效果器','waves',[1064,245,146,138],[1089,499],[1114,294]],
    tape:['开盘录音机','file-audio-2',[56,355,130,95],[385,536],[122,394]],
    screen:['编曲台','waves',[607,243,148,187],[679,457],[677,340]],
    mixer:['调音台','sliders-horizontal',[619,73,332,124],[716,458],[787,141]],
    kit:['爵士鼓','drum',[1130,298,266,210],[1251,546],[1262,439]],
    guitar:['电吉他','guitar',[1404,378,77,156],[1395,559],[1446,475]],
    amp:['吉他音箱','audio-lines',[1482,438,104,100],[1431,566],[1531,468]],
    lamp:['氛围灯','settings-2',[0,335,66,106],[424,538],[31,378]]
  }
  const stairs=[[386,529],[342,502],[374,286],[446,265],[510,222]]
  const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1],KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]}
  let pos=[784,682],path=[],dest='',face=0,mirror=false,steps=0,lastTime=0,arrived='',lastHint='',swipe=null
  const heldDir=new Set()
  const active=()=>!world.hidden&&!$('lounge').hidden
  function screen(el,x,y,w,h){
    el.style.left=100*x/1586+'%';el.style.top=100*y/992+'%'
    if(w){el.style.width=w*100/1586+'%';el.style.height=h*100/992+'%'}
  }
  function center(){
    if(!active())return
    world.scrollLeft=hall.offsetLeft+pos[0]/1586*hall.clientWidth-world.clientWidth*.5
  }
  function paint(moving=false){
    actor.dataset.pos=pos.map(Math.round).join(',')
    screen(actor,...pos)
    const size=142+(.085*(pos[1]-450))
    actor.style.width=(size*6/7)*100/1586+'%'
    actor.style.height=size*100/992+'%'
    actor.style.setProperty('--dir',mirror?-1:1)
    const frame=moving?Math.floor(steps/18)%8+1:0
    figure.firstElementChild.style.transform='translate('+(-frame*100/9)+'%,'+(-face*20)+'%)'
    if(moving)center()
  }
  function turn(dx,dy){
    face=Math.round(Math.atan2(Math.abs(dx),dy)*4/Math.PI)
    mirror=dx<0
  }
  function stop(){
    path=[];heldDir.clear();dest='';mark.hidden=true;if(!floor.contains(pos))pos=[...props.desk[3]];paint()
  }
  function view(exploring){
    stop();desk.closeTool()
    $('roomScroll').hidden=exploring
    world.hidden=!exploring
    $('walkHint').hidden=!exploring
    $('changeView').innerHTML=svg(exploring?'audio-lines':'layout-grid')+'<span>'+(exploring?'控制室':'录音大厅')+'</span>'
    $('changeView').setAttribute('aria-label',exploring?'进入控制室':'返回录音大厅')
    $('lounge').classList.toggle('in-world',exploring)
    if(exploring){center();if(arrived==='desk'){pos=[...stairs.at(-1)];path=[...stairs].reverse().slice(1);arrived='';paint();center()}}
    else{
      const pane=$('roomScroll')
      pane.scrollLeft=(pane.scrollWidth-pane.clientWidth)/2
    }
  }
  function visit(id){
    const data=props[id];arrived=id
    if(data)turn(data[4][0]-pos[0],data[4][1]-pos[1])
    paint()
    if(id==='desk'){view(false);return}
    if(id==='sample'||id==='arrange')return workflowUI.open(id==='sample'?0:1)
    if(id==='mixer'){view(false);desk.openTool('mixer');return}
    if(id==='eq'||id==='effects'){gear.open(id);return}
    if(id==='screen'){desk.showRoom(false);return}
    
    if(['mixer','pads','tape','kit','guitar','amp','lamp'].includes(id))desk.activateTool(id)
    else gear.open(id)
  }
  function go(to,id=''){
    if(!active())return
    stop();arrived='';desk.closeTool()
    if(id)unlock()
    path=floor.walk(pos,to)
    if(!path.length){report('通道被挡住了，请换一个位置');return}
    if(id==='desk')path.push(...stairs.slice(1))
    dest=id;mark.hidden=false
    screen(mark,...path.at(-1))
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){
      pos=path.at(-1);stop();center();if(id)visit(id)
    }
  }
  const choose=id=>go(props[id][3],id)
  function closest(){
    let best=arrived||'',min=best?floor.distance(pos,props[best][3]):115
    for(const [key,d] of Object.entries(props)){
      if(['lamp','right','amp'].includes(key))continue
      const dist=floor.distance(pos,d[3])
      if(dist<min){best=key;min=dist}
    }
    return min<115?best:''
  }
  function hint(){
    const next=dest?'go'+dest:path.length?'moving':closest()
    if(lastHint===next)return
    lastHint=next
    const el=$('interact')
    if(dest)el.innerHTML=svg('x')+'正在前往 '+props[dest][0]
    else if(path.length)el.innerHTML=svg('x')+'停止移动'
    else if(next)el.innerHTML='<kbd>E</kbd>'+props[next][0]
    else el.innerHTML=svg('layout-grid')+'点地面移动 · 点设备使用'
  }
  function animate(now){
    const dt=Math.min((now-lastTime)/1000,.055);lastTime=now
    if(active()){
      let speed=dt*490
      const moving=path.length||heldDir.size
      if(heldDir.size){
        const [dx,dy]=[...heldDir].reduce(([x,y],k)=>[x+directions[k][0],y+directions[k][1]],[0,0])
        const len=Math.hypot(dx,dy)
        if(len){
          turn(dx,dy)
          while(speed>0){
            const dist=Math.min(2,speed),x=pos[0]+dx*dist/len,y=pos[1]+dy*dist/len
            if(floor.contains([x,y]))pos=[x,y]
            else if(floor.contains([x,pos[1]]))pos=[x,pos[1]]
            else if(floor.contains([pos[0],y]))pos=[pos[0],y]
            steps+=dist;speed-=dist
          }
        }
      }else while(path.length&&speed>0){
        const next=path[0],gap=floor.distance(pos,next),dx=next[0]-pos[0],dy=next[1]-pos[1]
        if(gap>.1)turn(dx,dy)
        steps+=Math.min(speed,gap)
        if(speed<gap){pos=[pos[0]+dx*speed/gap,pos[1]+dy*speed/gap];speed=0}
        else{pos=path.shift();speed-=gap}
      }
      if(moving){
        paint(true)
        if(!heldDir.size&&!path.length){
          mark.hidden=true;paint()
          const use=dest;dest=''
          if(use)visit(use)
        }
      }
      hint()
    }
    requestAnimationFrame(animate)
  }
  for(const [id,[label,,box,,pin]] of Object.entries(props)){
    const zone=button($('hallDevices'),'',()=>choose(id),'prop')
    zone.id='prop-'+id
    screen(zone,...box)
    tip(zone,label)
    zone.setAttribute('aria-label',label)
    const dot=button($('hallPins'),'',()=>choose(id),'pin')
    dot.id='way-'+id
    if(['desk','booth','sample','arrange'].includes(id)){
      make('span','propName',dot).textContent=({desk:'控制室 ↗',booth:'录音棚',sample:'采样',arrange:'编排'})[id]
    }
    dot.tabIndex=-1
    dot.setAttribute('aria-label','走到'+label)
    screen(dot,...pin);tip(dot,label)
  }
  function nav(){
    stop()
    const panel=desk.panel('nav','设备导航','layout-grid','选择一台设备，自动走过去')
    for(const [id,[name,icon]] of Object.entries(props)){
      if(id!=='right')iconButton(panel,icon,name,()=>choose(id)).dataset.target=id
    }
    for(const [id,label,icon] of [['pads','打击垫','layout-grid'],['leftBox','监听音箱','headphones']]){
      iconButton(panel,icon,label,()=>{view(false);desk.activateTool(id)})
    }
    iconButton(panel,'circle-help','探索说明',help)
  }
  function help(){
    stop()
    modal('在录音室里探索','<p>点一下地面走过去。点设备会自动绕开家具，到达后打开操作面板。手机上可以左右拖动画面，用右上方设备菜单快速定位。</p><p>方向键或 W A S D 移动，E 操作附近的设备。按 Esc 取消行走或收起面板。打开乐器后，电脑键盘会切换到演奏模式。</p><p>点楼梯进入控制室。右上角「制作流程」串起采样、编排、混音与导出。人声棚录制独立人声，红色录入键记录乐器音符。点控制室电脑进入八轨编曲。</p>',[['设备导航','',nav],['知道了','primary']])
  }
  bind('changeView',()=>view(world.hidden))
  bind('interact',()=>{
    if(path.length)return stop()
    const near=closest()
    if(near)choose(near);else nav()
  })
  world.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    swipe={x:e.clientX,y:e.clientY,offset:world.scrollLeft,drag:false}
  })
  world.addEventListener('pointermove',e=>{
    if(!swipe||!e.buttons)return
    const diff=e.clientX-swipe.x
    if(Math.abs(diff)>9&&world.scrollWidth>world.clientWidth+1){
      swipe.drag=true
      world.scrollLeft=swipe.offset-diff
    }
  })
  world.addEventListener('click',e=>{
    if(swipe?.drag&&e.detail){e.stopImmediatePropagation();e.preventDefault()}
    swipe=null
  },true)
  hall.addEventListener('click',e=>{
    if(e.target.closest('button'))return
    const b=hall.getBoundingClientRect()
    go([(e.clientX-b.left)*1586/b.width,(e.clientY-b.top)*992/b.height])
  })
  window.addEventListener('keydown',e=>{
    if(!active()||$('dialog').open||$('academy').open||$('dj').open||e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return
    if(e.key==='Escape'&&path.length){stop();e.preventDefault();return}
    if(desk.tool||e.target.matches('input:not([type=range]),select,textarea')||(e.target.type==='range'&&e.code.startsWith('Arrow')))return
    if(directions[e.code]){
      e.preventDefault()
      if(!e.repeat){
        if(path.length)stop()
        arrived='';heldDir.add(e.code)
      }
    }else if(e.code==='KeyE'){
      e.preventDefault()
      if(!e.repeat)$('interact').click()
    }
  },true)
  window.addEventListener('keyup',e=>{
    if(heldDir.delete(e.code)&&!heldDir.size)paint()
  })
  window.addEventListener('resize',center)
  window.addEventListener('blur',()=>{if(active())stop()})
  window.explorer={view,stop,center,nav,help,props,choose,get pos(){return pos},get active(){return active()}}
  lastHint='initial';view(true);paint();hint();requestAnimationFrame(animate)
})()
