import {useState} from 'react'
import {useLanguage} from './Language'
import { useCrew, type Seat } from './Crew'
import { pilots } from './Pilots'
import { Plane } from './Plane'

function Finish() {
  return <div className="finish">
    <div className="finish-line"/>
    <svg viewBox="0 0 96 86" aria-hidden="true">
      <defs><clipPath id="banner"><path d="M10 18C35-4 59 37 89 14v46C60 83 38 42 10 64Z"/></clipPath></defs>
      <g stroke="#26283f" strokeLinejoin="round" strokeWidth="3.4">
        <path d="M7 9v66" strokeWidth="6.6" strokeLinecap="round"/>
        <circle cx="7" cy="9" r="6" fill="#ffcc3c"/>
        <path d="M10 18C35-4 59 37 89 14v46C60 83 38 42 10 64Z" fill="#fffcf5"/>
        <g clipPath="url(#banner)" fill="#252841" stroke="none">
          <path id="squares" d="M10 16q8-6 16-6v16q-8 0-16 6Zm32-3q8 2 16 5v16q-8-3-16-5Zm32 7q7 0 16-9v16q-8 9-16 9ZM26 26q8 0 16 3v16q-8-3-16-3Zm32 8q8 3 16 2v16q-8 1-16-2Z"/>
          <use href="#squares" y="32"/>
        </g>
      </g>
    </svg>
  </div>
}

type SkyProps = { choose:(seat:Seat)=>void, player: number, rival: number, free: boolean, boost: boolean, children: React.ReactNode }

export function Sky({ player, rival, free, boost, children, choose }: SkyProps) {
  const {t}=useLanguage()
  const {crew}=useCrew()
  const [lacquer]=useState(()=>{
    try{return Number(JSON.parse(localStorage.getItem('notefly.ear.prefs')??'{}').lacquer)||0}
    catch{return 0}
  })
  return <section className="sky" aria-label={t('飞行赛道')}>
    <div className="meadow" aria-hidden="true"/>
    <Finish/>
    <div className="track">
      {!free && <button className="flyer rival" aria-label={t('更换对手飞行员')} onClick={()=>choose(1)} style={{left: rival * 100 + '%'}}>
        <span className="nametag">{t(pilots[crew[1]].name)}</span><Plane lacquer={lacquer} pilot={crew[1]} rival/>
      </button>}
      <button className={`flyer player ${boost ? 'boost' : ''} ${free ? 'solo' : ''}`} aria-label={t('更换我方飞行员')} onClick={()=>choose(0)} style={{left: player * 100 + '%'}}>
        <span className="nametag">{t('你')}</span><Plane lacquer={lacquer} pilot={crew[0]} boost={boost}/>
      </button>
    </div>
    {children}
  </section>
}
