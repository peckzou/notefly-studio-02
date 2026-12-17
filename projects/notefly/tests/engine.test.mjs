import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pitch, notesFor, allNotes, advance, defaults, startRound, pickNote, positionLabel} from '../src/game.ts'

test('staff positions, middle C, octaves, and ledger lines', () => {
  for (const [clef,step,name,midi] of [
    ['treble',-4,'A3',57], ['treble',-2,'C4',60], ['treble',0,'E4',64],
    ['treble',2,'G4',67], ['treble',4,'B4',71], ['treble',8,'F5',77], ['treble',12,'C6',84],
    ['bass',-4,'C2',36], ['bass',0,'G2',43], ['bass',6,'F3',53], ['bass',10,'C4',60], ['bass',12,'E4',64]
  ]) {
    assert.equal(pitch(clef,step).name,name)
    assert.equal(pitch(clef,step).midi,midi)
  }
  assert.equal(new Set(allNotes.map(n=>n.id)).size,34)
  assert.equal(positionLabel(pitch('treble',2)),'从下往上第二线')
  assert.equal(positionLabel(pitch('bass',10)),'上加一线')
  assert.equal(positionLabel(pitch('treble',-3)),'下加二间')
  for (const clef of ['treble','bass']) {
    assert.equal(new Set(notesFor({clef, range:0}).map(n=>n.index)).size,7)
    for (let i=-3;i<=12;i++) assert.ok([1,2].includes(pitch(clef,i).midi-pitch(clef,i-1).midi))
  }
})
test('smart selection spaces repeats and favours pending mistakes',()=>{
  const pool = notesFor(defaults)
  const book = {[pool[0].id]:{count:1,hits:0,debt:2}}
  const recent = [pool[0].id,pool[1].id]
  assert.equal(pickNote(pool,recent,book,true,()=>0),pool[2])
  assert.equal(pickNote(pool,[],book,true,()=>.4),pool[0])
  assert.equal(pickNote(pool,[],book,false,()=>.4),pool[2])
  assert.equal(pickNote([pool[1]],recent,book,false),pool[1])
  assert.equal(pickNote(pool.slice(0,2),recent,book,false),pool[0])
})
const correct = (r,now) => advance(r,{type:'answer',key:r.note.index,now})
const tick = (r,now) => advance(r,{type:'tick',now})
test('no time spent before the first answer, no double credit, and paused time is excluded',()=>{
  let r = startRound(defaults,{})
  assert.equal(tick(r,500000).run.elapsed,0)
  r = correct(r,500000)
  assert.equal(correct(r,500100),r)
  assert.equal(r.combo,1)
  r = tick(r,500220)
  r = advance(r,{type:'pause',now:500220})
  r = tick(r,600000)
  assert.equal(r.run.elapsed,220)
  assert.equal(r.feedback.remaining,220)
  r = advance(r,{type:'resume',now:600000})
  r = tick(r,600221)
  assert.equal(r.run.elapsed,441)
  assert.ok(!r.feedback)
  r = advance(r,{type:'answer',key:(r.note.index+1)%7,now:600500})
  assert.equal(r.combo,0)
  assert.equal(r.stars,1)
  assert.equal(r.run.missed.length,1)
  assert.equal(r.book[r.note.id].debt,2)
})
test('a hint does not inflate independent accuracy. Two clean recalls retire a mistake',()=>{
  const n = pitch('treble',-2)
  let r = startRound(defaults,{},[n])
  assert.equal(r.limit,Infinity)
  r = advance(r,{type:'hint',now:5})
  r = correct(r,10)
  assert.equal(r.stars,1)
  assert.equal(r.run.hits,0)
  assert.equal(r.run.assists,1)
  assert.equal(r.combo,0)
  for(let i=1;i<=2;i++){
    r = correct(tick(r,500*i),500*i)
    assert.equal(r.book[n.id].debt,2-i)
  }
  assert.equal(r.run.hits,2)
  assert.equal(r.run.best,2)
})
test('the race ends at the deadline, except a valid winning move can finish animating',()=>{
  const race = {...defaults,goal:2,pace:3}
  let r = startRound(race,{})
  r = tick(correct(r,500),1000)
  const win = tick(correct(r,6499),7600)
  assert.equal(win.result.completed,true)
  assert.equal(win.result.elapsed,5999)
  const lose = correct(r,6500)
  assert.equal(lose.result.completed,false)
  assert.equal(lose.result.elapsed,6000)
  assert.equal(lose.stars,1)
  assert.equal(correct(lose,7500),lose)
  const free = tick(correct(startRound({...race,mode:'free'},{}),500),90000)
  assert.ok(!free.result)
})
test('a custom drill only asks selected pitches and never crosses clefs',()=>{
  const chosen = ['bass-C4','treble-A4']
  let r = startRound({...defaults,clef:'mixed',range:1,custom:chosen},{})
  const seen = new Set()
  for(let i=1;i<=8;i++){
    seen.add(r.note.id)
    r = tick(correct(r,i*1000),i*1000+500)
  }
  assert.deepEqual(seen,new Set(chosen))
})
test('each review note is played once before repeating any note',()=>{
  const pool = allNotes.slice(0,7)
  let r = startRound(defaults,{},pool)
  const seen = new Set()
  for(let i=1;i<=7;i++){
    seen.add(r.note.id)
    r = tick(correct(r,i*1000),i*1000+500)
  }
  assert.equal(seen.size,7)
})
