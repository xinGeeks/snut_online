import {referenceRoutes} from '../data/reference-layout.js'
import {courtyardLanes,courtyardLinks,driveOffset,ringRoads,courts,tracks,metresPerUnit} from '../data/spatial.js'
import {createSpatialIndex,inBounds} from './spatial.js'

// Meet the actual travel lanes, keeping the parking bays on the outside.
const [northJunction,southJunction]=courtyardLanes.map(lane=>lane.drive[0])
export const surfaceRoads=[
  ...referenceRoutes,...courtyardLinks,
  [6,northJunction,[732.6,512.7],[714.5,398.2]],
  [6,northJunction,[685.5,529.3]],
  [6,northJunction,[735,569],southJunction],
  [6,[699.45,603],southJunction]
]

// The same three sets of centre lines are painted by ground.js. Streets
// beyond the campus driving area are scenery only.
export const campusRoads=[
  ...surfaceRoads.map(([width,...points])=>({width,points})),
  ...courtyardLanes.map(({width,drive})=>({
    width:width-2*driveOffset,points:drive
  })),
  ...ringRoads.map(([x,z,w,d])=>{
    const dx=w>d?w/2:0,dz=d>w?d/2:0
    return {width:Math.min(w,d),points:[[x-dx,z-dz],[x+dx,z+dz]]}
  })
]
// Reserve the full road surface for placement of trees, lamps and kerbs.
// A segment can be omitted to test its own roadside details against junctions.
export function createPavingIndex(skipStart,skipEnd){
  const paving=createSpatialIndex()
  for(const {points,width} of [...campusRoads,...courtyardLanes]){
    for(let i=1;i<points.length;i++){
      if(points[i-1]===skipStart&&points[i]===skipEnd)continue
      const [x,z]=points[i-1],[u,v]=points[i]
      paving.block((u+x)/2,(v+z)/2,Math.hypot(u-x,v-z)+width,width,Math.atan2(z-v,u-x))
    }
  }
  return paving
}

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
function project(p,{a,b}){
  const u=b[0]-a[0],v=b[1]-a[1]
  return Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v)))
}

// Split at true crossings. The traced centre lines also contain small gaps
// at T junctions. Bridge those explicitly so every join is collision tested.
function splitRoads(roads){
  const segments=[],links=[]
  for(const {points,width} of roads)for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    if(distance(a,b)>1e-6)segments.push({a,b,width,cuts:new Set([0,1])})
  }
  function join(end,line,width){
    const t=project(end,line),p=mix(line.a,line.b,t)
    if(distance(end,p)>1.65)return
    line.cuts.add(t)
    links.push({a:end,b:p,width})
  }
  for(let i=0;i<segments.length;i++)for(let j=0;j<i;j++){
    const p=segments[i],q=segments[j]
    const [x,z]=p.a,[X,Z]=q.a
    const u=p.b[0]-x,v=p.b[1]-z,U=q.b[0]-X,V=q.b[1]-Z
    const det=u*V-v*U
    if(Math.abs(det)>1e-9){
      const t=((X-x)*V-(Z-z)*U)/det,s=((X-x)*v-(Z-z)*u)/det
      if(t>=0&&t<=1&&s>=0&&s<=1){
        p.cuts.add(t);q.cuts.add(s)
        continue
      }
    }
    const width=Math.min(p.width,q.width)
    join(p.a,q,width);join(p.b,q,width)
    join(q.a,p,width);join(q.b,p,width)
  }
  for(const {a,b,width,cuts} of segments){
    // Keep the usable part of a long street on either side of an obstacle.
    const n=Math.ceil(distance(a,b)/3)
    for(let i=1;i<n;i++)cuts.add(i/n)
    let start=a
    for(const t of [...cuts].sort((x,y)=>x-y)){
      const end=mix(a,b,t)
      links.push({a:start,b:end,width})
      start=end
    }
  }
  return links
}

// A static planning graph for a vehicle's centre. Clearance is a half-width
// in world units. A driving controller must still check turns and moving actors.
export function createRoadNetwork({spatial,lake=[],inLake=()=>false,roads=campusRoads,clearance=1/metresPerUnit}){
  if(!Number.isFinite(clearance)||clearance<0)throw RangeError('Invalid road clearance')
  // These areas remain walkable but cannot serve as vehicle shortcuts.
  const excluded=createSpatialIndex()
  for(const [x,z,w,d] of courts)excluded.block(x,z,w,d,w<d?.1:0)
  for(const [x,z,r,len,angle] of tracks){
    excluded.block(x,z,2*r,len,angle)
    // Conservative strips around the curved ends leave the corners free.
    const step=r/12
    for(const side of [-1,1])for(let i=0;i<12;i++){
      const offset=side*(len/2+(i+.5)*step)
      excluded.block(x+offset*Math.sin(angle),z+offset*Math.cos(angle),
        2*Math.sqrt(r*r-(i*step)**2),step,angle)
    }
  }
  for(let i=1;i<lake.length;i++){
    const a=lake[i-1],b=lake[i],dx=b.x-a.x,dz=b.z-a.z
    excluded.block((a.x+b.x)/2,(a.z+b.z)/2,Math.hypot(dx,dz),.01,-Math.atan2(dz,dx))
  }
  function clear(a,b){
    return inBounds(...a)&&inBounds(...b)&&!spatial.obstacleBetween(...a,...b,clearance)&&
      !excluded.obstacleBetween(...a,...b,clearance)&&!inLake(...a)&&!inLake(...b)
  }
  const nodes=new Map(),edges=[],blocked=[]
  function node(p){
    const key=p.map(v=>v.toFixed(6)).join(',')
    if(!nodes.has(key))nodes.set(key,{p,next:[]})
    return nodes.get(key)
  }
  for(const {a,b,width} of splitRoads(roads)){
    if(distance(a,b)<1e-5)continue
    if(width<2*clearance||!clear(a,b)){
      blocked.push({a,b})
      continue
    }
    const from=node(a),to=node(b),length=distance(a,b)
    from.next.push([to,length]);to.next.push([from,length])
    edges.push({a,b,width,from,to})
  }
  function nearest(p,maxSnap=4){
    if(!clear(p,p))return null
    let best=null
    for(const edge of edges){
      const q=mix(edge.a,edge.b,project(p,edge)),gap=distance(p,q)
      if(gap>maxSnap||!clear(p,q))continue
      best={edge,q,gap}
      maxSnap=gap
    }
    return best
  }
  // A* from two temporary points projected onto edges. No graph mutations
  // between queries, including requests that start and end on the same edge.
  function findRoute(start,end,maxSnap=4){
    const a=nearest(start,maxSnap),b=nearest(end,maxSnap)
    if(!a||!b)return null
    if(a.edge===b.edge)return [a.q,b.q]
    const costs=new Map(),prev=new Map(),queue=new Set()
    function visit(v,g,parent){
      if(g>=(costs.get(v)??Infinity))return
      costs.set(v,g);prev.set(v,parent);queue.add(v)
    }
    for(const v of [a.edge.from,a.edge.to])visit(v,distance(v.p,a.q),null)
    while(queue.size){
      let u,min=Infinity
      for(const v of queue){
        const estimate=costs.get(v)+distance(v.p,b.q)
        if(estimate<min){min=estimate;u=v}
      }
      if(u===b.edge.from||u===b.edge.to){
        const path=[b.q]
        for(let v=u;v;v=prev.get(v))path.push(v.p)
        path.push(a.q)
        return path.reverse().filter((p,i,all)=>!i||distance(p,all[i-1])>1e-6)
      }
      queue.delete(u)
      for(const [v,len] of u.next)visit(v,costs.get(u)+len,u)
    }
    return null
  }
  return {edges,blocked,nearest,findRoute,clear,clearance}
}
