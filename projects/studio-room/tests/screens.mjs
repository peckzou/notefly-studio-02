import {launch} from './launch.mjs'
const {browser,page}=await launch()
try{
  await page.click("#enter")
for(const [width,height] of [[1440,900],[390,844],[1280,720],[820,1060],[320,568]]){
  await page.setViewportSize({width,height})
  console.log(width,await page.evaluate(()=>[document.documentElement.scrollWidth,document.body.scrollHeight,...[...document.querySelectorAll('header,.transport,.panel,.panelhead,.instruments')].filter(e=>e.clientWidth+1<e.scrollWidth).map(e=>e.className||e.tagName)]))
  await page.screenshot({path:'/tmp/room-'+width+'.png',fullPage:true})
}
} finally{await browser.close()}
