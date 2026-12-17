import assert from 'node:assert/strict'
import {launch} from './launch.mjs'
const {browser,page,errors}=await launch()
try{
  await page.route('https://studio.test/host',route=>route.fulfill({
    contentType:'text/html',body:'<!DOCTYPE html><style>body{margin:0}iframe{display:block;border:0;width:100%;height:100svh}</style><iframe name="music" src="/Studio-Room.html" allow="microphone; midi" title="Studio Room"></iframe>'
  }))
  await page.goto('https://studio.test/host')
  const app=page.frame({name:'music'})
  await app.waitForFunction(()=>$('scene').querySelector('img').naturalWidth===1586)
  await app.click('#changeView')
  await app.click('#obj-vinyl')
  await app.waitForFunction(()=>cursor>0&&playing&&meterBuffer.some(x=>Math.abs(x)>.01))
  await page.mouse.move(0,0)
  await page.screenshot({path:'/tmp/room-playing.png'})
  await app.click('#roomStop')
  await app.click('#obj-screen')
  await app.click('#key60')
  await app.click('#backRoom')
  await app.click('#pin-pads')
  await app.click('#largePad8')
  await app.click('#closeTray')
  await app.click('#obj-mic')
  await app.click('dialog footer button:last-child')
  await app.waitForFunction(()=>capture&&capture.recorder.state==='recording')
  await page.waitForTimeout(700)
  await app.click('dialog footer button:last-child')
  await app.waitForFunction(()=>p.tracks[7].sample?.name==='Mic Take')
  assert.deepEqual(errors,[])
  console.log('Embedded single-file build, audio, room, DAW, simulated microphone OK')
}finally{await browser.close()}
