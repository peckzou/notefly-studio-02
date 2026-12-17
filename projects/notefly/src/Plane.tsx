import { PilotHead, pilots, type Pilot } from './Pilots'
import { useId } from 'react'
import {planeColors} from './Aviators'

/** Original two-seater toy fleet. The moving parts are separate from the airframe. */
export function Plane({ pilot,rival=false,boost=false,lacquer=0 }: { pilot:Pilot,rival?:boolean,boost?:boolean,lacquer?:number }) {
  const id = useId()
  const paint = (name: string) => 'url(#' + id + name + ')'
  const [light,color,shade,scarf]=(planeColors[lacquer]??planeColors[0])[+rival]
  const ink = '#232640'
  return (
    <svg className="airplane" viewBox="0 0 238 158" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id+'plane'} x1=".45" y1="0" x2=".55" y2="1">
          <stop stopColor={light}/><stop offset=".27" stopColor={color}/>
          <stop offset=".73" stopColor={color}/><stop offset="1" stopColor={shade}/>
        </linearGradient>
        <linearGradient id={id+'glass'} x1="0" y1="0" x2=".35" y2="1">
          <stop stopColor="#c2fbff"/><stop offset="1" stopColor="#4bc0ef"/>
        </linearGradient>
      </defs>
      <g stroke={ink} strokeWidth="3.7" strokeLinejoin="round" strokeLinecap="round">
        {/* Far wing and engine */}
        <path d="M137 95q29-27 57-22c8 2 8 8 1 12l-37 19" fill={color}/>
        <path d="M173 100h40v9h-40" fill="#454562"/>
        <g className="prop-blur" stroke="#fff" opacity=".85" strokeWidth="3">
          <path d="M205 61q-7 6-9 18m20 69q6-7 7-18M204 52l-3 2m13 100 2-2"/>
        </g>
        <g className="prop">
          <path d="M208 105c-4-14-11-44 0-46 11-2 8 29 3 46 6 16 12 44 1 46-12 1-5-34-4-46Z" fill="#565779"/>
          <path d="M208 66v8m4 63v6" stroke="#e9f4ff" strokeWidth="3"/>
        </g>
        <path d="M208 96c19-1 22 17 0 17q-5-8 0-17Z" fill={scarf}/>
        {/* Scarf */}
        <g className="scarf">
          <path d="M112 77C94 57 84 68 68 57q-10-7-23-4l7 8-10 6c20-1 23 15 49 12l22 9Z" fill={scarf}/>
          <path d="M87 74q-12 7-24 4c8 13 29 12 42 3" fill={scarf}/>
          <path d="M58 58l7 4" stroke="white" opacity=".7" strokeWidth="3"/>
        </g>
        <path d="M76 94Q90 72 119 76l26 1q22-14 28 12l7 12Z" fill="#624044"/>
        {/* The pilot */}
        <path d="M99 74q-10 5-8 20l51-2-3-18Z" fill={scarf}/>
        <g transform="translate(43 -5) scale(.35)"><PilotHead pilot={pilot} expression={boost?'joy':'idle'}/></g>
        <path d="M153 85q-1-21 11-24 12-3 19 27Z" fill={paint('glass')}/>
        <path d="M160 76q1-8 5-8" stroke="white" strokeWidth="3.6"/>
        {/* Airframe */}
        <path d="M18 67q-5-13 8-13l17 2q6 0 11 10l17 25q15-3 28-1l48 1q7-1 10-7c6-7 21-6 31-2 17 8 21 40 2 50q-27 15-76 3-44-9-78-29l-8-6Z" fill={paint('plane')}/>
        <path d="M40 105q61 26 110 25 44 1 48-22 4 15-11 24-52 25-147-27Z" stroke="none" fill={shade}/>
        <path d="M115 134q44 9 66-2" stroke={ink} strokeWidth="2.8"/>
        <path d="M20 75l32-6 6 10-34 8Z" fill="#fff" stroke="none"/>
        <path d="M28 63l10 1" stroke="white"/>
        <path d="M59 94q-28-4-44-2-13 2-3 10 14 10 44 0 7-2 3-8Z" fill={paint('plane')}/>
        <path d="M18 97l12 .3m50 1q14-3 22-1" stroke="white" strokeWidth="3.4"/>
        <path d="M180 80q-15 17-5 54l10-1c24-6 21-52-5-53Z" fill={scarf}/>
        <path d="M183 89l-3 7" stroke="white" strokeWidth="3.3"/>
        <path d="M177 120q14 0 22-12-2 21-21 24Z" fill="#000" opacity=".13" stroke="none"/>
        {/* Star badge */}
        <path d="M150 94l5 8 9 1-6 8 1 9-9-4-9 4 1-10-7-6 10-2Z" fill="#fffceb" strokeWidth="2.6"/>
        <path d="M86 111q32-9 46 2 7 8-7 16l-36 15q-17 7-37-2-8-5 2-11Z" fill={paint('plane')}/>
        <path d="M59 137l23-14" stroke="white" strokeWidth="3.7"/>
        <path d="M82 116q11 3 25 20" stroke={ink} strokeWidth="3"/>
        <path d="M97 84c-6 11 4 17 11 11 8 3 16-9 3-13q-9-2-14 2Z" fill={pilots[pilot].fur} strokeWidth="3.2"/>
        <path d="M106 91v4" strokeWidth="2.5"/>
      </g>
    </svg>
  )
}
