import {launch} from './launch.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {browser,page,errors}=await launch()
const click=s=>page.locator(s).click()
const check=async fn=>assert.ok(await page.evaluate(fn),String(fn))
const close=()=>click('#closeTray')
const go=async(id)=>{
  await click('#way-'+id)
  await page.waitForFunction(id=>desk.tool===id||desk.tool==='synth'&&$('toolName').textContent===explorer.props[id][0]||desk.tool==='rack'&&$('toolName').textContent===explorer.props[id][0],id)
}
const setSlider=async (id,value)=>page.evaluate(([id,value])=>{
  const el=$(id);el.value=value;el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'))
},[id,value])
const save=async(s,file)=>{
  const getting=page.waitForEvent('download',{timeout:15000})
  await click(s)
  const dl=await getting
  await dl.saveAs('/tmp/'+file)
  return readFileSync('/tmp/'+file)
}
try{
  await page.waitForFunction(()=>!!window.explorer)
  const routes=await page.evaluate(()=>{
    const floor=studioFloor(),destinations=Object.values(explorer.props).map(d=>d[3])
    destinations.push(explorer.pos)
    const bad=[]
    for(const start of destinations)for(const end of destinations){
      const path=floor.walk(start,end)
      if(!path.length||!floor.contains(start)||!floor.contains(end)||path.some((to,i)=>!floor.clear(i?path[i-1]:start,to)))bad.push([start,end])
    }
    return {bad,count:destinations.length**2}
  })
  assert.deepEqual(routes.bad,[])
  console.log(routes.count,'walking routes checked')
  await page.keyboard.down('w');await page.waitForTimeout(240);await page.keyboard.up('w')
  await check(()=>explorer.pos[1]<630&&!graph)
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(180);await page.keyboard.up('ArrowRight')
  await check(()=>explorer.pos[0]>806)
  await page.mouse.click(544,518)
  await page.waitForFunction(()=>explorer.pos[0]<615)
  await go('grand')
  await check(()=>explorer.pos[0]===545&&explorer.pos[1]===805&&$('patch').value==='grand')
  await page.evaluate(()=>{
    window.noteCount=0
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){if(this.context instanceof AudioContext)window.noteCount++;return start.apply(this,args)}
  })
  await page.evaluate(()=>{
    const played=new Set()
    for(let o=0;o<7;o++){
      octave=o;piano()
      for(const key of $('keybed').children){
        if(!played.has(key.id)){key.click();played.add(key.id)}
      }
    }
    if(played.size!==88||noteCount!==88)throw Error(played.size+' '+noteCount)
    octave=4;piano()
  })
  await click('#sustain');await click('#ivory61');await click('#sustain')
  await page.selectOption('#patch','felt')
  await click('#roomRec')
  await page.keyboard.press('a')
  await click('#roomStop')
  await check(()=>p.tracks[5].banks[0].some(c=>c?.voice==='felt'))
  await close()
  console.log('All 88 piano notes, sustain, patch change and QWERTY recording OK')
  for(const [id,voice] of [['stage','tine'],['analogue','analog'],['modular','orbit']]){
    await go(id)
    assert.equal(await page.inputValue('#patch'),voice)
    await click('#ivory60')
    await check(()=>$('playedNote').textContent==='C4')
    await close()
  }
  await go('eq')
  await setSlider('rack-low',5);await setSlider('rack-threshold',-20)
  await check(()=>p.rack.low===5&&p.rack.threshold===-20)
  await close()
  await go('effects')
  await setSlider('rack-space',25);await setSlider('rack-beats',4)
  await check(()=>p.rack.space===25&&p.rack.beats===4)
  await close()
  await page.evaluate(async()=>{
    const get=async src=>new Int16Array(await (await bounce(src,[0],false)).arrayBuffer(),44)
    const wet=await get(p),dry=await get({...p,rack:rackDefaults})
    if(!wet.some((x,i)=>Math.abs(x-dry[i])>100))throw Error('No processing')
  })
  console.log('All additional keyboards and rack changed real audio OK')
  await go('booth')
  await click('#takeRecord')
  await page.waitForFunction(()=>gear.recording?.recorder?.state==='recording')
  await page.evaluate(()=>window.testStream=gear.recording.stream)
  await click('#takeCancel')
  await check(()=>!p.vocal&&!gear.recording&&testStream.getTracks().every(t=>t.readyState==='ended'))
  await click('#backing');await click('#takeRecord')
  await page.waitForFunction(()=>gear.recording?.recorder?.state==='recording')
  await page.evaluate(()=>window.testStream=gear.recording.stream)
  await page.waitForTimeout(1200)
  await click('#takeFinish')
  await page.waitForFunction(()=>p.vocal&&!gear.recording)
  await check(()=>testStream.getTracks().every(t=>t.readyState==='ended'))
  await click('#takePlay');await click('#takePlay')
  const dry=await save('#takeSave','studio-voice.wav')
  assert.ok(dry.length>80000&&dry.toString('ascii',0,4)==='RIFF')
  const diff=await page.evaluate(async()=>{
    const solo=clone(p)
    solo.tracks.forEach(t=>t.mute=true)
    const pcm=new Int16Array(await (await bounce(solo,[0],false)).arrayBuffer(),44)
    return pcm.some(x=>Math.abs(x)>50)
  })
  assert.ok(diff)
  await page.mouse.move(0,0)
  await page.screenshot({path:'/tmp/room-take.png'})
  await close()
  await click('#enter')
  const saved=JSON.parse(await save('#save','studio-explore.json'))
  assert.ok(saved.vocal.data.length>20000&&saved.rack.low===5)
  await check(()=>readProject(JSON.parse(JSON.stringify(p))).vocal.data===p.vocal.data)
  await click('#backRoom')
  await page.waitForFunction(()=>$('state').textContent==='已自动保存')
  await page.reload()
  await page.waitForFunction(()=>p.vocal&&p.rack.space===25)
  console.log('Vocal take, backing, cancel, device release, dry WAV, wet mix, project and reload OK')
  await page.setViewportSize({width:390,height:844})
  await page.waitForTimeout(250)
  await click('#showTools')
  await click('[data-target=stage]')
  await page.waitForFunction(()=>desk.tool==='synth')
  await click('#ivory65')
  await check(()=>$('playedNote').textContent==='F4'&&$('walkWorld').scrollLeft>480)
  await page.screenshot({path:'/tmp/room-stage-mobile.png'})
  await close()
  await click('#changeView')
  await check(()=>$('walkWorld').hidden&&!$('roomScroll').hidden)
  await click('#changeView')
  await check(()=>!$('walkWorld').hidden&&$('roomScroll').hidden)
  console.log('Mobile follow camera, picker, keyboard and view switching OK')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
