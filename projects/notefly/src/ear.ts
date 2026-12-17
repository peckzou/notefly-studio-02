export const islands = [
  {name:'云朵岛', lesson:'听辨异同', kind:'same', color:'#6ed5fc'},
  {name:'薄荷谷', lesson:'音高升降', kind:'height', color:'#6ce0bf'},
  {name:'蜜桃湾', lesson:'旋律找不同', kind:'melody', color:'#ffac8b'},
  {name:'星光湖', lesson:'节奏模仿', kind:'rhythm', color:'#aba0fd'},
  {name:'极光城', lesson:'混合挑战', kind:'mix', color:'#6b92fa'},
  {name:'鸣钟港', lesson:'音符长短', kind:'length', color:'#ffce62'},
  {name:'珊瑚礁', lesson:'音色侦探', kind:'timbre', color:'#ff92b9'},
  {name:'和弦林', lesson:'和弦听辨', kind:'chord', color:'#7de6a4'},
  {name:'闪电峡', lesson:'速度比拼', kind:'tempo', color:'#b3acff'},
  {name:'月牙湾', lesson:'大小三和弦', kind:'quality', color:'#87caff'},
  {name:'回声谷', lesson:'记忆接龙', kind:'memory', color:'#5edccc'},
  {name:'天空杯', lesson:'冠军挑战', kind:'final', color:'#ffbc43'}
] as const
export const paintNames=['柠檬葡萄','薄荷苏打','草莓芒果','海盐蜜桃','星河糖果','冠军金翼'] as const
export const unlockAt=[0,3,7,12,21,30]
export const maxStars=(islands.length+1)*3
export const voices={piano:'钢琴',bell:'八音盒',wood:'木琴'} as const
export const challenges = {
  same:   {prompt:'两个音一样吗？', options:['一样','不一样']},
  height: {prompt:'第二个音更高还是更低？', options:['更高','更低']},
  melody: {prompt:'两段旋律一样吗？', options:['一样','不一样']},
  rhythm: {prompt:'两段节奏一样吗？', options:['一样','不一样']},
  length: {prompt:'第二个音更长还是更短？', options:['更长','更短']},
  timbre: {prompt:'两种音色一样吗？', options:['一样','不一样']},
  chord:  {prompt:'两个和弦一样吗？', options:['一样','不一样']},
  tempo:  {prompt:'第二段更快还是更慢？', options:['更快','更慢']},
  quality:{prompt:'第二个和弦是大还是小？', options:['大三和弦','小三和弦']},
  memory: {prompt:'记住演奏顺序！', options:['左边','右边']},
  echo:   {prompt:'听一听，唱出来！', options:['','']}
} as const

export type Kind = keyof typeof challenges
export type Trial = {kind:Kind, a:number[], b:number[], answer:0|1,
  // For memory, a contains the actual pitches. pattern is the ordered answer.
  pattern?:(0|1)[], voices?:[Sound,Sound], durations?:[number,number], bpm?:[number,number]}
export type Attempt = {q:Trial, correct:boolean, heard?:number}
export type Sound = 'piano' | 'bell' | 'wood'
export type Preferences = {
  sound:Sound, effects:boolean, auto:boolean, slow:boolean, exact:boolean, lacquer:number,
  difficulty:0|1|2, low:boolean
}
export const initialPrefs:Preferences = {sound:'piano',effects:true,auto:true,slow:false,exact:false,lacquer:0,difficulty:1,low:false}
export type Session = {date:number, level:number, attempts:Attempt[], review:boolean, unlocked?:number}
export const ROUND_SIZE = 8
export const MAX_RECORDS = 30
export const stageName = (level:number) => level === -1 ? '弹唱挑战' : islands[level].name
export const noteName = (midi:number) => ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][midi%12] + (Math.floor(midi/12)-1)
const notes = [60,62,64,65,67,69,71,72,74,76]
const pick = <T,>(a:T[])=>a[Math.floor(Math.random()*a.length)]
function shuffled<T>(values:T[]) {
  const out = values.slice()
  for (let i=out.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1))
    ;[out[i],out[j]] = [out[j],out[i]]
  }
  return out
}
// Pitch alternatives are generated from the available range, never clamped at its edges.
function alternate(start:number, difficulty:number, direction?:0|1) {
  const delta = [[5,12],[2,7],[1,3]][difficulty]
  return notes.filter(n => (direction===undefined || (direction===0 ? n>start : n<start))
    && Math.abs(n-start)>=delta[0] && Math.abs(n-start)<=delta[1])
}
export function memoryMatch(q:Trial, input:number[]) {
  if(!q.pattern || input.length>q.pattern.length || input.some((v,i)=>v!==q.pattern![i]))return 'miss'
  return input.length===q.pattern.length?'hit':'more'
}
function generate(kind:Kind, answer:0|1, prefs:Preferences, previous:number):Trial {
  const d = prefs.difficulty
  if (kind === 'echo') {
    const scale = notes.slice(0,[5,8,10][d]).map(n => n - (prefs.low ? 12 : 0))
    return {kind, a:[pick(scale.filter(n=>n!==previous))], b:[], answer:0}
  }
  if(kind==='memory'){
    const pattern=Array.from({length:3+d},():0|1=>pick([0,1]))
    // Both pilots always take part. A repeated note is a valid move.
    if(pattern.every(x=>x===pattern[0]))pattern[pattern.length-1]=pattern[0]===0?1:0
    return {kind,a:pattern.map(side=>side?67:60),b:[],pattern,answer}
  }
  if(kind==='chord'||kind==='quality'){
    const root=pick(notes.slice(0,7).filter(n=>n!==previous))
    const triad=(minor:boolean)=>[root,root+(minor?3:4),root+7]
    if(kind==='quality')return {kind,a:triad(false),b:triad(!!answer),answer}
    const a=d===0?[root,root+7]:triad(Math.random()<.5)
    if(d===2)a.push(root+12)
    const b=a.slice()
    if(answer){
      if(d===0)b[1]-=4
      else if(d===1)b[1]=root+(a[1]===root+4?2:5)
      else b[pick([1,2,3])]+=pick([-1,1])
    }
    return {kind,a,b,answer}
  }
  if(kind==='length'||kind==='tempo'||kind==='timbre'){
    const note=pick(notes.filter(n=>n!==previous))
    const pair:Trial={kind,a:[note],b:[note],answer}
    if(kind==='timbre'){
      const instruments=shuffled<Sound>(['piano','bell','wood'])
      pair.voices=[instruments[0],instruments[answer]]
    }else if(kind==='length'){
      const short=pick([.34,.42,.5]), long=short+[.84,.49,.26][d]
      pair.durations=answer?[long,short]:[short,long]
    }else{
      const slow=pick([90,100,110]),fast=slow+[66,38,19][d]
      pair.bpm=answer?[fast,slow]:[slow,fast]
    }
    return pair
  }
  if (kind === 'rhythm') {
    // Duration in half beats between identical, percussive notes.
    const a = Array.from({length:3+d},()=>pick([1,2,2,3]))
    if(a.every(x=>x===a[0])) a[0] = a[0]===1 ? 3 : 1
    const b = a.slice()
    if (answer) {
      const i=pick(a.map((_,k)=>k))
      const j=pick(a.map((_,k)=>k).filter(k=>a[k]!==a[i]))
      ;[b[i],b[j]] = [b[j],b[i]]
    }
    return {kind,a,b,answer}
  }
  if (kind === 'melody') {
    const a = [pick(notes.filter(n=>n!==previous))]
    while(a.length<3+d) a.push(pick(notes.filter(n=>n!==a.at(-1) && Math.abs(n-a.at(-1)!)<=7)))
    const b = a.slice()
    if(answer) {
      const index = pick(a.map((_,i)=>i))
      b[index] = pick(alternate(a[index],d))
    }
    return {kind,a,b,answer}
  }
  const dir = kind === 'height' ? answer : undefined
  const first = pick(notes.filter(n => n!==previous && alternate(n,d,dir).length>0))
  const second = kind==='same' && !answer ? first : pick(alternate(first,d,dir))
  return {kind, a:[first],b:[second],answer}
}
export function makeRound(level:number, prefs:Preferences):Trial[] {
  const types:Kind[] = ['same','height','rhythm','melody']
  const mode=level===-1?'echo':islands[level].kind
  const kinds:Kind[] = mode==='mix' ? shuffled([...types,...types])
    : mode==='final' ? [...shuffled<Kind>([...shuffled(types).slice(0,2),'chord','quality','tempo','length','timbre']),'memory']
    : Array(ROUND_SIZE).fill(mode)
  const results = shuffled([0,0,0,0,1,1,1,1] as (0|1)[])
  const out:Trial[] = []
  for (let i=0;i<ROUND_SIZE;i++) out.push(generate(kinds[i],results[i],prefs,out.at(-1)?.a[0] ?? 0))
  return out
}
export function explain(q:Trial,en=false) {
  if(q.pattern)return q.pattern.map(side=>side?'→':'←').join('  ')
  if(q.bpm)return q.answer?(en?'The beat slowed down':'节拍变慢了'):(en?'The beat sped up':'节拍变快了')
  if(q.durations)return q.answer?(en?'The second note ended sooner':'第二个音更短'):(en?'The second note lasted longer':'第二个音更长')
  if(q.voices){
    const names=en?{piano:'Piano',bell:'Music box',wood:'Marimba'}:voices
    return q.voices.map(v=>names[v]).join(' → ')
  }
  if(q.kind==='quality')return q.answer?(en?'The third fell a semitone':'三音降低了半音'):(en?'Both chords are major':'两个都是大三和弦')
  if(q.kind==='chord'||q.kind==='melody'){
    const i=q.a.findIndex((n,i)=>n!==q.b[i])
    if(i===-1)return en?'Every note matched':'每个音都一样'
    return en?'Note '+(i+1)+' · '+noteName(q.a[i])+' → '+noteName(q.b[i]):'第 '+(i+1)+' 个音从 '+noteName(q.a[i])+' 变成了 '+noteName(q.b[i])
  }
  if (q.kind==='echo') return noteName(q.a[0])
  if (q.kind==='rhythm') return en?(q.answer?'The rhythm changed':'The rhythms matched'):(q.answer?'节拍间隔变了':'节拍间隔完全相同')
  const direction=q.a[0]===q.b[0] ? (en?'Same pitch':'音高相同') : q.a[0]<q.b[0] ? (en?'Higher':'第二个更高') : (en?'Lower':'第二个更低')
  return noteName(q.a[0])+' → '+noteName(q.b[0])+' · '+direction
}

export type Cue = {midi:number, at:number, duration:number, side:0|1, index:number, voice?:Sound, gain?:number}
export function score(q:Trial, slow:boolean):Cue[] {
  const speed = slow ? 1.38 : 1
  const cues:Cue[] = []
  let at = .06
  if(q.pattern) return q.pattern.map((side,index)=>({
    side,index,midi:q.a[index],at:at+index*.55*speed,duration:.41*speed
  }))
  for (const side of [0,1] as const) {
    const values = side===0 ? q.a : q.b
    if(q.kind==='chord'||q.kind==='quality'){
      for(const midi of values)cues.push({side,index:0,midi,at,duration:1.05*speed,gain:1/Math.sqrt(values.length)})
      at+=1.39*speed
    }else if(q.bpm){
      for(let i=0;i<4;i++){
        cues.push({side,index:i,midi:72,at,duration:.15,voice:'wood'})
        if(i<3)at+=60/q.bpm[side]*speed
      }
      at+=1.04*speed
    }else if (q.kind==='rhythm') {
      for (const [i,span] of [...values,0].entries()) {
        cues.push({side,index:i,midi:72,at,duration:.15})
        at += span*.19*speed
      }
      at+=.86*speed
    } else {
      for (const [i,midi] of values.entries()) {
        const duration = q.durations?.[side] ?? (q.kind==='melody' ? .39 : q.kind==='echo' ? 1.18 : .71)
        cues.push({side,index:i,midi,at,duration:duration*speed,voice:q.voices?.[side]})
        at+=(duration+.055)*speed
      }
      at+=(q.kind==='melody' ? .43 : .18)*speed
    }
  }
  return cues
}
export function streak(attempts:Attempt[]) {
  let best=0, combo=0, correct=0
  for (const a of attempts) {
    combo = a.correct ? combo+1 : 0
    correct += Number(a.correct)
    best = Math.max(best,combo)
  }
  return {best,combo,correct}
}
export function stars({attempts}:Session) {
  const {correct} = streak(attempts)
  const ratio = correct/attempts.length
  return ratio === 1 ? 3 : ratio >= .75 ? 2 : ratio >= .5 ? 1 : 0
}
