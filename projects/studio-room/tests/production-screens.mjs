import {launch} from './launch.mjs'
const {page,browser,errors}=await launch()
try{
 const snap=async name=>{await page.mouse.move(0,0);await page.waitForTimeout(200);await page.screenshot({path:'/tmp/room-'+name+'.png'})}
 const click=sel=>page.click(sel)
 await snap('new')
 await click('#workflow');await snap('flow')
 await click('#phase1');await snap('order')
 await click('#closeTray');await click('#changeView')
 await snap('control')
 await click('#workflow');await click('#phase2');await snap('mixdown')
 await click('#closeTray');await click('#changeView')
 await page.setViewportSize({width:390,height:844})
 await snap('phone')
 await click('#workflow');await click('#phase3')
 await snap('mobile-flow')
 console.log(errors)
}finally{await browser.close()}
