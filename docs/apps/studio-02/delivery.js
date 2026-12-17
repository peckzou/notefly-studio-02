// Standard MIDI File type 1. Notes are expanded into song order, including swing.
function makeMidi(project){
  const ppq=480
  const u16=n=>[n>>>8&255,n&255],u32=n=>[...u16(n>>>16),...u16(n)]
  const bytes=s=>[...new TextEncoder().encode(s)]
  function ticks(n){
    const a=[n&127]
    while((n>>>=7)>0)a.unshift((n&127)|128)
    return a
  }
  const chunks=[]
  function track(name,events){
    const title=bytes(name)
    const body=[0,255,3,...ticks(title.length),...title]
    let last=0
    events.sort((a,b)=>a.at-b.at||(a.sort||0)-(b.sort||0))
    for(const evt of events){
      body.push(...ticks(evt.at-last),...evt.data)
      last=evt.at
    }
    body.push(...ticks(Math.max(0,project.order.length*4*ppq-last)),255,47,0)
    chunks.push(new Uint8Array([...bytes('MTrk'),...u32(body.length),...body]))
  }
  const tempo=Math.round(60000000/project.bpm)
  track('Tempo',[
    {at:0,data:[255,81,3,...u32(tempo).slice(1)]},{at:0,data:[255,88,4,4,2,24,8]},
    ...project.order.map((b,i)=>({at:i*ppq*4,data:[255,6,1,65+b]}))
  ])
  const kit={kick:36,punch:35,snare:38,hat:42,open:46,rim:37,clap:39,tom:47,shaker:70}
  const gm={bass:38,acid:39,ep:4,tine:4,reed:5,organ:16,pluck:10,guitar:26,analog:81,square:80,lead:80,pad:89,bell:14}
  project.tracks.forEach((t,i)=>{
    const events=[{at:0,sort:-2,data:[192+i,gm[t.voice]??0]}]
    project.order.forEach((b,j)=>t.banks[b].forEach((evt,s)=>{
      if(!evt)return
      const voice=evt.voice||t.voice,drum=Object.hasOwn(kit,voice),ch=drum?9:i
      const at=4*j*ppq+Math.round((s+(s%2?project.swing/100:0))*ppq/4)
      const end=Math.min((project.order.length*4)*ppq,at+Math.round(ppq/4*(drum?.5:evt.gate*.94)))
      for(const n of evt.notes){
        const pitch=voice==='tom'?(n<60?43:n>60?50:47):drum?kit[voice]:n
        events.push({at,data:[144+ch,pitch,evt.velocity]},{at:end,sort:-1,data:[128+ch,pitch,0]})
      }
    }))
    track(channels[i][0],events)
  })
  return new Blob([new Uint8Array([...bytes('MThd'),...u32(6),0,1,...u16(chunks.length),...u16(ppq)]),...chunks],{type:'audio/midi'})
}
// Store uncompressed WAVs sequentially. Avoid building one huge JS buffer.
function makeArchive(){
  const table=Uint32Array.from({length:256},(_,c)=>{
    for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1
    return c>>>0
  })
  const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
  const parts=[],directory=[]
  let offset=0,count=0
  async function add(filename,blob){
    const name=new TextEncoder().encode(filename)
    let crc=0xffffffff
    const reader=blob.stream().getReader()
    while(true){
      const {done,value}=await reader.read()
      if(done)break
      for(let i=0;i<value.length;i++)crc=table[(crc^value[i])&255]^(crc>>>8)
    }
    const common=[20,0,0,8,0,0,0,0,33,0,...u32(~crc),...u32(blob.size),...u32(blob.size),...u16(name.length),0,0]
    const header=new Uint8Array([80,75,3,4,...common,...name])
    parts.push(header,blob)
    directory.push(new Uint8Array([80,75,1,2,20,0,...common,0,0,0,0,0,0,0,0,0,0,...u32(offset),...name]))
    count++;offset+=header.length+blob.size
  }
  function finish(){
    const end=new Uint8Array([80,75,5,6,0,0,0,0,...u16(count),...u16(count),...u32(directory.reduce((s,b)=>s+b.length,0)),...u32(offset),0,0])
    return new Blob([...parts,...directory,end],{type:'application/zip'})
  }
  return {add,finish}
}
async function packageSong(song,progress){
  const archive=makeArchive()
  const putText=(name,s)=>archive.add(name,new Blob([s],{type:'text/plain;charset=utf-8'}))
  const order=song.order
  const plan=order.map(i=>banks[i]).join(' ')
  const names=[]
  await putText('Project.studio.json',JSON.stringify(song))
  await archive.add('Notes.mid',makeMidi(song))
  progress('正在导出整曲混音')
  await archive.add('Mix.wav',await bounce(song,order,false))
  const dry=clone(song)
  dry.rack={...rackDefaults,ratio:1,vocal:100}
  dry.master=100
  dry.vocal=null
  for(const t of dry.tracks)Object.assign(t,{pan:0,level:92,cut:20000,send:0,mute:true,solo:false})
  for(let i=0;i<8;i++){
    const track=dry.tracks[i],name=channels[i][0]
    if(track.sample){
      const data=dataFor({...track,voice:'sample'})
      await archive.add('Samples/'+name+'.wav',wave({length:data.length,getChannelData:()=>data}))
    }
    if(!order.some(b=>track.banks[b].some(Boolean)))continue
    progress('正在导出分轨 · '+name)
    track.mute=false
    await archive.add('Tracks/0'+(i+1)+'-'+name+'.wav',await bounce(dry,order,false))
    names.push(name)
    track.mute=true
  }
  if(song.vocal){
    progress('正在导出独立人声')
    dry.vocal=song.vocal
    await archive.add('Tracks/09-Vocal.wav',await bounce(dry,order,false))
    const data=dataFor({voice:'sample',sample:song.vocal})
    await archive.add('Samples/Vocal.wav',wave({length:data.length,getChannelData:()=>data}))
    names.push('Vocal')
  }
  await putText('Readme.txt',[song.name,'','4/4    '+song.bpm+' BPM    '+order.length+' bars    44.1 kHz / 16-bit PCM',plan,'',
    '在音乐软件中新建工程，设好上方速度。把 Tracks 内的 WAV 分别放在独立轨道，起点都对齐第 1 小节。请关闭自动拉伸。',
    'Tracks 包括所有有素材的音轨，保留静音轨素材，使用统一电平、居中声像，关闭混音效果。Mix.wav 是实时混音的参考成品，单独试听即可。',
    'Notes.mid 包含速度、段落标记、力度及音高。导入后请在软件中重新指定乐器和采样。鼓组使用通用 MIDI 映射。',
    'Project.studio.json 可在 Studio 02 继续打开。Samples 保留工程采样和独立人声（如有）。',
    '',names.join(' / '),'','Place each file in Tracks on its own track, aligned to bar 1. Disable warping. Use Mix.wav as a separate reference. Reassign instruments when importing Notes.mid.'].join('\r\n'))
  return archive.finish()
}
