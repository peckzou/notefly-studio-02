import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readKeys} from '../src/score.ts'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const ctx=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'})
let page=await ctx.newPage()
const errors=[]
const btn=name=>page.getByRole('button',{name,exact:true})
const click=name=>btn(name).click()
const text=s=>page.locator(s).innerText()
const shot=async name=>page.screenshot({path:'/tmp/v2'+name+'.png',fullPage:true})
const log=p=>{
  p.setDefaultTimeout(8500)
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,250))})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
}
const compare=['C4 D4 E4 F4 G4 A4 B4 C5\nD5 C5 B4 A4 G4 E4 D4 C4',
'C3+E4+G4 F4+A4 G2+G4+B4 C5 F2+F4+A4+C5 E4+G4 G2+D4+G4+B4 C3+C4+E4+G4']
log(page)
await page.addInitScript(()=>{
  const access = new EventTarget()
  const keyboard = new EventTarget()
  keyboard.state='connected'
  access.inputs = new Map([['keys',keyboard]])
  Object.defineProperty(navigator,'requestMIDIAccess',{value:async()=>access})
  window.sendKeys = (keys,release=false) => {
    for (const k of keys){
      const msg=new Event('midimessage')
      msg.data=[release?128:144,k,release?0:91]
      keyboard.dispatchEvent(msg)
    }
  }
  const fn=OscillatorNode.prototype.start
  window.tones=[]
  OscillatorNode.prototype.start=function(t){window.tones.push([t,this.frequency.value]);return fn.call(this,t)}
  window.granted=0
  navigator.mediaDevices.getUserMedia=async()=>{
    window.granted++
    const ctx=new AudioContext()
    const stream=ctx.createMediaStreamDestination()
    const source=ctx.createOscillator()
    source.frequency.value=0
    source.connect(stream)
    source.start()
    window.input=source
    window.track=stream.stream.getAudioTracks()[0]
    return stream.stream
  }
})
const midi=(chord,release=false)=>page.evaluate(([notes,up])=>window.sendKeys(notes,up),[chord,release])
const go=async()=>page.waitForFunction(()=>document.querySelector('.listen-text')?.innerText==='再听一次'&&!document.querySelector('.answer-reveal'))
try{
  await page.goto('http://localhost:3000/')
  await page.waitForSelector('.player-center')
  await click('一样')
  await page.getByText('先点播放听一听！').waitFor()
  await page.keyboard.press('Space')
  await go()
  assert.equal(await page.evaluate(()=>window.granted),0)
  const pair=await page.evaluate(()=>window.tones.filter((a,i)=>i%6===0))
  await click('再听一次')
  await go()
  const repeated=await page.evaluate(()=>window.tones)
  assert.ok(repeated.length>0)
  assert.deepEqual(repeated.slice(0,16).map(v=>v[1]),repeated.slice(16).map(v=>v[1]))
  for(let i=0;i<8;i++){
    await go()
    const same=await page.evaluate(()=>window.tones.at(-16)[1]===window.tones.at(-8)[1])
    await page.keyboard.press((i===0?!same:same)?'ArrowLeft':'ArrowRight')
    await page.waitForSelector(i===0?'.answer-reveal.miss':'.answer-reveal.pass')
    if(!i)await shot('Miss')
    if(i===4)await shot('Hot')
    await click(i===7?'查看成绩':'下一题')
  }
  await page.waitForSelector('dialog')
  await shot('Result')
  assert.ok((await text('.metrics')).includes('7 / 8'))
  await click('重听 1 道错题')
  await click('点击听音')
  await go()
  const same=await page.evaluate(()=>window.tones.at(-16)[1]===window.tones.at(-8)[1])
  await click(same?'一样':'不一样')
  await click('查看成绩')
  await click('返回完整挑战')
  await click('选择关卡')
  await shot('Map')
  await page.locator('.island').nth(3).click()
  await click('前往星光湖')
  await click('点击听音')
  await go()
  console.log('Passed: real audio event timings and pitches, replays, full round, results, mistake replay and stage selection.')
  await click('弹唱挑战')
  await page.setViewportSize({width:390,height:844})
  await shot('MicHome')
  await click('开启麦克风')
  await page.getByText('唱一个长音，或弹一个单音').waitFor()
  await page.evaluate(()=>{window.input.frequency.value=window.tones.at(-8)[1]})
  await page.waitForSelector('.answer-reveal.pass')
  await shot('MicHit')
  await page.evaluate(()=>{window.input.frequency.value=0})
  await click('下一题')
  await page.getByText('唱一个长音，或弹一个单音').waitFor()
  await page.evaluate(()=>{window.input.frequency.value=window.tones.at(-8)[1]*2**(3/12)})
  await page.waitForSelector('.answer-reveal.miss')
  await click('乐谱闯关')
  await click('确认切换')
  assert.equal(await page.evaluate(()=>window.track.readyState),'ended')
  console.log('Passed: synthetic microphone stream matched the sample and rejected an incorrect pitch. Stream closed on exit.')
  await page.setViewportSize({width:1344,height:870})
  await click('MIDI 键盘')
  await page.getByText(/已连接 1 台/).waitFor()
  await midi([72]);await page.getByText(/键位不对/).waitFor();await midi([72],true)
  await midi([60]);await midi([60],true);await midi([64])
  assert.match(await text('.lesson-state'),/0 \/ 4/)
  await midi([60])
  await page.getByText('答对了！').waitFor()
  await midi([60,64],true)
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/Flight.pdf')
  const area=page.locator('textarea')
  assert.equal(await area.inputValue(),compare[0])
  await click('下一页')
  assert.equal(await area.inputValue(),compare[1])
  await click('生成关卡')
  const all=compare.flatMap(readKeys)
  for (let i=0;i<all.length;i++) {
    await midi(all[i]);await midi(all[i],true)
    if((i+1)%8===0){
      await page.waitForSelector('dialog')
      if(i<23)await click('下一关')
      else {
        assert.ok((await text('dialog')).includes('全部通关'))
        await shot('End')
      }
    } else {
      await page.waitForFunction(n=>document.querySelector('.lesson-state span')?.innerText.includes(n+' / 8'),i%8+1)
    }
  }
  await page.reload()
  await click('继续我的乐谱')
  await page.waitForSelector('.book-footer')
  assert.match(await text('.book-footer'),/已完成 3 关/)
  console.log('Passed: three exact MIDI stages, including treble, bass, combined chords, PDFs, local progress.')
  const fresh=await browser.newContext({offline:true,serviceWorkers:'block'})
  page=await fresh.newPage()
  log(page)
  const html=readFileSync('dist/NoteFly.html','utf8')
  await page.setContent(html)
  await click('乐谱闯关')
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/Flight.pdf')
  await page.waitForSelector('textarea')
  assert.equal(await page.locator('textarea').inputValue(),compare[0])
  await click('下一页')
  assert.equal(await page.locator('textarea').inputValue(),compare[1])
  assert.deepEqual(errors,[])
  console.log('Passed: offline single-file PDF import in fresh browser context.')
}finally{await browser.close()}
