// Musical data and synthesis are shared by the realtime player and WAV render.
const SR=44100, banks=['A','B','C','D'], pitchNames=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
const nameOf=n=>pitchNames[n%12]+(Math.floor(n/12)-1)
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const voices={
  kick:'Deep Kick', punch:'Punch Kick', snare:'Tape Snare', clap:'Hand Clap',
  hat:'Closed Hat', open:'Open Hat', rim:'Wood Rim', shaker:'Shaker',
  bass:'Sub Bass', acid:'Saw Bass', ep:'Silk Keys', organ:'Warm Organ',
  pluck:'Glass Pluck', lead:'Mono Lead', pad:'Velvet Pad', bell:'FM Bell', guitar:'Jazz Guitar', tom:'Studio Tom',
  grand:'Concert Grand',felt:'Felt Piano',tine:'Tine Electric',reed:'Reed Electric',
  analog:'Twin Saw',square:'Pulse Keys',orbit:'Orbit FM',prism:'Prism Keys'
}
const channels=[
  ['Kick','drum','#fc9879','kick',60,94,0,9000,0,1],
  ['Snare','disc-3','#ffc46b','snare',60,74,-6,13000,8,1],
  ['Hi-Hat','triangle','#efdd80','hat',60,53,21,17500,3,1],
  ['Perc','audio-lines','#85d990','rim',60,67,-23,9800,14,1],
  ['Bass','guitar','#54dccb','bass',36,80,0,1500,0,3],
  ['Keys','piano','#72baff','ep',60,67,-10,8100,19,4],
  ['Lead','music-2','#b7a0ff','pluck',72,61,14,9700,26,2],
  ['Pad','waves','#f797c0','pad',60,45,0,3800,22,8]
]
const rackDefaults={low:0,mid:0,high:0,threshold:-5,ratio:9,attack:2,release:110,space:0,feedback:26,beats:3,vocal:82}
const rackRanges={low:[-12,12],mid:[-12,12],high:[-12,12],threshold:[-36,0],ratio:[1,20],attack:[1,100],release:[30,700],space:[0,50],feedback:[0,75],beats:[1,5],vocal:[0,100]}
function project(demo=true){
  const tracks=channels.map(([label,icon,color,voice,note,level,pan,cut,send,gate],i)=>({
    voice,note,level,pan,cut,send,gate,velocity:100,mute:false,solo:false,sample:null,
    banks:banks.map((_,b)=>{
      const row=Array(16).fill(null)
      if(!demo)return row
      const root=[48,45,41,43][b]
      const chord=[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,69]][b]
      const beat=(steps,notes=[note],velocity=102,len=gate)=>{
        for(const x of steps)row[x-1]={notes:[...notes],velocity,gate:len}
      }
      switch(i){
        case 0: beat([1,5,9,13]); if(b%2)beat([12],[60],74);break
        case 1: beat([5,13]); if(b===3)beat([15,16],[60],60);break
        case 2: beat([3,7,11,15]);beat([1,4,6,9,12,14,16],[60],55);break
        case 3: beat([4,10,12], [60],82);if(b>1)beat([15]);break
        case 4: beat([1,7,11],[root-12],105,2);beat([4,15],[root],83,1);break
        case 5: beat([1,7,11],chord,88,3);break
        case 6: [3,6,8,12,15].forEach((x,j)=>beat([x],[chord[[2,3,1,2,0][j]]+12],j%2?77:94));break
        case 7: beat([1,9],chord.slice(0,3),82);break
      }
      return row
    })
  }))
  return {version:1,name:demo?'Midnight Tide':'新建工程',bpm:108,swing:9,master:82,order:[0,1,2,3],tracks,rack:{...rackDefaults},vocal:null}
}
const isDrum=t=>t.voice==='tom'||Object.keys(voices).slice(0,8).includes(t.voice)
function readProject(o){
  const failed=()=>{throw Error('无法打开这个工程，请选择 Studio Room 工程文件')}
  const number=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi?x:failed()
  const list=(x,n)=>Array.isArray(x)&&x.length===n?x:failed()
  if(!o||o.version!==1||typeof o.name!=='string'||!o.name.trim())failed()
  const p=project(false)
  if(o.order!==undefined){
    if(!Array.isArray(o.order)||o.order.length<1||o.order.length>32)failed()
    p.order=o.order.map(b=>number(b,0,3))
  }
  for(const [key,[min,max]] of Object.entries(rackRanges)){
    if(o.rack?.[key]!==undefined)p.rack[key]=number(o.rack[key],min,max)
  }
  if(o.vocal){
    const data=o.vocal.data
    if(typeof data!=='string'||data.length>2900000)failed()
    let bytes
    try{bytes=atob(data).length}catch{failed()}
    if(!bytes||bytes>24*SR*2||bytes%2)failed()
    p.vocal={data}
  }
  p.name=o.name.trim().slice(0,64)
  p.bpm=number(o.bpm,40,240);p.swing=number(o.swing,0,65);p.master=number(o.master,0,100)
  list(o.tracks,8).forEach((src,i)=>{
    const t=p.tracks[i]
    if(!src||typeof src.voice!=='string'||(!Object.hasOwn(voices,src.voice)&&src.voice!=='sample'))failed()
    if(src.sample){
      const data=src.sample.data
      if(typeof data!=='string'||data.length>1100000||typeof src.sample.name!=='string')failed()
      let bytes
      try{bytes=atob(data).length}catch{failed()}
      if(!bytes||bytes>8*SR*2||bytes%2)failed()
      t.sample={name:src.sample.name.slice(0,64),data}
    }
    if(src.voice==='sample'&&!t.sample)failed()
    t.voice=src.voice;t.note=number(src.note,12,108);t.level=number(src.level,0,100);t.pan=number(src.pan,-100,100)
    t.cut=number(src.cut,80,20000);t.send=number(src.send,0,80);t.gate=number(src.gate,1,16)
    t.velocity=number(src.velocity??100,1,127)
    t.mute=src.mute===true;t.solo=src.solo===true
    t.banks=list(src.banks,4).map(r=>list(r,16).map(x=>{
      if(x===null)return null
      if(!Array.isArray(x?.notes)||!x.notes.length||x.notes.length>8)failed()
      if(x.voice!==undefined&&!Object.hasOwn(voices,x.voice))failed()
      return {...(x.voice?{voice:x.voice}:{}),notes:[...new Set(x.notes.map(n=>number(n,12,108)))],velocity:number(x.velocity,1,127),gate:number(x.gate,1,16)}
    }))
  })
  return p
}
const stepTime=p=>15/p.bpm
function positionTime(p,step){return (step+(step%2?p.swing/100:0))*stepTime(p)}
const audible=(p,i)=>!p.tracks[i].mute&&(!p.tracks.some(t=>t.solo)||p.tracks[i].solo)
const cache=new Map()
function tone(voice,n,long=false){
  const key=voice+n+(long?"-long":"")
  if(cache.has(key))return cache.get(key)
  const drum=isDrum({voice}),ratio=2**((n-60)/12),f=440*2**((n-69)/12)
  const length=drum?({hat:.13,snare:.4,clap:.39,open:.65,kick:.78,punch:.48,rim:.19,shaker:.18,tom:.85})[voice]:(long?6.4:3.4)
  const a=new Float32Array(Math.ceil(SR*length))
  let seed=308,lo=0,mid=0
  const sin=Math.sin,tau=2*Math.PI,ex=Math.exp
  for(let k=0;k<a.length;k++){
    const t=k/SR,x=t*tau*f,u=t*ratio
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const noise=seed/2147483648-1
    lo+=.15*(noise-lo);mid+=.65*(noise-mid)
    const high=noise-mid,band=mid-lo
    let v=0
    switch(voice){
      case 'kick':case 'punch':{
        const punch=voice==='punch'
        const body=sin(tau*((punch?55:47)*u+2.46*(1-ex(-u*64))))*ex(-t*(punch?11:6))
        v=.84*Math.tanh(1.6*body+.35*band*ex(-t*250))
        break
      }
      case 'tom':{
        const phase=tau*(145*u+.64*(1-ex(-40*u)))
        v=(.61*sin(phase)+.21*sin(1.58*phase)*ex(-4*t)+.35*band*ex(-65*t))*ex(-6*t)
        break
      }
      case 'snare':v=.58*band*ex(-t*15)+.35*sin(196*u*tau+1-ex(-t*91))*ex(-t*22);break
      case 'clap':v=band*(.52*ex(-t*13)+.45*ex(-(t%.012)*200)*(t<.038?1:0));break
      case 'hat':case 'open':v=(high*.81+.085*sin(u*6142*tau)*sin(u*2816*tau))*ex(-t*(voice==='hat'?55:8));break
      case 'rim':v=(.42*sin(582*u*tau)+.25*sin(1318*u*tau)+.18*noise)*ex(-t*39);break
      case 'shaker':v=(high+.23*band)*ex(-t*24)*Math.min(1,t*89);break
      case 'grand':case 'felt':{
        const soft=voice==='felt',tone=sin(x)+.47*sin(2.0006*x)+.21*sin(3.0025*x)*ex(-t)
        const bright=(.24*sin(4.007*x)+.18*sin(5.012*x)+.12*sin(6.02*x)+.1*sin(8.04*x))
        const hammer=band*ex(-t*115)
        v=.241*(tone+.49*sin(x*1.0012)+.22*sin(x*.9984)+(bright*ex(-2.1*t)+hammer*.42)*(soft?.2:1))*ex(-t*(soft?1.38:.79))*(.75+.25*ex(-3*t))
        break
      }
      case 'tine':v=.32*(sin(x+.92*ex(-t*4)*sin(x*3))+.14*sin(1.998*x)+.19*sin(6.98*x)*ex(-5*t))*(.88+.12*sin(t*33))*ex(-1.13*t);break
      case 'reed':v=.34*Math.tanh(1.45*sin(x)+.71*sin(2*x)*ex(-1.4*t)+.32*sin(3*x))*ex(-1.72*t);break
      case 'analog':case 'square':{
        let sum=0
        for(let h=1;h<=10&&h*f<21000;h+=voice==='square'?2:1)
          sum+=(sin(x*h)+sin(1.0041*x*h))/h*ex(-h*t*.54)
        v=.162*sum;break
      }
      case 'orbit':v=.32*sin(x+(1+.73*sin(10*t))*sin(1.997*x))*(.76+.24*sin(t*19))*ex(-.72*t);break
      case 'prism':v=.29*(sin(x)+.4*sin(1.5*x)+.53*sin(2.005*x))*(.6+.4*sin(17*t))*ex(-1.1*t);break
      case 'guitar':{
        const pluck=(sin(x)+.47*sin(2.001*x)+.19*sin(3.002*x)+.27*sin(4.007*x)+.11*sin(6.02*x))
        v=.245*(pluck+.34*sin(1.004*x)+.26*band*ex(-93*t)+.24*sin(7.02*x)*ex(-6*t))*ex(-1.32*t)
        break
      }
      case 'bass':v=.58*(sin(x)+.26*sin(x*2)+.085*sin(x*3))*ex(-.48*t);break
      case 'acid':v=.46*Math.tanh(sin(x)+.4*sin(x*2)+.32*sin(x*3)+.24*sin(x*4)+.17*sin(x*5))*ex(-.56*t);break
      case 'ep':v=.34*(sin(x+1.16*ex(-t*5)*sin(2*x))+.19*sin(2.001*x)+.09*sin(3.996*x)*ex(-4*t))*ex(-1.8*t);break
      case 'organ':v=.27*(sin(x)+.44*sin(2*x)+.27*sin(3*x)+.18*sin(4*x))*(.89+.11*sin(t*31));break
      case 'pluck':v=.35*(sin(x)+.22*sin(2*x)+.13*sin(3*x))*ex(-5.5*t);break
      case 'lead':v=.24*(sin(x+.035*sin(33*t))+sin(x*1.003)+.37*sin(2*x))*ex(-.95*t);break
      case 'pad':v=.17*(sin(.997*x)+sin(x*1.003)+.41*sin(2*x)+.18*sin(3*x))*(1-ex(-9*t))*ex(-.38*t);break
      case 'bell':v=.33*sin(x+2.3*ex(-3*t)*sin(3.52*x))*ex(-2*t);break
    }
    a[k]=v*Math.min(1,t*(drum?4800:250),(length-t)*80)
  }
  if(cache.size>39)cache.delete(cache.keys().next().value)
  cache.set(key,a)
  return a
}
function toSample(buffer,seconds=8){
  const source=new Float32Array(Math.min(Math.round(buffer.duration*SR),Math.floor(seconds*SR)))
  for(let c=0;c<buffer.numberOfChannels;c++){
    const data=buffer.getChannelData(c)
    for(let k=0;k<source.length;k++)source[k]+=data[Math.floor(k*buffer.sampleRate/SR)]/buffer.numberOfChannels
  }
  let peak=0
  for(const x of source)peak=Math.max(peak,Math.abs(x))
  if(peak<.0001)throw Error('未检测到音频信号')
  const pcm=Int16Array.from(source,n=>n/peak*25000)
  const bytes=new Uint8Array(pcm.buffer)
  let s=''
  for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(s)
}
const samples=new WeakMap()
function dataFor(track,n,long=false){
  if(track.voice!=='sample')return isDrum(track)?tone(track.voice,60):tone(track.voice,n,long)
  if(!samples.has(track.sample)){
    const bytes=Uint8Array.from(atob(track.sample.data),c=>c.charCodeAt(0))
    samples.set(track.sample,Float32Array.from(new Int16Array(bytes.buffer),x=>x/32768))
  }
  return samples.get(track.sample)
}
function mix(ctx,p,live=false){
  const master=ctx.createGain(),limit=ctx.createDynamicsCompressor(),echo=ctx.createDelay(2),feedback=ctx.createGain()
  limit.threshold.value=-5;limit.knee.value=4;limit.ratio.value=9;limit.attack.value=.002;limit.release.value=.11
  const filter=(type,hz)=>{
    const node=ctx.createBiquadFilter()
    node.type=type;node.frequency.value=hz;node.Q.value=.82
    return node
  }
  const bass=filter('lowshelf',140),mid=filter('peaking',1200),air=filter('highshelf',6500)
  master.connect(bass).connect(mid).connect(air).connect(limit).connect(ctx.destination)
  const ambience=ctx.createGain(),convolver=ctx.createConvolver(),vocalGain=ctx.createGain()
  vocalGain.connect(master)
  master.connect(convolver).connect(ambience).connect(bass)
  let hasRoom=false
  function buildRoom(){
    const impulse=ctx.createBuffer(2,Math.round(ctx.sampleRate*1.85),ctx.sampleRate)
    let seed=977
    for(let i=0;i<2;i++){
      const a=impulse.getChannelData(i)
      for(let k=0;k<a.length;k++){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0
        a[k]=(seed/2147483648-1)*Math.exp(-5*k/a.length)
      }
    }
    convolver.buffer=impulse;hasRoom=true
  }
  feedback.gain.value=.26
  echo.connect(feedback).connect(echo)
  echo.connect(master)
  const meters=[]
  if(live){
    const split=ctx.createChannelSplitter(2)
    limit.connect(split)
    for(let j=0;j<2;j++){
      const a=ctx.createAnalyser();a.fftSize=1024
      split.connect(a,j);meters.push(a)
    }
  }
  const nodes=p.tracks.map(()=>{
    const input=ctx.createBiquadFilter(),pan=ctx.createStereoPanner(),amp=ctx.createGain(),send=ctx.createGain()
    input.Q.value=-2
    input.connect(pan).connect(amp).connect(master)
    amp.connect(send).connect(echo)
    return {input,pan,amp,send}
  })
  const buffers=new WeakMap()
  // Only live channels need post-fader meters. Leave the offline graph untouched.
  const trackMeters=live?nodes.map(({amp})=>{
    const meter=ctx.createAnalyser()
    meter.fftSize=512;amp.connect(meter)
    return meter
  }):[]
  function sync(project,init=false){
    const set=(par,val)=>{if(live&&!init)par.setTargetAtTime(val,ctx.currentTime,.009);else par.value=val}
    set(master.gain,project.master/100)
    const rack=project.rack
    set(echo.delayTime,rack.beats*stepTime(project))
    set(feedback.gain,rack.feedback/100)
    set(bass.gain,rack.low);set(mid.gain,rack.mid);set(air.gain,rack.high)
    set(limit.threshold,rack.threshold);set(limit.ratio,rack.ratio)
    set(limit.attack,rack.attack/1000);set(limit.release,rack.release/1000)
    set(vocalGain.gain,project.tracks.some(t=>t.solo)?0:rack.vocal/100)
    if(!hasRoom&&rack.space)buildRoom()
    set(ambience.gain,rack.space/100)
    nodes.forEach(({input,pan,amp,send},i)=>{
      const t=project.tracks[i]
      set(input.frequency,t.cut);set(pan.pan,t.pan/100);set(amp.gain,audible(project,i)?(t.level/100)**1.5:0);set(send.gain,t.send/100)
    })
  }
  sync(p,true)
  function sound(track,i,n,velocity,at,duration=3.2){
    const data=dataFor(track,n,duration>3.2)
    if(!buffers.has(data)){
      const b=ctx.createBuffer(1,data.length,SR);b.copyToChannel(data,0);buffers.set(data,b)
    }
    const src=ctx.createBufferSource(),env=ctx.createGain()
    src.buffer=buffers.get(data)
    src.playbackRate.value=(isDrum(track)||track.voice==='sample')?2**((n-60)/12):1
    const sustain=isDrum(track)?data.length/SR/src.playbackRate.value:duration
    const gain=velocity/127
    env.gain.setValueAtTime(gain,at)
    const stop=at+sustain
    env.gain.setTargetAtTime(0,stop,track.voice==='pad'?.095:.022)
    src.connect(env).connect(nodes[i].input)
    src.start(at);src.stop(stop+.55)
    return ()=>{
      const now=Math.max(ctx.currentTime,at+.095)
      env.gain.cancelScheduledValues(now)
      env.gain.setTargetAtTime(0,now,.012)
      try{src.stop(now+.09)}catch{}
    }
  }
  function vocal(p,b,s,at){
    if(!p.vocal)return
    const data=dataFor({voice:'sample',sample:p.vocal})
    const bar=16*stepTime(p),inside=positionTime(p,s),offset=b*bar+inside
    if(offset>=data.length/SR)return
    if(!buffers.has(data)){
      const buffer=ctx.createBuffer(1,data.length,SR)
      buffer.copyToChannel(data,0);buffers.set(data,buffer)
    }
    const src=ctx.createBufferSource()
    src.buffer=buffers.get(data);src.connect(vocalGain)
    src.start(at,offset,bar-inside)
  }
  function play(p,b,s,at,click,first=false,vocalBar=b){
    if(first||s===0)vocal(p,vocalBar,s,at)
    p.tracks.forEach((track,i)=>{
      const cell=track.banks[b][s]
      if(!cell||!audible(p,i))return
      const source=cell.voice?{...track,voice:cell.voice}:track
      for(const note of cell.notes)sound(source,i,note,cell.velocity,at,cell.gate*stepTime(p)*.94)
    })
    if(click&&s%4===0){
      const osc=ctx.createOscillator(),g=ctx.createGain()
      osc.frequency.value=s===0?1480:960
      g.gain.setValueAtTime(.19,at);g.gain.exponentialRampToValueAtTime(.0001,at+.045)
      osc.connect(g).connect(master);osc.start(at);osc.stop(at+.05)
    }
  }
  function testSpeaker(side){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),stereo=ctx.createStereoPanner(),now=ctx.currentTime
    stereo.pan.value=side;osc.frequency.value=side<0?330:440
    gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.2,now+.02)
    gain.gain.exponentialRampToValueAtTime(.0001,now+.68)
    osc.connect(gain).connect(stereo).connect(master);osc.start();osc.stop(now+.7)
  }
  return {sync,play,sound,testSpeaker,meters,trackMeters,limit,close(){
    const now=ctx.currentTime
    master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(0,now,.006)
    setTimeout(()=>{limit.disconnect();convolver.disconnect();feedback.disconnect();echo.disconnect();nodes.forEach(c=>c.input.disconnect())},85)
  }}
}
function wave(buffer){
  const frames=buffer.length
  const data=new ArrayBuffer(44+frames*4),out=new DataView(data)
  const text=(k,s)=>[...s].forEach((c,j)=>out.setUint8(k+j,c.charCodeAt(0)))
  const int=(k,n)=>out.setUint32(k,n,true),short=(k,n)=>out.setUint16(k,n,true)
  text(0,'RIFF');int(4,frames*4+36);text(8,'WAVEfmt ');int(16,16);short(20,1);short(22,2)
  int(24,SR);int(28,SR*4);short(32,4);short(34,16);text(36,'data');int(40,frames*4)
  for(let j=0;j<2;j++){
    const ch=buffer.getChannelData(j)
    for(let i=0;i<frames;i++)out.setInt16(44+i*4+2*j,clamp(ch[i],-1,1)*32767,true)
  }
  return new Blob([data],{type:'audio/wav'})
}
async function renderBuffer(p,order,tail,whole=true){
  const bar=stepTime(p)*16
  const ctx=new OfflineAudioContext(2,Math.round((bar*order.length+(tail?2.5:0))*SR),SR)
  const graph=mix(ctx,p)
  order.forEach((b,j)=>{
    for(let s=0;s<16;s++)graph.play(p,b,s,j*bar+positionTime(p,s),false,false,whole?j:b)
  })
  return ctx.startRendering()
}
async function bounce(p,order,tail,whole=true){
  return wave(await renderBuffer(p,order,tail,whole))
}
