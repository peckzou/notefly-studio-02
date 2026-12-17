import {launch} from './launch.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
const {page,browser,errors}=await launch()
page.setDefaultTimeout(26000)
const snap=async id=>{
  await page.mouse.move(0,0)
  await page.waitForTimeout(160)
  await page.screenshot({path:'/tmp/lesson-'+id+'.png'})
}
const click=async id=>page.click('#'+id)
const save=async id=>{
  const job=page.waitForEvent('download')
  await click(id)
  return readFileSync(await (await job).path())
}
async function range(id,value){
  const box=await page.locator('#'+id).boundingBox()
  const prop=await page.evaluate(id=>{const r=$(id);return {min:+r.min,max:+r.max,vertical:getComputedStyle(r).writingMode!=='horizontal-tb'}},id)
  const ratio=(value-prop.min)/(prop.max-prop.min)
  if(await page.locator('.rotarySurface').count()){
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
    await page.mouse.down()
    await page.mouse.move(box.x+box.width/2+value,box.y+box.height/2,{steps:5})
    await page.mouse.up()
  }else if(prop.vertical)await page.mouse.click(box.x+box.width/2,box.y+11+(box.height-22)*(1-ratio))
  else await page.mouse.click(box.x+13+(box.width-26)*ratio,box.y+box.height/2)
}
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('studio02.firstSong.1')))
try{
  await page.goto('https://studio.test/index.html#learn')
  await page.waitForSelector('#listenRecord')
  const original=await page.evaluate(()=>JSON.stringify(p))
  const steps=await page.evaluate(()=>firstSong.steps.map(({id,type,track,cell,pitch,part,example})=>({id,type,track,cell,pitch,part,example})))
  let saved,wav
  for(const step of steps){
    const {id,type,track,cell,pitch,part,example}=step
    console.log(id)
    assert.equal(await page.getAttribute('#lessonPanel','data-step'),id)
    if(['reference','source','in','back4','keyG','slot5','balance','finish'].includes(id))await snap(id)
    assert.equal(await page.isDisabled('#nextLesson'),true)
    switch(type){
      case 'listen':await click('tryPlay');break
      case 'tempo':await click('choose112');break
      case 'source':await click('useDemo');break
      case 'raw':await click('tryPlay');break
      case 'pick':await click('hit1');break
      case 'wave':if(id==='in')await range('cutHandle',44000);else await click('snapCut');break
      case 'compare':case 'ab':await click('compare0');await page.waitForSelector('#compare0.chosen');await click('compare1');break
      case 'fade':await click('fade48');break
      case 'cut':await click('applyCut');break
      case 'pad':await click('strike');await click('strike');break
      case 'divide':await click('divideBeats');break
      case 'hit':
        if(id==='back2'){await click('step0x0');assert.ok(await page.isDisabled('#nextLesson'))}
        await click('step'+track+'x'+cell);break
      case 'ear':await click('tone0');await click('tone1');await click('lower0');if(await page.isDisabled('#nextLesson'))await click('lower1');break
      case 'note':await click('learnKey'+(pitch||76));break
      case 'length':await range('gateHandle',3);break
      case 'layers':await click('addLayer');break
      case 'order':await click('pickPart'+part);break
      case 'mix':if(['solo','together'].includes(id))await click('isolate');else await range('practiceSlider',example);break
      case 'peak':await click('measure');break
      case 'name':await page.fill('#songTitle','第一首小曲');break
      case 'finish':assert.equal((await save('takeHome1')).toString('ascii',0,4),'MThd');break
      case 'export':if(id==='save')saved=JSON.parse(await save('downloadWork'));else wav=await save('downloadWork');break
    }
    await page.waitForSelector('#nextLesson:enabled',{timeout:24000})
    if(id==='pad'){
      await page.reload()
      await page.waitForSelector('#strike')
      assert.equal((await state()).answers.pick,1)
      assert.ok(await page.isEnabled('#nextLesson'))
    }
    if(type!=='finish')await click('nextLesson')
  }
  assert.equal(Object.keys((await state()).answers).length,steps.length)
  assert.deepEqual(saved.order,[0,1,1,2,2,1,2,3])
  assert.equal(saved.bpm,112)
  assert.equal(saved.tracks[2].pan,26)
  assert.deepEqual(saved.tracks[5].banks[2][0].notes,[60,64,67])
  assert.deepEqual(saved.tracks[6].banks[2][14].notes,[76])
  assert.equal(saved.tracks[3].sample.name,'木桌 · 三声')
  assert.equal(wav.length,44+4*Math.round(8*240/112*44100))
  assert.ok(wav.subarray(44).some(x=>x))
  assert.equal(await page.evaluate(()=>JSON.stringify(p)),original)
  await click('transferSong');await click('accept')
  assert.deepEqual(await page.evaluate(()=>p),saved)
  await click('flowUndo')
  assert.equal(await page.evaluate(()=>JSON.stringify(p)),original)
  assert.deepEqual(errors,[])
  writeFileSync('/tmp/lesson-demo.wav',wav)
  writeFileSync('/tmp/lesson-demo.studio.json',JSON.stringify(saved))
  console.log('All '+steps.length+' guided actions, isolated project, resume, WAV, save, transfer, undo OK')
} catch(e){
  console.log('Failed at',await page.getAttribute('#lessonPanel','data-step'),await page.locator('.coachNote').textContent({timeout:1000}).catch(()=>''),errors)
  await snap('failed');throw e
}finally{await browser.close()}
