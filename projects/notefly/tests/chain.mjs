import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {initialPrefs,makeRound} from '../src/ear.ts'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'})
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
const loc=s=>page.locator(s)
const shot=async name=>{
  if(process.env.SCREENSHOTS)await page.screenshot({path:'/tmp/flight-'+name+'.png'})
}
const reset=()=>page.evaluate(()=>{window.tones=[]})
const ready=async()=>{
  await loc('.steps').waitFor()
  await loc('.giant-key.option-0:enabled').waitFor()
  const tones=await page.evaluate(()=>window.tones)
  assert.equal(tones.length,5)
  assert.equal(new Set(tones).size,2)
  return tones
}
const press=side=>page.keyboard.press(side?'ArrowRight':'ArrowLeft')
page.setDefaultTimeout(8500)
try{
  await page.addInitScript(()=>{
    if(!localStorage.getItem('notefly.ear.prefs')){
      localStorage.setItem('notefly.ear.level','10')
      localStorage.setItem('notefly.ear.prefs',JSON.stringify({auto:false,effects:false,difficulty:2}))
      localStorage.setItem('notefly.ear.bests',JSON.stringify({0:3,1:3,2:3}))
    }
    // Derive the answer from the pitches sent to the audio engine, independently of the UI.
    window.tones=[]
    const start=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(t){
      const f=this.frequency.value
      if(Math.abs(f-261.625565)<.01||Math.abs(f-391.995436)<.01)window.tones.push(f>300?1:0)
      return start.call(this,t)
    }
  })
  await page.goto('http://localhost:3000/')
  await loc('.listen-big').click()
  for(let i=0;i<8;i++){
    const pattern=await ready()
    if(!i){
      await press(pattern[0])
      await loc('.steps .matched').waitFor()
      await shot('chain-zh')
      await loc('button.language').click()
      assert.equal(await loc('.steps .matched').count(),1)
      await shot('chain-en')
      await reset()
      await loc('.listen-big').click()
      assert.deepEqual(await ready(),pattern)
      assert.equal(await loc('.steps .matched').count(),0)
    }
    for(const [step,side] of pattern.entries()){
      if(i%2)await loc('.giant-key.option-'+side).click()
      else await press(side)
      if(step<4)assert.equal(await loc('.steps .matched').count(),step+1)
    }
    await loc('.answer-reveal.pass').waitFor()
    await reset()
    await loc('.advance').click()
  }
  await loc('.earned-paint').waitFor()
  await shot('earned')
  await loc('.earned-paint').click()
  await loc('dialog .action.primary').click()
  await loc('.region-11').waitFor()
  await page.reload()
  await loc('html[lang=en] .region-11').waitFor()
  const saved=await page.evaluate(()=>['prefs','bests','history'].map(k=>JSON.parse(localStorage.getItem('notefly.ear.'+k))))
  assert.equal(saved[0].lacquer,3)
  assert.deepEqual(saved[1],{0:3,1:3,2:3,10:3})
  assert.equal(saved[2][0].attempts.length,8)
  await page.evaluate(()=>localStorage.setItem('notefly.ear.level','10'))
  await page.reload()
  await loc('.listen-big').click()
  const pattern=await ready()
  await press(1-pattern[0])
  await loc('.answer-reveal.miss').waitFor()
  assert.equal((await loc('.verdict span').innerText()).replace(/\s/g,''),pattern.map(x=>x?'→':'←').join(''))

  // Reproduce the same cup in both environments and play through all eight different tasks.
  const random=Math.random
  let cup
  try {
    Math.random=()=>.5
    cup=makeRound(11,{...initialPrefs,difficulty:2})
  } finally {Math.random=random}
  await page.addInitScript(()=>{Math.random=()=>.5})
  await page.evaluate(()=>localStorage.setItem('notefly.ear.level','11'))
  await page.reload()
  await loc('.listen-big').click()
  for(const q of cup){
    await loc('.task-'+q.kind+' .giant-key.option-0:enabled').waitFor()
    for(const key of q.pattern??[q.answer])await press(key)
    await loc('.answer-reveal.pass').waitFor()
    await loc('.advance').click()
  }
  await loc('dialog .result-title.champion').waitFor()
  await page.waitForTimeout(750)
  await shot('trophy')
  await page.getByRole('button',{name:'Open logbook'}).click()
  assert.equal(await loc('dialog .champion').innerText(),'Sky Cup champion')
  await page.reload()
  await loc('button.language').click()
  await loc('button.medal').click()
  assert.equal(await loc('dialog .champion').innerText(),'天空杯冠军')
  assert.deepEqual(errors,[])
  console.log('Passed memory by pitch, language switching, replay, wrong answer, stars, paint, full Sky Cup and persistent champion badge.')
} finally {await browser.close()}
