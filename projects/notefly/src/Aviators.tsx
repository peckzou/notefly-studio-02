import { useId } from 'react'

import { PilotHead, pilots, type Pilot } from './Pilots'
type Props = { pilot:Pilot, right?:boolean, playing:boolean, mood:'joy'|'oops'|'idle', lacquer?:number }

export const planeColors = [
    [['#fff593','#ffcc2a','#ff871c','#ff5142'],['#f4d4ff','#b592ff','#8652e3','#ff699b']],
    [['#caffe7','#44e3ae','#13aeb6','#ffbd30'],['#c6fdff','#60dfff','#5085ef','#ad81ff']],
    [['#ffe3b9','#ff8391','#ed4260','#ffd542'],['#ffeda5','#ffb03f','#ff7358','#4bdbc6']],
    [['#bbfff2','#46d6fc','#1f87dd','#fe719a'],['#ffecbf','#ff9984','#ee5d63','#4ff0e3']],
    [['#eccdff','#ac7cff','#693fd0','#81fbfc'],['#fff3be','#ff8fc7','#dd4eae','#ffe546']],
    [['#fffbd3','#ffc33b','#ee8325','#2963aa'],['#ccfffa','#31d7bd','#218bca','#ffcb45']]
  ]

/** The two aircraft share a fuselage, with independent head, ear, paw and propeller motion. */
export function Aviator({pilot, right=false, playing, mood, lacquer=0}: Props) {
  const uid = useId()
  const url = (key:string) => 'url(#'+uid+key+')'
  const [light,body,shade,accent] = (planeColors[lacquer]??planeColors[0])[+right]
  const ink = '#252243'
  const paw=pilot==='panda'?'#514c6d':pilot==='corgi'||pilot==='kitten'?'#fff7e1':pilots[pilot].fur
  const expression = playing ? 'song' : mood
  return <svg className={'pilot-art '+expression} viewBox="0 0 480 420" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={uid+'body'} x2=".16" y2="1">
        <stop stopColor={light}/><stop offset=".34" stopColor={body}/><stop offset=".76" stopColor={body}/><stop offset="1" stopColor={shade}/>
      </linearGradient>
      <path id={uid+'star'} d="M0-23Q2-26 5-21L11-10 23-8Q27-7 24-3L15 6 17 18Q18 23 13 21L0 15-13 21Q-18 23-17 18L-15 6-24-3Q-27-7-23-8L-11-10-5-21Q-2-26 0-23Z"/>
    </defs>
    <g stroke={ink} strokeLinecap="round" strokeLinejoin="round" strokeWidth="6">
      {/* Rear foil and windswept scarf */}
      <path d="M296 278c63-26 105-47 141-47 24 0 33 11 14 26l-58 45Z" fill={url('body')}/>
      <path d="M172 245Q124 188 94 213 61 229 27 200q5 21 20 31l-28 8q30 32 82 12 28-11 47 11" fill={accent}/>
      <path d="M62 235q18 10 41-3" stroke="white" strokeWidth="7" opacity=".65"/>
      <path d="M104 276q25-37 78-38h118q40-7 75 29l-43 48Z" fill="#6a3e64"/>
      <path d="M162 259v-48h127v53" fill={accent}/>
      <path d="M147 218q-1-22 26-20l102 5q29-1 16 25l-4 9q-38 26-119 5-17-3-21-24Z" fill={accent}/>
      <path d="M189 238q33 10 55 8" stroke="#fff" opacity=".6" strokeWidth="6"/>
      <PilotHead pilot={pilot} expression={expression}/>
      {/* Curved windscreen */}
      <path d="M311 274q-5-61 23-60 27 2 40 51" fill="#79dcfb"/>
      <path d="M323 247q1-18 10-20" stroke="#fff" strokeWidth="7"/>
      {/* Big toy aeroplane */}
      <path d="M98 269q32 9 95 3 99-18 132-17c53 0 78 23 77 60-2 61-56 84-132 83Q136 390 59 311L21 245q-8-16 12-19l26 1q12 0 20 14Z" fill={url('body')}/>
      <path d="M62 306q122 65 235 54 61-5 96-29-17 66-122 63-127-8-209-88Z" stroke="none" fill={shade}/>
      <path d="M36 266l44-16 9 15-43 17Z" fill="#fff" stroke="none"/>
      <path d="M45 235h11" stroke="white" strokeWidth="6"/>
      <path d="M100 290q-58-13-83-3-19 8 5 20 36 15 80-3Z" fill={url('body')}/>
      <path d="M24 294l13-1" stroke="white" strokeWidth="5"/>
      <path d="M217 272q43-7 86-7" stroke="#fff" strokeWidth="7"/>
      <path d="M326 255q-49 43-9 139l27-5q-41-93 10-132Z" fill={accent}/>
      <path d="M326 271q-7 7-9 17" stroke="#fff" strokeWidth="6"/>
      <path d="M333 322c0-32 17-61 38-59 35 2 46 94 5 112-25 10-41-21-43-53Z" fill="#555479"/>
      <path d="M352 318c0-23 10-40 22-40 20 0 25 73 2 79-12 4-24-13-24-39Z" fill="#302d50" strokeWidth="4"/>
      <path d="M370 319l42-4" strokeWidth="16"/>
      <g className="rotor">
        <path d="M402 320c-14-29-28-85-11-90 21-7 21 54 17 87 23 37 26 83 10 87-22 3-17-60-16-84Z" fill="#d7e8f9"/>
        <path d="m383 253 24-5m-3 137 23-4" stroke={accent} strokeWidth="9"/>
      </g>
      <path d="M394 302q41-10 48 13-3 21-43 21-15-8-5-34Z" fill={accent}/>
      <path d="m407 310 10-1" stroke="#fff" strokeWidth="6"/>
      <path d="M425 245q10 16 8 36m-51 81q-3 16 6 30m50-164 7 22" stroke="white" strokeWidth="6"/>
      <use href={'#'+uid+'star'} transform="translate(265 321) rotate(9) scale(1.07)" fill="#fffbee" strokeWidth="4.6"/>
      {lacquer>=3&&<g fill="#fff8c9" strokeWidth="4">
        <use href={'#'+uid+'star'} transform="translate(189 302) scale(.48)"/>
        <use href={'#'+uid+'star'} transform="translate(238 358) scale(.43)"/>
        {lacquer===5&&<path d="M238 307l-6-23 18 10 10-17 8 18 20-8-10 24Z" fill="#ffe541"/>}
      </g>}
      {/* Wing and paws */}
      <path d="M152 316q54-11 73 7 12 12-8 22l-70 41q-21 14-74 2-27-8-4-21Z" fill={url('body')}/>
      <path d="M68 380q39 7 64-6l87-42q-7 5-74 49-17 13-77-1Z" fill={shade} stroke="none"/>
      <path d="m85 369 56-34" stroke="white" strokeWidth="7"/>
      <path d="M118 338q26 8 47 36l15-9q-12-21-44-37Z" fill={accent} strokeWidth="4.6"/>
      {[151,268].map((x,i)=><g key={x} transform={`translate(${x} ${i?250:263}) rotate(${i?5:-5})`}>
        <path d="M-20 4q0-20 20-19 21 0 21 19c0 20-36 25-41 0Z" fill={paw} strokeWidth="5"/>
        {pilot==='octopus'?<path d="m-8 8 1 1m12-1 1-2" stroke="#ffd9cf" strokeWidth="7"/>:<path d="m-7 10 1 6m9-6 1 6" strokeWidth="3.5"/>}
      </g>)}
    </g>
  </svg>
}
