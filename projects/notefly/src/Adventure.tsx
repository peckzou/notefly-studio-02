import {useLanguage, LanguageButton} from './Language'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Rabbit, Turtle, Sun, Moon, RefreshCw, ArrowLeft, ArrowRight, ChevronDown, ChevronRight, Check, Headphones, Mic, MicOff, BookOpen, Music2, Play, RotateCcw, Settings, Volume2, VolumeX, X, Trophy, Leaf, AudioLines } from 'lucide-react'
import { unlockAt, memoryMatch, challenges, explain, initialPrefs, makeRound, MAX_RECORDS, noteName, score, stageName, stars, streak, type Attempt, type Cue, type Preferences, type Session, type Trial } from './ear'
import { strike, fanfare, perform, silence } from './earAudio'
import { useSinger } from './useSinger'
import { distance } from './pitch'
import { Fire, Star } from './icons'
import { AdventurePanel, type Popup } from './AdventurePanel'
import './adventure.css'
import { CrewPicker, useCrew, Portrait } from './Crew'
import { pilots } from './Pilots'

function read<T>(key:string, fallback:T):T {
  try {return JSON.parse(localStorage.getItem('notefly.ear.'+key) ?? 'null') ?? fallback}
  catch {return fallback}
}
function save(key:string,value:unknown){
  try {localStorage.setItem('notefly.ear.'+key, JSON.stringify(value))} catch { /* Session only */ }
}
type Phase = 'idle'|'playing'|'ready'|'feedback'
export const modes = [{label:'听音冒险', icon:Headphones},{label:'弹唱挑战',icon:Mic},{label:'乐谱闯关',icon:BookOpen},{label:'识谱竞速',icon:Music2}]

function LargeKey({label,index,icon,onClick,disabled}:{label:string,index:number,icon:ReactNode,onClick:()=>void,disabled?:boolean}){
  return <button className={'giant-key option-'+index} aria-label={label} onClick={onClick} disabled={disabled}>
    <span className="key-face">{icon}</span><strong>{label}</strong>
  </button>
}
function ScoreLine({attempts,count,index}:{attempts:Attempt[],count:number,index:number}){
  const {t}=useLanguage()
  const {combo}=streak(attempts)
  return <div className="score-line">
    <span className="numbering"><b>{index+1}</b> / {count}</span>
    <div className="pearls" aria-label={t('已答对 {0} 题',streak(attempts).correct)}>
      {Array.from({length:count},(_,i)=><span key={i} className={i===index&&!attempts[index]?'upcoming':attempts[i]?.correct?'won':attempts[i]?'lost':''}>
        {attempts[i]?.correct?<Star/>:attempts[i]?<X/>:null}
      </span>)}
    </div>
    <span className={'streak'+(combo>=3?' hot':'')}><Fire/><b key={combo}>{combo}</b> {t('连击')}</span>
  </div>
}
export function Adventure({classic}:{classic:(score:boolean)=>void}) {
  const {t,en}=useLanguage()
  const [prefs,setPrefs] = useState<Preferences>(()=>({...initialPrefs,...read('prefs',{})}))
  const [history,setHistory]=useState<Session[]>(()=>read('history',[]))
  const [bests,setBests]=useState<Record<number,number>>(()=>read('bests',{}))
  const [level,setLevel]=useState(()=>read('level',0))
  const [round,setRound]=useState(()=>makeRound(level,prefs))
  const [review,setReview]=useState(false)
  const [attempts,setAttempts]=useState<Attempt[]>([])
  const [index,setIndex]=useState(0)
  const [phase,setPhase]=useState<Phase>('idle')
  const [cue,setCue]=useState<Cue|null>(null)
  const [pattern,setPattern]=useState<number[]>([])
  const [replaying,setReplaying]=useState(false)
  const {crew}=useCrew()
  const [panel,setPanel]=useState<Popup|'crew'|null>(null)
  const [audioError,setAudioError]=useState(false)
  const [nudge,setNudge]=useState(false)
  const [pendingTab,setPendingTab]=useState<number|null>(null)
  const [keep,setKeep]=useState(false)
  const nudgeTimer=useRef<number>(0)
  const q=round[index]
  const echo=level===-1
  const task=challenges[q.kind]
  const setup={prompt:t(task.prompt),options:task.options.map(label=>t(label))}
  const playing=phase==='playing' || replaying
  const active=phase==='feedback' ? attempts[index] : undefined
  const complete=attempts.length===round.length
  const currentStats=streak(attempts)
  const hot=currentStats.combo>=3
  const mic=useSinger(echo && !panel && phase==='ready',q.a[0],prefs.exact,(yes,midi)=>judge(yes,midi))
  const listening=mic.status==='on'
  const detected=mic.view.note
  const cents=detected ? distance(detected,q.a[0],prefs.exact) : null
  const singerHint=cents===null?t('唱一个长音，或弹一个单音'):Math.abs(cents)<=45?t('很好，保持住！'):cents<0?t('再高一点 ↑'):t('再低一点 ↓')
  const [lastIsland,setLastIsland]=useState(level===-1?read('island',0):level)

  useEffect(()=>{save('prefs',prefs)},[prefs])
  useEffect(()=>{save('level',level);if(level>=0){setLastIsland(level);save('island',level)}},[level])
  useEffect(()=>()=>{silence();clearTimeout(nudgeTimer.current)},[])
  useEffect(()=>{
    function hide(){
      if(document.hidden) {
        if(!panel && (playing||listening||mic.status==='pending'||active)) open('pause')
        else silence()
      }
    }
    document.addEventListener('visibilitychange',hide)
    return ()=>document.removeEventListener('visibilitychange',hide)
  })
  useEffect(()=>{
    if(!active || panel || replaying || keep || !prefs.auto || !active.correct) return
    const timer=window.setTimeout(next,complete?1600:1450)
    return ()=>clearTimeout(timer)
  },[active,panel,replaying,keep,prefs.auto])
  useEffect(()=>{
    function keys(e:KeyboardEvent){
      if(panel || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
      if(e.code==='Space' && (!document.activeElement?.matches('button:focus-visible') || document.activeElement?.matches('.giant-key,.listen-big'))){
        e.preventDefault(); if (!playing) hear()
      }
      if(e.key==='Escape') {e.preventDefault(); open('pause')}
      if(e.key==='Enter' && active && !document.activeElement?.matches('button:focus-visible')){
        e.preventDefault(); next()
      }
      if(!active&&!echo&&['ArrowLeft','ArrowRight','1','2'].includes(e.key)) {
        e.preventDefault()
        choose(e.key==='ArrowLeft'||e.key==='1'?0:1)
      }
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  })
  function cut() {
    silence()
    setCue(null)
    setReplaying(false)
    if (phase==='playing') setPhase('idle')
    mic.stop()
  }
  function open(p:Popup|'crew'){
    cut()
    setPanel(p)
  }
  function close(){
    if(panel==='result'||(complete&&panel==='history')) return restart(level,prefs)
    setPendingTab(null)
    setPanel(null)
  }
  function restart(at:number,settings=prefs,retry?:Trial[]){
    cut()
    mic.clearError()
    setPhase('idle')
    setPattern([])
    setIndex(0)
    setAttempts([])
    setPrefs(settings)
    setLevel(at)
    setReview(!!retry?.length)
    setRound(retry?.length ? retry : makeRound(at,settings))
    setNudge(false)
    setAudioError(false)
    setKeep(false)
    setPanel(null)
    setPendingTab(null)
  }
  function switchTab(i:number, confirmed=false) {
    if(i===(echo?1:0)) return
    if(attempts.length && !complete && !confirmed) {setPendingTab(i);open('switch');return}
    if(i>=2){cut();classic(i===2)}
    else restart(i===1?-1:lastIsland)
  }
  function playTrial(trial:Trial,replay=false){
    setAudioError(false)
    setNudge(false)
    setPattern([])
    if(replay){setKeep(true);setReplaying(true)}
    else setPhase('playing')
    setCue(null)
    perform(score(trial,prefs.slow),trial.kind==='rhythm'?'wood':prefs.sound,setCue,()=>{
      setCue(null)
      if (replay)setReplaying(false)
      else setPhase('ready')
    }).catch(()=>{
      setAudioError(true)
      setReplaying(false)
      setCue(null)
      if(!replay)setPhase('idle')
    })
  }
  function hear(){
    if(playing||panel)return
    playTrial(q,!!active)
  }
  function choose(option:number){
    if(panel||active||echo||playing)return
    if(phase!=='ready') {
      setNudge(true)
      clearTimeout(nudgeTimer.current)
      nudgeTimer.current=window.setTimeout(()=>setNudge(false),1550)
      return
    }
    if(q.pattern){
      const moves=[...pattern,option]
      const result=memoryMatch(q,moves)
      setPattern(moves)
      if(result!=='miss')strike([option?67:60])
      if(result!=='more')judge(result==='hit')
    }else judge(option===q.answer)
  }
  function judge(correct:boolean,heard?:number){
    if(panel||phase!=='ready'||attempts[index])return
    const items=[...attempts,{q,correct,heard}]
    setAttempts(items)
    setPhase('feedback')
    setKeep(false)
    if(prefs.effects) fanfare(!correct?'miss':streak(items).combo%3===0?'boost':'hit')
    if(items.length===round.length){
      mic.stop()
      const session:Session={date:Date.now(),level,review,attempts:items}
      const before=Object.values(bests).reduce((a,b)=>a+b,0)
      const gained=stars(session)-(bests[level]??0)
      const reward=unlockAt.findIndex(n=>before<n&&before+gained>=n)
      if(!review&&reward>0)session.unlocked=reward
      const list=[session,...history].slice(0,MAX_RECORDS)
      setHistory(list)
      save('history',list)
      if(!review) {
        const records={...bests,[level]:Math.max(bests[level]??0,stars(session))}
        setBests(records)
        save('bests',records)
      }
    }
  }
  function next(){
    if(complete){
      open('result')
      if(prefs.effects&&currentStats.correct) fanfare('win')
      return
    }
    setIndex(index+1)
    setKeep(false)
    setReplaying(false)
    playTrial(round[index+1])
  }
  function startMic(){
    if(mic.status!=='off'){mic.stop();return}
    void mic.start()
    if(phase==='idle')hear()
  }
  const caption=audioError?t('播放失败，点击重试'):nudge?t('先点播放听一听！'):playing?t('正在播放'):active?t('再听一次'):echo?t('听示范'):phase==='ready'?t('再听一次'):t('点击听音')
  const response=active?.correct ? (hot ? t('{0} 连击！',currentStats.combo) : t('答对啦！')) : t('再听一听！')
  const icon=(option:0|1)=>{
    if(q.kind==='memory')return option?<ArrowRight/>:<ArrowLeft/>
    if(q.kind==='tempo')return option?<Turtle/>:<Rabbit/>
    if(q.kind==='quality')return option?<Moon/>:<Sun/>
    if(q.kind==='length')return <i className={option?'short-note':'long-note'}/>
    if(q.kind==='height')return <ArrowRight className={option?'point-down':'point-up'}/>
    return option?<X/>:<Check/>
  }
  const mood=active ? (active.correct?'joy':'oops') : 'idle'
  return <main className={'adventure region-'+(echo?0:level)+(panel?' resting':'')+(echo?' echo':'')+(playing?' playing':'')+(hot?' heated':'')+' task-'+q.kind}>
    <section className="sky-stage">
      <div className="meadow" aria-hidden="true"/>
      <header className="ear-header">
        <h1 aria-label={t('NoteFly 音符飞行家')}><img src="/note.svg" alt=""/><span>Note<em>Fly</em></span></h1>
        <div className="mode-switch" role="group" aria-label={t('游戏模式')}>
          {modes.map(({icon:Icon,label},i)=>
            <button key={label} aria-pressed={i===(echo?1:0)} onClick={()=>switchTab(i)}><Icon/>{t(label)}</button>)}
        </div>
        <nav aria-label={t('功能')}><LanguageButton/>
          <button className="control medal" aria-label={t('飞行记录')} title={t('飞行记录与奖励')} onClick={()=>open('history')}><Trophy/></button>
          <button className="control round" aria-label={prefs.effects?t('关闭音效'):t('开启音效')} title={t('只切换答题音效')} onClick={()=>{
            setPrefs({...prefs,effects:!prefs.effects})
            if(!prefs.effects&&!playing&&!(listening&&phase==='ready'))fanfare('hit')
          }}>{prefs.effects?<Volume2/>:<VolumeX/>}</button>
          <button className="control round" aria-label={t('设置')} title={t('设置')} onClick={()=>open('settings')}><Settings/></button>
        </nav>
      </header>

      <div className="recital">
        <button className="level-switch" onClick={()=>open(echo?'settings':'map')} aria-label={echo?t('弹唱设置'):t('选择关卡')}>
          {echo?<Mic/>:review?<RotateCcw/>:<Leaf className="sprig"/>}
          {review?t('错题重听'):echo?(prefs.exact?t('精准音高'):t('自由八度')):t('第 {0} 关 · {1}',level+1,t(stageName(level)))}<ChevronDown/>
        </button>
        <div className="question">
          <h2 className={setup.prompt.length>(en?12:8)?'long':''}>{active?response:setup.prompt}</h2>
        </div>
        <div className="solo-stage">
          <button className={'musician '+mood+(cue?' sounding':'')}
            aria-label={t('更换伙伴 {0}',t(pilots[crew[0]].name))} title={t('更换角色')} aria-haspopup="dialog"
            onClick={()=>open('crew')}>
            <Portrait pilot={crew[0]}/>
            <span className="switch-friend"><RefreshCw/></span>
          </button>
          {cue&&<div key={cue.side+'-'+cue.index} className={'music-cue side-'+cue.side} aria-hidden="true">
            {echo?<Music2/>:q.pattern?(cue.side?<ArrowRight/>:<ArrowLeft/>):<><Music2/>{cue.side+1}</>}
          </div>}
          {active?.correct&&!panel&&<div className="nice" aria-hidden="true"><Star/><Star/><Star/></div>}
        </div>
        <div className={'player-center'+(nudge?' nudge':'')}>
          <button className="listen-big" aria-label={caption} aria-disabled={playing} onClick={hear}>
            {playing?<AudioLines/>:phase==='idle'?<Play fill="currentColor"/>:<RotateCcw/>}
            <span className="listen-text" aria-live="polite">{caption}</span>
          </button>
        </div>
      </div>
    </section>
    <section className="answer-area" aria-label={t('答题区')}>
      <svg className="shore" viewBox="0 0 1440 38" preserveAspectRatio="none" aria-hidden="true">
        <path fill="currentColor" d="M0 17C198 52 415 0 710 4S1228 49 1440 12V38H0Z"/>
      </svg>
      <div className="answer-tray">
        {q.pattern&&!active&&(playing||phase==='ready')?
          <div className="steps" role="status" aria-label={t('记忆接龙')+' '+pattern.length+' / '+q.pattern.length}>
            {q.pattern.map((_,i)=><span className={i<pattern.length?'matched':cue?.index===i?'sounding':''} key={i}>
              {i<pattern.length?(pattern[i]?<ArrowRight/>:<ArrowLeft/>):i+1}
            </span>)}
          </div>:<ScoreLine attempts={attempts} count={round.length} index={index}/>}
        {active ? <div className={'answer-reveal '+(active.correct?'pass':'miss')}>
          <div className="verdict" aria-live="polite">
            <strong>{active.correct?<Check/>:echo?<X/>:null}{q.pattern?(active.correct?t('接龙成功！'):t('正确顺序')):echo?t('目标音 {0}',explain(q,en)):active.correct?setup.options[q.answer]:t('答案是{0}',setup.options[q.answer])}</strong>
            <span>{echo?t('识别到 {0}',noteName(active.heard!)):explain(q,en)}</span>
          </div>
          <button className="advance" onClick={next}>{complete?t('查看成绩'):t('下一题')}<ChevronRight/></button>
        </div> : echo ? <div className="singer">
          <div className="pitch-monitor">
            <strong>{phase!=='idle'?t('目标 {0}',noteName(q.a[0])):t('准备好了吗？')}
              {detected && <span>{t('听到 {0}',noteName(detected.midi))}</span>}</strong>
            <div className="input-track"><div style={{width:(mic.view.progress*100)+'%'}}/></div>
            <span role="status">{t(mic.error)||(playing?t('听完示范再开始'):listening?singerHint:mic.status==='pending'?t('请允许访问麦克风'):t('用麦克风跟唱或弹琴，声音仅在本机处理'))}</span>
          </div>
          <button className="advance mic-action" onClick={startMic}>{listening?<MicOff/>:<Mic/>}{listening?t('关闭麦克风'):mic.status==='pending'?t('取消连接'):t('开启麦克风')}</button>
        </div> : <div className="big-keys">
          <LargeKey index={0} label={setup.options[0]} icon={icon(0)} onClick={()=>choose(0)} disabled={playing}/>
          <LargeKey index={1} label={setup.options[1]} icon={icon(1)} onClick={()=>choose(1)} disabled={playing}/>
        </div>}
        <div className="ear-guide">
          {active ? <span>{replaying?t('注意听每个音'):active.correct&&prefs.auto&&!keep?t('即将自动继续，点重听可停留'):t('点上方重听，准备好后继续')}</span> :
            echo?<span>{prefs.exact?t('要唱准音名和八度'):t('唱高或低一个八度也算正确')} {t('· 建议戴耳机')}</span> :
            q.pattern?<span>{phase==='ready'?t('按刚才的顺序点左右键，重听可重新输入'):t('听音并记住左右顺序，再按对应的键')}</span>:
            q.kind==='quality'?<span>{t('第一个是大三和弦，听听第二个有没有变化')}</span>:
            <><div className="key-tips"><kbd>{t('空格')}</kbd> {t('播放 / 重听')} <i/><kbd>←</kbd><kbd>→</kbd> {t('选择答案')}</div>
            <span className="tap-tips">{phase==='ready'?t('听完啦，选出你的答案吧'):t('听完两段演奏，再选答案')}</span></>}
        </div>
      </div>
    </section>
    {panel==='crew'?<CrewPicker initial={0} close={close}/>:panel&&<AdventurePanel key={panel} {...{panel,prefs,bests,history,level,review,attempts,close,restart,open,setPrefs}}
      changeMode={()=>switchTab(pendingTab!,true)}/>}
  </main>
}
