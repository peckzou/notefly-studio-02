import {readFileSync} from 'node:fs'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH||'playwright-core')
const html=readFileSync(new URL('../dist/Studio-Room.html',import.meta.url),'utf8')
export async function launch(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
  await page.route('https://studio.test/**',route=>route.fulfill({body:html,contentType:'text/html;charset=UTF-8'}))
  await page.goto('https://studio.test/',{timeout:45000})
  return {browser,page,errors}
}
