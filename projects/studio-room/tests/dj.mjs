import {launch} from './launch.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {page,browser,errors}=await launch()
page.setDefaultTimeout(20000)
const click=id=>page.click('#'+id)
const el=id=>page.locator('#'+id)
const wait=ms=>page.waitForTimeout(ms)
const snap=async name=>{await page.mouse.move(0,0);await wait(200);await page.screenshot({path:'/tmp/dj-'+name+'.png'})}
const setValue=(id,v)=>el(id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v)
async function scratch(angles){
  const {x,y,width,height}=await el('disc0').boundingBox()
  const move=(a,steps=1)=>page.mouse.move(x+width*(.5+.38*Math.cos(a)),y+height*(.5+.38*Math.sin(a)),{steps})
  await move(angles[0]);await page.mouse.down()
  for(const a of angles.slice(1))await move(a,6)
  await page.mouse.up()
}
async function dial(id,dy){
  const {x,y,width,height}=await el(id).boundingBox()
  await page.mouse.move(x+width/2,y+height/2);await page.mouse.down()
  await page.mouse.move(x+width/2,y+height/2+dy,{steps:6});await page.mouse.up()
}
try{
  await page.goto('https://studio.test/#dj')
  await page.waitForSelector('#disc0')
  for(const [label,width,height] of [['small',1280,720],['desktop',1440,900]]){
    await page.setViewportSize({width,height});await snap(label)
    console.log(label,await el('dj').evaluate(n=>[n.clientHeight,n.scrollHeight,n.clientWidth,n.scrollWidth,n.textContent.includes('undefined')]))
  }
  const steps=await page.evaluate(()=>djCourse.steps.map(s=>[s.index,s.key,s.title,s.checkListen]))
  assert.equal(steps.length,55)
  for(const [i,key,title,listen] of steps){
    console.log(i,key,title)
    assert.equal(await el('djTitle').textContent(),title)
    if(!listen)assert.equal(await page.locator('#dj .djTarget').getAttribute('id'),key)
    if(i===0){
      const {x,y,width,height}=await el('cross').boundingBox()
      await page.mouse.move(x+width/2,y+height/2);await page.mouse.down()
      await page.mouse.move(x+1,y+height/2,{steps:5});await page.mouse.up()
    }else if(listen){
      if(i===28)await snap('aligned')
    }else if(key==='tap'){
      await page.evaluate(async()=>{for(let j=0;j<5;j++){document.getElementById('tap').click();await new Promise(r=>setTimeout(r,500))}})
    }else if(key==='wave1'){
      const box=await el(key).boundingBox()
      await page.mouse.click(box.x+box.width/8,box.y+box.height/2)
    }else if(key==='disc0')await scratch(i===18?[0,.6]:i===19?[.6,0]:[0,.7,0])
    else if(key==='level0')await setValue(key,i===3?50:85)
    else if(key==='tempo1'){
      await setValue(key,120.5)
      assert.ok(await el('djNext').isDisabled())
      for(let j=0;j<5;j++)await click('less1')
      assert.equal(await el('bpmDJ1').textContent(),'120.0')
    }
    else if(key==='cross'){
      const v={29:0,39:50,42:100,48:50,51:100}[i]
      assert.notEqual(v,undefined)
      if(i>=48){
        for(let j=v-45;j<=v;j+=5){await setValue(key,j);await wait(175)}
        if(i===51)await wait(1300)
      }else await setValue(key,v)
    }else if(key==='filter0'&&i===36)await dial(key,-33)
    else if(i===37||i===41||i===50)await el(key).dblclick()
    else if(key.startsWith('low'))await dial(key,55)
    else if(key==='download'){
      const event=page.waitForEvent('download')
      await click(key);await (await event).saveAs('/tmp/dj-performance.wav')
      const wav=readFileSync('/tmp/dj-performance.wav')
      assert.equal(wav.subarray(0,4).toString(),'RIFF')
      assert.equal(wav.readUInt16LE(22),2)
      assert.equal(wav.length-44,wav.readUInt32LE(40))
      let peak=0
      for(let at=44;at<wav.length;at+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(at)))
      const duration=(wav.length-44)/wav.readUInt32LE(28)
      console.log('stereo mix',duration,'peak',peak)
      assert.ok(duration>5&&peak>2000)
    }else{
      await click(key)
      if(key==='replay')await page.waitForFunction(()=>!!document.querySelector('#replay svg rect'))
      if(i===45||i===49)await wait(600)
    }
    await page.waitForSelector('#djNext:enabled')
    await click('djNext')
  }
  assert.ok(await el('djGuide').isHidden())
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('studio02.dj.v1')).done.length),55)
  await click('djClose');await click('openDJ');await click('resumeDJ')
  assert.equal(await el('djTitle').textContent(),steps[44][2])
  await click('record');await click('djNext');await click('play0');await wait(420)
  await click('djStop')
  assert.equal(await el('djTitle').textContent(),steps[44][2])
  assert.ok(await el('djReset').isEnabled())
  assert.ok(await el('replay').isEnabled())
  await click('djChapter4');await click('djJump28')
  await page.waitForSelector('#djNext:enabled')
  assert.deepEqual(errors,[])
  console.log('All 55 steps, download and resume OK')
}catch(e){
  console.log(await page.evaluate(()=>[document.getElementById('djAction')?.textContent,document.getElementById('djHint')?.textContent,document.querySelector('#dj .djTarget')?.id]))
  await snap('error')
  throw e
}finally{await browser.close()}
