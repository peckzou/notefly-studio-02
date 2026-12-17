// Visual prompts for short drills, then one uninterrupted eight-bar performance.
function makeMixCoach({root,mixer:m,parent,block,button,wake,sync,popup,dismiss,tip,stopReplay,read,reset,acquired,rehearse}){
  const {bars,measure,assess,set}=djMix
  const [a,b]=m.decks
  const panel=block(parent,'mixCoach')
  const tracks=block(panel,'mixTracks')
  const cells=m.decks.map((d,i)=>{
    const row=block(tracks,'mixRow side'+i)
    block(row,'',i?'B':'A','b')
    return bars.map((v,j)=>block(row,'',String(j+1),'i'))
  })
  const readout=block(panel,'mixReadout')
  const words=block(readout,'mixWords')
  const name=block(words,'','','b'),value=block(words,'','','output','mixValue')
  const rail=block(readout,'mixRail'),zone=block(rail,'zone','','i'),pin=block(rail,'pin','','i')
  const beats=block(readout,'mixBeats')
  for(let j=0;j<4;j++)block(beats,'','','i')
  const live=block(panel,'mixLive')
  const sequence=block(live,'mixSequence')
  const cards=bars.map(({title},i)=>{
    const card=block(sequence,'')
    block(card,'',String(i+1),'b')
    block(card,'',title,'span')
    return card
  })
  const actions=block(live,'mixActions')
  const demo=button(actions,'mixDemo','看示范',()=>start(true),'','play')
  const begin=button(actions,'mixStart','开始合练',()=>start(false),'','circle')
  const review=button(actions,'mixReview','复盘',results,'','headphones')
  let run=null,attempt=null,sound=null,feedback='',beatStamp=''
  const text=(el,x)=>{if(el.textContent!==x)el.textContent=x}
  const show=(label,x)=>{
    text(name,label);text(value,x)
  }
  const signed=v=>(v>0?'+':'')+v.toFixed(1)
  function update(){
    const {current:s,passed,progress,take}=read()
    if(!s)return
    panel.classList.toggle('done',passed)
    tracks.hidden=readout.hidden=!!s.live
    live.hidden=!s.live
    if(s.live){
      demo.innerHTML=svg('play')+'看示范';begin.innerHTML=svg('circle')+'开始合练'
      demo.disabled=begin.disabled=false
      review.hidden=!attempt||attempt.take!==take
      $('djCount').textContent='第 8 章'
      $('djTitle').textContent='八小节合练'
      $('djProgress').textContent='最佳 '+(progress.best||0)+' / 8'
      $('djReset').hidden=$('djPrev').hidden=true
      cards.forEach(card=>card.className='')
      return
    }
    $('djReset').hidden=$('djPrev').hidden=false
    const g=s.gauge
    rail.hidden=!g;beats.hidden=!!g
    if(g){
      const pct=n=>clamp((n-g.min)*100/(g.max-g.min),0,100)
      const left=pct(g.target-g.margin)
      zone.style.left=left+'%';zone.style.width=(pct(g.target+g.margin)-left)+'%'
    }
    if(s.checkListen&&!passed)$('djAction').textContent=s.action
    beatStamp=''
    paint()
  }
  function paint(){
    const {current:s,passed}=read()
    if(s.live){if(run)tick();return}
    const pos=m.decks.map(d=>Math.floor(d.beats()+.0001))
    const stamp=pos.join('/')+'/'+a.playing+b.playing
    if(beatStamp!==stamp){
      beatStamp=stamp
      for(const [i,row] of cells.entries())row.forEach((e,j)=>{
        e.classList.toggle('now',Math.floor(pos[i]/4)===j)
        e.classList.toggle('past',Math.floor(pos[i]/4)>j)
      })
      const which=s.listenDeck??(s.key.endsWith('1')&&!s.period?1:0)
      Array.from(beats.children).forEach((el,j)=>el.classList.toggle('lit',m.decks[which].running&&pos[which]%4===j))
    }
    const g=s.gauge
    if(g){
      const v=measure(g.key,m),ok=Math.abs(v-g.target)<=g.margin+.000001
      const label=g.key==='trim1'?signed(v):g.key==='tempo1'?v.toFixed(1):String(v)
      show(g.label+'  '+label+g.unit,(ok?'✓ ':'→ ')+g.target+g.unit)
      pin.style.left=clamp((v-g.min)*100/(g.max-g.min),0,100)+'%'
      rail.classList.toggle('hit',ok)
    }else if(s.period){
      show('下一句',b.waiting?'还有 '+Math.ceil((b.start-b.now)*a.bpm/60)+' 拍':passed?'已进入':'按 B · IN')
    }else if(s.checkListen&&(!m.decks[s.listenDeck].running||!s.fits(m))&&!passed){
      show('播放条件未满足','按 ↺ 恢复本步')
    }else if(s.group.index===2){
      show('预听 '+(m.pfl===0?'A':m.pfl===1?'B':'主混音'),'B − A  '+signed(measure('trim1',m))+' dB')
    }else{
      const i=s.listenDeck??(s.key.endsWith('1')?1:0)
      const row=pos[i],place=(Math.floor(row/4)+1)+'.'+(row%4+1)
      show(s.checkListen?'跟拍聆听':m.pfl===-1?'主混音':'耳机预听', (i?'B':'A')+' · '+place)
    }
  }
  function outline(box){
    const list=block(box,'mixOutline')
    for(const item of bars){
      const row=block(list,'')
      block(row,'',pad2(item.index+1),'b')
      block(row,'',item.action,'span')
    }
  }
  function metronome(when,first){
    const ctx=m.ctx,osc=ctx.createOscillator(),amp=ctx.createGain()
    osc.frequency.value=first?1100:750
    amp.gain.setValueAtTime(.12,when);amp.gain.exponentialRampToValueAtTime(.0001,when+.075)
    osc.connect(amp).connect(ctx.destination)
    osc.start(when);osc.stop(when+.08)
    return osc
  }
  function start(isDemo){
    if(run)return cancel()
    if(!read().current?.live||m.take)return
    wake();stopReplay();stopReview();reset()
    const start=m.ctx.currentTime+2.1
    run={start,isDemo,acted:new Set(),checks:[],count:[],stamp:-1}
    feedback=null
    for(let i=0;i<4;i++)run.count.push(metronome(start-2+i*.5,i===0))
    if(!isDemo)m.startTake(cancel)
    for(const d of m.decks){
      d.play(start,0)
      d.node.src.stop(start+16)
    }
    root.classList.add('mixRunning')
    root.querySelector('.djPanel').inert=true
    demo.disabled=!isDemo;begin.disabled=isDemo
    review.hidden=true
    const stopButton=isDemo?demo:begin
    stopButton.innerHTML=svg('square')+'停止'
    stopButton.setAttribute('aria-label','停止')
    $('djCount').textContent=isDemo?'示范':'合练'
    sync()
    tick()
  }
  function act(key){
    if(!run||run.isDemo)return
    const n=Math.floor((m.ctx.currentTime-run.start)/2)
    // The audio clock can cross a bar boundary between two animation frames.
    // Grade the preceding state before the next gesture changes either deck.
    closeBars(n)
    if(n>0&&bars[n]?.key===key)run.acted.add(n)
  }
  function closeBars(n){
    while(run.checks.length<Math.min(n,bars.length)){
      const j=run.checks.length
      const issue=run.isDemo?'':assess(m,j,run.acted.has(j))
      run.checks.push(issue)
      cards[j].className=issue?'miss':'ok'
    }
  }
  function target(id){
    root.querySelectorAll('.djTarget').forEach(el=>el.classList.remove('djTarget'))
    if(!id)return
    const control=$(id)
    control.classList.add('djTarget')
    const area=root.getBoundingClientRect(),r=control.getBoundingClientRect()
    const top=area.top+parent.offsetHeight+12
    if(r.top<top||r.bottom>area.bottom-9)root.scrollTop+=r.top-(top+area.bottom-r.height)/2
  }
  function demonstrate(n,part){
    const item=bars[n]
    if(n===7){
      if(a.playing&&part>.22){a.seek(0,false);sync()}
      return
    }
    const from=[0,0,25,0,-24,50,75][n]
    const v=Math.round(from+(item.target-from)*clamp((part-.06)/(n===4?.12:.77),0,1))
    if(measure(item.key,m)!==v){
      set(m,item.key,v)
      if(item.key==='cross')$('cross').value=v
      else sync()
    }
  }
  function tick(){
    const seconds=m.ctx.currentTime-run.start,n=Math.floor(seconds/2)
    if(seconds<0){
      const remain=clamp(Math.ceil(-seconds*2),1,4)
      text($('djTitle'),'预备 · '+remain)
      text($('djAction'),'四声后双盘自动启动，先只听 A。')
      text($('djProgress'),'120 BPM')
      targetIfChanged('')
      return
    }
    closeBars(n)
    if(n>=8)return end()
    const item=bars[n],beat=1+Math.floor(seconds*2)%4
    if(n!==run.stamp){
      run.stamp=n
      root.querySelector('.djPanel').inert=run.isDemo
      cards[n].className='current'
      targetIfChanged(item.key)
      text($('djTitle'),(n+1)+'/8 · '+item.title)
      text($('djAction'),item.action)
    }
    if(run.isDemo)demonstrate(n,seconds/2-n)
    const val=item.key==='cue0'?(a.playing?'A 播放':'A 已停'):measure(item.key,m)+(item.key==='cross'?'':' dB')
    text($('djProgress'),'第 '+beat+' 拍 · '+val)
    const hint=n===7?'收尾后自动停止。':'下一小节 · '+bars[n+1].action
    text($('djHint'),hint)
    cards[n].style.setProperty('--played',Math.floor((seconds/2-n)*100)+'%')
  }
  function targetIfChanged(key){
    if(feedback===key)return
    feedback=key;target(key)
  }
  function release(){
    run.count.forEach(node=>node.stop())
    run=null
    root.classList.remove('mixRunning')
    root.querySelector('.djPanel').inert=false
    demo.setAttribute('aria-label','看示范');begin.setAttribute('aria-label','开始合练')
    m.stop()
  }
  function end(){
    const {isDemo,checks}=run
    release()
    if(isDemo){reset();tip('示范结束。轮到你来接这两首歌了。');return}
    const result=m.finishTake(16)
    if(!result){reset();tip('没有录到声音，请重新合练。');return}
    const score=checks.filter(x=>!x).length
    attempt={take:result,checks,score}
    acquired(result,score)
    results()
  }
  function cancel(){
    if(!run)return
    release()
    if(m.take)m.finishTake()
    reset();tip('已中止本轮，上一段完整录音仍可使用。')
  }
  function stopReview(){
    if(!sound)return
    sound.pause();URL.revokeObjectURL(sound.src);sound=null
    root.querySelectorAll('.mixCheck.playing').forEach(b=>b.classList.remove('playing'))
  }
  function listen(n,el){
    const pause=el.classList.contains('playing')
    stopReplay();stopReview()
    if(pause)return
    el.classList.add('playing')
    const clip=sound=new Audio(URL.createObjectURL(attempt.take.blob))
    clip.currentTime=n*2
    clip.ontimeupdate=()=>{if(sound===clip&&clip.currentTime>=(n+1)*2)stopReview()}
    clip.onended=()=>{if(sound===clip)stopReview()}
    clip.play().catch(()=>{if(sound===clip){stopReview();tip('无法回听，请下载 WAV。')}})
  }
  function results(){
    stopReplay();m.stop();sync()
    const box=popup('转场复盘 · '+attempt.score+' / 8')
    const first=attempt.checks.findIndex(Boolean)
    block(box,'djSmall',first<0?'八个动作都踩中了。点任意一行，听这一小节的混音。':'第 '+(first+1)+' 小节可以再练。点任意一行，听当时录下的两秒。')
    const grid=block(box,'mixChecks')
    let chosen=first
    bars.forEach((bar,i)=>{
      const issue=attempt.checks[i]
      const el=button(grid,'reviewBar'+i,'',()=>{
        chosen=i
        $('mixFix').textContent='单练第 '+(i+1)+' 小节'
        $('mixFix').hidden=false
        listen(i,el)
      },'mixCheck '+(issue?'retry':'ok'),'play','听第 '+(i+1)+' 小节 · '+bar.title)
      block(el,'',pad2(i+1),'i');block(el,'',bar.title,'b')
      block(el,'',issue||'✓ 达标','span')
    })
    const foot=block(box,'mixFoot')
    const fix=button(foot,'mixFix','单练第 '+(chosen+1)+' 小节',()=>{
      dismiss();rehearse(bars[chosen].drill)
    })
    fix.hidden=chosen<0
    fix.title='只练这一小节的动作';fix.setAttribute('aria-label',fix.title)
    button(foot,'mixRetry','再练一次',()=>{dismiss();start(false)},'','rotate-ccw')
    button(foot,'mixDownload','存 WAV',()=>download(attempt.take.blob,'.wav','Studio-02-Transition'),'djResume','download')
  }
  function dispose(){
    stopReview()
    if(run){release();if(m.take)m.finishTake()}
  }
  return {update,paint,outline,start,act,cancel,dispose,stopReview,get active(){return !!run}}
}
