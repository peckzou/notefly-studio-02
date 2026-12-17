import {launch} from './launch.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {page,browser,errors}=await launch()
page.setDefaultTimeout(8000)
const click=id=>page.click('#'+id)
const snap=async name=>{
  await page.mouse.move(0,0)
  await page.waitForTimeout(120)
  await page.screenshot({path:'/tmp/lesson-'+name+'.png'})
}
const jump=async id=>{
  const index=await page.evaluate(id=>firstSong.byId[id].chapter.index,id)
  await click('lessonChapter'+index);await click('jump-'+id)
}
try{
  const html=readFileSync(new URL('../dist/Studio-02-Learn.html',import.meta.url))
  await page.route('https://studio.test/learn',route=>route.fulfill({body:html,contentType:'text/html;charset=utf-8'}))
  await page.setViewportSize({width:390,height:844})
  await page.goto('https://studio.test/learn')
  await snap('mob-intro')
  await jump('source');await click('recordSource')
  await page.waitForSelector('#startTake:enabled')
  await click('startTake');await page.waitForTimeout(780);await click('keepTake')
  await page.waitForSelector('.selectedTake')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('studio02.firstSong.1')).take.name==='麦克风录音')
  await click('changeSource');await click('useDemo')
  await jump('in');await snap('mob-wave')
  await click('snapCut');await click('nextLesson');await click('snapCut')
  await jump('hat1');await snap('mob-beats')
  await jump('answer');await snap('mob-key')
  await page.evaluate(()=>midiEvent({target:{id:'test'},data:[144,79,99]}))
  assert.ok(await page.isEnabled('#nextLesson'))
  await jump('slot5');await snap('mob-order')
  await page.dragAndDrop('#pickPart1','.slotTarget')
  assert.ok(await page.isEnabled('#nextLesson'))
  await jump('balance');await snap('mob-mix')
  await jump('finish');await snap('mob-end')
  await click('showLessonMap');await click('restartLesson');await click('decline')
  await click('restartLesson');await click('accept')
  assert.equal(await page.textContent('#lessonTotal'),'0 / 62')
  await click('exitLesson');await click('workflow');await click('startCourse')
  await page.waitForSelector('#listenRecord')
  for(const [width,height] of [[320,568],[390,844],[1280,720]]){
    await page.setViewportSize({width,height})
    const failures=await page.evaluate(()=>{
      const log=[]
      for(const {id,chapter} of firstSong.steps){
        $('lessonChapter'+chapter.index).click();$('jump-'+id).click()
        const el=$('lessonPanel')
        if(el.scrollWidth>el.clientWidth+1||$('academy').scrollWidth>$('academy').clientWidth+1)log.push([id,el.scrollWidth-el.clientWidth])
      }
      return log
    })
    assert.deepEqual(failures,[],'overflow '+width+' '+JSON.stringify(failures))
  }
  assert.deepEqual(errors,[])
  console.log('Standalone course, simulated mic and MIDI, drag, repeat, reentry, 62 layouts at 3 sizes OK')
} catch(e){await snap('mob-failed');throw e}
finally{await browser.close()}
