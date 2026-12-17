import {message, type Message} from './Language'
import pdfUrl from 'pdfjs-dist/build/pdf.min.mjs?url'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { recognize } from './recognize'
import { format, type SheetPage, type Song } from './score'

function raster(width:number,height:number) {
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(width)
  canvas.height=Math.round(height)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  ctx.fillStyle='white'
  ctx.fillRect(0,0,width,height)
  return {canvas,ctx}
}
function analyze({canvas,ctx}:ReturnType<typeof raster>):SheetPage {
  const w=canvas.width,h=canvas.height
  const result=recognize(ctx.getImageData(0,0,w,h).data,w,h)
  const thumb=raster(1250,h*1250/w)
  thumb.ctx.drawImage(canvas,0,0,thumb.canvas.width,thumb.canvas.height)
  const source=thumb.canvas.toDataURL('image/jpeg',.86)
  canvas.width=thumb.canvas.width=0
  return {source,text:result.lines.map(format).join('\n')}
}
export async function importSong(files:File[],notify:(status:Message)=>void):Promise<Song>{
  const pages:SheetPage[]=[]
  const title=files[0].name.replace(/\.[^.]+$/,'')
  for(const file of files) {
    if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){
      const pdf:typeof import('pdfjs-dist')=await import(/* @vite-ignore */ pdfUrl)
      pdf.GlobalWorkerOptions.workerSrc=workerUrl
      const task=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true,useWasm:false})
      try{
        const doc=await task.promise
        for(let n=1;n<=doc.numPages;n++){
          notify(message('正在读谱 · 第 {0} / {1} 页',n,doc.numPages))
          const page=await doc.getPage(n)
          const normal=page.getViewport({scale:1})
          const viewport=page.getViewport({scale:Math.min(2020/normal.width,3050/normal.height)})
          const drawing=raster(viewport.width,viewport.height)
          await page.render({canvas:drawing.canvas,viewport}).promise
          pages.push(analyze(drawing))
          page.cleanup()
          await new Promise(r=>setTimeout(r,0))
        }
      }finally{await task.destroy()}
    } else {
      notify(message('正在读谱 · 第 {0} 页',pages.length+1))
      const img=await createImageBitmap(file)
      const scale=Math.min(2020/img.width,3050/img.height,3)
      const drawing=raster(img.width*scale,img.height*scale)
      drawing.ctx.drawImage(img,0,0,drawing.canvas.width,drawing.canvas.height)
      img.close()
      pages.push(analyze(drawing))
      await new Promise(r=>setTimeout(r,0))
    }
  }
  return {title,length:8,pages}
}

export function library(song?:Song):Promise<Song|undefined> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('NoteFlyScores',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('scores')
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      const db=request.result
      const tx=db.transaction('scores',song?'readwrite':'readonly')
      const store=tx.objectStore('scores')
      const op=song?store.put(song,'current'):store.get('current')
      tx.oncomplete=()=>{db.close();resolve(song||op.result)}
      tx.onabort=()=>{db.close();reject(tx.error)}
    }
  })
}
