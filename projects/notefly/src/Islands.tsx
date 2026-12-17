import {useId} from 'react'

/** Reuse the same landmarks in the sky, the level switch and the map. */
export function Island({level,className}:{level:number,className?:string}){
  const id=useId()
  const [grass,green,accent,berry] = [
    ['#f6ff83','#64d984','#ff7182','#ffa5a3'],
    ['#b8ff8b','#31ccac','#37aee6','#69f5c5'],
    ['#ffdc77','#ff907d','#fa536e','#ffb4de'],
    ['#ffceff','#c09aff','#8858d8','#ffe091'],
    ['#6ffff4','#56acd7','#5f69d5','#e6aaff'],
    ['#fffa98','#ffb149','#ff7f54','#ff9f9b'],
    ['#befbff','#38c7e9','#ff698c','#ffac71'],
    ['#faffae','#45dc9a','#20838b','#63c960'],
    ['#f5e4ff','#977bff','#624ab9','#ffec71'],
    ['#b8edff','#6092ec','#713c9d','#f5b6ef'],
    ['#dff685','#21cdb3','#fa7379','#ffe180'],
    ['#fff179','#ff9165','#9d4795','#fff59f']
  ][level]
  return <svg className={className} viewBox="0 0 240 230" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={id+'hill'} x2=".1" y2="1"><stop stopColor={grass}/><stop offset=".85" stopColor={green}/></linearGradient>
      <linearGradient id={id+'cliff'} x2=".2" y2="1"><stop stopColor="#be6865"/><stop offset=".4" stopColor="#f69c70"/><stop offset="1" stopColor="#be7595"/></linearGradient>
      <g id={id+'tree'} stroke="#966270" strokeWidth="4" strokeLinecap="round">
        <path d="M0 6v42"/>
        <path d="M-19 5c0-38 38-47 38 2C19 31-19 29-19 5" stroke="none"/>
        <path d="M-11 2Q-10-9-5-10" stroke="white" strokeWidth="5" opacity=".76"/>
      </g>
    </defs>
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M25 142q13 28 41 31l22 26 22-1 17 20 19-22 17-2 12-20q33-4 42-32Z" fill={'url(#'+id+'cliff)'}/>
      <path d="m58 149 30 50 22-1-16-48m33 68 12-62 44-11-20 49-17 2Z" fill="#914977" opacity=".25"/>
      <path d="M28 140q4 29 38 25 21 17 49 2 35 13 53-2 32 4 46-20Z" fill="#129c93"/>
      <ellipse cx="120" cy="140" rx="101" ry="27" fill={'url(#'+id+'hill)'}/>
      <use href={'#'+id+'tree'} transform="translate(56 92) scale(.98 1.1)" fill={green}/>
      <use href={'#'+id+'tree'} transform="translate(32 112) scale(.69)" fill={berry}/>
      <use href={'#'+id+'tree'} transform="translate(182 102) scale(.95 1.05)" fill={berry}/>
      <use href={'#'+id+'tree'} transform="translate(207 122) scale(.57)" fill={accent}/>
      {level>=5?<g>
        {level===7||level===10?
          [0,1,2].map(i=><g key={i} transform={'translate('+(79+i*37)+' 0)'}>
            <path d="M0 90v46" stroke="#a35a61" strokeWidth="8"/>
            <path d={'M0 '+(i===1?6:33)+' 32 90H18l20 24H-38l20-24h-14Z'} fill={i===1?accent:green}/>
            <path d={'M0 '+(i===1?6:33)+' 16 60 3 51-8 66l-9-9Z'} fill="#fff"/>
          </g>):
          level===11?<g fill="#ffce38" stroke="#df742d" strokeWidth="5">
            <path d="M87 41H51q0 51 49 53m55-53h32q0 51-48 53" fill="none" stroke="#e99b31" strokeWidth="13"/>
            <path d="M76 24h85q2 70-35 76v19l19 6v13H93v-13l19-6v-19Q75 93 76 24Z"/>
            <path d="M119 34l8 15 17 3-13 13 3 18-15-9-16 9 3-18-13-13 18-3Z" fill="#fffad5" stroke="none"/>
          </g>:level===8||level===9?<g>
            <ellipse cx="120" cy="100" rx="53" ry="38" fill={accent}/>
            <circle cx="120" cy="90" r="30" fill="#dbfaff"/>
            <path d="M107 43l10-15 7 9 30-24" stroke="#d7e9ff" strokeWidth="16"/>
            <path d="M141 5l20 20" stroke={accent} strokeWidth="11"/>
            <path d="M84 124l-8 14m80-14 8 14" stroke="#6f507f" strokeWidth="12"/>
            <path d="M105 82l12-12" stroke="white" strokeWidth="9"/>
          </g>:<g>
            <path d="M84 137l11-83h46l13 83Z" fill="#fff9d9"/>
            <path d="M89 90h58l4 27H86Z" fill={accent}/>
            <path d="M91 55V28h54v27" fill="#ffe163" stroke="#77517e" strokeWidth="6"/>
            <path d="M80 31l38-26 38 26Zm0 20h76v11H80Z" fill={accent}/>
            <path d="M59 35l-22-9m21 23-13 9m131-23 19-7m-18 23 19 8" stroke="#fff699" strokeWidth="7"/>
          </g>}
      </g>:level<2?<>
        <path d="m83 137 9-62h47l11 64Z" fill="#fff7cc"/>
        <path d="M117 137V77h23l10 62Z" fill="#ffc48c"/>
        <path d="M81 83q29-79 69 0Z" fill={accent}/>
        <path d="M106 140v-19a10 10 0 0 1 20 0v19" fill="#a55d76"/>
        <g className="windmill">
          {[0,90,180,270].map(n=><g key={n} transform={'rotate('+n+' 115 73)'}>
            <path d="M115 73V6" stroke="#ab6c72" strokeWidth="5"/>
            <path d="M113 58V8H91l9 50Z" fill="#fff9d6" stroke="#f99975" strokeWidth="2"/>
            <path d="M92 13h21v8H94Z" fill={accent}/>
          </g>)}
          <circle cx="115" cy="73" r="10" fill="#ffce45" stroke="#af5b5a" strokeWidth="4"/>
        </g>
      </>:<>
        {[[-30,27],[31,15],[0,0]].map(([x,y])=><g key={x} transform={'translate('+x+' '+y+')'}>
          <path d="M119 19v31" stroke="#785697" strokeWidth="4"/><path d="M120 14q11-5 31 7-14 7-31 7Z" fill="#ffcc63"/>
          <rect x="102" y="65" width="36" height={75-y} fill="#fff9df"/>
          <rect x="122" y="65" width="16" height={75-y} fill="#ffc0cf"/>
          <path d="M96 69l23-40 25 40Z" fill={accent}/>
          <rect x="112" y="77" width="11" height="18" rx="5" fill="#7764b7"/>
        </g>)}
        <path d="M105 140v-21a14 14 0 1 1 28 0v21" fill="#9c6295"/>
      </>}
      <path d="M23 141q13-16 31-9 19-26 45 0 54 11 59-5 18-14 33 3 15-3 25 11-59 38-193 0Z" fill={'url(#'+id+'hill)'}/>
      <path d="M49 141l13 3m80-6h8" stroke="#fff6aa" strokeWidth="6"/>
      <path d="M83 147q-6 22 0 56m10-56q-4 23 1 46" stroke="#9af6ff" strokeWidth="10"/>
      <path d="M85 150v26m5 34v5m2-46v20" stroke="#f2ffff" strokeWidth="3"/>
      <path d="M26 178h28m126 12h43m-37 10h15" stroke="white" strokeWidth="6" opacity=".77"/>
    </g>
  </svg>
}
