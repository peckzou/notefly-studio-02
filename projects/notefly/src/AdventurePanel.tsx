import {useLanguage} from './Language'
import {useCrew} from './Crew'
import {Aviator} from './Aviators'
import {Island} from './Islands'
import { useEffect, useRef, useState } from 'react'
import { Award, Check, ChevronRight, Crown, Headphones, LockKeyhole, Map, Music, Pause, RotateCcw, Settings, Trophy, Volume2, X } from 'lucide-react'
import { maxStars, paintNames, unlockAt, islands, stageName, stars, streak, type Session, type Preferences, type Trial, type Attempt } from './ear'
import { Star } from './icons'
import { fanfare, silence } from './earAudio'

export type Popup = 'map'|'history'|'settings'|'result'|'switch'|'pause'
interface Props {
  panel:Popup
  prefs:Preferences
  bests:Record<number,number>
  history:Session[]
  level:number
  review:boolean
  attempts:Attempt[]
  close:()=>void
  open:(p:Popup)=>void
  restart:(level:number,prefs:Preferences,retry?:Trial[])=>void
  setPrefs:(prefs:Preferences)=>void
  changeMode:()=>void
}
function Badges({value}:{value:number}){
  const {t}=useLanguage()
  return <div className="medal-row" aria-label={value+' '+t('星')}>
    {[1,2,3].map(n=><Star key={n} className={value>=n?'earned':'empty-star'}/>)}
  </div>
}
function Dial<T extends string|number>({options,value,change}:{options:[T,string][],value:T,change:(v:T)=>void}){
  return <div className="choices">{options.map(([k,v])=><button key={k} aria-pressed={value===k} onClick={()=>change(k)}>{v}</button>)}</div>
}
function Toggle({value,label,hint,change}:{value:boolean,label:string,hint:string,change:()=>void}){
  return <button className="smart" role="switch" aria-checked={value} onClick={change}>
    <span>{label}<small>{hint}</small></span><span className="switch"/>
  </button>
}
function Options({prefs,level,attempts,close,setPrefs,restart}:Props){
  const {t}=useLanguage()
  const [next,setNext]=useState(prefs)
  function update<K extends keyof Preferences>(key:K,value:Preferences[K]){
    setNext({...next,[key]:value})
  }
  const echo=level===-1
  const fresh = (next.difficulty!==prefs.difficulty || (echo && next.low!==prefs.low))
  return <>
    <h2><Settings/>{t('冒险设置')}</h2>
    <div className="scroll">
      <h3>{t('难度')} <small>{echo?t('音域随难度扩大'):t('越难，音高越接近，旋律越长')}</small></h3>
      <Dial value={next.difficulty} change={v=>update('difficulty',v)} options={[[0,t('入门')],[1,t('标准')],[2,t('高手')]]}/>
      <h3>{t('音色')} <small><Volume2 size={14}/> {t('点按试听')}</small></h3>
      <Dial value={next.sound} change={v=>{update('sound',v);fanfare('sample',v)}} options={[['piano',t('钢琴')],['bell',t('八音盒')],['wood',t('木琴')]]}/>
      {echo ? <>
        <Toggle label={t('精准八度')} hint={t('关闭后可用自己舒服的八度跟唱')} value={next.exact} change={()=>update('exact',!next.exact)}/>
        <Toggle label={t('低音示范')} hint={t('示范音从 C3 开始，适合低声部')} value={next.low} change={()=>update('low',!next.low)}/>
      </> : <Toggle label={t('慢速播放')} hint={t('拉长音符和节拍间隔，保持音高不变')} value={next.slow} change={()=>update('slow',!next.slow)}/>}
      <Toggle label={t('答对后自动继续')} hint={t('答错时始终停留，方便重听')} value={next.auto} change={()=>update('auto',!next.auto)}/>
      <Toggle label={t('答题音效')} hint={t('关闭后仍然会播放题目和试听音')} value={next.effects} change={()=>update('effects',!next.effects)}/>
    </div>
    <button className="action primary" onClick={()=>{silence();if(fresh)restart(level,next);else{setPrefs(next);close()}}}>{fresh&&attempts.length?t('应用并重新开始'):t('确定')}</button>
    {attempts.length>0&&!fresh&&<button className="action" onClick={()=>restart(level,next)}><RotateCcw size={18}/>{t('重新开始')}</button>}
  </>
}
function Atlas({level,review,bests,attempts,restart,prefs,close}:Props){
  const {t}=useLanguage()
  const [selected,select]=useState(level)
  const resume = selected===level&&!review
  const grid=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>grid.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'}))
    return ()=>cancelAnimationFrame(frame)
  },[])
  return <>
    <h2><Map/>{t('冒险地图')}<span className="map-score"><Star/>{islands.reduce((sum,_,i)=>sum+(bests[i]??0),0)} / {islands.length*3}</span></h2>
    <div className="scroll atlas" ref={grid}>
      {islands.map((island,i)=><button key={i} className="island" aria-pressed={selected===i} onClick={()=>select(i)}>
        <Island className="map-art" level={i}/><b style={{background:island.color}}>{i+1}</b>
        <span>{t(island.name)}<small>{t(island.lesson)}</small></span>
        <Badges value={bests[i]??0}/>
      </button>)}
      <p>{t('每关 8 题，答对 4、6、8 题分别获得 1、2、3 颗星。关卡最高星数可解锁新涂装。')}</p>
      {selected===islands.length-1&&bests[selected]!==3&&<p className="cup-hint">{t('最后一关全对，可在飞行记录中获得冠军徽章！')}</p>}
    </div>
    <button className="action primary" onClick={()=>resume?close():restart(selected,prefs)}>
      {resume?t('继续挑战'):attempts.length?t('结束本局，前往{0}',t(stageName(selected))):t('前往{0}',t(stageName(selected)))}<ChevronRight/>
    </button>
  </>
}
function Log({history,prefs,setPrefs,bests,restart,attempts}:Props) {
  const {t,en}=useLanguage()
  const {crew}=useCrew()
  const [tab,select]=useState(0)
  const total=Object.values(bests).reduce((a,b)=>a+b,0)
  const score=streak(history.flatMap(h=>h.attempts))
  const misses=history.flatMap(h=>h.attempts).filter(a=>!a.correct).length
  const best=history.reduce((a,h)=>Math.max(a,streak(h.attempts).best),0)
  const [retry,setRetry]=useState<Session|null>(null)
  return <>
    <h2><Trophy/>{t('飞行记录')}</h2>
    {bests[islands.length-1]===3&&<div className="champion"><Crown/>{t('天空杯冠军')}</div>}
    <div className="metrics">
      <div><b>{total} / {maxStars}</b>{t('收集星星')}</div>
      <div><b>{history.length?Math.round(100*score.correct/(score.correct+misses))+'%':'—'}</b>{t('答对率')}</div>
      <div><b>{best}</b>{t('最高连击')}</div>
    </div>
    <Dial value={tab} change={v=>{select(v);setRetry(null)}} options={[[0,t('听音战绩')],[1,t('飞机涂装')]]}/>
    <div className="scroll history">
      {tab===1?<><p>{t('累计星星，给识谱竞速里的飞机换色。错题重听不计星。')}</p>
        {paintNames.map((label,i)=><button key={label} className="paint" disabled={total<unlockAt[i]} onClick={()=>setPrefs({...prefs,lacquer:i})} aria-pressed={prefs.lacquer===i}>
          <span className="paint-preview">{crew.map((pilot,seat)=>
            <Aviator key={seat} pilot={pilot} right={!!seat} mood="idle" lacquer={i} playing={false}/>)}</span>
          {t(label)}
          {prefs.lacquer===i?<Check/>:total<unlockAt[i]?<small><LockKeyhole size={13}/>{unlockAt[i]} {t('星')}</small>:<small>{t('使用')}</small>}
        </button>)}
      </> : history.length?<>
        <p>{t('统计最近 30 局，保存在当前浏览器。点按有错题的记录可重听。识谱战绩在识谱竞速中查看。')}</p>
        {history.map(h=><button key={h.date} disabled={h.attempts.every(a=>a.correct)}
          className={'flight log-row'+(h===retry?' picked':'')} onClick={()=>setRetry(h===retry?null:h)}>
          <Star/><div><strong>{t(stageName(h.level))}{h.review?' '+t('· 复练'):''}</strong>
            <small>{new Date(h.date).toLocaleString(en?'en-US':'zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</small></div>
          <div><strong>{streak(h.attempts).correct} / {h.attempts.length}</strong><small>{h.attempts.every(a=>a.correct)?t('全对'):t('错题重听')}</small></div>
        </button>)}
      </>:<div className="empty"><img src="/note.svg" alt=""/>{t('完成一场挑战，记录你的战绩')}</div>}
    </div>
    {retry&&<button className="action primary" onClick={()=>restart(retry.level,prefs,retry.attempts.filter(a=>!a.correct).map(a=>a.q))}>{attempts.length?t('结束本局，'):''}{t('重听错题')}</button>}
  </>
}
function Results({attempts,history,level,prefs,restart,review,open,setPrefs}:Props) {
  const {t}=useLanguage()
  const {crew}=useCrew()
  const {correct,best}=streak(attempts)
  const mistakes=attempts.filter(a=>!a.correct).map(a=>a.q)
  const total=attempts.length
  const reward=history[0].unlocked
  const advance=!review && correct>=6 && level>=0 && level<islands.length-1
  const champion=!review && level===islands.length-1 && correct===total
  return <>
    <div className="grade">
      <Badges value={stars(history[0])}/>
    </div>
    {champion?<h2 className="result-title champion"><Crown/>{t('天空杯冠军')}</h2>:
      <h2 className="result-title">{correct===total?t('全对，太棒了！'):correct>=total*.75?t('漂亮的飞行！'):t('继续加油！')}</h2>}
    <div className="scroll">
      <p className="summary">{t(stageName(level))}{review?' '+t('· 错题重听'):''}</p>
      <div className="metrics"><div><b>{correct} / {total}</b>{t('答对')}</div>
        <div><b>{Math.round(100*correct/total)}%</b>{t('答对率')}</div><div><b>{best}</b>{t('最高连击')}</div>
      </div>
      {reward!==undefined?<button className="earned-paint" onClick={()=>setPrefs({...prefs,lacquer:reward})}>
        <Aviator pilot={crew[0]} lacquer={reward} mood="joy" playing={false}/>
        <span>{t('新涂装 ·')} {t(paintNames[reward])}</span>{prefs.lacquer===reward?<Check/>:<b>{t('使用')}</b>}
      </button>:review?<p>{t('复练成绩已保存，关卡星数保持不变。')}</p>:<p>{t('本局获得 {0} 颗星。',stars(history[0]))}{level===islands.length-1&&correct===8?t('终极挑战满星通关！'):t('在飞行记录里可以更换飞机涂装。')}</p>}
    </div>
    <button className="action primary" onClick={()=>restart(advance?level+1:level,prefs)}>{advance?t('下一关 · {0}',t(stageName(level+1))):review?t('返回完整挑战'):t('再玩一局')}<ChevronRight/></button>
    {mistakes.length > 0 ? <button className="action" onClick={()=>restart(level,prefs,mistakes)}><Headphones size={20}/>{t('重听 {0} 道错题',mistakes.length)}</button>
      :<button className="action" onClick={()=>open('history')}><Award size={20}/>{t('查看飞行记录')}</button>}
  </>
}
function Intermission({panel,close,changeMode,restart,prefs,level}:Props){
  const {t}=useLanguage()
  return <>
    <h2>{panel==='switch'?<><Music/>{t('切换玩法')}</>:<><Pause/>{t('冒险暂停')}</>}</h2>
    <div className="scroll"><p>{panel==='switch'?t('切换会结束当前挑战，未完成的成绩不会记入战绩。'):level===-1?t('点击播放听示范，打开麦克风后跟唱或弹单音。建议戴上耳机，避开背景音乐。'):t('点击播放，听完再答题，可以反复重听。记忆接龙需按演奏顺序点左右键。答对至少 6 题即可前往下一关。')}</p></div>
    <button className="action primary" onClick={close}>{t('继续当前挑战')}</button>
    <button className="action" onClick={()=>panel==='switch'?changeMode():restart(level,prefs)}>{panel==='switch'?t('确认切换'):t('重新开始')}</button>
  </>
}
export function AdventurePanel(props:Props){
  const {t}=useLanguage()
  const ref=useRef<HTMLDialogElement>(null)
  const {panel,close}=props
  useEffect(()=>{
    const node=ref.current!
    node.showModal()
    return ()=>{node.close();silence()}
  },[])
  const Body = {settings:Options,history:Log,map:Atlas,result:Results,pause:Intermission,switch:Intermission}[panel]
  return <dialog ref={ref} className={'ear-modal'+(panel==='map'?' atlas-dialog':'')} aria-labelledby="panel-title" onCancel={event=>{event.preventDefault();close()}}
    onClick={event=>{if(event.target===ref.current&&panel!=='result')close()}}>
    <div className="sheet">
      <button className="close" aria-label={t('关闭')} onClick={close}><X/></button>
      <div id="panel-title" hidden>{{settings:t('冒险设置'),history:t('飞行记录'),map:t('冒险地图'),result:t('挑战结算'),pause:t('暂停'),switch:t('切换玩法')}[panel]}</div>
      <Body {...props}/>
    </div>
  </dialog>
}
