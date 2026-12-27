import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {surfaceRoads} from '../src/logic/roads.js'
import {referenceBlocks,boundaryRuns} from '../src/data/reference-layout.js'
import {footprint,crosses} from '../src/logic/spatial.js'
import {swimmingPools,tracks,courts,eastBuildings,courtyardLanes} from '../src/data/spatial.js'

// Project both footprints onto both pairs of local axes. Edge contact is OK.
function intersects(a,b){
  const radius=(p,u,v)=>(p.w*Math.abs(p.cos*u-p.sin*v)+p.d*Math.abs(p.sin*u+p.cos*v))/2
  for(const p of [a,b]){
    for(const [u,v] of [[p.cos,-p.sin],[p.sin,p.cos]]){
      if(Math.abs((a.x-b.x)*u+(a.z-b.z)*v)>=radius(a,u,v)+radius(b,u,v)-1e-7)return false
    }
  }
  return true
}

const blocks=referenceBlocks.map(([x,z,w,d,,,a,name])=>footprint(x,z,w,d,a,true,name))
const sports=[
  ...swimmingPools.map(([x,z,w,d])=>footprint(x,z,w,d)),
  ...courts.map(([x,z,w,d])=>footprint(x,z,w,d,w<d?.1:0)),
  ...tracks.map(([x,z,r,len,a])=>footprint(x,z,r*2,len+2*r,a))
]
const fences=boundaryRuns.flatMap(run=>run.slice(1).map(([X,Z],i)=>{
  const [x,z]=run[i]
  return footprint((x+X)/2,(z+Z)/2,Math.hypot(X-x,Z-z),.64,Math.atan2(z-Z,X-x),false,'围栏')
}))
const halls=eastBuildings.map(([,x,z,w,d])=>footprint(x,z,w,d))
const id=b=>(b.name||'block')+'('+b.x+','+b.z+')'
export function checkLayout(assembled=[]){
  // Components of the same hand-built complex can meet or overlap. Test
  // them against the reference footprints, not against their own wings.
  const manual=assembled.filter(p=>!blocks.some(b=>b.x===p.x&&b.z===p.z&&b.w===p.w&&b.d===p.d&&b.a===p.a))
  const fixed=[...halls,...manual,...fences]
  const collisions=[]
  for(const [i,b] of blocks.entries()){
    for(const c of [...blocks.slice(i+1),...fixed,...sports]){
      if(intersects(b,c))collisions.push(id(b)+' overlaps '+id(c))
    }
  }
  const hits=[]
  const roads=[...surfaceRoads,...courtyardLanes.map(({width,points})=>[width,...points])]
  for(const [i,[width,...points]] of roads.entries()){
    for(const b of [...blocks,...fixed]){
      if(points.slice(1).some((end,k)=>crosses(b,...points[k],...end,width/2)))hits.push('road '+i+' / '+id(b))
    }
  }
  console.log('Layout:',blocks.length,'reference footprints,',manual.length,'other assembled footprints,',
    roads.length,'roads,',collisions.length,'overlaps,',hits.length,'road conflicts')
  assert.deepEqual([...collisions,...hits],[])
}

if(process.argv[1]===fileURLToPath(import.meta.url))checkLayout()
