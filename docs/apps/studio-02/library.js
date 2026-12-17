// The shelf has its own database so existing active drafts remain compatible.
// List metadata without reading recorded PCM or embedded samples into memory.
const studioLibrary=(()=>{
  const dialog=$('dialog')
  let opening
  function database(){
    if(!opening){
      opening=new Promise((resolve,reject)=>{
        const request=indexedDB.open('studio02-works',1)
        request.onupgradeneeded=()=>{
          request.result.createObjectStore('entries',{keyPath:'id'})
          request.result.createObjectStore('media')
        }
        request.onerror=()=>reject(request.error)
        request.onsuccess=()=>{
          const connection=request.result
          connection.onversionchange=()=>{connection.close();opening=null}
          resolve(connection)
        }
      }).catch(error=>{opening=null;throw error})
    }
    return opening
  }
  async function transact(mode,operation){
    const connection=await database()
    return new Promise((resolve,reject)=>{
      const tx=connection.transaction(['entries','media'],mode)
      tx.onabort=()=>reject(tx.error)
      try{
        const request=operation(tx.objectStore('entries'),tx.objectStore('media'))
        tx.oncomplete=()=>resolve(request.result)
      }catch(error){
        tx.abort()
        reject(error)
      }
    })
  }
  function save(details,data){
    const id=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
    const entry={...details,id,created:Date.now()}
    return transact('readwrite',(entries,media)=>{
      entries.add(entry)
      return media.add(data,id)
    })
  }
  function saveRecording(result,name,score){
    return save({kind:'audio',name,score,duration:result.duration},result.blob)
  }
  function element(parent,tag,style,value){
    const node=document.createElement(tag)
    node.className=style
    if(value!==undefined)node.textContent=value
    parent.append(node)
    return node
  }
  function action(parent,icon,label,onClick){
    const button=desk.button(parent,label,onClick)
    button.insertAdjacentHTML('afterbegin',svg(icon))
    return button
  }
  function open(){
    if(capture||gear.recording||dialog.open||$('dj').open||$('academy').open)return
    explorer.stop()
    halt(false)
    desk.closeTool()
    autoSave()
    modal('我的作品','<div id="shelf"></div>',[])
    const shelf=$('shelf')
    dialog.style.setProperty("--room-photo", "url("+JSON.stringify($("hall").querySelector("img").src)+")")
    let sourceUrl,player,selected
    function stop(){
      player?.pause()
      player?.remove()
      if(sourceUrl)URL.revokeObjectURL(sourceUrl)
      player=null
      sourceUrl=null
      selected=null
    }
    dialog.addEventListener('close',stop,{once:true})
    const courses=element(shelf,'div','courseLinks')
    function course(icon,title,key,steps,launch){
      let count=0
      try{
        const record=JSON.parse(localStorage.getItem(key))
        count=record?.done?.length??steps.filter(s=>Object.hasOwn(record?.answers||{},s.id)).length
      }catch{}
      const button=action(courses,icon,title,()=>{
        dialog.close()
        launch()
      })
      element(button,'small','',count+' / '+steps.length)
      button.style.setProperty('--done',100*count/steps.length+'%')
    }
    course('piano','第一首作品','studio02.firstSong.1',firstSong.steps,()=>lessons.open())
    course('disc-3','打碟基础','studio02.dj.v1',djCourse.steps,()=>djStudio.open())
    course('sliders-horizontal','混音精练','studio02.dj.mix.v1',djMix.steps,()=>djStudio.open(null,true))
    const form=element(shelf,'form','shelfForm')
    const title=element(form,'input','')
    title.setAttribute('aria-label','工程副本名称')
    title.maxLength=64
    title.value=p.name
    title.required=true
    const store=action(form,'save','存一份工程',()=>{})
    store.id='storeProject'
    const status=element(shelf,'div','shelfStatus','工程副本和 DJ 录音保存在此浏览器。')
    status.setAttribute('role','status')
    const list=element(shelf,'div','workList')
    const date=new Intl.DateTimeFormat('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})
    function ask(row,label,fn){
      const previous=list.querySelector('.workConfirm')
      previous?.remove()
      const confirm=element(row,'div','workConfirm')
      element(confirm,'span','',label)
      desk.button(confirm,'取消',()=>confirm.remove())
      desk.button(confirm,'确定',async event=>{
        event.currentTarget.disabled=true
        try{await fn()}catch{status.textContent='操作失败，请检查浏览器存储后重试。'}
        finally{confirm.remove()}
      })
    }
    function render(entry){
      const song=entry.kind==='project'
      const row=element(list,'div','workItem')
      const art=element(row,'i',song?'workSong':'workSet')
      art.innerHTML=svg(song?'piano':'disc-3')
      const details=element(row,'div','workDetails')
      element(details,'b','',entry.name)
      const score=Number.isInteger(entry.score)?' · '+entry.score+'/8':''
      const info=song?entry.bpm+' BPM · '+entry.bars+' 小节':entry.duration.toFixed(1)+' 秒'+score
      element(details,'small','',date.format(entry.created)+' · '+info)
      const buttons=element(row,'div','workActions')
      const fetchData=()=>transact('readonly',(_,media)=>media.get(entry.id))
      function use(icon,label,fn){
        return action(buttons,icon,label,async event=>{
          const button=event.currentTarget
          button.disabled=true
          try{
            const data=await fetchData()
            if(!data)throw Error()
            if(dialog.open&&row.isConnected)await fn(data)
          }catch{status.textContent='无法读取此作品，请重新打开作品列表。'}
          finally{button.disabled=false}
        })
      }
      if(song){
        use('folder-open','打开',data=>ask(row,'用此版本替换草稿？可撤销。',()=>{
          replaceProject(readProject(data))
          dialog.close()
          workflowUI.open(1)
        }))
        use('disc-3','上 A 盘',data=>{
          const copy=readProject(data)
          dialog.close()
          djStudio.open(copy)
        })
      }else{
        use('play','回听',async blob=>{
          const same=selected===entry.id
          stop()
          if(same)return
          selected=entry.id
          sourceUrl=URL.createObjectURL(blob)
          player=element(row,'audio','workPlayer')
          player.controls=true
          player.src=sourceUrl
          await player.play()
        })
      }
      use('download',song?'工程':'WAV',data=>{
        if(song)download(new Blob([JSON.stringify(data)],{type:'application/json'}),'.studio.json',data.name)
        else download(data,'.wav',entry.name+'-'+entry.created)
      })
      desk.button(buttons,'删除',()=>ask(row,'删除这份本机作品？',async()=>{
        await transact('readwrite',(entries,media)=>{
          entries.delete(entry.id)
          return media.delete(entry.id)
        })
        if(selected===entry.id)stop()
        await refreshList()
      }))
    }
    async function refreshList(){
      const items=await transact('readonly',entries=>entries.getAll())
      if(!shelf.isConnected)return
      stop()
      list.replaceChildren()
      items.sort((a,b)=>b.created-a.created).forEach(render)
      if(!items.length)element(list,'p','shelfEmpty','保存当前工程，或在 DJ 台完成一次录音。')
    }
    form.onsubmit=async e=>{
      e.preventDefault()
      const name=title.value.trim()
      if(!name){title.focus();return}
      store.disabled=true
      try{
        const snapshot=readProject({...p,name})
        await save({kind:'project',name,bpm:snapshot.bpm,bars:snapshot.order.length},snapshot)
        await refreshList()
        status.textContent='已保存「'+name+'」 · 当前草稿可继续编辑。'
      }catch{status.textContent='保存失败，请检查可用空间或下载工程。'}
      finally{store.disabled=false}
    }
    refreshList().catch(()=>{status.textContent='浏览器存储不可用，请从编曲台下载工程。'})
  }
  bind('myWorks',open)
  return {saveRecording}
})()
