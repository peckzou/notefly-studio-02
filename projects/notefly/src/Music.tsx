import {useLanguage} from './Language'
import { Check, X, Keyboard } from 'lucide-react'
import * as glyph from './musicGlyphs'
import { LETTERS, SYLLABLES, positionLabel, type Round, type Pitch, type Settings } from './game'

export function ClefIcon({clef}: {clef:Settings['clef']}) {
  return <svg className="clef-icon" viewBox="0 0 32 42" aria-hidden="true" fill="currentColor">
    {clef === 'mixed' ?
      <><path transform="translate(2 25) scale(.017 -.017)" d={glyph.treble}/>
        <path transform="translate(16 22) scale(.021 -.021)" d={glyph.bass}/></>
      : clef === 'treble' ? <path transform="translate(9 26) scale(.021 -.021)" d={glyph.treble}/>
      : <path transform="translate(3 15) scale(.036 -.036)" d={glyph.bass}/>}
  </svg>
}

export function Staff({note, tone='normal'}: {note: Pitch, tone?:string}) {
  const {step, clef} = note
  const y = 180 - step * 13
  const up = step < 4
  const ledger = [-4,-2,10,12].filter(n => n < 0 ? step <= n : step >= n)
  return <svg className="staff" viewBox="0 0 490 256" aria-hidden="true">
    <g stroke="currentColor" strokeLinecap="round" strokeWidth="3">
      {[0,1,2,3,4].map(i => <path d={`M6 ${76 + i*26}H484`} key={i}/>)}
      {ledger.map(n => <path d={`M254 ${180 - n*13}h56`} key={n}/>)}
    </g>
    <path d={glyph[clef]} fill="currentColor" transform={`translate(34 ${clef === 'treble' ? 154 : 102}) scale(.104 -.104)`}/>
    <g className={'glyph '+tone}>
      <path transform={`translate(265.5 ${y}) scale(.112 -.112)`} d={glyph.head}/>
      <path strokeWidth="4.2" strokeLinecap="round" d={up ? `M296.3 ${y-3}v-88` : `M267.5 ${y+3}v88`}/>
    </g>
  </svg>
}

export function Prompt({round:r, listen}: {round:Round, listen:()=>void}) {
  const {t,en}=useLanguage()
  const {feedback, note, hint} = r
  const tone = feedback ? (feedback.good ? 'good' : 'bad') : hint ? 'hinted' : 'normal'
  return <div className="exercise">
    <div className="doodles left" aria-hidden="true"><i/><b>♪</b><i/></div>
    <button className="listen" title={t('听一听这个音')} aria-label={t('播放谱面上的音符')} onClick={listen}>
      <Staff note={note} tone={tone}/>
    </button>
    <div className="doodles right" aria-hidden="true"><i/><b>♫</b><i/></div>
    <div className={'response '+tone+(note.step <= 5 ? ' above' : '')} aria-live="polite">
      {tone !== 'normal' && <span>
        {feedback?.good ? <><Check/> {r.hint ? t('跟练正确') : r.combo > 1 ? t('{0} 连击！',r.combo) : t('答对啦！')} · {note.name}</> :
          <>{feedback && <X/>}{positionLabel(note,en)} · {note.name} ({SYLLABLES[note.index]})</>}
      </span>}
    </div>
  </div>
}

export function Keys({round:r, answer}: {round:Round, answer:(k:number)=>void}) {
  const {t}=useLanguage()
  const {feedback, note, settings} = r
  const piano = settings.labels === 'piano'
  return <>
    <div className={'keys '+settings.labels} role="group" aria-label={t('选择音名')}>
      {LETTERS.map((key,i) => {
        const state = (feedback || r.hint) && note.index === i ? feedback ? 'correct' : 'suggest' :
          feedback?.key === i ? 'incorrect' : ''
        return <button key={key} aria-label={key} aria-keyshortcuts={key+' '+(i+1)} className={'key k'+i+' '+state}
          aria-disabled={!!feedback} onClick={() => answer(i)}>
          <span>{key}</span>{settings.labels === 'both' && <small>{SYLLABLES[i]}</small>}
          {state === 'correct' ? <Check/> : state === 'incorrect' ? <X/> : null}
        </button>
      })}
      {piano && [1,2,4,5,6].map(i => <i key={i} className="sharp" style={{left:i*100/7+'%'}}/>)}
    </div>
    <div className="guide">
      <span className="desktop-guide"><Keyboard size={21}/> {t('也可按键盘')} <kbd>1</kbd>–<kbd>7</kbd> {t('或')} <kbd>A</kbd>–<kbd>G</kbd> {t('作答')}</span>
      <span className="touch-guide">{t('轻触五线谱听音，选择对应的音名')}</span>
    </div>
  </>
}
