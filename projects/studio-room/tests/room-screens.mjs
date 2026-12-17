import {launch} from './launch.mjs'
const {browser,page}=await launch()
try{
  await page.click('#changeView')
const snap=async name=>{await page.mouse.move(2,2);await page.waitForTimeout(130);await page.screenshot({path:'/tmp/room-'+name+'.png',fullPage:true})}
await snap('lounge')
await page.click('#pin-mixer')
await snap('mix')
await page.click('#closeTray')
await page.click('#pin-piano')
await snap('piano')
await page.click('#closeTray')
for(const [width,height] of [[1280,720],[390,844],[820,1060],[320,568]]){
  await page.setViewportSize({width,height})
  await snap('lounge'+width)
  if(width===390){await page.click('#showTools');await snap('nav');await page.click('#closeTray')}
  console.log(width,await page.evaluate(()=>[document.documentElement.scrollWidth,document.body.scrollHeight,document.querySelector('#scene').clientWidth]))
}
}finally {await browser.close()}
