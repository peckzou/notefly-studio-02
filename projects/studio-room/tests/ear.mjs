import {launch} from './launch.mjs'
import assert from 'node:assert/strict'
const {browser,page,errors}=await launch()
const click=id=>page.click('#'+id)
const hear=async id=>{
  await click(id)
  await page.waitForSelector('#'+id+'.chosen',{timeout:8000})
}
const shot=async name=>{await page.mouse.move(0,0);await page.waitForTimeout(160);await page.screenshot({path:'/tmp/lesson-ear-'+name+'.png'})}
const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('studio02.firstSong.1')))
try{
  await page.goto('https://studio.test/#learn')
  await page.evaluate(()=>{Math.random=()=>0})
  await click('openEar')
  await click('earChoice0')
  assert.ok(await page.isDisabled('#checkEar'))
  await hear('hearFull')
  await click('earChoice0')
  await click('earChoice2')
  await click('checkEar')
  assert.ok(await page.isVisible('.coachNote .warn'))
  await click('earChoice2')
  await click('earChoice1')
  await shot('beats')
  await click('checkEar')
  await click('earTab1')
  await hear('hearSlow')
  await click('earChoice72');await click('earChoice79');await click('earChoice76')
  await click('checkEar')
  assert.ok(await page.isVisible('.coachNote .warn'))
  await click('clearEar')
  await page.evaluate(()=>[72,76,79].forEach(n=>midiEvent({target:{id:'test'},data:[144,n,96]})))
  await click('checkEar')
  assert.ok(await page.isVisible('.earScreen.passed'))
  await page.setViewportSize({width:390,height:844})
  await shot('melody')
  await click('earTab2')
  await hear('hearFull');await hear('hearLess')
  await click('earChoice2');await click('checkEar')
  await shot('mix')
  assert.deepEqual((await read()).drills,[1,1,1])
  assert.deepEqual((await read()).answers,{})
  await click('backFromEar')
  assert.equal(await page.getAttribute('#lessonPanel','data-step'),'reference')
  for(const width of [320,375,390,1280]){
    await page.setViewportSize({width,height:width===320?568:800})
    await click('openEar')
    for(const i of [0,1,2]){
      await click('earTab'+i)
      assert.ok(await page.evaluate(()=>['academy','lessonPanel'].every(id=>$(id).scrollWidth<=$(id).clientWidth+1)))
    }
    await click('backFromEar')
  }
  await page.setViewportSize({width:1440,height:900})
  await page.reload()
  assert.deepEqual((await read()).drills,[1,1,1])
  await shot('entry')
  assert.deepEqual(errors,[])
  console.log('Ear practice, wrong-answer feedback, second attempts, simulated MIDI, all three scores, return and isolation OK')
} catch(e){await shot('fail');throw e}
finally{await browser.close()}
