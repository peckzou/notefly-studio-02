import type { Cue, Sound } from './ear'

let engine:AudioContext | undefined
let bus:GainNode | undefined
let job = 0

// One bus per question. Fading a bus also cancels notes scheduled in the future.
export function silence() {
  job++
  if(bus && engine) {
    const old = bus
    old.gain.setTargetAtTime(0,engine.currentTime,.006)
    window.setTimeout(()=>old.disconnect(),60)
    bus = undefined
  }
}
function channel() {
  engine ??= new AudioContext()
  if(engine.state!=='running') void engine.resume().catch(()=>{})
  bus = engine.createGain()
  bus.gain.value=.85
  bus.connect(engine.destination)
  return {ctx:engine,out:bus}
}
function synth(ctx:AudioContext, out:GainNode, midi:number, at:number, duration:number, voice:Sound, volume=1) {
  const f = 440 * 2**((midi-69)/12)
  const profiles = {
    piano:[[1,1],[2.001,.48],[3.002,.19],[4.008,.11],[5.02,.064],[6.05,.021],[7.06,.037],[.998,.17]],
    bell:[[1,1],[2.003,.38],[3,.1],[4.13,.13],[5.38,.06],[6.69,.05]],
    wood:[[1,1],[3.98,.28],[9.8,.08],[2,.065]]
  }
  profiles[voice].forEach(([multiple,gain],i)=>{
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    const strength=.235*gain*volume
    const life = Math.max(.065, duration / (i>0&&voice==='piano' ? 1+i*.23 : 1))
    osc.frequency.value=f*multiple
    env.gain.setValueAtTime(0,at)
    env.gain.linearRampToValueAtTime(strength,at+.008)
    env.gain.exponentialRampToValueAtTime(strength*(voice==='wood' ? .22 : .48),at+.28*life)
    env.gain.exponentialRampToValueAtTime(strength*.08,at+.86*life)
    env.gain.linearRampToValueAtTime(0,at+life)
    osc.connect(env).connect(out)
    osc.start(at)
    osc.stop(at+life+.01)
  })
}
export async function perform(cues:Cue[], voice:Sound, onBeat:(cue:Cue|null)=>void, done:()=>void) {
  silence()
  const token=job
  const {ctx,out}=channel()
  if(ctx.state !== 'running') await ctx.resume()
  if (token!==job) return
  const base=ctx.currentTime
  for(const c of cues) synth(ctx,out,c.midi,base+c.at,c.duration,c.voice??voice,c.gain)
  const last=cues.at(-1)!
  let previous:Cue|null=null
  function frame(){
    if(token!==job)return
    const t=ctx.currentTime-base
    const cue=cues.find(c=>t>=c.at && t<c.at+c.duration) ?? null
    if(cue!==previous){previous=cue;onBeat(cue)}
    if(t >= last.at+last.duration){ done();return }
    requestAnimationFrame(frame)
  }
  frame()
}
export function fanfare(kind:'win'|'hit'|'boost'|'miss'|'sample',voice:Sound='bell'){
  silence()
  if(typeof AudioContext==='undefined')return
  const {ctx,out}=channel()
  const notes={win:[60,64,67,72,76,79,84],boost:[76,81,84,88],hit:[76,84],miss:[62,57],sample:[65,69,72]}[kind]
  const now=ctx.currentTime
  notes.forEach((n,i)=>synth(ctx,out,n,now+.025+.105*i,kind==='sample'?.68:.42,kind==='miss'?'wood':voice))
}

export function strike(keys:number[]) {
  if(typeof AudioContext==='undefined')return
  engine ??=new AudioContext()
  if(engine.state!=='running')void engine.resume().catch(()=>{})
  const out=engine.createGain()
  out.gain.value=.7 / Math.sqrt(keys.length)
  out.connect(engine.destination)
  const time=engine.currentTime+.01
  for(const key of keys)synth(engine,out,key,time,.67,'piano')
  window.setTimeout(()=>out.disconnect(),850)
}
