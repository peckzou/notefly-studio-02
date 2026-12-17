import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
const get=name=>readFileSync(new URL(name,import.meta.url),'utf8')
let html=get('index.html').replace('<link rel="stylesheet" href="studio.css">',()=>'<style>'+get('studio.css')+'</style>')
html=html.replace('<link rel="stylesheet" href="flow.css">',()=>'<style>'+get('flow.css')+'</style>')
html=html.replace('<link rel="stylesheet" href="learn.css">',()=>'<style>'+get('learn.css')+'</style>')
html=html.replace('<link rel="stylesheet" href="dj.css">',()=>'<style>'+get('dj.css')+'</style>')
html=html.replace(/src="(\w+\.png)"/g,(_,file)=>'src="data:image/png;base64,'+readFileSync(new URL(file,import.meta.url)).toString('base64')+'"')
html=html.replace(/<script src="(\w+\.js)"><\/script>/g,(_,file)=>'<script>'+get(file)+'</script>')
mkdirSync('dist',{recursive:true})
html+='\n<!--\n'+get('LICENCE-lucide.txt')+'\n-->'
writeFileSync('dist/Studio-Room.html',html)
writeFileSync('dist/Studio-02-Visual.html',html.replace('<body>','<body data-workbench>'))

writeFileSync('dist/Studio-02-Learn.html',html.replace('<body>','<body data-learn>'))

writeFileSync('dist/Studio-02-DJ.html',html.replace('<body>','<body data-dj>'))
writeFileSync('dist/Studio-02-DJ-Mix.html',html.replace('<body>','<body data-dj-mix>'))

// Serve only the web assets in the dedicated preview directory.
mkdirSync('public',{recursive:true})
for(const name of ['index.html','studio.css','engine.js','icons.js','studio.js','room.js','path.js','gear.js','walk.js','delivery.js','flow.js','flow.css','learn.js','course.js','learn.css','djengine.js','djcourse.js','djmix.js','mixcoach.js','library.js','dj.js','dj.css','machines.png','deliveries.png','hall.png','room.png','producer.png','LICENCE-lucide.txt']){
  copyFileSync(name,'public/'+name)
}
