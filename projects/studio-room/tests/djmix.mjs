import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH||'playwright-core')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.setDefaultTimeout(17000)
page.on('pageerror',e=>{errors.push(e.message);console.log(e.message,e.stack?.slice(0,440))})
page.on('console',e=>{if(e.type()==='error')console.log(e.text())})
const wait=ms=>page.waitForTimeout(ms)
const el=id=>page.locator('#'+id)
const hit=id=>page.click('#'+id)
const snap=async label=>{await page.mouse.move(0,0);await wait(180);await page.screenshot({path:'/tmp/dj-mix-'+label+'.png'})}
const range=(id,v)=>el(id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v)
const knob=async (id,to)=>{
  const n=el(id)
  if(!to){await n.dblclick();return}
  const {x,y,width,height}=await n.boundingBox(),dy=(+await n.getAttribute('aria-valuenow')-to)/(id==='filter0'?1.5:.46)
  await page.mouse.move(x+width/2,y+height/2);await page.mouse.down()
  await page.mouse.move(x+width/2,y+height/2+dy,{steps:3})
  await page.mouse.up()
}
try{
  await page.route('https://mix.test/**',route=>{
    const name=new URL(route.request().url()).pathname.substring(1)||'index.html'
    if(!/^[a-z]+\.(css|png|js|html)$/.test(name))return route.abort()
    return route.fulfill({body:readFileSync(new URL('../public/'+name,import.meta.url)),contentType:{css:'text/css',png:'image/png',js:'text/javascript',html:'text/html;charset=UTF-8'}[name.split('.').pop()]})
  })
  await page.goto('https://mix.test/#dj-mix',{timeout:45000})
  await page.waitForSelector('#mixDJ[aria-pressed=true]')
  for(const [w,h] of [[320,568],[390,844],[1280,720],[1440,900]]){
    await page.setViewportSize({width:w,height:h})
    await snap('home'+w)
    const dim=await el('dj').evaluate(n=>[n.clientWidth,n.scrollWidth,n.clientHeight,n.scrollHeight])
    console.log(w,dim)
    assert.ok(dim[1]<=dim[0]+1)
  }
  const items=await page.evaluate(()=>djMix.steps.map(({index,key,title,gauge,checkListen})=>({index,key,title,gauge,checkListen})))
  assert.equal(items.length,60)
  for(const {index:i,key,title,gauge,checkListen} of items.slice(0,-1)){
    console.log(i,key,title)
    assert.equal(await el('djTitle').textContent(),title)
    if(!checkListen)assert.equal(await page.locator('#dj .djTarget').getAttribute('id'),key)
    if(checkListen){
      if(i===33)await snap('beat')
    }else if(gauge){
      if(key==='trim1'){
        await snap('trim')
        const diff=parseFloat((await el('mixValue').evaluate(n=>n.previousSibling.textContent)).split('  ')[1])
        await range(key,-8-diff)
      }else if(['tempo1','cross','level1'].includes(key)){
        if(i===39)await snap('cross')
        await range(key,gauge.target)
      }else await knob(key,gauge.target)
    }else if(key.startsWith('wave')){
      const rect=await el(key).boundingBox()
      await page.mouse.click(rect.x+(key==='wave0'?rect.width/2:1),rect.y+rect.height/2)
    }else await hit(key)
    await page.waitForSelector('#djNext:enabled')
    await el('djNext').evaluate(e=>e.click())
  }
  await snap('live')
  await hit('mixDemo')
  await page.waitForFunction(()=>$('djTitle').textContent.includes('推到中央'))
  await snap('demo')
  await page.waitForFunction(()=>$('djTitle').textContent.includes('停 A'))
  await page.waitForSelector('#dj:not(.mixRunning)')
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('studio02.dj.mix.v1')).done.length),59)
  await hit('mixStart')
  for(let i=1;i<8;i++){
    await page.waitForFunction(i=>document.querySelectorAll('.mixSequence>div')[i]?.classList.contains('current'),i)
    await wait(120)
    if(i===7)await page.keyboard.press('q')
    else if(i===3)await knob('low0',-24)
    else if(i===4)await knob('low1',0)
    else{
      const v=[0,25,50,0,0,75,100][i]
      for(let j=v-20;j<=v;j+=5){await range('cross',j);await wait(85)}
    }
  }
  await page.waitForSelector('#reviewBar0')
  await snap('result')
  console.log('review',await page.locator('.djBox').textContent())
  assert.equal(await page.locator('.mixCheck.ok').count(),8)
  await hit('reviewBar3');await page.waitForSelector('#reviewBar3.playing')
  await wait(250);await hit('reviewBar3')
  const event=page.waitForEvent('download')
  await hit('mixDownload')
  await (await event).saveAs('/tmp/dj-mix-show.wav')
  const wav=readFileSync('/tmp/dj-mix-show.wav')
  assert.equal(wav.readUInt16LE(22),2)
  assert.equal(wav.length-44,wav.readUInt32LE(28)*16)
  for(let bar=0;bar<8;bar++){
    let peak=0
    const length=wav.readUInt32LE(28)*2
    for(let offset=44+bar*length;offset<44+(bar+1)*length;offset+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(offset)))
    assert.ok(peak>1000&&peak<32767,'bar '+bar+' peak '+peak)
  }
  await hit('dismissDJ');await hit('guidedDJ')
  assert.ok(await el('djReset').isVisible())
  assert.equal(await el('djTitle').textContent(),'先只听 A 盘')
  await hit('mixDJ');await hit('mixReview');await hit('dismissDJ')
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('studio02.dj.mix.v1')).done.length),60)
  await hit('djClose');await hit('openDJ');await hit('mixDJ')
  await hit('djChapter5');await hit('djJump46')
  await page.waitForSelector('#djNext:enabled')
  assert.deepEqual(errors,[])
  console.log('60 mix steps, demo, scored performance, replay, 16s stereo file, independent progress and chapter jumps OK')
}catch(e){
  console.log(await page.locator('.djMission').textContent({timeout:2000}).catch(()=>''));await snap('error');throw e
}finally{await browser.close()}
