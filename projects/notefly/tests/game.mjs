import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pitch, LETTERS } from '../src/game.ts'

const url = process.env.GAME_URL || 'http://localhost:3000/'
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM || '/usr/bin/chromium' })
const errors = []
const page = await browser.newPage({ viewport:{width:1366,height:768} })
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(4000)
await page.addInitScript(()=>{
  const fake = new EventTarget()
  const keyboard = new EventTarget()
  keyboard.state = 'connected'
  fake.inputs = new Map([['demo',keyboard]])
  Object.defineProperty(navigator,'requestMIDIAccess',{value:async()=>fake})
  window.pressMidi = (midi,velocity) => {
    const e = new Event('midimessage')
    e.data = [144,midi,velocity]
    keyboard.dispatchEvent(e)
  }
})
const button = name => page.getByRole('button',{name,exact:true})
const click = name => button(name).click()
const shot = async name => {
  if(process.env.SCREENSHOTS) await page.screenshot({path:'/tmp/'+name+'.png'})
}
async function note() {
  await page.locator('.exercise .glyph.normal').waitFor()
  const data = await page.locator('.exercise .staff').evaluate(el => {
    const y = el.querySelector('.glyph path').transform.baseVal[0].matrix.f
    const clefY = el.querySelector(':scope > path').transform.baseVal[0].matrix.f
    return {clef:clefY === 154 ? 'treble':'bass', step:(180-y)/13}
  })
  return pitch(data.clef,data.step)
}
try {
  await page.goto(url+'#read')
  await page.waitForSelector('.keys')
  await page.evaluate(()=>document.fonts.ready)
  await shot('home')
  const first = await note()
  await click('播放谱面上的音符')
  await click(LETTERS[(first.index+1)%7])
  await page.waitForSelector('.incorrect')
  await shot('wrong')
  await click('暂停')
  await shot('pause')
  const pos = await page.locator('.rival').evaluate(e=>e.style.left)
  await page.waitForTimeout(200)
  assert.equal(await page.locator('.rival').evaluate(e=>e.style.left),pos)
  await click('继续飞行')
  const second = await note()
  await click('提示')
  await page.waitForSelector('.suggest')
  await shot('hint')
  await page.keyboard.press(String(second.index+1))
  await page.waitForSelector('.key.correct')
  assert.equal(await page.locator('.combo b').innerText(),'0')
  for (let i=1;i<10;i++){
    const n = await note()
    assert.equal(n.clef,'treble')
    if(i===3) await shot('during')
    await page.keyboard.press(LETTERS[n.index].toLowerCase())
    await page.waitForSelector('.correct')
  }
  await page.getByText('你赢啦！').waitFor()
  assert.ok((await page.locator('dialog').innerText()).includes('9 / 11'))
  await shot('win')
  await click('再来一局')
  await page.reload()
  await click('练习记录')
  assert.ok((await page.locator('dialog').innerText()).includes('9 / 11'))
  await shot('history')
  await page.locator('.choices button').last().click()
  await shot('review')
  await click('关闭')
  console.log('Passed: full race, hints, review, pause, keyboard, feedback & reload.')
  await page.setViewportSize({width:390,height:844})
  await click('选择谱号和练习范围')
  await click('低音谱号')
  await page.locator('.range').last().click()
  await shot('clef')
  await click('确定')
  assert.equal((await note()).clef,'bass')
  await click('设置')
  await shot('settings')
  await click('自由练习')
  await click('5 颗星')
  await click('钢琴白键')
  await page.getByRole('switch',{name:'MIDI 键盘'}).click()
  await page.getByText(/已连接 1 台设备/).waitFor()
  await click('确定')
  assert.equal(await page.locator('.rival').count(),0)
  assert.equal(await page.locator('.sharp').count(),5)
  await shot('free')
  const n = await note()
  await page.evaluate(k=>window.pressMidi(k,0),n.midi)
  assert.equal(await page.locator('.correct').count(),0)
  await page.evaluate(k=>window.pressMidi(k+12,85),n.midi)
  await page.waitForSelector('.bad')
  await shot('badMidi')
  for(let i=0;i<5;i++) {
    const q = await note()
    await page.evaluate(k=>window.pressMidi(k,85),q.midi)
    await page.waitForSelector('.correct')
  }
  await page.getByText('顺利抵达！').waitFor()
  await shot('freeResult')
  await click('复练本局错音')
  await page.getByText('错音复练').waitFor()
  await shot('onlyWrong')
  for(let i=0;i<4;i++){
    const q = await note()
    assert.equal(n.id,q.id)
    await click(LETTERS[q.index])
    await page.waitForSelector('.correct')
  }
  await page.getByText('复练完成！').waitFor()
  await click('返回常规练习')
  const book = await page.evaluate(()=>JSON.parse(localStorage.getItem('notefly.v1.book')))
  assert.equal(book[n.id].debt,0)
  await click('关闭音效')
  await page.reload()
  await button('开启音效').waitFor()
  await click('开启音效')
  console.log('Passed: mobile, bass clef, piano mode, mock MIDI with octave check, settings persistence & mistake retirement.')
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[700,780],[768,1024],[820,1180],[667,375],[844,390],[1024,640],[1366,768],[1440,900]]){
    await page.setViewportSize({width,height})
    const layout = await page.evaluate(()=>{
      const rect = el=>el.getBoundingClientRect()
      const keys = [...document.querySelectorAll('.key')].map(rect)
      const controls = [...document.querySelectorAll('header button,.status button, .key')].map(rect)
      return {visible:controls.every(r => r.x>=0 && r.right<=innerWidth && r.bottom<=innerHeight),
        width:document.documentElement.scrollWidth, key:keys[0].width, staff:rect(document.querySelector('.listen')).width}
    })
    assert.ok(layout.visible && layout.key>=36 && layout.staff>=162 && layout.width<=width, JSON.stringify({width,height,...layout}))
  }
  assert.deepEqual(errors,[])
  console.log('Passed: viewport checks & no browser errors.')
} finally {
  await browser.close()
}
