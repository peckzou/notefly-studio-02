// Foot-space of the scene, measured on the 1586 by 992 background.
// A visibility graph around the corners keeps walking routes smooth and leaves
// the doorway between the piano lid and the glass open.
function studioFloor(){
  const outline=[
    [483,948],[543,812],[510,692],[498,578],[439,548],[332,537],[366,520],[423,515],[488,489],[596,436],
    [798,435],[813,459],[887,471],[915,426],[923,385],[952,381],[974,414],[982,468],[1098,482],[1434,547],
    [1459,570],[1430,631],[1280,614],[1208,609],[1154,623],[1163,707],[1113,741],[1117,936]
  ]
  const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
  function contains([x,y]){
    let inPoly=false
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [x1,y1]=outline[i],[x2,y2]=outline[j]
      if((y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1)inPoly=!inPoly
    }
    return inPoly
  }
  function clear(a,b){
    const n=Math.ceil(distance(a,b)/3)
    for(let i=1;i<n;i++)if(!contains(a.map((x,k)=>x+(b[k]-x)*i/n)))return false
    return true
  }
  const nodes=[[402,530],[471,533],[526,549],[577,465],[697,455],[820,489],[908,508],[940,492],[941,436],[941,400],[1018,501],[1087,520],[1189,547],[1375,565],[1122,605],[1106,704],[1082,748],[814,654],[603,780],[617,903],[1000,885]]
  const edges=nodes.map(a=>nodes.map(b=>clear(a,b)?distance(a,b):Infinity))
  function snap(target){
    if(contains(target))return target
    let best=nodes[0]
    for(const p of nodes)if(distance(p,target)<distance(best,target))best=p
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length]
      const d=b.map((x,k)=>x-a[k])
      const f=Math.min(1,Math.max(0,((target[0]-a[0])*d[0]+(target[1]-a[1])*d[1])/(d[0]**2+d[1]**2)))
      const pt=a.map((x,k)=>x+d[k]*f)
      for(const offset of [[2,2],[-2,-2],[2,-2],[-2,2]]){
        const q=offset.map((v,j)=>pt[j]+v)
        if(contains(q)&&distance(q,target)<distance(best,target))best=q
      }
    }
    return best
  }
  function walk(a,b){
    b=snap(b)
    if(clear(a,b))return [b]
    const n=nodes.length
    const cost=nodes.map(c=>clear(a,c)?distance(a,c):Infinity),prev=Array(n).fill(-1)
    const done=new Set()
    for(let step=0;step<n;step++){
      let i=-1
      for(let j=0;j<n;j++)if(!done.has(j)&&cost[j]<(i<0?Infinity:cost[i]))i=j
      if(i<0)break
      done.add(i)
      for(let j=0;j<n;j++)if(cost[j]>cost[i]+edges[i][j]){
        cost[j]=cost[i]+edges[i][j];prev[j]=i
      }
    }
    let i=-1,best=Infinity
    for(let j=0;j<n;j++){
      const total=cost[j]+distance(nodes[j],b)
      if(total<best&&clear(nodes[j],b)){i=j;best=total}
    }
    if(i<0)return []
    const path=[b]
    while(i>=0){path.unshift(nodes[i]);i=prev[i]}
    return path
  }
  return {walk,snap,clear,distance,contains,nodes}
}
