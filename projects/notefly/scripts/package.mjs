// Produce an installable web build and a portable, fully inlined local copy.
import {readFileSync, writeFileSync, readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'

const read = file => readFileSync('dist/'+file,'utf8')
const write = (file,text) => writeFileSync('dist/'+file,text)
const data = (file,mime) => 'data:'+mime+';base64,'+readFileSync('dist/'+file).toString('base64')
const libs = ['react','react-dom','scheduler','lucide-react','pdfjs-dist','@fontsource-variable/nunito','@fontsource/lilita-one']
const notices = [...libs.map(lib => lib+'\n'+readFileSync('node_modules/'+lib+'/LICENSE','utf8')),
  'ZCOOL KuaiLe (subset)\n'+read('ZCOOL-LICENSE.txt'), 'Bravura glyph outlines\n'+read('Bravura-LICENSE.txt')].join('\n\n')
write('NOTICES.txt',notices)
const assets = readdirSync('dist/assets').map(file=>'assets/'+file)
const html = read('index.html')
const icon = data('note.svg','image/svg+xml')
const jsFile = assets.find(f=>f.endsWith('.js'))
const cssFile = assets.find(f=>f.endsWith('.css'))
let script = read(jsFile).replaceAll('/note.svg',icon).replace(/<\/script/gi,'<\\/script')
for (const module of assets.filter(f=>f.endsWith('.mjs'))) {
  script=script.replaceAll('/'+module, data(module,'text/javascript'))
}
const styles = read(cssFile).replaceAll('/valley.svg',data('valley.svg','image/svg+xml'))
  .replace(/\/assets\/[\w.-]+\.webp/g,url=>data(url.slice(1),"image/webp"))
  .replace(/\/assets\/[\w.-]+\.woff2?/g,url=>data(url.slice(1),'font/'+url.split('.').pop()))
const standalone = html
  .replace(/<link rel="(manifest|apple-touch-icon)".*?>/g,'')
  .replace('/note.svg',icon)
  .replace(/<script type="module" .*?<\/script>/,()=>'<script type="module">'+script+'</script>')
  .replace(/<link rel="stylesheet" .*?>/,()=>'<style>'+styles+'</style>')
  .replace('</body>',()=>'<template id="licenses">'+notices.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>')
write('NoteFly.html',standalone)

const files = ['index.html', 'valley.svg', 'note.svg', 'icon-192.png','icon-512.png','manifest.webmanifest', ...assets]
const hash = createHash('sha256')
for (const file of files) hash.update(readFileSync('dist/'+file))
const name = 'notefly-'+hash.digest('hex').slice(0,12)
write('sw.js',`const NAME=${JSON.stringify(name)}
const SHELL=${JSON.stringify(files.map(f=>'/'+f))}
self.addEventListener('install', event=>{
  event.waitUntil(caches.open(NAME).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()))
})
self.addEventListener('activate', event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('notefly-') && k!==NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
})
self.addEventListener('fetch', event=>{
  const u = new URL(event.request.url)
  if(event.request.method!=='GET'||u.origin!==location.origin)return
  const key = u.pathname==='/' ? '/index.html' : u.pathname
  if(SHELL.includes(key))event.respondWith(caches.open(NAME).then(cache=>cache.match(key)).then(hit=>hit||fetch(event.request)))
})
`)
