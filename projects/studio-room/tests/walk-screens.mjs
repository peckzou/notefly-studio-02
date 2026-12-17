import {launch} from './launch.mjs'
const {browser,page,errors}=await launch()
try{
  const snap=async name=>{await page.mouse.move(0,0);await page.waitForTimeout(240);await page.screenshot({path:'/tmp/room-'+name+'.png'})}
  await snap('walk')
  await page.click('#way-booth')
  await page.waitForTimeout(1900)
  console.log('booth',await page.evaluate(()=>explorer.pos))
  await snap('booth')
  await page.keyboard.press('Escape')
  await page.click('#way-grand')
  await page.waitForTimeout(1900)
  await snap('grand')
  await page.keyboard.press('Escape')
  await page.setViewportSize({width:390,height:844})
  await snap('walk-mobile')
  await page.click('#showTools')
  await snap('walk-list')
  console.log(errors)
}finally{await browser.close()}
