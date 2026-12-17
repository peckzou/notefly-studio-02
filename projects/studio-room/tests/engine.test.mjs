import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {project,readProject,tone,voices,positionTime,SR,audible,toSample,dataFor,wave,nameOf}=new Function(
  readFileSync(new URL('../engine.js',import.meta.url),'utf8')+
  ';return {project,readProject,tone,voices,positionTime,SR,audible,toSample,dataFor,wave,nameOf}')()
test('26 voices synthesize finite non-silent audio',()=>{
  assert.equal(Object.keys(voices).length,26)
  for(const voice of Object.keys(voices)){
    const data=tone(voice,60)
    assert.ok(data.every(Number.isFinite))
    assert.ok(data.some(x=>Math.abs(x)>.01),voice)
  }
})
test('A4 is 440 Hz, octave doubles it, long notes cover 16 steps at 40 BPM',()=>{
  for(const [note,freq] of [[57,220],[69,440],[81,880]]){
    const data=tone('bass',note,true)
    assert.ok(data.length>6*SR)
    let count=0
    for(let i=0;i<SR;i++)if(data[i]<=0&&data[i+1]>0)count++
    assert.ok(Math.abs(count-freq)<=1)
  }
  assert.equal(nameOf(60),'C4')
  assert.equal(nameOf(61),'C#4')
})
test('swing only delays odd sixteenths and preserves bar length',()=>{
  const p=project();p.bpm=120;p.swing=50
  assert.equal(positionTime(p,1),.1875)
  assert.equal(positionTime(p,2),.25)
  assert.equal(positionTime(p,16),2)
})
test('solo and mute are combined across all tracks',()=>{
  const p=project()
  for(let i=0;i<8;i++){
    p.tracks[i].solo=true
    for(let j=0;j<8;j++)assert.equal(audible(p,j),j===i)
    p.tracks[i].mute=true
    assert.equal(audible(p,i),false)
    p.tracks[i].mute=p.tracks[i].solo=false
  }
})
test('projects with sample, velocity and notes round trip',()=>{
  const p=project(),t=p.tracks[3]
  t.velocity=66;t.voice='sample'
  t.sample={name:'Hat',data:toSample({duration:4/SR,sampleRate:SR,numberOfChannels:1,getChannelData:()=>[0,.5,-1,.25]})}
  assert.deepEqual(readProject(JSON.parse(JSON.stringify(p))),p)
  assert.deepEqual([...dataFor(t,60)],[0,12500/32768,-25000/32768,6250/32768])
  assert.ok(project(false).tracks.every(t=>t.banks.flat().every(x=>!x)))
})
test('invalid files never become active projects',()=>{
  for(const corrupt of [p=>p.bpm=0,p=>p.tracks.pop(),p=>p.tracks[1].voice='__proto__',p=>p.tracks[0].voice='sample',
    p=>p.tracks[0].banks[0][0].notes=[109],p=>p.tracks[0].sample={name:'',data:'MA=='},
    p=>p.tracks[0].sample={name:'',data:' '.repeat(6)},p=>p.tracks[0].sample={name:'',data:btoa('x'.repeat(8*SR*2+2))}]){
    const p=project();corrupt(p);assert.throws(()=>readProject(p))
  }
})
test('PCM export interleaves 16-bit stereo and clamps peak values',async()=>{
  const a=Buffer.from(await wave({length:2,getChannelData:n=>n?[.5,-1]:[2,0]}).arrayBuffer())
  assert.equal(a.toString('ascii',0,4),'RIFF')
  assert.equal(a.readUInt32LE(24),44100)
  assert.equal(a.readUInt32LE(40),8)
  assert.deepEqual([44,46,48,50].map(i=>a.readInt16LE(i)),[32767,16383,0,-32767])
})
