import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {project,readProject,makeMidi,makeArchive}=new Function(
  ['engine','delivery'].map(x=>readFileSync(new URL('../'+x+'.js',import.meta.url),'utf8')).join('\n')+
  ';return {project,readProject,makeMidi,makeArchive}')()
test('legacy projects and bounds on song length',()=>{
  const p=project();delete p.order
  assert.deepEqual(readProject(p).order,[0,1,2,3])
  p.order=[3,1,1,3,2,0];assert.deepEqual(readProject(p).order,p.order)
  for(const order of [[],[4],[.5],Array(33).fill(0)])assert.throws(()=>readProject({...p,order}))
})
test('SMF song order, tempo, drum channel, event timing and end markers',async()=>{
  const s=project()
  s.order=[0,0,1,1,2,1,2,3]
  const data=Buffer.from(await makeMidi(s).arrayBuffer())
  assert.equal(data.toString('ascii',0,4),'MThd')
  assert.equal(data.readUInt16BE(8),1);assert.equal(data.readUInt16BE(10),9)
  const ppq=data.readUInt16BE(12);assert.equal(ppq,480)
  let pos=14,tempo=0;const markers=[]
  function readVariable(){
    let result=0,b
    do{b=data[pos++];result=(result<<7)|(b&127)}while(b&128)
    return result
  }
  for(let t=0;t<9;t++){
    assert.equal(data.toString('ascii',pos,pos+4),'MTrk')
    const end=pos+8+data.readUInt32BE(pos+4);pos+=8
    let tick=0,ons=0,offs=0,done=false
    while(pos<end){
      tick+=readVariable()
      const status=data[pos++]
      if(status===255){
        const meta=data[pos++],n=readVariable()
        if(meta===6)markers.push(data.toString('ascii',pos,pos+n))
        if(meta===81)tempo=data.readUIntBE(pos,3)
        if(meta===47){assert.equal(tick,s.order.length*4*ppq);done=true}
        pos+=n
      }else if((status&240)===192)pos++
      else{
        if((status&240)===144){ons++;if(t<=4)assert.equal(status&15,9)}
        else {assert.equal(status&240,128);offs++}
        assert.ok(data[pos]<128&&data[pos+1]<128);pos+=2
      }
    }
    assert.ok(done);assert.equal(pos,end);assert.equal(ons,offs)
    if(t)assert.ok(ons>0)
  }
  assert.equal(tempo,Math.round(60000000/108))
  assert.equal(markers.join(''),'AABBCBCD');assert.equal(pos,data.length)
})
test('ZIP checksum accepts the standard nine-byte test vector',async()=>{
  const zip=makeArchive();await zip.add('check.txt',new Blob(['123456789']))
  const packed=Buffer.from(await zip.finish().arrayBuffer())
  assert.equal(packed.readUInt32LE(14),0xcbf43926)
  assert.equal(packed.readUInt32LE(packed.length-22),0x06054b50)
})
