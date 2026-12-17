import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
const {course,readProject}=new Function(['engine','course'].map(f=>readFileSync(new URL('../'+f+'.js',import.meta.url),'utf8')).join('\n')+';return {course:firstSong,readProject}')()
const {steps,chapters,builtin,transients,samplesOf,crop,pcm,compose,byId}=course
const demo=samplesOf(builtin)
const hit=transients(demo)[1]
const sample={name:'wood',data:pcm(crop(demo,hit.lo,hit.hi,48))}
test('Every chapter step has an action, a reason, and a unique resume key',()=>{
  assert.deepEqual(chapters.map(c=>c.items.length),[5,6,12,5,8,13,8,5])
  assert.equal(new Set(steps.map(s=>s.id)).size,62)
  for(const [index,s] of steps.entries()){
    assert.equal(s.index,index)
    assert.equal(s.chapter.items[s.number-1],s)
    assert.ok(s.action&&s.title&&s.why)
  }
})
test('Built-in source has three selectable transients, each cut ends at zero',()=>{
  assert.equal(transients(demo).length,3)
  for(const h of transients(demo)){
    assert.ok(h.start<h.lo&&h.lo<h.pos&&h.pos<h.hi&&h.hi<h.end)
    for(const ms of [8,48]){
      const data=crop(demo,h.lo,h.hi,ms)
      assert.equal(Math.abs(data.at(-1)),0)
      assert.ok(data.some(x=>Math.abs(x)>.15))
      assert.equal(transients(data).length,1)
    }
  }
})
test('Tight and sustained sounds still have a usable selection',()=>{
  for(const pcm of [new Float32Array(11025).fill(.5),Float32Array.from({length:5000},(_,i)=>i===4999?.8:0)]){
    const h=transients(pcm)[0]
    assert.ok(h.lo<h.hi&&h.hi<=pcm.length)
  }
})
test('A jump uses a playable example without storing completed answers',()=>{
  const choices={}
  for(const step of steps){
    const p=compose(choices,sample,step.index)
    assert.deepEqual(readProject(p),p)
  }
  assert.deepEqual(choices,{})
  assert.equal(compose({},sample,byId.back2.index).tracks[3].banks[2][4],null)
  assert.deepEqual(compose({back2:true},sample,byId.back2.index).tracks[3].banks[2][4].notes,[60])
})
test('Tempo, chord, melody, note length and all mixer choices reach the final song',()=>{
  const choices={tempo:88,answer:79,length:4,balance:60,keysLevel:51,pan:20,space:17,master:62,name:'雨后'}
  const p=compose(choices,sample)
  assert.deepEqual(readProject(p),p)
  assert.deepEqual(p.order,[0,1,1,2,2,1,2,3])
  assert.deepEqual(p.tracks[5].banks[2][0].notes,[60,64,67])
  assert.deepEqual(p.tracks[6].banks[2][14].notes,[79])
  assert.equal(p.tracks[4].banks[1][0].gate,4)
  assert.equal(p.tracks[4].level,60)
  assert.equal(p.tracks[5].level,51)
  assert.equal(p.tracks[2].pan,20)
  assert.equal(p.rack.space,17)
  assert.equal(p.master,62)
  assert.equal(p.bpm,88)
  assert.equal(p.name,'雨后')
})
