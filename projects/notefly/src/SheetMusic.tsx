import {useLanguage} from './Language'
import {useEffect, useRef} from 'react'
import { type Chord, spell, pianoLabel } from './score'
import * as glyph from './musicGlyphs'
function staffStep(key:number, bass:boolean) {
  return (Math.floor(key/12)-1)*7+[0,0,1,1,2,3,3,4,4,5,5,6][key%12]-(bass?18:30)
}
function Notes({notes,bass}:{notes:number[],bass:boolean}){
  const steps=notes.map(k=>staffStep(k,bass))
  const min=Math.min(...steps),max=Math.max(...steps)
  const up=min+max<8
  const heads=steps.map(d=>-d*8)
  const delta=(up?-1:1)
  const offsets:number[]=[]
  for(let i=0;i<steps.length;i++){
    const k=up?i:steps.length-1-i, prev=k+delta
    offsets[k]=Math.abs(steps[prev]-steps[k])<=1 && !offsets[prev] ? -delta*17 : 0
  }
  return <g fill="currentColor">
    {Array.from({length:36},(_,i)=>i*2-28).filter(n=>n<0?n>=min:n>8&&n<=max).map(n=>
      <path key={n} stroke="currentColor" strokeWidth="2" d={'M-17 '+(-n*8)+'h34'}/>)}
    {notes.map((n,i)=><g transform={`translate(${offsets[i]} ${heads[i]})`} key={n}>
      {pianoLabel(n).includes('#')&&<text x={-32-offsets[i]-(i%2)*10} y="8" fontSize="25">♯</text>}
      <path transform="translate(-9.4 0) scale(.064 -.064)" d={glyph.head}/>
    </g>)}
    <path stroke="currentColor" strokeWidth="2.6" d={`M${-8*delta} ${up?heads[0]:heads.at(-1)}v${delta*((max-min)*8+52)}`}/>
  </g>
}
export function Phrase({groups,focus,hints,done}:{groups:Chord[],focus:number,hints:boolean,done:number}){
  const {t}=useLanguage()
  const scroll=useRef<HTMLDivElement>(null)
  const treble=groups.flat().some(k=>k>=60)
  const bass=groups.flat().some(k=>k<60)
  const lines=[...(treble?[false]:[]),...(bass?[true]:[])]
  const low=Math.min(...groups.flat()), high=Math.max(...groups.flat())
  const top=113+Math.max(0,staffStep(high,!treble)-10)*8
  const floor=66+Math.max(0,-staffStep(low,bass)-2)*8
  const height=top+floor+146*(lines.length-1)
  const width=123+groups.length*100
  useEffect(()=>{
    const e=scroll.current
    if(e) e.scrollTo({left:((130+100*focus)/width)*e.scrollWidth-e.clientWidth*.5,behavior:'smooth'})
  },[width,focus])
  return <div className="phrase-scroll" ref={scroll}>
    <svg viewBox={`0 0 ${width} ${height}`} className="music-strip" style={{minWidth:width*.69}} aria-label={t('当前乐句')}>
      <rect x={88+focus*100} y={3} height={height-6} width="86" rx="21" fill="#ffdf613f" stroke="#efb532" strokeWidth="3"/>
      {lines.map((isBass,row)=><g key={row} transform={'translate(0 '+(top+146*row)+')'}>
        {[0,-16,-32,-48,-64].map(y=><path key={y} stroke="#55536b" strokeWidth="1.85" d={`M10 ${y}H${width-10}`}/>)}
        <path d={glyph[isBass?'bass':'treble']} fill="currentColor" transform={`translate(22 ${isBass?-48:-16}) scale(.064 -.064)`}/>
        <path stroke="currentColor" strokeWidth="3" d={`M10 -64v64M${width-12} -64v64`}/>
        {groups.map((chord,i)=>{
          const n=chord.filter(key=>(key<60)===isBass)
          if(!n.length)return null
          return <g key={i} transform={`translate(${131+i*100} 0)`} color={i===focus?'#aa4b06':i<done?'#0ca777':'#292a49'}>
            <Notes notes={n} bass={isBass}/>
          </g>
        })}
      </g>)}
      {groups.map((c,i)=><text key={i} textAnchor="middle" x={131+i*100} y={height-17} fill={i<done?'#0c8d69':'#52465c'} fontWeight={900} fontSize={hints?Math.min(19,144/spell(c).length):17}>{hints?spell(c):i+1}</text>)}
    </svg>
  </div>
}

export function Piano({groups,target,hints,down,hit}:{groups:Chord[],target:Chord,hints:boolean,down:Chord,hit:(n:number)=>void}) {
  const min=Math.min(...groups.flat()),max=Math.max(...groups.flat())
  const low=Math.max(21,Math.floor(min/12)*12)
  const high=Math.min(108,Math.max(low+12,Math.ceil(max/12)*12))
  const keys=Array.from({length:high-low+1},(_,n)=>low+n)
  const white=keys.filter(k=>!pianoLabel(k).includes('#'))
  const black=keys.filter(k=>pianoLabel(k).includes('#'))
  const row=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const box=row.current
    if(!box)return
    const first=box.querySelector<HTMLElement>('[data-key="'+target[0]+'"]')
    if(first)box.scrollTo({left:first.offsetLeft-box.clientWidth*.32,behavior:'smooth'})
  },[target])
  function key(n:number,sharp=false){
    const name=pianoLabel(n)
    const idx=white.filter(w=>w<n).length
    return <button key={n} aria-label={name} data-key={n} data-letter={name[0]} className={(sharp?'ebony':'ivory')+(down.includes(n)?' pressed':hints&&target.includes(n)?' guided':'')}
      style={sharp?{left:100*idx/white.length+'%',width:59/white.length+'%'}:undefined}
      onClick={()=>hit(n)}>
      {sharp ? (hints?'♯':'') : hints||name[0]==='C'?name:''}
    </button>
  }
  return <div className="piano-scroll" ref={row}>
    <div className="manual" style={{minWidth:white.length*34}}>
      {white.map(n=>key(n))}{black.map(n=>key(n,true))}
    </div>
  </div>
}
