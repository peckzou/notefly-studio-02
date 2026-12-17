export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
export const SYLLABLES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']
export const CLEFS = { treble: '高音谱号', bass: '低音谱号', mixed: '混合谱号' }
export const RANGES = ['入门', '进阶', '挑战']
export type Clef = 'treble' | 'bass'
export type Pitch = {
  id: string, clef: Clef, step: number, index: number, name: string, midi: number
}
export interface Settings {
  clef: keyof typeof CLEFS
  range: number
  custom?: string[]
  mode: 'race' | 'free'
  goal: number
  pace: number
  labels: 'both' | 'letter' | 'piano'
  smart: boolean
  sound: boolean
}
export const defaults: Settings = {
  clef: 'treble', range: 0, mode: 'race', goal: 10, pace: 5, labels: 'both', smart: true, sound: true,
}

// A staff step is a diatonic second. The bottom line is E4 or G2.
export function pitch(clef: Clef, step: number): Pitch {
  const position = (clef === 'treble' ? 30 : 18) + step
  const index = position % 7
  const octave = Math.floor(position / 7)
  const name = LETTERS[index] + octave
  return { id: clef + '-' + name, name, step, index, clef, midi: (octave+1)*12 + [0,2,4,5,7,9,11][index] }
}
export function notesFor({clef, range}: Pick<Settings, 'clef' | 'range'>): Pitch[] {
  const clefs: Clef[] = clef === 'mixed' ? ['treble', 'bass'] : [clef]
  return clefs.flatMap(c => {
    const start = range === 0 ? (c === 'treble' ? -2 : 0) : range === 1 ? -2 : -4
    return Array.from({length: [7,13,17][range]}, (_, i) => pitch(c, start + i))
  })
}
export const allNotes = notesFor({clef: 'mixed', range: 2})
export function positionLabel({step}: Pitch,en=false) {
  if(en){
    if(step>=0&&step<=8)return (step%2?'Space ':'Line ')+(Math.floor(step/2)+1)
    const gap=step>8?step-8:-step
    return (gap%2?'Space ':'Line ')+Math.ceil(gap/2)+(step>8?' above':' below')
  }
  if (step >= 0 && step <= 8) return '从下往上第' + '一二三四五'[Math.floor(step/2)] + (step%2 ? '间' : '线')
  const gap = Math.abs(step > 8 ? step-8 : step)
  return (step > 8 ? '上加' : '下加') + (gap <= 2 ? '一' : '二') + (gap%2 ? '间' : '线')
}

export interface Stat { count: number, hits: number, debt: number }
export type Book = Record<string, Stat>
export type Run = {
  date: number, title: string, hits: number, attempts: number, assists: number, best: number,
  elapsed: number, completed: boolean, missed: string[]
}
export type Feedback = { key: number, good: boolean, remaining: number }
export interface Round {
  settings: Settings
  book: Book
  pool: Pitch[]
  review: boolean
  recent: string[]
  note: Pitch
  hint: boolean
  stars: number
  feedback?: Feedback
  combo: number
  active: boolean
  result?: Run
  run: Run
  clock: number
  limit: number
}
export function pickNote(pool: Pitch[], recent: string[], book: Book, smart: boolean, random = Math.random) {
  if (pool.length === 1) return pool[0]
  const skip = recent.slice(-Math.min(pool.length - 1, 2))
  const candidates = pool.filter(n => !skip.includes(n.id))
  const choices = candidates.length ? candidates : pool
  const weights = choices.map(n => {
    if (!smart) return 1
    const stat = book[n.id]
    const last = recent.lastIndexOf(n.id)
    const due = last < 0 || recent.length - last >= 3
    if (stat?.debt && due) return 10
    if (last >= 0 && recent.length - last < pool.length) return .18
    return stat ? 1 + (stat.count - stat.hits) / stat.count : 2
  })
  let ticket = random() * weights.reduce((a,b) => a + b, 0)
  return choices.find((_, i) => (ticket -= weights[i]) < 0) ?? choices[choices.length - 1]
}

export function startRound(settings: Settings, book: Book, review?: Pitch[]): Round {
  const range = notesFor(settings)
  const selected = range.filter(n => settings.custom?.includes(n.id))
  const pool = review?.length ? review : selected.length ? selected : range
  const goal = review?.length ? Math.max(4, pool.length * 2) : settings.goal
  const note = pickNote(pool, [], book, settings.smart)
  return {
    settings: {...settings, goal}, book, pool, note, review: !!review?.length,
    recent: [note.id], hint: false, stars: 0, combo: 0, active: false, clock: 0,
    limit: settings.mode === 'race' && !review?.length ? settings.pace * goal * 1000 : Infinity,
    run: { date: 0, title: review?.length ? '错音复练' : CLEFS[settings.clef] + (settings.mode === 'race' ? '竞速' : '练习'),
      hits: 0, attempts: 0, assists: 0, best: 0, elapsed: 0, completed: false, missed: [] },
  }
}
function finish(r: Round, completed: boolean): Round {
  return {...r, active: false, feedback: undefined, result: {...r.run, date: Date.now(), completed}}
}
function tick(r: Round, now: number): Round {
  if (!r.active) return r
  const delta = Math.max(0, now - r.clock)
  const done = r.stars >= r.settings.goal
  const elapsed = Math.min(r.limit, r.run.elapsed + (done ? 0 : delta))
  const next = {...r, clock: now, run: {...r.run, elapsed}}
  if (elapsed >= r.limit) return finish(next, false)
  if (!r.feedback) return next
  const remaining = r.feedback.remaining - delta
  if (remaining > 0) return {...next, feedback: {...r.feedback, remaining}}
  if (done) return finish(next, true)
  // In review, give every note an opportunity before drilling the remaining ones.
  const unseen = r.review ? r.pool.filter(n => !r.recent.includes(n.id)) : []
  const pending = r.review ? r.pool.filter(n => r.book[n.id]?.debt) : []
  const pool = unseen.length ? unseen : pending.length ? pending : r.pool
  const note = pickNote(pool, r.recent, r.book, r.settings.smart)
  return {...next, hint: false, feedback: undefined, note, recent: [...r.recent.slice(r.review ? -70 : -35), note.id]}
}
export type Action =
  | {type:'answer', key: number, now: number}
  | {type:'tick' | 'pause' | 'resume' | 'hint', now: number}
  | {type:'restart', round: Round}

export function advance(r: Round, action: Action): Round {
  if (action.type === 'restart') return action.round
  if (r.result) return r
  if (action.type === 'resume') return {...r, clock: action.now, active: r.run.attempts > 0}
  if (action.type === 'pause') return {...r, active: false, clock: action.now}
  if (action.type === 'tick') return tick(r, action.now)
  if (r.feedback) return r
  if (action.type === 'hint') return {...r, hint: true}
  if (action.type !== 'answer') return r
  const current = tick(r, action.now)
  if (current.result) return current
  const {run, note} = current
  const good = action.key === note.index
  const independent = good && !r.hint
  const combo = independent ? r.combo+1 : 0
  const prev = r.book[note.id] ?? {count:0, hits:0, debt:0}
  const stat = {count: prev.count+1, hits: prev.hits + Number(independent),
    debt: independent ? Math.max(0, prev.debt-1) : 2}
  const missed = !independent && !run.missed.includes(note.id) ? [...run.missed, note.id] : run.missed
  return {
    ...current, active: true, clock: action.now, combo, stars: r.stars + Number(good),
    feedback: {key:action.key, good, remaining: good ? (r.stars+1 === r.settings.goal ? 780 : 440) : 1500},
    book: {...r.book, [note.id]: stat},
    run: {...run, attempts: run.attempts+1, hits: run.hits + Number(independent), assists: run.assists + Number(r.hint),
      best: Math.max(run.best, combo), missed}
  }
}
export const accuracy = (run: Run) => Math.round(100 * run.hits / Math.max(run.attempts, 1)) + '%'
