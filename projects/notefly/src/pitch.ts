export type Observation = {midi:number, cents:number}
export const frequencyOf = (midi:number) => 440 * Math.pow(2,(midi-69)/12)

// YIN difference function, cumulative mean normalization and sub-sample interpolation.
// Limit the search to monophonic singing / instrument fundamentals, roughly C2 to C6.
export function detect(samples:Float32Array, rate:number, scratch = new Float32Array(samples.length/2)):Observation|null {
  const min = Math.max(2,Math.floor(rate/1120))
  const max = Math.min(scratch.length-2,Math.floor(rate/61))
  const size = samples.length - max - 1
  let energy=0
  for (let i=0;i<size;i++) energy+=samples[i]*samples[i]
  if(energy/size < .000089) return null
  let sum=0
  scratch[0]=1
  for (let lag=1;lag<=max+1;lag++) {
    let d=0
    for(let i=0;i<size;i++) {
      const delta = samples[i] - samples[i+lag]
      d+=delta*delta
    }
    sum+=d
    scratch[lag]=sum>0 ? d*lag/sum : 1
    const j=lag-1
    if(j>=min && scratch[j]<.13 && scratch[j-1]>scratch[j] && scratch[j+1]>=scratch[j]){
      const a=scratch[j-1]-scratch[j], b=scratch[j+1]-scratch[j]
      const refined=j + .5*(a-b)/(a+b)
      const value=69 + 12*Math.log2(rate/refined/440)
      const midi=Math.round(value)
      return {midi,cents:Math.round((value-midi)*100)}
    }
  }
  return null
}
export function distance(obs:Observation,target:number,exact:boolean) {
  const delta=(obs.midi-target)*100+obs.cents
  return exact ? delta : delta-1200*Math.round(delta/1200)
}
export class Hold {
  private since = 0
  private key = -1
  private last = 0
  reset(){ this.key=-1 }
  update(obs:Observation|null, now:number, target:number, exact:boolean) {
    if (!obs || Math.abs(obs.cents)>45) {
      if(now-this.last > 90) this.reset()
      return {progress:0}
    }
    if (obs.midi!==this.key || now-this.last>155) {
      this.since=now
      this.key=obs.midi
    }
    this.last=now
    const good = Math.abs(distance(obs,target,exact))<=45
    const progress=Math.min(1,(now-this.since)/(good?235:825))
    return {progress, verdict:progress===1 ? good : undefined}
  }
}
