export type Chord = number[]
export interface SheetPage { text:string, source?:string }
export interface Song { title:string, pages:SheetPage[], length:number }
export const pianoLabel = (key:number) => ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][key%12]+(Math.floor(key/12)-1)
export const spell = (chord:Chord) => chord.map(pianoLabel).join('+')
export const format = (notes:Chord[]) => notes.map(spell).join(' ')
export const equalKeys = (a:Chord,b:Chord) => a.length===b.length && a.every(k=>b.includes(k))
export class NoteError extends Error {
  english:string
  constructor(zh:string,english:string){super(zh);this.english=english}
}
export function readKeys(text:string) {
  const tokens = text.trim().replace(/[♯＃]/g,'#').replace(/♭/g,'b').replace(/\s*[+＋]\s*/g,'+').split(/[\s,，;；|、]+/).filter(Boolean)
  const groups:Chord[]=[]
  for (const token of tokens) {
    const chord:Chord=[]
    for(const key of token.split('+')){
      const part = /^([a-gA-G])([#b]?)([0-8])$/.exec(key)
      if(!part) throw new NoteError('无法读出「'+token+'」，请用 C4 或 C4+E4+G4 这样的格式。','Cannot read “'+token+'”. Use C4 or C4+E4+G4.')
      const n = (Number(part[3])+1)*12 + [0,2,4,5,7,9,11]['CDEFGAB'.indexOf(part[1].toUpperCase())] + (part[2]==='#'?1:part[2]==='b'?-1:0)
      if(n<21||n>108)throw new NoteError(key+' 超出 88 键钢琴的范围 A0 到 C8。',key+' is outside the 88-key range A0–C8.')
      if(!chord.includes(n))chord.push(n)
    }
    groups.push(chord.sort((a,b)=>a-b))
  }
  return groups
}

export function splitScore(song:Song) {
  const chunks:{page:number,notes:Chord[]}[]=[]
  for (const [page,p] of song.pages.entries()){
    if(p.text.trim()==='-')continue
    if(song.length===0) {
      for(const line of p.text.split(/\r?\n/)){
        const notes=readKeys(line)
        if(notes.length)chunks.push({page,notes})
      }
    } else {
      const groups=readKeys(p.text)
      for(let i=0;i<groups.length;i+=song.length)chunks.push({page,notes:groups.slice(i,i+song.length)})
    }
  }
  return chunks
}

export const lessons:Song = {title:'和弦与乐句',length:8,pages:[
  {text:'C4+E4 D4+F4 E4+G4 C4+E4'},
  {text:'C4+E4+G4 C4+F4+A4 D4+G4+B4 C4+E4+G4'},
  {text:'C4 C4 G4 G4 A4 A4 G4'},
  {text:'C4+E4 G4 A4 G4 F4+A4 E4 D4 C4+E4+G4'},
  {text:'C3+G3+C4 E4 G4 C5 F3+A4 G4 D3+F4 C3+E4+G4+C5'},
  {text:'C3 G3 E3 G3 F3 A3 G3 C3'},
  {text:'C4 C#4 D4 D#4 E4 F4 F#4 G4'},
  {text:'C4+E4+G4 E4+G4+C5 G4+C5+E5 E4+G4+C5 C4+E4+G4'},
  {text:'A3+A4 E4 C5 E4 D3+D4 F4 E3+B3 G#4'},
  {text:'C3+G3+E4 G4 A3+C4+E4 A4 F3+C4+A4 G4 G3+B3+D4 C3+G3+C4+E4'}
]}
export const lessonNames=['双音起飞','三音和弦','小星星乐句','和弦接力','双手合奏','低音跳跃','黑白阶梯','和弦转位','月光分解','天空合奏'] as const

// Physical note-off is required before a repeated chord can fire again.
export class KeyJudge {
  held = new Set<number>()
  waiting = false
  clear(){this.held.clear();this.waiting=false}
  input(key:number,down:boolean,target:Chord){
    if(!down){
      this.held.delete(key)
      if(!this.held.size)this.waiting=false
      return 'release'
    }
    if(this.held.has(key))return 'hold'
    this.held.add(key)
    if(this.waiting)return 'release-first'
    if([...this.held].some(n=>!target.includes(n)))return 'wrong'
    if(equalKeys([...this.held],target)){
      this.waiting=true
      return 'match'
    }
    return 'part'
  }
}
