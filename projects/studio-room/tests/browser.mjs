import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {launch} from './launch.mjs'
const {page,browser,errors}=await launch()
const click=sel=>page.locator(sel).click()
const confirm=()=>click('dialog footer button:last-child')
const check=async fn=>assert.ok(await page.evaluate(fn),String(fn))
const field=async(id,value)=>{
  await page.fill('#'+id,String(value))
  await page.press('#'+id,'Enter')
}
const download=async(fn,file)=>{
  const waiter=page.waitForEvent('download',{timeout:15000})
  await fn()
  const d=await waiter
  await d.saveAs('/tmp/studio-'+file)
  return readFileSync('/tmp/studio-'+file)
}
const load=async(id,path)=>{
  const wait=page.waitForEvent('filechooser')
  await click('#'+id)
  await (await wait).setFiles(path)
}
const render=async(all,file,tail=false)=>{
  await click('#export')
  if(tail)await page.check('#tail')
  const wav=await download(all?confirm:()=>click('dialog footer button:first-child'),file)
  assert.equal(wav.toString('ascii',0,4),'RIFF')
  assert.equal(wav.readUInt16LE(22),2)
  assert.equal(wav.readUInt32LE(24),44100)
  assert.equal(wav.readUInt16LE(34),16)
  assert.equal(wav.readUInt32LE(40),wav.length-44)
  const pcm=new Int16Array(wav.buffer,wav.byteOffset+44,(wav.length-44)/2)
  let stereo=false,peak=0,total=0
  for(let j=0;j<pcm.length;j+=2){
    if(pcm[j]!==pcm[j+1])stereo=true
    peak=Math.max(peak,Math.abs(pcm[j]),Math.abs(pcm[j+1]))
    total+=pcm[j]**2+pcm[j+1]**2
  }
  return {peak,stereo,rms:Math.sqrt(total/pcm.length),frames:pcm.length/2}
}
try{
  await page.click("#enter")
  await page.evaluate(()=>{
    window.triggered=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){if(this.context instanceof AudioContext)window.triggered.push(this.buffer);return start.apply(this,args)}
    window.ticks=0
    const osc=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(...args){window.ticks++;return osc.apply(this,args)}
  })
  const mix=await render(true,'demo.wav')
  assert.equal(mix.frames,Math.round(4*240/108*44100))
  assert.ok(mix.stereo&&mix.rms>500&&mix.peak<32767)
  console.log('Demo WAV',mix)
  await click('#mute')
  const silent=await render(false,'silent.wav')
  assert.equal(silent.frames,Math.round(240/108*44100))
  assert.equal(silent.peak,0)
  await click('#mute')
  const tail=await render(false,'sample.wav',true)
  assert.equal(tail.frames,Math.round((240/108+2.5)*44100))
  assert.ok(tail.rms>500)
  console.log('Mute, single bar, 2.5 second tail OK')
  await click('#help');await confirm()
  await click('#s5-0').then(()=>click('#undo'))
  await page.locator('#s5-0').click({modifiers:['Shift']})
  await page.selectOption('#pitch','62')
  await check(()=>validStep().notes.join(',')==='62,66,69,73')
  await click('#new');await confirm()
  await check(()=>p.tracks.every(t=>t.banks.flat().every(x=>!x)))
  await click('#undo');await check(()=>p.name==='Midnight Tide')
  await click('#redo');await check(()=>p.name==='新建工程')
  assert.equal(await page.locator('.cell').count(),128)
  assert.equal(await page.locator('#keys button').count(),25)
  assert.equal(await page.locator('.pad').count(),8)
  await page.evaluate(()=>{
    for(const active of [true,false]){
      for(let i=0;i<8;i++){
        for(let s=0;s<16;s++){
          const k=$('s'+i+'-'+s)
          k.click()
          if(!!p.tracks[i].banks[0][s]!==active||k.getAttribute('aria-pressed')!==String(active))throw Error(k.id)
        }
      }
    }
    for(let i=0;i<8;i++){
      $('track'+i).click()
      if(row!==i)throw Error('track')
      for(const fn of ['mute','solo']){
        $(fn+i).click()
        if(!getTrack()[fn]||audible(p,i)!==(fn==='solo')||audible(p,(i+1)%8)!==(fn==='mute'))throw Error(fn)
        $(fn+i).click()
      }
    }
    for(let j=0;j<4;j++){
      $('bank'+j).click()
      if(j!==bank)throw Error('bank')
    }
    $('bank0').click()
    for(let j=0;j<16;j++){
      $('tick'+j).click()
      if(cursor!==j||!$('tick'+j).classList.contains('now'))throw Error('seek')
    }
    $('start').click()
    window.triggered=[]
  })
  console.log('128 cells on/off, 8 tracks M/S, 16 seek and 4 banks OK')
  for(let i=0;i<8;i++)await click('#pad'+i)
  await check(()=>triggered.length===8&&triggered.every(b=>b.getChannelData(0).some(x=>Math.abs(x)>.01)))
  await click('#track5')
  for(let i=60;i<=84;i++){
    await click('#key'+i)
    assert.equal(await page.evaluate(()=>getTrack().note),i)
  }
  await check(()=>triggered.length===33&&new Set(triggered.slice(8)).size===25&&!document.querySelector('.active'))
  await click('#up');await check(()=>$('key96')&&octave===5)
  await click('#down')
  for(const ch of await page.evaluate(()=>keyCodes))await page.keyboard.press(ch)
  await check(()=>loop&&getTrack().note===76&&triggered.length===50)
  await page.keyboard.press('Shift+l')
  await check(()=>!loop)
  await click('#loop')
  console.log('25 piano keys, 8 pads and 17 QWERTY notes triggered audio OK')
  for(const voice of await page.evaluate(()=>Object.keys(voices))){
    await page.selectOption('#voice',voice)
    assert.equal(await page.evaluate(()=>getTrack().voice),voice)
  }
  await click('#reset')
  await check(()=>getTrack().voice==='ep')
  await click('#preview')
  await page.selectOption('#pitch','65')
  await field('velocity',72);await field('gate',6)
  await click('#s5-1')
  await check(()=>validStep().notes[0]===65&&validStep().velocity===72&&validStep().gate===6)
  await page.selectOption('#pitch','67')
  await field('velocity',99);await field('gate',2)
  await check(()=>validStep().notes[0]===67&&validStep().velocity===99&&validStep().gate===2)
  await click('#copy');await click('dialog footer button:first-child')
  await click('#bank1');await check(()=>cells()[1].notes[0]===67)
  await click('#clearRow');await confirm();await check(()=>!cells().some(Boolean))
  await click('#bank0');await click('#wipe');await confirm();await check(()=>!cells().some(Boolean))
  await click('#undo');await check(()=>cells()[1].velocity===99)
  await field('bpm',166);await click('#faster');await check(()=>p.bpm===167)
  await click('#slower');await check(()=>p.bpm===166)
  await page.evaluate(()=>{
    for(const [id,n] of Object.entries({level:92,pan:22,cut:5100,send:36,swing:15,master:86})){
      const e=$(id);e.value=n;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))
      if((id in p?p:getTrack())[id]!==n)throw Error(id)
    }
  })
  console.log('26 voices, copy, edit, clear, undo, redo, tempo, mixer OK')
  await click('#click');await click('#play')
  await page.waitForFunction(()=>playing&&cursor>0&&ticks>0&&meterBuffer.some(n=>Math.abs(n)>.001))
  await click('#play')
  await check(()=>!playing&&cursor>0)
  await click('#start');await check(()=>cursor===0)
  await click('#click');await click('#chain')
  await click('#play')
  await page.waitForFunction(()=>bank===1&&playing)
  await click('#stop')
  await check(()=>bank===0&&!playing)
  await click('#chain');await click('#loop')
  await click('#play')
  await page.waitForFunction(()=>!playing)
  await click('#loop')
  await field('bpm',40);await click('#track6')
  await page.keyboard.press('r')
  await page.keyboard.down('a');await page.keyboard.down('d')
  await page.keyboard.up('a');await page.keyboard.up('d')
  await click('#stop')
  await check(()=>!rec&&cells().some(x=>x&&x.notes.includes(60)&&x.notes.includes(64)))
  console.log('Playback, real stereo meters, click, chain, stop, live chord recording OK')
  await page.evaluate(()=>{
    window.port={id:'in',state:'connected',name:'Virtual'}
    Object.defineProperty(navigator,'requestMIDIAccess',{value:async()=>({inputs:new Map([['in',port]])})})
  })
  await click('#midi')
  await page.evaluate(()=>port.onmidimessage({target:port,data:[144,63,108]}))
  await check(()=>$('key63').classList.contains('active')&&getTrack().note===63)
  await page.evaluate(()=>port.onmidimessage({target:port,data:[128,63,0]}))
  await check(()=>!$('key63').classList.contains('active'))
  await click('#midi');await check(()=>!port.onmidimessage&&!access)
  await click('#track2')
  await load('import','/tmp/studio-sample.wav')
  await page.waitForFunction(()=>getTrack().voice==='sample')
  await check(()=>getTrack().sample.name==='studio-sample.wav')
  await click('#preview')
  await click('#track3')
  const mic=async()=>{
    await click('#mic');await confirm()
    await page.waitForSelector('.recording')
    await page.evaluate(()=>window.fakeMic=capture.stream)
    await page.waitForTimeout(620)
  }
  await mic();await page.keyboard.press('Escape')
  await page.waitForFunction(()=>!capture&&fakeMic.getTracks().every(t=>t.readyState==='ended'))
  await check(()=>!getTrack().sample)
  await mic();await confirm()
  await page.waitForFunction(()=>!capture&&fakeMic.getTracks().every(t=>t.readyState==='ended')&&getTrack().sample?.name==='Mic Take')
  console.log('MIDI mock, sample import, fake microphone save, discard & release OK')
  await field('title','Playback Test')
  const saved=JSON.parse(await download(()=>click('#save'),'roundtrip.studio.json'))
  assert.equal(saved.name,'Playback Test')
  await click('#new');await confirm()
  await load('open','/tmp/studio-roundtrip.studio.json');await confirm()
  assert.deepEqual(await page.evaluate(()=>p),saved)
  await page.waitForFunction(()=>$('state').textContent==='已自动保存')
  await page.reload()
  await click('#enter')
  await page.waitForFunction(()=>$('state').textContent==='已恢复草稿')
  assert.deepEqual(await page.evaluate(()=>p),saved)
  await load('open',{name:'invalid.studio.json',mimeType:'application/json',buffer:Buffer.from('{}')})
  await page.waitForFunction(()=>$('toast').textContent.includes('未能读取'))
  assert.deepEqual(await page.evaluate(()=>p),saved)
  console.log('Project save, open, autosave, recovery & invalid file rejection OK')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
