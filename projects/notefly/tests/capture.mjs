import { chromium } from 'playwright-core'
const browser = await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
const page = await browser.newPage()
page.on('pageerror',console.error)
page.on('console',msg => { if (msg.type()==='error') console.error(msg.text()) })
await page.goto('http://localhost:3000/')
await page.waitForSelector('.answer-tray')
await page.evaluate(() => document.fonts.ready)
for(const dim of process.argv.slice(2)){
  let [width,height] = dim.split('x').map(Number)
  await page.setViewportSize({width,height})
  await page.waitForTimeout(250)
  await page.screenshot({path:'/tmp/shot'+dim+'.png',fullPage:true})
}
await browser.close()
