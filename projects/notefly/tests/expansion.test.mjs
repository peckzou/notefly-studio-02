import {test} from 'node:test'
import assert from 'node:assert/strict'
import {challenges,initialPrefs,makeRound,score,explain,memoryMatch,islands,paintNames,unlockAt,maxStars} from '../src/ear.ts'
import {lessons,lessonNames,splitScore} from '../src/score.ts'
import {english} from '../src/english.ts'

test('new answers agree with what the sound engine plays at every difficulty and speed',()=>{
  assert.equal(islands.length,12)
  for(const difficulty of [0,1,2])for(let level=5;level<=9;level++)for(let trial=0;trial<16;trial++){
    const qs=makeRound(level,{...initialPrefs,difficulty})
    assert.equal(qs.filter(q=>q.answer===0).length,4)
    for(const q of qs)for(const slow of [true,false]){
      assert.doesNotMatch(explain(q,true),/\p{Script=Han}/u)
      const cues=score(q,slow)
      const [a,b]=[0,1].map(x=>cues.filter(c=>c.side===x))
      assert.ok(a.every(c=>c.at+c.duration<=b[0].at))
      assert.equal(a.length,b.length)
      if(q.kind==='quality'||q.kind==='chord'){
        assert.equal(a.length,q.kind==='quality'?3:difficulty+2)
        for(const side of [a,b]){
          assert.ok(side.every(c=>c.at===side[0].at))
          assert.ok(Math.abs(side.reduce((sum,c)=>sum+c.gain**2,0)-1)<1e-8)
        }
        assert.equal(a.filter((c,i)=>c.midi!==b[i].midi).length,q.answer)
        if(q.kind==='quality'){
          assert.deepEqual(a.map(c=>c.midi-a[0].midi),[0,4,7])
          assert.deepEqual(b.map(c=>c.midi-a[0].midi),[0,q.answer?3:4,7])
        }
      }else{
        assert.ok(cues.every(c=>c.midi===a[0].midi))
        if(q.kind==='length')assert.equal(b[0].duration>a[0].duration,!q.answer)
        else if(q.kind==='timbre')assert.equal(a[0].voice===b[0].voice,!q.answer)
        else {
          assert.equal(q.kind,'tempo')
          assert.equal(a.length,4)
          assert.equal(b[1].at-b[0].at<a[1].at-a[0].at,!q.answer)
        }
      }
    }
  }
})
test('memory chain scores a hit only after all notes match and ends every cup',()=>{
  for(const difficulty of [0,1,2])for(let i=0;i<40;i++){
    const round=level=>makeRound(level,{...initialPrefs,difficulty})
    const cup=round(11)
    assert.equal(new Set(cup.map(q=>q.kind)).size,8)
    for(const q of [...round(10),cup.at(-1)]){
      assert.equal(q.kind,'memory')
      const pattern=score(q,false).map(c=>c.side)
      assert.equal(pattern.length,difficulty+3)
      assert.equal(new Set(pattern).size,2)
      assert.deepEqual(pattern.map(side=>side?67:60),q.a)
      for(let j=0;j<pattern.length;j++){
        const partial=pattern.slice(0,j)
        assert.equal(memoryMatch(q,partial),'more')
        assert.equal(memoryMatch(q,[...partial,1-pattern[j]]),'miss')
      }
      assert.equal(memoryMatch(q,pattern),'hit')
      assert.equal(memoryMatch(q,[...pattern,0]),'miss')
    }
  }
})
test('ten builtin score lessons include chromatic keys, inversions and the two-hand finale',()=>{
  const levels=splitScore(lessons)
  assert.equal(levels.length,10)
  assert.equal(levels.length,lessonNames.length)
  assert.deepEqual(levels[6].notes.flat(),[60,61,62,63,64,65,66,67])
  assert.deepEqual(levels[7].notes.slice(0,3),[[60,64,67],[64,67,72],[67,72,76]])
  assert.equal(levels.at(-1).notes.at(-1).length,4)
})
test('English copy covers the map, prompts, options and rewards, preserving numbered slots',()=>{
  assert.equal(maxStars,39)
  assert.equal(paintNames.length,unlockAt.length)
  assert.deepEqual(unlockAt,[0,3,7,12,21,30])
  const keys=[...islands.flatMap(i=>[i.name,i.lesson]),...lessonNames,...paintNames,
    ...Object.values(challenges).flatMap(c=>[c.prompt,...c.options]).filter(Boolean)]
  for(const key of keys)assert.ok(english[key],key)
  const slots=s=>(s.match(/\{\d+\}/g)||[]).sort()
  for(const [key,value] of Object.entries(english)){
    assert.doesNotMatch(value,/\p{Script=Han}/u)
    assert.deepEqual(slots(value),slots(key),key)
  }
})
