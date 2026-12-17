// Two independent transports share one Web Audio clock. Times are in source seconds,
// tempo and phase are expressed on each track's beat grid.
const DjAudio=(()=>{
  const wrap=(x,n)=>((x%n)+n)%n
  function track(buffer,bpm,name,artist,kind){
    const data=buffer.getChannelData(0),right=buffer.getChannelData(buffer.numberOfChannels-1)
    const peaks=new Float32Array(Math.min(60000,Math.ceil(buffer.duration*230)))
    let power=0
    for(let i=0;i<data.length;i++){
      power+=data[i]*data[i]+right[i]*right[i]
      const col=Math.floor(i*peaks.length/data.length)
      peaks[col]=Math.max(peaks[col],Math.abs(data[i]),Math.abs(right[i]))
    }
    const rmsDb=10*Math.log10(Math.max(1e-12,power/(2*data.length)))
    return {buffer,base:bpm,name,artist,kind,peaks,offset:0,rmsDb}
  }
  function composition(side){
    const s=project(false)
    s.order=[0,0,1,2,1,2,3,2]
    s.bpm=side?126:120;s.swing=side?3:0;s.master=75
    s.rack.space=9
    const t=s.tracks
    t[0].voice=side?'punch':'kick';t[1].voice=side?'clap':'snare'
    t[4].voice=side?'acid':'bass';t[4].level=side?59:80
    t[5].voice=side?'reed':'ep';t[6].voice=side?'bell':'pluck'
    t[6].level=51;t[5].level=53;t[7].level=32
    for(let b=0;b<4;b++){
      const put=(r,at,n,v,g=1)=>{t[r].banks[b][at]={notes:[].concat(n),velocity:v,gate:g}}
      const root=side?[41,41,36,43][b]:[36,36,41,43][b]
      const chord=root===41?[57,60,64,65]:root===43?[55,59,62,65]:[55,59,60,64]
      for(let j=0;j<16;j+=4){
        put(0,j,60,j?110:123)
        if(j%8===4)put(1,j,60,side?105:88)
        put(2,j+2,60,j===14?76:90)
        if(b||side)put(2,j+3,60,43)
        if(side)put(4,j+2,root+(j===12?7:0),105,2)
      }
      if(!side){
        put(4,0,root,90,3);put(4,6,root+12,93,2);put(4,10,root,113,3)
        put(3,3,60,86);put(3,11,60,91)
      }else{put(3,5,60,88);put(3,15,60,68)}
      for(const pos of side?[1,7,11]:[2,10])put(5,pos,chord,side?70:83,side?2:3)
      if(b>0){
        const line=side?[72,76,79,81]:[76,79,74,72]
        ;(side?[3,6,10,14]:[0,4,9,14]).forEach((at,i)=>put(6,at,line[(i+b)%4],87,2))
        if(b===2)put(7,0,chord.slice(0,3),66,12)
        if(b===3)for(const x of [12,14,15])put(1,x,60,60+2*x)
      }
    }
    return s
  }
  let catalog
  function originals(){
    if(!catalog)catalog=Promise.all([0,1].map(async i=>{
      const song=composition(i)
      // Cut the faster original slightly sharp. Varispeed at matched BPM then
      // places both records in tune without stretching the user's own audio.
      const correction=12*Math.log2(song.bpm/120)
      if(correction)for(const t of song.tracks){
        if(isDrum(t))continue
        for(const cell of t.banks.flat())if(cell)cell.notes=cell.notes.map(n=>n+correction)
      }
      return track(await renderBuffer(song,song.order,false),song.bpm,i?'Neon Steps':'Palm Drive',i?'Disco House':'Deep House',i)
    })).catch(err=>{catalog=null;throw err})
    return catalog
  }
  function bus(ctx,value=1){
    const g=ctx.createGain();g.gain.value=value;return g
  }
  const ramp=(param,val,t)=>param.setTargetAtTime(val,t,.006)
  class Deck{
    constructor(owner,index,record){
      this.owner=owner;this.i=index;this.ctx=owner.ctx
      const ctx=this.ctx
      this.input=bus(ctx);this.vol=bus(ctx);this.monitor=bus(ctx,0);this.output=bus(ctx)
      this.filters=[['lowshelf',220],['peaking',1150],['highshelf',5100],['lowpass',20000],['highpass',20]].map(([type,freq])=>{
        const filter=ctx.createBiquadFilter();filter.type=type
        filter.frequency.value=freq;filter.Q.value=type==='peaking'?.75:-1
        return filter
      })
      const last=this.filters.reduce((prev,current)=>prev.connect(current),this.input)
      this.meter=ctx.createAnalyser();this.meter.fftSize=1024
      last.connect(this.vol).connect(this.meter).connect(this.output).connect(owner.main)
      last.connect(this.monitor).connect(owner.listen)
      this.load(record)
    }
    get now(){return this.ctx.currentTime}
    get beat(){return 60/this.track.base}
    get duration(){return this.track.buffer.duration}
    get rate(){return this.bpm/this.track.base}
    get running(){return !!this.node&&this.now>=this.start}
    get waiting(){return !!this.node&&this.now<this.start}
    get playing(){return !!this.node}
    position(t=this.now){
      const x=this.offset+(this.node?Math.max(0,t-this.start)*this.rate:0)
      if(this.loop)return this.loop.from+wrap(x-this.loop.from,this.loop.to-this.loop.from)
      return wrap(x,this.duration)
    }
    beats(t=this.now){return (this.position(t)-this.track.offset)/this.beat}
    load(record){
      this.stop();this.track={...record}
      this.bpm=record.base;this.start=0;this.offset=0;this.cue=record.offset;this.loop=null
      this.level=84;this.trim=0;this.eq=[0,0,0];this.filter=0;this.syncAudio()
    }
    syncAudio(){
      ramp(this.input.gain,10**(this.trim/20),this.now)
      this.eq.forEach((v,i)=>ramp(this.filters[i].gain,v,this.now))
      ramp(this.filters[3].frequency,20000*Math.pow(.014,Math.max(0,-this.filter)/100),this.now)
      ramp(this.filters[4].frequency,20*Math.pow(170,Math.max(0,this.filter)/100),this.now)
      ramp(this.vol.gain,(this.level/100)**1.6,this.now)
    }
    stop(){
      if(!this.node)return
      this.offset=this.position()
      const old=this.node
      ramp(old.gain.gain,0,this.now)
      old.src.stop(this.now+.02)
      this.node=null
    }
    play(t=this.now,position=this.position()){
      this.stop()
      const src=this.ctx.createBufferSource(),gain=bus(this.ctx,0)
      this.offset=wrap(position,this.duration);this.start=t
      src.buffer=this.track.buffer;src.playbackRate.value=this.rate;src.loop=true
      if(this.loop){src.loopStart=this.loop.from;src.loopEnd=this.loop.to}
      src.connect(gain).connect(this.input)
      this.node={src,gain}
      gain.gain.setTargetAtTime(1,t,.0015)
      src.start(t,this.offset)
    }
    seek(value,keepPlaying=this.playing){
      this.stop();this.loop=null;this.offset=wrap(value,this.duration)
      if(keepPlaying)this.play()
    }
    changeSpeed(bpm){
      const pos=this.position()
      if(this.waiting)this.stop()
      this.offset=pos;this.start=this.now
      this.bpm=clamp(bpm,this.track.base*.8,this.track.base*1.2)
      if(this.node)this.node.src.playbackRate.setValueAtTime(this.rate,this.now)
    }
    sync(other){
      this.changeSpeed(other.bpm)
      if(!other.running)return
      const nearest=Math.round((this.beats()-other.beats())/4)*4
      this.seek(this.track.offset+(other.beats()+nearest)*this.beat)
    }
    launch(other,period=4){
      if(!other.running)return this.play(this.now,this.cue)
      this.changeSpeed(other.bpm);this.loop=null
      const beats=other.beats()
      const wait=(Math.floor(beats/period+1)*period-beats)*60/other.bpm
      this.play(this.now+wait,this.cue)
    }
    setLoop(n){
      const pos=this.position(),running=this.playing
      const former=this.loop
      this.stop();this.loop=null
      if(n&&former?.beats!==n){
        const length=n*this.beat
        const at=this.track.offset+Math.floor((pos-this.track.offset)/this.beat+.0001)*this.beat
        const from=clamp(former?.from??at,0,Math.max(0,this.duration-length))
        const to=Math.min(this.duration,from+length)
        this.loop={from,to,beats:n}
        this.offset=from+wrap(pos-from,to-from)
      }
      if(running)this.play()
    }
    // Short overlapping grains read forwards or backwards at the hand's speed.
    scrub(delta,speed){
      const before=this.position(),buffer=this.track.buffer,hz=buffer.sampleRate
      this.offset=wrap(before+delta,this.duration)
      const time=this.now
      if(time-(this.grainTime??-1)<.012||Math.abs(delta)<.0005)return
      this.grainTime=time
      const rate=clamp(Math.abs(speed),.25,3.5),len=Math.ceil(hz*.064*rate)
      const grain=this.ctx.createBuffer(buffer.numberOfChannels,len,hz)
      for(let c=0;c<buffer.numberOfChannels;c++){
        const input=buffer.getChannelData(c),out=grain.getChannelData(c)
        let index=Math.floor(before*hz)
        for(let i=0;i<len;i++){
          out[i]=input[wrap(index,buffer.length)]
          index+=Math.sign(delta)
        }
      }
      const src=this.ctx.createBufferSource(),gain=bus(this.ctx,0)
      src.buffer=grain;src.playbackRate.value=rate
      gain.gain.linearRampToValueAtTime(.48,time+.007)
      gain.gain.linearRampToValueAtTime(0,time+.063)
      src.connect(gain).connect(this.input);src.start()
    }
  }
  class Mixer{
    constructor(ctx,records){
      this.ctx=ctx;this.main=bus(ctx,.82);this.listen=bus(ctx,.78);this.masterOut=bus(ctx)
      this.safety=ctx.createDynamicsCompressor()
      this.safety.threshold.value=-4;this.safety.ratio.value=16;this.safety.knee.value=2;this.safety.attack.value=.002
      this.main.connect(this.safety).connect(this.masterOut).connect(ctx.destination)
      this.listen.connect(ctx.destination)
      this.decks=records.map((record,i)=>new Deck(this,i,record))
      this.cross(50);this.headphones(-1)
    }
    cross(value){
      this.x=clamp(value,0,100)
      const angle=this.x*Math.PI/200
      this.decks.forEach((d,i)=>ramp(d.output.gain,i?Math.sin(angle):Math.cos(angle),this.ctx.currentTime))
    }
    headphones(i){
      this.pfl=i
      // Preview replaces the local speaker feed only. Recording always taps main.
      ramp(this.masterOut.gain,i===-1?1:0,this.ctx.currentTime)
      this.decks.forEach((d,j)=>ramp(d.monitor.gain,i===j?1:0,this.ctx.currentTime))
    }
    phase(){
      const [a,b]=this.decks,t=this.ctx.currentTime
      return wrap(b.beats(t)-a.beats(t)+2,4)-2
    }
    stop(){this.decks.forEach(d=>d.stop())}
    close(){
      this.stop();this.masterOut.disconnect();this.listen.disconnect()
      this.safety.disconnect();this.main.disconnect()
    }
    // PCM capture is post-EQ, post-fader, before the local cue switch.
    startTake(onLimit){
      if(this.take)return
      const ctx=this.ctx,processor=ctx.createScriptProcessor(2048,2,2)
      const take=this.take={processor,blocks:[],size:0,peak:0}
      processor.onaudioprocess=e=>{
        if(this.take!==take)return
        const l=e.inputBuffer.getChannelData(0),r=e.inputBuffer.getChannelData(1)
        const block=new Int16Array(l.length*2)
        for(let i=0;i<l.length;i++){
          take.peak=Math.max(take.peak,Math.abs(l[i]),Math.abs(r[i]))
          block[i*2]=Math.round(clamp(l[i],-1,1)*32767)
          block[i*2+1]=Math.round(clamp(r[i],-1,1)*32767)
        }
        take.size+=l.length;take.blocks.push(block)
        if(take.size>=ctx.sampleRate*180)onLimit()
      }
      this.safety.connect(processor)
      processor.connect(ctx.destination)
    }
    finishTake(setSeconds=0){
      const take=this.take
      if(!take)return null
      this.take=null
      this.safety.disconnect(take.processor);take.processor.disconnect();take.processor.onaudioprocess=null
      if(take.peak<.0001||!take.size)return null
      const header=new ArrayBuffer(44),view=new DataView(header)
      const rate=this.ctx.sampleRate
      if(setSeconds){
        // The four-count is routed only to the monitor. Locate the first kick
        // after the quiet count-in, allowing for callback and device latency.
        const body=new Int16Array(take.size*2)
        let cursor=0
        for(const data of take.blocks){body.set(data,cursor);cursor+=data.length}
        let first=Math.floor(rate*1.6)
        while(first<take.size&&Math.max(Math.abs(body[2*first]),Math.abs(body[2*first+1]))<32)first++
        if(first>=take.size)return null
        first=Math.max(0,first-96)
        take.size=Math.round(setSeconds*rate)
        const content=new Int16Array(take.size*2)
        content.set(body.subarray(2*first,2*(first+take.size)))
        const end=Math.min(take.size,body.length/2-first)
        for(let i=0;i<Math.min(256,end);i++){
          content[(end-i)*2-2]*=i/256
          content[(end-i)*2-1]*=i/256
        }
        take.blocks=[content]
      }
      for(const [pos,str] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])
        for(let i=0;i<str.length;i++)view.setUint8(pos+i,str.charCodeAt(i))
      for(const [pos,x] of [[4,36+take.size*4],[16,16],[24,rate],[28,rate*4],[40,take.size*4]])view.setUint32(pos,x,true)
      for(const [pos,x] of [[20,1],[22,2],[32,4],[34,16]])view.setUint16(pos,x,true)
      return {blob:new Blob([header,...take.blocks],{type:'audio/wav'}),duration:take.size/rate}
    }
  }
  return {Mixer,track,originals,wrap,composition}
})()
