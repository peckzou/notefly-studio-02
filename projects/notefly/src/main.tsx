import {useLanguage, LanguageButton, LanguageProvider} from './Language'
import { useCallback, useEffect, useReducer, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ChartNoAxesColumnIncreasing, ChevronDown, Lightbulb, Pause, Settings as Gear, Volume2, VolumeX } from 'lucide-react'
import { CrewPicker, CrewProvider, type Seat } from './Crew'
import { Sky } from './Sky'
import { Fire, Star } from './icons'
import { Dialog, type Panel } from './Dialogs'
import { ClefIcon, Keys, Prompt } from './Music'
import { advance, CLEFS, defaults, LETTERS, startRound, type Book, type Pitch, type Run, type Settings } from './game'
import { play, unlock } from './sound'
import { useMidi } from './midi'
import './styles.css'
import './dialogs.css'
import { Adventure } from './Adventure'
import { Journey } from './Journey'
import './theme.css'
import './expansion.css'
import './meadow.css'

function read<T>(name:string, fallback:T): T {
  try { return JSON.parse(localStorage.getItem('notefly.v1.'+name) ?? 'null') ?? fallback }
  catch { return fallback }
}
function save(name:string, data:unknown) {
  try { localStorage.setItem('notefly.v1.'+name,JSON.stringify(data)) } catch { /* Private browsing can limit storage. */ }
}

function Reading({back}:{back:()=>void}) {
  const {t}=useLanguage()
  const [settings, setSettings] = useState<Settings>(() => ({...defaults,...read('settings',{})}))
  const [history,setHistory] = useState<Run[]>(() => read('history',[]))
  const [r, dispatch] = useReducer(advance,settings, s => startRound(s,read<Book>('book',{})))
  const [seat,setSeat] = useState<Seat>(0)
  const [panel,setPanel] = useState<Panel|'crew'|null>(null)
  const show = panel ?? (r.result ? 'result' : null)
  const open = useCallback((p:Panel|'crew') => {
    dispatch({type:'pause',now:performance.now()})
    setPanel(p)
  },[])
  function restart(s:Settings, pool?:Pitch[]) {
    setSettings(s)
    dispatch({type:'restart',round:startRound(s,r.book,pool)})
    setPanel(null)
  }
  function close() {
    if (show === 'result') return restart(settings)
    setPanel(null)
    if (!r.result) dispatch({type:'resume',now:performance.now()})
  }
  function listen(n:Pitch) {
    unlock()
    play(n.midi,0,1.3)
  }
  useEffect(() => save('settings',settings),[settings])
  useEffect(() => save('book',r.book),[r.book])
  useEffect(() => save('history',history),[history])
  useEffect(() => {
    const result = r.result
    if (!result) return
    setHistory(list => [result, ...list].slice(0,30))
    if (settings.sound) {
      const tones = result.completed ? [72,76,79,84] : [67,64,60]
      tones.forEach((key,i) => play(key, i*.125))
    }
  },[r.result])
  useEffect(() => {
    if (!r.active) return
    const id = window.setInterval(() => dispatch({type:'tick',now:performance.now()}), 50)
    return () => window.clearInterval(id)
  },[r.active])
  useEffect(() => {
    function visibility() {
      if (document.hidden && r.active) open('pause')
    }
    document.addEventListener('visibilitychange',visibility)
    return () => document.removeEventListener('visibilitychange',visibility)
  }, [r.active,open])
  function answer(key:number) {
    if (show || r.feedback) return
    if (settings.sound) {
      unlock()
      if (key === r.note.index) play(r.note.midi)
      else { play(46,0,.22); play(r.note.midi,.23,1.1) }
    }
    dispatch({type:'answer', key, now:performance.now()})
  }
  const midi = useMidi(key => answer(key === r.note.midi ? r.note.index : -1))
  useEffect(() => {
    function onKey(e:KeyboardEvent) {
      if (show || e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return
      const k = e.key.toUpperCase()
      const index = /^[1-7]$/.test(k) ? Number(k)-1 : LETTERS.indexOf(k)
      if (index >= 0) {
        e.preventDefault()
        if (!e.repeat) answer(index)
      } else if (k === 'ESCAPE' && !e.repeat) {
        e.preventDefault()
        open('pause')
      }
    }
    window.addEventListener('keydown',onKey)
    return () => window.removeEventListener('keydown',onKey)
  },[show, r.note, !!r.feedback, settings.sound])
  const free = r.limit === Infinity
  const title = settings.sound ? t('关闭音效') : t('开启音效')
  const raceProgress = r.run.elapsed / r.limit
  return <main className={show ? 'reading paused' : 'reading'}>
    <Sky choose={side=>{setSeat(side);open('crew')}} player={r.stars/r.settings.goal} rival={raceProgress} free={free} boost={!!r.feedback?.good}>
      <header>
        <h1 aria-label={t('NoteFly 音符飞行家')}><img src="/note.svg" alt=""/><span>Note<em>Fly</em></span></h1>
        <nav aria-label={t('功能')}><LanguageButton/>
          <button className="control records home-button" aria-label={t('听音冒险')} onClick={back}>
            <img src="/note.svg" alt=""/><span>{t('听音冒险')}</span>
          </button>
          <button className="control records" aria-label={t('练习记录')} onClick={() => open('records')}>
            <ChartNoAxesColumnIncreasing/><span>{t('练习记录')}</span>
          </button>
          <button className="control round" aria-label={title} title={title} onClick={() => {
            if (!settings.sound) { unlock(); play(72) }
            setSettings({...settings,sound:!settings.sound})
          }}>{settings.sound ? <Volume2/> : <VolumeX/>}</button>
          <button className="control round" aria-label={t('设置')} title={t('设置')} onClick={() => open('settings')}><Gear/></button>
        </nav>
      </header>
    </Sky>
    <section className="console" aria-label={t('五线谱识谱练习')}>
      <div className="board">
        <div className="status">
          <button className="control clef" aria-label={t('选择谱号和练习范围')} onClick={() => open('clef')}>
            <ClefIcon clef={r.review ? 'mixed' : settings.clef}/>
            <span>{r.review ? t('错音复练') : t(CLEFS[settings.clef])}</span><ChevronDown/>
          </button>
          <div className="scores">
            <div className="star-score" aria-label={t('已收集 {0} 颗星，共 {1} 颗',r.stars,r.settings.goal)}>
              <Star/><b key={r.stars}>{r.stars}</b><span>/ {r.settings.goal}</span>
            </div>
            <i/>
            <div className="combo"><Fire/><b key={r.combo}>{r.combo}</b><span>{t('连击')}</span></div>
          </div>
          <div className="actions">
            <button className="control hint" aria-label={t('提示')} title={t('查看音名和位置提示')} aria-pressed={r.hint}
              onClick={() => {
                if (r.feedback) return
                if (settings.sound) listen(r.note)
                dispatch({type:'hint',now:performance.now()})
              }}>
              <Lightbulb/><span>{t('提示')}</span>
            </button>
            <button className="control round pause" aria-label={t('暂停')} title={t('暂停与玩法说明')} onClick={() => open('pause')}>
              <Pause fill="currentColor"/>
            </button>
          </div>
        </div>
        <Prompt round={r} listen={() => listen(r.note)}/>
        <Keys round={r} answer={answer}/>
      </div>
    </section>
    {show==='crew'?<CrewPicker race initial={seat} close={close}/>:show && <Dialog key={show} panel={show} midi={midi} open={open} close={close} settings={settings} history={history} round={r}
      listen={listen} restart={restart}/>}
  </main>
}
function App(){
  const [route,setRoute]=useState(location.hash)
  useEffect(()=>{
    const changed=()=>setRoute(location.hash)
    window.addEventListener('hashchange',changed)
    return ()=>window.removeEventListener('hashchange',changed)
  },[])
  function visit(next:string){
    try {history.replaceState(null,'',next)} catch { /* embedded previews */ }
    setRoute(next)
  }
  function fromJourney(tab:number){
    if(tab===3)return visit('#read')
    try {
      const previous=Number(localStorage.getItem('notefly.ear.island')??0)
      localStorage.setItem('notefly.ear.level',String(tab===1?-1:previous))
    } catch { /* embedded previews */ }
    visit('#ear')
  }
  return route==='#read'?<Reading back={()=>visit('#ear')}/>:route==='#score'?<Journey change={fromJourney}/>:<Adventure classic={score=>visit(score?'#score':'#read')}/>
}
createRoot(document.getElementById('root')!).render(<LanguageProvider><CrewProvider><App/></CrewProvider></LanguageProvider>)

if (import.meta.env.PROD && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // The game itself also works when the browser disallows offline caching.
    })
  })
}
