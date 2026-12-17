import {useLanguage} from './Language'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Play, RotateCcw, X, Check, Trophy, BookOpenCheck, ChevronRight, Lightbulb, Volume2, Settings2, Gauge, Music2, PlaneTakeoff, ChartColumn } from 'lucide-react'
import { accuracy, allNotes, CLEFS, RANGES, notesFor, positionLabel, type Pitch, type Round, type Run, type Settings } from './game'
import { ClefIcon, Staff } from './Music'
import { Star, Fire } from './icons'
import type { MidiControl } from './midi'
import { unlock } from './sound'

export type Panel = 'pause' | 'records' | 'settings' | 'clef' | 'result'
type Props = {
  midi: MidiControl
  round: Round, settings: Settings, history: Run[], panel: Panel
  close: () => void, open: (panel:Panel) => void
  restart: (settings: Settings, review?: Pitch[]) => void
  listen: (pitch: Pitch) => void
}
function Choice<T extends string | number>({options, value, onChoose}: {
  options: {key:T, label:string}[], value:T, onChoose:(value:T)=>void
}) {
  return <div className="choices">{options.map(({key, label}) =>
    <button key={key} aria-pressed={value === key} onClick={() => onChoose(key)}>{label}</button>
  )}</div>
}

function SetUp({settings, panel, round, restart, close, midi}: Props) {
  const {t,en}=useLanguage()
  const [draft, setDraft] = useState(settings)
  function change<K extends keyof Settings>(key:K) {
    return (value:Settings[K]) => setDraft(s => {
      if (key === 'clef' || key === 'range') return {...s, [key]:value, custom: undefined}
      return {...s,[key]:value}
    })
  }
  const pitches = notesFor(draft)
  const selected = draft.custom ?? pitches.map(n => n.id)
  const pick = (id:string) => {
    const next = selected.includes(id) ? selected.filter(k => k !== id) : [...selected, id]
    change('custom')(next.length < pitches.length ? next : undefined)
  }
  const changed = JSON.stringify(draft) !== JSON.stringify(settings)
  const restartNeeded = changed && (round.run.attempts > 0 || round.review)
  return <>
    <h2>{panel === 'clef' ? <><Music2/> {t('练习范围')}</> : <><Settings2/> {t('飞行设置')}</>}</h2>
    <div className="scroll">
      {panel === 'clef' ? <>
        <h3>{t('谱号')}</h3>
        <div className="clef-choices">{(Object.keys(CLEFS) as Settings['clef'][]).map(c =>
          <button key={c} aria-pressed={draft.clef === c} onClick={() => change('clef')(c)}>
            <ClefIcon clef={c}/>{t(CLEFS[c])}
          </button>)}</div>
        <h3>{t('音符范围')}</h3>
        {RANGES.map((range, i) => {
          const notes = notesFor({...draft, range:i})
          const spans = [notes.filter(n => n.clef === 'treble'), notes.filter(n => n.clef === 'bass')]
          return <button key={i} className="range" onClick={() => change('range')(i)} aria-pressed={draft.range === i}>
            <strong>{t(range)}</strong>
            <span>{spans.filter(a => a.length).map(a => a[0].name+' – '+a.at(-1)!.name).join(' / ')}</span>
            {draft.range === i && <Check size={19}/>}
          </button>
        })}
        <details className="picker" open={settings.custom ? true : undefined}>
          <summary>{t('自选音符')}　{selected.length} / {pitches.length}</summary>
          <div className="selection-actions">
            <small>{selected.length ? t('仅练习选中的音符') : t('请至少选择一个音符')}</small>
            <button onClick={() => change('custom')(undefined)}>{t('全选')}</button>
            <button onClick={() => change('custom')([])}>{t('清空')}</button>
          </div>
          {(['treble','bass'] as const).map(c => {
            const group = pitches.filter(n => n.clef === c)
            if (!group.length) return null
            return <div key={c}>
              {draft.clef === 'mixed' && <small>{t(CLEFS[c])}</small>}
              <div className="pitch-list">{group.map(n => <button key={n.id}
                aria-label={t(CLEFS[c])+(en?' ':'')+n.name} aria-pressed={selected.includes(n.id)}
                onClick={() => pick(n.id)}>{n.name}</button>)}</div>
            </div>
          })}
        </details>
      </> : <>
        <h3>{t('飞行模式')}</h3>
        <Choice value={draft.mode} onChoose={change('mode')} options={[{key:'race',label:t('双机竞速')},{key:'free',label:t('自由练习')}]}/>
        {draft.mode === 'race' && <>
          <h3>{t('对手速度')} <small>{t('对手将在 {0} 秒后抵达',draft.goal*draft.pace)}</small></h3>
          <Choice value={draft.pace} onChoose={change('pace')} options={[{key:8,label:t('悠闲')},{key:5,label:t('标准')},{key:3,label:t('极速')}]}/>
        </>}
        <h3>{t('每局目标')}</h3>
        <Choice value={draft.goal} onChoose={change('goal')} options={[5,10,20].map(key => ({key,label:key+' '+t('颗星')}))}/>
        <h3>{t('答题键')}</h3>
        <Choice value={draft.labels} onChoose={change('labels')} options={[
          {key:'both',label:t('音名 + 唱名')},{key:'letter',label:t('仅音名')},{key:'piano',label:t('钢琴白键')}]}/>
        <button role="switch" className="smart" aria-checked={draft.smart} onClick={() => change('smart')(!draft.smart)}>
          <span>{t('智能出题')}<small>{t('优先练习答错或使用过提示的音')}</small></span><span className="switch"/>
        </button>
        <button role="switch" className="smart" aria-checked={midi.enabled} aria-label={t('MIDI 键盘')}
          disabled={midi.pending} onClick={() => { unlock(); void midi.toggle() }}>
          <span>{t('MIDI 键盘')}<small>{midi.status || t('连接电子琴，按实际音高作答')}</small></span><span className="switch"/>
        </button>
      </>}
    </div>
    <button className="action primary" disabled={!selected.length} onClick={() => changed ? restart(draft) : close()}>
      {restartNeeded ? t('应用并重新开始') : t('确定')}
    </button>
  </>
}

function Metrics({items}: {items:[string,string | number][]}) {
  return <div className="metrics">{items.map(([name,value]) => <div key={name}><b>{value}</b>{name}</div>)}</div>
}
function History({history, round, listen, restart, settings}:Props) {
  const {t,en}=useLanguage()
  const weak = allNotes.filter(n => round.book[n.id]?.debt)
  const [mistakes, setMistakes] = useState(false)
  const total = Object.values(round.book).reduce((t, item) => t+item.count,0)
  const hits = Object.values(round.book).reduce((t,item) => t+item.hits,0)
  const best = Math.max(round.run.best, ...history.map(h => h.best))
  return <>
    <h2><ChartColumn/>{t('练习记录')}</h2>
    <Metrics items={[[ t('累计答题'),total ],[ t('独立答对率'),total ? Math.round(hits*100/total)+'%' : '—' ],[ t('最高连击'),best ]]}/>
    <Choice value={Number(mistakes)} onChoose={n => setMistakes(!!n)}
      options={[{key:0,label:t('最近飞行')},{key:1,label:t('错音本 ({0})',weak.length)}]}/>
    <div className="scroll history">
      {mistakes ? <>
        <p>{t('答错或用过提示的音会出现在这里。每个音连续独立答对两次即可移出，点按可听音。')}</p>
        {weak.length ? weak.map(n => <button key={n.id} className="weak" onClick={() => listen(n)}>
          <Staff note={n}/><div><strong>{n.name} · {t(CLEFS[n.clef])}</strong>
            <small>{positionLabel(n,en)} · {t('还需答对 {0} 次',round.book[n.id].debt)}</small></div><Volume2 size={19}/>
        </button>) : <Empty title={t('暂时没有待复练的音')}/>}
      </> : history.length ? <>
        <p>{t('仅保存在当前浏览器，显示最近 30 局。')}</p>
        {history.map(h => <div className="flight" key={h.date}>
          {h.completed ? <Star/> : <PlaneTakeoff/>}
          <div><strong>{t(h.title)}</strong><small>{new Date(h.date).toLocaleString(en?'en-US':'zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} · {h.completed ? t('完成') : t('未完成')}</small></div>
          <div><strong>{accuracy(h)}</strong><small>{h.hits} / {h.attempts} {t('独立答对')}</small></div>
        </div>)}
      </> : <Empty title={t('完成一局后，在这里查看成绩')}/>}
    </div>
    {weak.length > 0 && <button className="action primary" onClick={() => restart(settings,weak)}>
      <BookOpenCheck size={21}/>{round.run.attempts && !round.result ? t('结束本局，开始复练') : t('错音复练')} <ChevronRight size={18}/>
    </button>}
  </>
}
function Empty({title}: {title:string}) {
  return <div className="empty"><img src="/note.svg" alt=""/>{title}</div>
}
function Results({round:r, settings, restart, open}:Props) {
  const {t,en}=useLanguage()
  const run = r.result!
  const weak = r.pool.filter(n => (r.review || run.missed.includes(n.id)) && r.book[n.id]?.debt)
  return <>
    <div className="result-icon">{run.completed ? <Trophy/> : <Gauge/>}</div>
    <h2 className="result-title">{!run.completed ? t('对手先到啦！') : r.review ? t('复练完成！') : r.limit === Infinity ? t('顺利抵达！') : t('你赢啦！')}</h2>
    <div className="scroll">
      <p className="summary">{t(run.title)} · {t('获得 {0} 颗星 · 用时 {1} 秒',r.stars,(run.elapsed/1000).toFixed(1))}</p>
      <Metrics items={[[ t('独立答对'),run.hits+' / '+run.attempts ],[t('独立答对率'),accuracy(run)],[t('最高连击'),run.best]]}/>
      <p>{t('使用提示 {0} 次。',run.assists)}{weak.length ? t('建议再练 {0}。',weak.map(n=>n.name).join(en?', ':'、')) : run.completed ? t('本局没有待复练的音了！') : t('试试在设置里调慢对手速度。')}</p>
    </div>
    <button className="action primary" onClick={() => restart(settings)}>
      <RotateCcw size={20}/>{r.review ? t('返回常规练习') : t('再来一局')}
    </button>
    {weak.length ? <button className="action" onClick={() => restart(settings, weak)}>{t('复练本局错音')}</button> :
      <button className="action" onClick={() => open('records')}>{t('查看练习记录')}</button>}
  </>
}
function Pause({round:r, close, settings, restart}:Props) {
  const {t}=useLanguage()
  return <>
    <h2><PlaneTakeoff/>{t('飞行暂停')}</h2>
    <div className="scroll">
      <Metrics items={[[ t('星星'),r.stars+' / '+r.settings.goal ], [t('当前连击'), r.combo],[t('已用时间'),(r.run.elapsed/1000).toFixed(1)+'s' ]]}/>
      <div className="rules">
        <p><Star/><span>{t('读谱并选择音名，答对收集一颗星。')}{r.limit === Infinity ? t('本局不限时。') : t('首次作答后对手起飞，抢先集齐 {0} 颗星获胜。对手飞完全程需要 {1} 秒。',r.settings.goal,r.limit/1000)}</span></p>
        <p><Lightbulb/><span>{t('点击五线谱可以听音。使用提示也能前进，成绩中单独计算。')}</span></p>
        <p><Fire/><span>{t('连续独立答对可累积连击。答错或用过提示的音会加入错音本。')}</span></p>
      </div>
    </div>
    <button className="action primary" onClick={close}><Play size={21} fill="currentColor"/>{t('继续飞行')}</button>
    <button className="action" onClick={() => restart(settings,r.review ? r.pool : undefined)}><RotateCcw size={19}/>{t('重新开始')}</button>
    {r.review && <button className="back-link" onClick={() => restart(settings)}>{t('返回常规练习')}</button>}
  </>
}
const contents: Record<Panel,(props:Props)=>ReactNode> = {pause: Pause, result: Results, clef:SetUp, settings:SetUp, records:History}

export function Dialog(props:Props) {
  const {t}=useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  const {panel, close} = props
  const Body = contents[panel]
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  },[])
  return <dialog ref={dialog} aria-label={({result:t('飞行成绩'),pause:t('暂停'),settings:t('飞行设置'),clef:t('练习范围'),records:t('练习记录')})[panel]}
    onCancel={e => { e.preventDefault(); close() }}
    onClick={e => { if (e.target === dialog.current && panel !== 'result') close() }}>
    <div className="sheet">
      <button className="close" aria-label={t('关闭')} onClick={close}><X/></button>
      <Body {...props}/>
    </div>
  </dialog>
}
