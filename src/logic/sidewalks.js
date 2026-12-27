import {surfaceRoads} from './roads.js'
import {courtyardLanes,ringRoads,courts,tracks,walkRadius} from '../data/spatial.js'
import {dongguan,northApproach,eastBranch} from '../data/reference-layout.js'
import {createSpatialIndex} from './spatial.js'

// The two parking strips have a different paint scheme, but the outside
// kerbs use the full width of the asphalt, not the offset routing lines.
const separate=new Set([dongguan,northApproach,eastBranch])
export const streets=[]
function addStreet(width,points,type){
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[X,Z]=points[i]
    const len=Math.hypot(X-x,Z-z)
    if(len<.01)continue
    const c=(X-x)/len,s=(Z-z)/len
    const point=(u,v=0)=>[x+u*c-v*s,z+u*s+v*c]
    streets.push({x,z,X,Z,c,s,len,point,type,r:width/2,a:-Math.atan2(s,c)})
  }
}
for(const road of surfaceRoads){
  const [width,...points]=road
  addStreet(width,points,separate.has(road)||points.every(([x])=>x<155)?'outer':'campus')
}
for(const {width,points} of courtyardLanes)addStreet(width,points,'parking')

// Select crossings on uninterrupted approaches, leaving the actual turn free.
// Values are estimated targets in world coordinates, snapped to the road below.
const crossings=[
  [735,530],[736,586],[721,601],[723,519],[841,519],[852,597],
  [764,919],[764,984],[764,1080],[416,644],[401,1103],[339,940],
  [285,784],[375,782],[366,838],[518,1003],[517,1122],[475,869],
  [614,869],[670,869],[244,747],[305,977],[698,587],[908,727],
  [521,1290],[556,422],[644,967],[822,1032],[164,1150],[923,841]
]
const humps=[[735,559],[764,948],[331,784],[645,1033],[520,1260],[925,697],[244,692]]
function locate(targets){
  const out=[]
  for(const [x,z] of targets){
    let match,best=3
    for(const road of streets){
      const u=(x-road.x)*road.c+(z-road.z)*road.s
      if(road.type==='outer'||u<4||u>road.len-4)continue
      const p=road.point(u),d=Math.hypot(p[0]-x,p[1]-z)
      if(d<best){best=d;match={road,u}}
    }
    if(match)out.push(match)
  }
  return out
}
export const zebra=locate(crossings)
export const speedTables=locate(humps)
const walkWidth=2.78
export const kerbHeight=.185
export const ramp=1.65
export function heightAt(u,len){
  return kerbHeight*Math.max(0,Math.min(1,u/ramp,(len-u)/ramp))
}

export function planSidewalks(spatial,inLake){
  const paved=createSpatialIndex(),reserved=createSpatialIndex()
  for(const {x,z,X,Z,len,r,a} of streets)paved.block((x+X)/2,(z+Z)/2,len,2*r,a)
  for(const bounds of ringRoads)paved.block(...bounds)
  for(const [x,z,w,d] of courts)reserved.block(x,z,w,d,w<d?.1:0)
  for(const [x,z,r,len,a] of tracks)reserved.block(x,z,2*r,2*r+len,a)
  // Leave openings for garden paths, courtyards and the four gates.
  for(const {road,u} of zebra)reserved.block(...road.point(u),4.6,2*road.r+8,road.a)
  for(const b of [[141,652,26,23],[536,413,51,22],[520,1275,72,19],
    [919,558,37,105],[850,558,103,113],[791,558,24,69],
    [518,1025,29,42],[520,1105,23,44],[287,918,42,10],[305,976,9,24],
    [707,923,11,26],[707,1076,11,23],[813,1034,11,22],[813,1151,11,22]])
    reserved.block(...b)

  const runs=[],index=createSpatialIndex()
  for(const road of streets){
    const {type,len,r,a,point}=road
    if(type==='outer'||len<5)continue
    for(const side of [-1,1]){
      // Probe a cross section, so a pavement can't continue across a T junction
      // or rise under a building, tree trunk, parked car or entrance steps.
      function open(u){
        const [x,z]=point(u,side*(r+.04)),[X,Z]=point(u,side*(r+walkWidth))
        return !paved.obstacleBetween(x,z,X,Z)&&!reserved.obstacleBetween(x,z,X,Z,.18)&&
          !spatial.obstacleBetween(x,z,X,Z,walkRadius+.12)&&!index.obstacleBetween(x,z,X,Z)&&!inLake(X,Z)
      }
      const n=Math.ceil(len/.46),step=len/n
      let start=null
      for(let i=0;i<=n;i++){
        const u=i*step
        if(i<n&&open(u)){
          if(start===null)start=u
          continue
        }
        if(start===null)continue
        const end=u-step
        if(end-start>=5.5){
          index.block(...point((start+end)/2,side*(r+walkWidth/2)),end-start,walkWidth,a)
          runs.push({road,side,start,end})
        }
        start=null
      }
    }
  }
  function floor(x,z){
    const b=index.obstacleAt(x,z)
    if(!b){
      for(const {road,u} of speedTables){
        const [cx,cz]=road.point(u)
        const d=Math.abs((x-cx)*road.c+(z-cz)*road.s)
        if(d<.34&&Math.abs((z-cz)*road.c-(x-cx)*road.s)<road.r-.45)return .108*(1-d/.34)
      }
      return 0
    }
    const u=(x-b.x)*b.cos-(z-b.z)*b.sin+b.w/2
    return heightAt(u,b.w)
  }
  return {runs,floor,index,width:walkWidth,crossings:zebra,humps:speedTables}
}
