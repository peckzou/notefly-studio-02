import { useId } from 'react'

// A shared rig keeps the same pilot in the selection screen, the duet and the race.
export const pilots = {
  octopus: {name:'泡泡', kind:'小章鱼', fur:'#ff859f', light:'#ffc2bf', shade:'#fa5480', cap:'#69f9da', shadow:'#08b1c7', tint:'#ffdfeb'},
  cloud: {name:'朵朵', kind:'卷毛狗', fur:'#7bdaff', light:'#b6f3ff', shade:'#4394ff', cap:'#ffde5d', shadow:'#ff922f', tint:'#d1edff'},
  chick: {name:'啾啾', kind:'小黄鸡', fur:'#ffdc40', light:'#fff797', shade:'#ff9f25', cap:'#c9a1ff', shadow:'#8564e4', tint:'#fff2b7'},
  dino: {name:'芽芽', kind:'小恐龙', fur:'#65e9a0', light:'#c8ff9d', shade:'#17b795', cap:'#ff925d', shadow:'#f54555', tint:'#cef8e5'},
  panda: {name:'团团', kind:'大熊猫', fur:'#fffef9', light:'#fff', shade:'#dacde9', cap:'#7df09c', shadow:'#13c3a0', tint:'#dcf9c5'},
  kitten: {name:'橘子', kind:'橘猫', fur:'#ffb760', light:'#ffe399', shade:'#ff863e', cap:'#ff9fd2', shadow:'#ef518c', tint:'#ffe1c6'},
  bunny: {name:'棉棉', kind:'垂耳兔', fur:'#fffdf8', light:'#fff', shade:'#f2e4ff', cap:'#fb8ec0', shadow:'#e6589a', tint:'#f2e4ff'},
  corgi: {name:'麦麦', kind:'柯基', fur:'#ffa744', light:'#ffcb75', shade:'#fd843d', cap:'#4ecfff', shadow:'#2880e4', tint:'#ceefff'},
}
export type Pilot = keyof typeof pilots
export type Mood = 'idle'|'song'|'oops'|'joy'
const ink='#252243'

function Topper({pilot}:{pilot:Pilot}) {
  const {fur}=pilots[pilot]
  switch(pilot) {
    case 'octopus': return <g className="sea-arms">
      <g className="waving">
        <path d="M147 179C93 240 86 158 55 169 21 180 58 281 165 211" fill={fur}/>
        <path d="M57 195q12 41 68 20" stroke="#ff537e" strokeWidth="12"/>
        <path d="M57 193q12 41 68 20" stroke="#ffd8cb" strokeWidth="8" strokeDasharray="2 14"/>
      </g>
      <g className="waving far-arm">
        <path d="M290 181q40 31 64-15c10-22 35-12 32 13-4 33-49 67-94 42" fill={fur}/>
        <path d="M336 210q28-6 36-33" stroke="#ffe2cc" strokeWidth="8" strokeDasharray="2 14"/>
      </g>
      <g stroke="#fff" strokeWidth="4" fill="#97f6ff" fillOpacity=".63">
        <g className="bubble-float"><circle cx="47" cy="117" r="18"/><path d="M38 115q1-6 7-7"/></g>
        <g className="bubble-float second"><circle cx="78" cy="77" r="10"/><circle cx="359" cy="104" r="13"/><path d="M353 101l3-3"/></g>
      </g>
    </g>
    case 'cloud': return <g fill="#387af2">
      <g className="cloud-ear">
        <path d="M178 98C123 64 122 36 79 42 43 47 13 79 37 102q-5 35 33 36 22 31 71-2Z"/>
        <path d="M49 97q-13-28 29-39" stroke="#81c8ff" strokeWidth="10"/>
        <path d="M70 138q-8-11-5-21M38 103q3-8 10-12" strokeWidth="5"/>
      </g>
      <g className="cloud-ear far-ear">
        <path d="M267 92c38-45 85-44 99-16 27 13 19 52 0 60q-11 40-54 12Z"/>
        <path d="M316 72q25-10 35 5" stroke="#81c8ff" strokeWidth="9"/>
      </g>
    </g>
    case 'chick': return <g className="crest" fill={fur}>
      <path d="M200 95C192 73 132 48 159 30q19-13 57 30C201-9 268-1 239 62q55-46 53-10-2 20-46 39"/>
      <path d="M227 47q0-9 4-17m-63 11 8 3" stroke="#fffbc0" strokeWidth="7"/>
    </g>
    case 'dino': return <g className="spines" fill="#ff9b4c">
      <path d="M90 178q-65-15-14-60-31-51 42-52-3-61 72-23Q232-23 263 52l37 44-152 96Z"/>
      <path d="M104 99q4-12 23-16m17-35 19 1m52-9 9-8" stroke="#ffe787" strokeWidth="9"/>
    </g>
    case 'panda': return <g>
      <g className="ears" fill="#393656">
        <circle cx="144" cy="89" r="48"/><circle cx="290" cy="78" r="45"/>
        <path d="M111 86q4-26 33-28m134-7q18-5 29 6" stroke="#686485" strokeWidth="10"/>
      </g>
      <g className="sprout" fill="#93ed58">
        <path d="M215 82Q186 85 158 26q54-7 60 36Q223 3 277 8q-7 53-54 59Z"/>
        <path d="m218 63 24-26m-49 12 22 18" stroke="#389566" strokeWidth="5"/>
      </g>
    </g>
    case 'kitten': return <g fill={fur} className="ears">
      <path d="M112 143 107 53Q108 7 188 89m48-3q79-99 84-43l-3 98"/>
      <path d="M128 111q-1-64 8-49l33 36m93-8q45-61 40-33l-4 50" fill="#ff867b" stroke="none"/>
    </g>
    case 'bunny': return <g fill={fur} className="ears">
      <path d="M147 121C83 130 40 95 55 65 71 30 118 46 185 90M225 83C222 32 245-1 271 8 310 18 294 73 277 111"/>
      <path d="M152 107Q80 109 78 76q11-31 84 19m82-5q-5-60 20-63 24 6 0 75" fill="#ffb1c7" stroke="none"/>
    </g>
    case 'corgi': return <g fill={fur} className="ears">
      <path d="M122 143C104 93 90 42 115 39q27-5 75 57m40-15Q277 24 295 41q16 10 4 81"/>
      <path d="M134 119q-26-70-6-56l43 36m79-8q41-57 35-11l-5 33" fill="#f77d60" stroke="none"/>
    </g>
  }
}

function Markings({pilot}:{pilot:Pilot}) {
  switch(pilot) {
    case 'octopus': return <>
      <path d="M153 114q18-31 65-36" stroke="#ffdece" strokeWidth="15"/>
      <circle cx="146" cy="132" r="5" fill="white" stroke="none"/>
      <g className="pin-shine">
        <path d="M277 68q14-40 26-2l4 10 20 4q19 4 4 19l-13 11 2 20q0 16-16 8l-16-11-18 7q-18 6-13-13l5-16-13-15q-12-15 7-16l18-1Z" fill="#ffcd2e"/>
        <path d="m267 85 15-1 8-15" stroke="#fff699" strokeWidth="7"/>
      </g>
    </>
    case 'cloud': return <>
      <path d="M164 209c4-27 46-31 58-45q16-15 30 0c10 12 52 16 61 41q-6 32-76 37-60-1-73-33Z" fill="#fffdeb" stroke="none"/>
      <g className="tuft">
        <path d="M175 100q-24-36 19-45 23-42 62-9c39-2 41 43 15 53q-13 20-40 14-27 24-56-13Z" fill="#fffef1"/>
        <path d="M183 103q18 10 28-6c2-5 3-16 17-16 18-1 24 21 3 32" strokeWidth="5"/>
      </g>
      <path d="M286 102q20-24 29 8-4 9-18 17-24-14-21-23 0-7 10-2Z" fill="#ff6c92" strokeWidth="4"/>
    </>
    case 'chick': return <>
      <path d="M152 122q11-20 34-26" stroke="#fffde5" strokeWidth="10"/>
      <path d="M183 139q10-9 20-3m66-4q9-4 16 0" stroke="#e8882e" strokeWidth="5"/>
      <path d="M271 87q20 5 29 22m-33-6 12 9" stroke="#ffac29" strokeWidth="8"/>
    </>
    case 'dino': return <>
      <path d="M164 209q4-29 64-39 82 1 85 36-3 30-69 35-58 6-80-32Z" fill="#ffffc4" stroke="none"/>
      <g stroke="none" fill="#29b48d"><circle cx="164" cy="132" r="10"/><circle cx="183" cy="114" r="6"/><circle cx="156" cy="112" r="5"/><circle cx="301" cy="141" r="6"/></g>
      <path d="M203 94q21-8 45-5" stroke="#e3ffd4" strokeWidth="10"/>
    </>
    case 'panda': return <>
      <g fill="#514c6d" stroke="none">
        <ellipse cx="190" cy="163" rx="26" ry="35" transform="rotate(28 190 163)"/>
        <ellipse cx="282" cy="160" rx="25" ry="34" transform="rotate(-27 282 160)"/>
      </g>
      <path d="M202 107q11-14 21-6l9-6" stroke="#e4e1ef" strokeWidth="8"/>
    </>
    case 'kitten': return <>
      <path d="M191 82q19 39 19 6m14-11q16 66 23 0m8 8q-1 28 18 1m-122 72q21 5 0 14m167-17q-23 7 1 15" stroke="#da682b" fill="#da682b" strokeWidth="5"/>
      <path d="M143 205q42-8 66-27 31-29 61-2 26 19 54 20-6 43-90 46-60 3-91-37Z" fill="#fffaea" stroke="none"/>
      <path className="whiskers" d="m177 209-31 2m35 8-29 10m142-28 43-8m-42 18 38 8" strokeWidth="4.5"/>
    </>
    case 'corgi': return <>
      <path d="M114 192q45 10 90-23c22-15 19-62 35-62 20 0 13 49 39 65q26 22 52 11-3 57-100 59-91 0-116-50Z" fill="#fff6e3" stroke="none"/>
      <path d="M180 132q8-7 17-4m77-1q10-2 14 5" stroke="#fff2ce" strokeWidth="9"/>
      <path d="M196 92q26-10 48-4" stroke="#ffdf8f" strokeWidth="9"/>
    </>
    case 'bunny': return <>
      <path d="M215 98q16-24 32-1 3-9 15-7" stroke="#e1d9ee" strokeWidth="7"/>
      <g transform="translate(286 101) rotate(14)">
        <path d="M0 0q-39-37-37-2t37 9Q37 30 36-4 34-29 0 0Z" fill="#ff719e" strokeWidth="5"/>
        <circle r="10" cy="4" fill="#ffcf53" strokeWidth="4"/>
      </g>
    </>
  }
}

function Mouth({pilot,expression}:{pilot:Pilot, expression:Mood}) {
  if (pilot==='octopus') return <g className={expression==='song'?'singing':''}>
    <ellipse cx="239" cy="196" rx="25" ry="22" fill="#ffb5af" strokeWidth="5"/>
    {expression==='oops'?<path d="M227 200q13-17 24 0" strokeWidth="5"/>:
      <><ellipse cx="239" cy="197" rx={expression==='joy'?19:13} ry="12" fill="#6c254c" strokeWidth="3"/>
        <path d="M231 202q7-8 16-1-7 10-16 1" fill="#ff7890" stroke="none"/></>}
    <path d="M225 186q5-6 12-6" stroke="#ffe8da" strokeWidth="5"/>
  </g>
  if (pilot==='chick') return <g strokeWidth="5">
    <g className={expression==='song'?'singing':''}>
      <path d={expression==='oops'?'M215 193q24 17 47-1':'M214 189q25 58 49-1'} fill="#ff733c"/>
    </g>
    <path d="M212 193q25-38 52-2-22 11-52 2Z" fill="#ff9d33"/>
    <path d="M231 184l5-2" stroke="#ffe186" strokeWidth="4"/>
  </g>
  const pinkNose=pilot==='bunny'||pilot==='kitten'
  return <>
    {pilot==='dino'?<path d="m229 179 1 1m18-2-1 1" strokeWidth="7"/>:
      <path d="M229 175q10-5 20-1 5 3-6 11-5 4-13-3-5-4-1-7Z" fill={pinkNose?'#ff8291':ink} strokeWidth={pinkNose?3:2}/>}
    {expression==='oops' ? <path d="M225 205q14-12 28-1" strokeWidth="5"/> :
      expression==='song' ? <g className="singing"><ellipse cx="239" cy="205" rx="13" ry="15" fill="#75344b" strokeWidth="5"/>
        <path d="M230 210q8-6 18 0-9 14-18 0" fill="#ff8595" stroke="none"/></g> :
      pilot==='dino'?<>
        <path d="M207 190q32 10 64-1-29 60-64 1Z" strokeWidth="5" fill="#76304b"/>
        <path d="M227 208q11-10 22 0-10 11-22 0Z" fill="#ff8799" stroke="none"/>
        <path d="m210 192 14 12 2-10m26-1 3 11 13-13" strokeWidth="3" fill="white"/>
      </>:<>
        <path d="M221 191q16 7 36-1-2 28-18 27-15 1-18-26Z" strokeWidth="5" fill="#76304b"/>
        <path d="M228 206q12-9 22-2-3 10-11 10-8 0-11-8Z" fill="#ff8393" stroke="none"/>
        <path d="M215 187q12 10 24-3 13 12 23 2" strokeWidth="5"/>
      </>}
  </>
}

export function PilotHead({pilot,expression='idle'}:{pilot:Pilot,expression?:Mood}) {
  const uid=useId()
  const url=(key:string)=>'url(#'+uid+key+')'
  const {cap, shadow, fur, light, shade}=pilots[pilot]
  const octo=pilot==='octopus'
  const behindBand=octo||pilot==='cloud'||pilot==='dino'
  const pink=octo?'#ff5077':pilot==='bunny'?'#ffb1c7':'#ff8b8a'
  return <g className={'pilot-head '+pilot} stroke={ink} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none">
    <defs>
      <linearGradient id={uid+'ear'} x2=".22" y2="1">
        <stop stopColor="#fff"/><stop offset=".4" stopColor={cap}/><stop offset="1" stopColor={shadow}/>
      </linearGradient>
      <linearGradient id={uid+'fur'} x2=".22" y2="1">
        <stop stopColor={light}/><stop offset=".5" stopColor={fur}/><stop offset="1" stopColor={shade}/>
      </linearGradient>
    </defs>
    {behindBand&&<Topper pilot={pilot}/>}
    <path d="M126 165C95 28 314 3 324 151" strokeWidth="32"/>
    <path d="M126 165C95 28 314 3 324 151" stroke={cap} strokeWidth="20"/>
    <path d="M129 135C132 55 261 25 304 99" stroke="white" strokeWidth="6"/>
    <path d="M296 124q23-20 39-3 13 15 10 51-5 32-34 24l-11-4Z" fill={shadow}/>
    {!behindBand&&<Topper pilot={pilot}/>}
    {octo&&<path d="M137 185c-91 70 4 89 11 50-2 37 48 40 49-5q25 54 48 4 28 44 53-7 55 21 27-42" fill={shade}/>}
    <path d={octo?'M116 168C116 30 319 24 326 159q10 77-98 79-115 3-112-70Z':
      'M121 166c-3-49 36-92 98-93 62-2 104 40 104 88 34 55-20 85-96 84-76 2-142-31-106-79Z'} fill={url('fur')}/>
    <Markings pilot={pilot}/>
    <path d="M144 213q79 40 169-3-17 25-81 28-63-1-88-25Z" fill="#955e7a" opacity=".1" stroke="none"/>
    <g fill={pink} stroke="none">
      <ellipse cx="169" cy="193" rx="18" ry="10"/>
      <ellipse cx="303" cy="189" rx="15" ry="10"/>
    </g>
    <path d="m162 192 3-5m6 7 3-5m123 2 3-5m6 6 3-5" stroke="#ffe3d6" strokeWidth="3.7"/>
    {expression==='joy'||expression==='song' ? <>
      <path d="M180 173q12-24 26-2m62-1q11-21 23 0" strokeWidth="8"/>
    </> : expression==='oops' ? <>
      <path d="m183 155 21 13-19 8m104-22-20 13 18 10" strokeWidth="7"/>
      <path d="M143 119q-16 15-13 22a10 10 0 1 0 18-5Z" fill="#74dafa" strokeWidth="4"/>
    </> : <g className="peepers">
      {[194,280].map((x,i)=><g transform={'translate('+x+' '+(166-i*3)+')'} key={x} stroke="none">
        <ellipse rx="14" ry="19" fill={ink}/>
        <ellipse rx="8" ry="4.7" cy="11" fill="#61517c"/>
        <circle cx="3" cy="-7" r="5.4" fill="#fff"/>
        <circle cx="-5" cy="2" r="2.3" fill="#fff"/>
      </g>)}
    </g>}
    <Mouth pilot={pilot} expression={expression}/>
    <g transform="rotate(-10 124 157)">
      <rect x="90" y="114" width="59" height="91" rx="27" fill="#444565"/>
      <rect x="75" y="116" width="60" height="84" rx="28" fill={url('ear')}/>
      <rect x="82" y="129" width="40" height="56" rx="20" strokeWidth="4" fill={cap}/>
      <path d="M106 172q-2 7-11 4t-2-11q4-3 9-2v-22l10 5v8l-6-3Z" fill="white" stroke={ink} strokeWidth="2.4"/>
    </g>
  </g>
}
