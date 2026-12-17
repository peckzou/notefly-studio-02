import assert from 'node:assert/strict'
import {launch} from './launch.mjs'
const {page,browser,errors}=await launch()
const click=selector=>page.locator(selector).click()
const close=()=>click('#closeTray')
const check=async fn=>assert.ok(await page.evaluate(fn),String(fn))
const startEvents=async()=>page.evaluate(()=>{
  window.sources=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
    sources.push({length:this.buffer.length,rate:this.playbackRate.value})
    return start.apply(this,args)
  }
})
try{
  await page.click('#changeView')
  await startEvents()
  await check(()=>$('scene').querySelector('img').naturalWidth===1586&&$('studio').hidden)
  await click('#roomHelp');await click('dialog footer button:last-child')
  await click('#showPins');await check(()=>$('markers').hidden)
  await click('#showPins')
  await page.locator('#obj-lamp').click({position:{x:9,y:81}});await check(()=>$('scene').dataset.light==='1')
  await page.locator('#obj-lamp2').click({position:{x:83,y:83}});await check(()=>$('scene').dataset.light==='2')
  await click('#pin-lamp')
  const stats=await page.evaluate(()=>{
    const blocked=[]
    for(const b of document.querySelectorAll('#devices button,#devices input,#markers button')){
      const r=b.getBoundingClientRect()
      if(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==b)blocked.push([b.id,document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.id])
    }
    return blocked
  })
  console.log('center overlaps (includes large equipment behind individual controls)',stats)
  assert.ok(!stats.some(([id])=>/^(roomPad|roomKey|deskFader|obj-mini)/.test(id)))
  for(let i=24;i<=96;i++)await click('#roomKey'+i)
  await check(()=>sources.length===73&&$('focusTray').hidden)
  console.log('All 73 physical keys passed real pointer clicks')
  for(let i=0;i<16;i++)await click('#roomPad'+i)
  await check(()=>sources.length===89&&$('focusTray').hidden)
  await click('#pin-pads')
  for(let i=0;i<8;i++)await click('#largePad'+(i+8))
  await close()
  await check(()=>sources.length===97&&$('focusTray').hidden)
  await click('#showTools');await page.getByText('电吉他',{exact:true}).click()
  for(let i=0;i<8;i++)await click('[data-chord="'+i+'"]')
  await click('[data-chord="0"]');await close()
  await check(()=>sources.length===142&&$('focusTray').hidden)
  console.log('All 16 pads, 8 drum surfaces and 8 guitar chords triggered sources')
  for(let i=0;i<8;i++){
    const b=await page.locator('#deskFader'+i).boundingBox()
    await page.mouse.move(b.x+b.width/2,b.y+b.height*.1)
    await page.mouse.down()
    await page.mouse.move(b.x+b.width/2,b.y+b.height*.75,{steps:3})
    await page.mouse.up()
    assert.ok(await page.evaluate(i=>p.tracks[i].level<44,i))
  }
  for(let i=0;i<8;i++)for(const key of ['mute','solo']){
    const id='#obj-mini'+key+i
    await click(id)
    assert.equal(await page.getAttribute(id,'aria-pressed'),'true')
    await click(id)
    assert.equal(await page.getAttribute(id,'aria-pressed'),'false')
  }
  await click('#pin-mixer')
  await click('#console [data-wire="mute0"]');await check(()=>p.tracks[0].mute&&document.querySelector('#console [data-wire="mute0"]').getAttribute('aria-pressed')==='true')
  await click('#console [data-wire="mute0"]');await close()
  await click('#obj-vinyl');await page.waitForFunction(()=>playing&&cursor>0)
  await click('#obj-vinyl');await check(()=>!playing)
  await click('#roomStart');await check(()=>cursor===0)
  await click('#roomLoop');await check(()=>!loop)
  await click('#roomLoop');await click('#roomMute');await check(()=>!p.master)
  await click('#roomMute')
  await click('#roomTempo');await click('[data-wire="faster"]')
  await check(()=>p.bpm===109);await close()
  await click('#showTools');await page.getByText('唱片架',{exact:true}).click()
  await click('[data-wire="bank2"]');await check(()=>bank===2&&playing)
  await click('#roomStop');await close()
  await click('#obj-leftBox');await page.waitForFunction(()=>graph.meters[0].getFloatTimeDomainData(meterBuffer)===undefined&&meterBuffer.some(x=>Math.abs(x)>.01))
  await close();await click('#obj-rightBox');await close()
  console.log('Mixer drag x8, shelf, turntable, transport and speakers passed')
  await click('#obj-mic');await check(()=>$('dialog').open&&row===7)
  await click('dialog footer button:first-child')
  await click('#obj-tape');await click('[data-wire="new"]');await click('dialog footer button:last-child');await close()
  await click('#obj-screen');await check(()=>!$('studio').hidden)
  await page.fill('#bpm','40');await page.press('#bpm','Enter')
  await click('#backRoom')
  await click('#showTools');await page.getByText('电吉他',{exact:true}).click()
  await click('#roomRec');await click('[data-chord="0"]');await close()
  await click('#roomKey60');await click('#roomPad8')
  await click('#roomStop')
  await check(()=>p.tracks[0].banks[0].some(c=>c?.voice==='kick')&&p.tracks[5].banks[0].some(c=>c?.notes.includes(60))&&p.tracks[6].banks[0].some(c=>c?.voice==='guitar'&&c.notes.length===5))
  await check(()=>JSON.stringify(p.tracks[6].banks)===JSON.stringify(readProject(p).tracks[6].banks)||readProject(p).tracks[6].banks[0].some(c=>c?.voice==='guitar'))
  console.log('Shared project: room recording to editor and restore OK')
  for(const id of ['amp','guitar','piano','kit','pads','tape','vinyl','shelf']){
    if(['amp','guitar','kit','shelf'].includes(id)){
      await click('#showTools')
      await page.getByText(({amp:'吉他音箱',guitar:'电吉他',kit:'爵士鼓',shelf:'唱片架'})[id],{exact:true}).click()
    }else await click('#pin-'+id)
    assert.equal(await page.getAttribute('#focusTray','data-tool'),id)
    if(id==='piano'){
      await click('#key60');await click('[data-wire="up"]');await check(()=>octave===5)
      await click('[data-wire="down"]')
    }
    if(id==='pads')await click('#largePad15')
    if(id==='kit')await click('#largePad8')
    if(id==='guitar')await click('[data-chord="4"]')
    await close()
  }
  await click('#showTools');await click('[data-tool="nav"] #console button:nth-child(7)')
  await check(()=>$('focusTray').dataset.tool==='piano')
  await page.keyboard.press('Escape');await check(()=>$('focusTray').hidden)
  await page.setViewportSize({width:390,height:844})
  await page.waitForTimeout(300)
  await click('#showTools');await page.getByText('爵士鼓',{exact:true}).click()
  await page.waitForTimeout(600)
  await check(()=>$('roomScroll').scrollLeft>500)
  await click('#largePad11')
  await close()
  await click('#roomPad8')
  await click('#enter');await check(()=>$('keys').parentElement.className==='instruments')
  assert.deepEqual(errors,[])
  console.log('Enlarged panels, mobile navigation and returning to editor OK')
}finally{await browser.close()}
