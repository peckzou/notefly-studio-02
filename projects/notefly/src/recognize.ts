/** Small printed-score reader for horizontal Western staves.
 * Detect five-line systems, then score stem-adjacent notehead templates on the
 * diatonic lattice. Candidate coordinates stay in source pixels until merging.
 */
type Mark = {x:number,y:number,midi:number}
type Staff = {top:number, gap:number, start:number, end:number, bass:boolean, marks:Mark[]}
export type Scan = {lines:number[][][], marks:Mark[], systems:number}
const midis = [0,2,4,5,7,9,11]
function pitch(step:number,bass:boolean) {
  const d=(bass?18:30)+step
  return (Math.floor(d/7)+1)*12+midis[d%7]
}
export function recognize(pixels:Uint8ClampedArray,w:number,h:number):Scan {
  const mask = new Uint8Array(w*h)
  const projection=new Uint32Array(h)
  let max=0
  for(let y=0;y<h;y++){
    for(let i=w*y;i<w*(y+1);i++){
      if (pixels[4*i+3]>128 && pixels[4*i]+pixels[4*i+1]*2+pixels[4*i+2]<698) {
        mask[i]=1
        projection[y]++
      }
    }
    max=Math.max(max,projection[y])
  }
  const at=(x:number,y:number)=>mask[Math.round(y)*w+Math.round(x)]||0
  const threshold=Math.max(w*.16,max*.38)
  const peaks:number[]=[]
  for(let y=0;y<h;y++){
    if(projection[y]<threshold)continue
    let weight=0,center=0
    while(y<h && projection[y]>=threshold){weight+=projection[y];center+=projection[y]*y;y++}
    peaks.push(center/weight)
  }
  const staves:Staff[]=[]
  for(let i=0;i+4<peaks.length;i++){
    const top=peaks[i],gap=(peaks[i+4]-top)/4
    if(gap<4||peaks.slice(i+1,i+4).some((y,k)=>Math.abs(y-top-gap*(k+1))>Math.max(.95,gap*.14)))continue
    let start=w, end=0
    for (let x=0;x<w;x++){
      let n=0
      for(let line=0;line<5;line++){
        const y=top+line*gap
        n+=Math.max(at(x,y),at(x,y-1),at(x,y+1))
      }
      if(n>=4){start=Math.min(start,x);end=x}
    }
    if(end-start<gap*7)continue
    const count=(x:number,y:number,dx:number,dy:number)=>{
      let n=0
      for(let j=0;j<dy*gap;j++)for(let k=0;k<dx*gap;k++)n+=at(x+k,y+j)
      return n/(gap*gap)
    }
    const under=count(start,top+4.25*gap,4.2,1.24)
    const above=count(start,top-1.35*gap,4.2,1.05)
    const center=count(start,top+.2*gap,3.8,3.5)
    const bass=above+under<.31 && center>1.4
    staves.push({top,gap,start,end,bass,marks:[]})
    i+=4
  }
  for(const staff of staves){
    const {top,gap:g,start,end,bass}=staff
    const black=(x:number,y:number)=>at(x,y)
    // Scan for a printed stem, allowing small breaks introduced by rasterization.
    const stems:{x:number,from:number,to:number}[]=[]
    const minX=Math.floor(start+3.15*g)
    const bottom = Math.min(h-1,top+8.6*g)
    for(let x=minX;x<=end;x++){
      for(let y=Math.max(0,Math.floor(top-4.6*g));y<bottom;y++){
        if(!at(x,y))continue
        const from=y
        while(y<bottom && (at(x,y)||(g>=13&&at(x,y+1)))) y++
        if(y-from<1.94*g)continue
        const prev=stems.findLast(s=>x-s.x<g*.22 && Math.abs(s.from-from)<g*.57 && Math.abs(s.to-y)<g*.57)
        if(prev){prev.x=(prev.x+x)/2;continue}
        stems.push({x,from,to:y})
      }
    }
    // Occupancy of four tilted strips and the contour discriminate noteheads
    // from isolated bars and beam fragments. Centre pixels may be white.
    function head(x:number,y:number){
      let filled=0,total=0,outer=0,open=0
      for(const row of [-.31,-.18,.18,.31]){
        const cy=y+g*row, cx=x-g*row*.44
        for(let i=-3;i<=3;i++){
          filled+=black(cx+i*g*.118,cy);total++
        }
        outer+=black(cx-.83*g,cy)+black(cx+.83*g,cy)
      }
      for(const offset of [-.16,0,.16]){
        for(const sign of [-1,1]){
          open+=black(x+offset*g,y+sign*.395*g-.4*offset*g)
          open+=black(x+sign*g*.465,y+g*(offset-.18*sign))
        }
      }
      const solid=filled/total
      const border=open/12
      if((solid<.67 && border<.57) || outer>=6)return 0
      return Math.max(solid,.8*border+.2*solid)-.038*outer
    }
    const accepted:{x:number,y:number,step:number,fit:number}[]=[]
    for(const stem of stems){
      for(const sign of [-1,1]){
        const x=stem.x+sign*g*.529
        const endpoint=sign===1?stem.from:stem.to
        const guesses:{x:number,y:number,step:number,fit:number}[]=[]
        for(let step=-6;step<=14;step++){
          const y=top+4*g-step*g/2
          if(y<stem.from-.51*g || y>stem.to+.51*g)continue
          const fit=head(x,y)
          if(fit>.63)guesses.push({x,y,step,fit})
        }
        if(!guesses.some(n=>Math.abs(n.y-endpoint)<g*.68))continue
        for(const hit of guesses.sort((a,b)=>b.fit-a.fit)){
          if(!accepted.some(n=>Math.abs(n.x-hit.x)<.76*g&&Math.abs(n.step-hit.step)<2))accepted.push(hit)
        }
      }
    }
    // Stemless whole notes have an empty, horizontal oval with a thick rim.
    for(let step=-4;step<=12;step++){
      const y=top+4*g-step*g/2
      for(let x=minX+g;x<end-g;x+=Math.max(1,g/9)){
        if(black(x,y-.17*g)||black(x,y+.17*g))continue
        if(!black(x-.58*g,y-.15*g)||!black(x+.58*g,y+.15*g))continue
        if(accepted.some(n=>Math.abs(n.x-x)<1.05*g&&Math.abs(n.step-step)<2))continue
        let matches=0
        for(const sign of [-1,1])for(const v of [-.21,-.1,.1,.21]){
          matches+=black(x+sign*.59*g,y+v*g)
          matches+=black(x+v*g,y+sign*.44*g)
        }
        if(matches>=13 && !black(x-.9*g,y-.14*g)&&!black(x+.9*g,y+.14*g)){
          accepted.push({x,y,step,fit:1})
          x+=g
        }
      }
    }
    staff.marks=accepted.map(n=>({x:n.x,y:n.y,midi:pitch(n.step,bass)}))
  }
  const lines:number[][][]=[]
  for(let i=0;i<staves.length;i++){
    const a=staves[i], b=staves[i+1]
    const marks=[...a.marks]
    if (b&&!a.bass&&b.bass&&Math.abs(b.start-a.start)<a.gap*1.7 && b.top-a.top<17*a.gap) {
      marks.push(...b.marks)
      i++
    }
    const groups:number[][]=[]
    let anchor=-Infinity
    for (const mark of marks.sort((x,y)=>x.x-y.x)){
      if(mark.x-anchor>1.18*a.gap){anchor=mark.x;groups.push([])}
      const keys=groups.at(-1)!
      if(!keys.includes(mark.midi))keys.push(mark.midi)
    }
    if(groups.length)lines.push(groups.map(chord=>chord.sort((x,y)=>x-y)))
  }
  return {lines,marks:staves.flatMap(s=>s.marks),systems:staves.length}
}
