import assert from 'node:assert/strict'
import {launch} from './launch.mjs'
import {readFileSync} from 'node:fs'
const {browser,page,errors}=await launch()
try{
  await page.route('https://studio.test/**',async route=>{
    const name=new URL(route.request().url()).pathname.slice(1)||'index.html'
    if(!/^[a-z]+\.(css|png|js|html)$/.test(name))return route.abort()
    const contentType={css:'text/css',png:'image/png',js:'text/javascript',html:'text/html;charset=UTF-8'}[name.split('.').at(-1)]
    await route.fulfill({body:readFileSync(new URL('../public/'+name,import.meta.url)),contentType})
  })
  await page.goto('https://studio.test/')
  const snap=async name=>{
    await page.mouse.move(0,0)
    await page.waitForTimeout(180)
    await page.screenshot({path:'/tmp/room-'+name+'.png'})
  }
  await page.waitForFunction(()=>explorer.active&&$('figure').firstElementChild.naturalWidth>0)
  await snap('full')
  await page.click('#prop-booth')
  await page.waitForFunction(()=>desk.tool==='booth')
  await snap('vocal')
  await page.click('#closeTray')
  await page.click('#way-grand')
  await page.waitForFunction(()=>desk.tool==='synth')
  await page.keyboard.down('a');await page.keyboard.down('d');await page.keyboard.down('g')
  await snap('concert')
  await page.keyboard.up('g');await page.keyboard.up('d');await page.keyboard.up('a')
  await page.click('#closeTray')
  await page.click('#way-eq')
  await page.waitForFunction(()=>desk.tool==='rack')
  await page.click('#roomPlay')
  await page.waitForFunction(()=>cursor>0&&meterBuffer.some(x=>Math.abs(x)>.001))
  await snap('rack')
  await page.click('#roomStop')
  await page.click('#closeTray')
  await page.click('#way-desk')
  await page.waitForFunction(()=>$('walkWorld').hidden)
  await page.click('#roomKey64')
  await page.click('#obj-screen')
  assert.ok(await page.isVisible('#studio'))
  await page.click('#backRoom')
  await page.click('#changeView')
  assert.ok(await page.isVisible('#walkWorld'))
  assert.deepEqual(errors,[])
  console.log('Separate HTML, CSS, JS, art, equipment and audio verified')
}finally{await browser.close()}
