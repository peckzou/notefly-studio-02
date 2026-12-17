import {useLanguage} from './Language'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeftRight, Check, Dice5, PlaneTakeoff, X } from 'lucide-react'
import { pilots, type Pilot } from './Pilots'
import { Aviator } from './Aviators'
import './crew.css'

export type Seat = 0|1
type Pair = [Pilot,Pilot]
const seats=[0,1] as const
const ids=Object.keys(pilots) as Pilot[]
const key='notefly.pilots.v1'
function readPair():Pair {
  try {
    const data=JSON.parse(localStorage.getItem(key)??'null')
    if(Array.isArray(data)&&data.length===2&&data.every(id=>ids.includes(id))) return [data[0],data[1]]
  } catch { /* Storage may be disabled. */ }
  return ['octopus','cloud']
}
const CrewContext=createContext<{crew:Pair,save:(next:Pair)=>void}|null>(null)
export function CrewProvider({children}:{children:ReactNode}){
  const [crew,setCrew]=useState(readPair)
  function save(pair:Pair){
    setCrew(pair)
    try {localStorage.setItem(key,JSON.stringify(pair))} catch { /* Keep it for this session. */ }
  }
  return <CrewContext.Provider value={{crew,save}}>{children}</CrewContext.Provider>
}
export function useCrew(){
  return useContext(CrewContext)!
}
export function Portrait({pilot,happy=false}:{pilot:Pilot,happy?:boolean}){
  return <i className={'portrait'+(happy?' smiling':'')} aria-hidden="true">
    <i className={'plush '+pilot}/>
  </i>
}

export function CrewPicker({initial,close,lacquer=0,race=false}:{initial:Seat,close:()=>void,lacquer?:number,race?:boolean}){
  const {t}=useLanguage()
  const {crew,save}=useCrew()
  const [draft,setDraft]=useState(crew)
  const [seat,setSeat]=useState(initial)
  const ref=useRef<HTMLDialogElement>(null)
  const labels=race?[t('我方'),t('对手')]:[t('左侧'),t('右侧')]
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  function randomize(){
    const pick=(except:Pilot)=>{
      const pool=ids.filter(id=>id!==except)
      return pool[Math.floor(Math.random()*pool.length)]
    }
    const first=pick(draft[0])
    setDraft([first,race?pick(first):draft[1]])
  }
  const title=race?t('选择飞行员'):t('选择伙伴')
  return <dialog ref={ref} aria-label={title} className={'crew-picker'+(race?'':' solo-picker')}
      onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="crew-frame">
      <button className="close" aria-label={t('取消选择')} onClick={close}><X/></button>
      <h2>{title}</h2>
      {race&&<div className="seat-row">
        {seats.map(i=><button className={'seat seat-'+i} key={i} aria-pressed={i===seat}
          aria-label={t('{0}飞行员 {1}',labels[i],t(pilots[draft[i]].name))} onClick={()=>setSeat(i)}>
          <Aviator key={draft[i]} pilot={draft[i]} playing={false} mood={seat===i?'joy':'idle'} lacquer={lacquer} right={!!i}/>
          <span>{labels[i]} · {t(pilots[draft[i]].name)}</span>
        </button>)}
        <button className="swap" aria-label={t('交换飞行员')} title={t('交换飞行员')} onClick={()=>setDraft([draft[1],draft[0]])}><ArrowLeftRight/></button>
      </div>}
      <div className="roster" role="group" aria-label={race?t('选择{0}飞行员',labels[seat]):title}>
        {ids.map(id=>{
          const pilot=pilots[id]
          const selected=draft[seat]===id
          return <button key={id} className="character" 
            aria-pressed={selected} aria-label={t(pilot.kind)+' '+t(pilot.name)} title={t(pilot.kind)+' · '+t(pilot.name)}
            onClick={()=>setDraft(seat===0?[id,draft[1]]:[draft[0],id])}>
            <Portrait pilot={id} happy={selected}/>
            <b>{t(pilot.name)}</b>{selected&&<span><Check/></span>}
          </button>
        })}
      </div>
      <div className="crew-actions">
        <button className="action" onClick={randomize}><Dice5/>{race?t('随机搭档'):t('随机选择')}</button>
        <button className="action primary" onClick={()=>{save(draft);close()}}>{race?<><PlaneTakeoff/>{t('一起出发')}</>:<><Check/>{t('选好了')}</>}</button>
      </div>
    </div>
  </dialog>
}
