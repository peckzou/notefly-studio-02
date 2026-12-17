import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeRound,initialPrefs,score,streak,stars} from '../src/ear.ts'
import {frequencyOf,detect,distance,Hold} from '../src/pitch.ts'
import {readKeys,lessons,splitScore,KeyJudge,spell} from '../src/score.ts'

test('each ear challenge has a valid answer and a playable score',()=>{
  for(const difficulty of [0,1,2])for(let level=-1;level<=4;level++)for(let trial=0;trial<50;trial++){
    const qs=makeRound(level,{...initialPrefs,difficulty})
    assert.equal(qs.length,8)
    for(const q of qs){
      assert.ok(q.a.length)
      const cues=score(q,false)
      assert.ok(cues.every(c=>Number.isFinite(c.midi)&&Number.isFinite(c.at)&&c.duration>0))
      for(let i=1;i<cues.length;i++) assert.ok(cues[i-1].at+cues[i-1].duration<=cues[i].at)
      if(q.kind==='echo')assert.equal(cues.length,1)
      else if(q.kind==='height'){
        assert.notEqual(q.a[0],q.b[0])
        assert.equal(q.b[0]>q.a[0],!q.answer)
      } else {
        assert.equal(q.a.join()===q.b.join(),!q.answer)
        if(q.kind==='rhythm')assert.equal(q.a.reduce((a,b)=>a+b),q.b.reduce((a,b)=>a+b))
      }
    }
  }
})
test('streak resets, stars are based on correct answers',()=>{
  const attempts=[true,true,true,false,true,true,true,false].map(correct=>({correct}))
  assert.equal(stars({attempts}),2)
  assert.deepEqual(streak(attempts),{best:3,combo:0,correct:6})
})
test('pitch detection resolves chromatic notes with harmonics at common rates',()=>{
  for(const rate of [44100,48000,96000]){
    const buf=new Float32Array(rate>56000?4096:2048)
    assert.equal(detect(buf,rate),null)
    for(let midi=40;midi<81;midi+=3){
      const f=frequencyOf(midi)
      for(let i=0;i<buf.length;i++){
        const t=2*Math.PI*f*i/rate
        buf[i]=.21*Math.sin(t)+.13*Math.cos(2*t)+.045*Math.sin(3*t)
      }
      const result=detect(buf,rate)
      assert.equal(result.midi,midi)
      assert.ok(Math.abs(result.cents)<5)
    }
  }
})
test('voice grading tolerates octave only in free mode and ignores short unstable notes',()=>{
  const hold=new Hold()
  const a={midi:57,cents:10}
  assert.equal(distance(a,69,true),-1190)
  assert.equal(distance(a,69,false),10)
  for(let i=0;i<5;i++)assert.equal(hold.update(a,i*40,69,false).verdict,undefined)
  hold.update(null,400,69,false)
  assert.equal(hold.update(a,480,69,false).verdict,undefined)
  let state
  for(let t=520;t<=800;t+=40)state=hold.update(a,t,69,false)
  assert.equal(state.verdict,true)
  hold.reset()
  for(let t=900;t<=1800;t+=40)state=hold.update(a,t,69,true)
  assert.equal(state.verdict,false)
})
test('score editing preserves order, chords, accidentals, octaves and page boundaries',()=>{
  const keys=readKeys('C4+E4+G4 D4 | F#4   Bb3 A0 C8')
  assert.deepEqual(keys,[[60,64,67],[62],[66],[58],[21],[108]])
  assert.equal(spell(keys[0]),'C4+E4+G4')
  assert.throws(()=>readKeys('C9'))
  assert.throws(()=>readKeys('E2+Q3'))
  assert.equal(splitScore(lessons).length,10)
  const song={pages:[{text:'C4 D4 E4'},{text:'A3 C4+G4 F4'}],length:2}
  assert.deepEqual(splitScore(song).map(s=>s.page),[0,0,1,1])
})
test('MIDI requires simultaneous notes, exact octaves, no unreleased repeats',()=>{
  const judge=new KeyJudge()
  const event=(k,d=true)=>judge.input(k,d,[60,64,67])
  assert.equal(event(72),'wrong')
  event(72,false)
  assert.equal(event(60),'part')
  event(60,false)
  assert.equal(event(64),'part')
  assert.equal(event(67),'part')
  assert.equal(event(60),'match')
  assert.equal(event(60),'hold')
  event(64,false)
  assert.equal(event(64),'release-first')
  for(let k of [60,64,67])event(k,false)
  event(67);event(64)
  assert.equal(event(60),'match')
})
test('user-authored musical lines can divide an entire book into phrases of unequal length',()=>{
  const parts=splitScore({length:0,pages:[{text:'-'},{text:'C4 D4\n\nG4 E4+G4 F4 G4'},{text:'C4+E4+G4'}]})
  assert.deepEqual(parts.map(p=>[p.page,p.notes.length]),[[1,2],[1,4],[2,1]])
})
