import assert from 'node:assert/strict'
import {chartToWorld,worldToChart,createSpatialIndex,contains,crosses,onDeck} from '../src/logic/spatial.js'
import {referenceBlocks,northGate} from '../src/data/reference-layout.js'
import {planSidewalks,heightAt,kerbHeight,ramp} from '../src/logic/sidewalks.js'
import {createRoadNetwork} from '../src/logic/roads.js'
import {createViews,NORTH_GATE_VIEW_INDEX} from '../src/data/views.js'
import {createNavigation,descendForWalk,movePlayer} from '../src/logic/navigation.js'
import {eastOrigin,walkRadius} from '../src/data/spatial.js'

const index=createSpatialIndex()
for(const [x,z,w,d,,,angle,name] of referenceBlocks){
  const box=index.block(x,z,w,d,angle,true,name)
  const [X,Z]=chartToWorld(...worldToChart(x,z))
  assert.ok(Math.hypot(x-X,z-Z)<1e-8)
  assert.ok(contains(box,X,Z))
}
assert.deepEqual(worldToChart(925,558),[1030,425])
assert.equal(index.objects.length,referenceBlocks.length)

// Compare grid broad phase against exhaustive rotated-box queries.
let seed=37
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(let i=0;i<6000;i++){
  const x=100+random()*880,z=200+random()*1150,pad=i%2?walkRadius:1.3
  const X=x+random()*42-21,Z=z+random()*42-21
  assert.equal(Boolean(index.obstacleAt(x,z,pad)),index.objects.some(b=>contains(b,x,z,pad)))
  assert.equal(Boolean(index.obstacleBetween(x,z,X,Z,pad)),index.objects.some(b=>crosses(b,x,z,X,Z,pad)))
}
const spatial=createSpatialIndex()
const gate={closed:true}
const nav=createNavigation({spatial,gateBlocked:x=>x===200&&gate.closed,inLake:(x,z)=>z>1030})
// A new preset after the three eastern halls must land on its own approach.
const views=createViews(eastOrigin)
const [,[x,y,z],[tx,,tz]]=views[NORTH_GATE_VIEW_INDEX]
const visitor={active:NORTH_GATE_VIEW_INDEX,fly:true,eye:{x,y,z},pitch:0,
  yaw:Math.atan2(x-tx,z-tz),keys:new Set(['KeyW','ShiftLeft']),stickX:0,stickY:0}
assert.ok(descendForWalk(visitor,views,{},nav.free))
assert.deepEqual(visitor.eye,{x,y:2.12,z})
for(let i=0;i<132;i++)movePlayer(visitor,1/60,views,eastOrigin,nav.free)
assert.ok(visitor.eye.z>northGate.z&&Math.abs(visitor.eye.x-northGate.x)<1.5)
assert.ok(!nav.free(200,400))
gate.closed=false
assert.ok(nav.free(200,400))
assert.ok(onDeck(611,1051)&&nav.free(611,1051))
assert.ok(!nav.free(610,1065))
const post=spatial.block(210,400,.1,3,Math.PI/4)
assert.equal(spatial.obstacleBetween(200,400,220,400),post)
assert.equal(spatial.obstacleBetween(220,400,200,400),post)
assert.ok(!spatial.obstacleBetween(200,405,220,405))

const road=(...points)=>({width:6,points})
const across=road([200,400],[220,400])
const route=createRoadNetwork({spatial,roads:[across]})
assert.equal(route.findRoute([201,400],[219,400]),null)
assert.equal(route.findRoute([210,400],[219,400]),null)
assert.equal(route.nearest([200,410]),null)
const detour=createRoadNetwork({spatial,roads:[across,
  road([201,395],[201,410]),road([219,395],[219,410]),road([202,409],[218,409])]})
const path=detour.findRoute([201,400],[219,400])
assert.ok(path?.some(p=>p[1]===409))
assert.ok(path.slice(1).every((q,i)=>detour.clear(path[i],q)))
assert.deepEqual(detour.findRoute([201,400],[219,400]),path)
assert.equal(createRoadNetwork({spatial,roads:[{...across,width:1}]}).edges.length,0)
// A raised walking surface slopes down before a crossing. Road centre
// clearance must remain intact even when both sides have a pavement.
assert.equal(heightAt(0,10),0)
assert.equal(heightAt(10,10),0)
assert.equal(heightAt(ramp/2,10),kerbHeight/2)
const walks=planSidewalks(index,()=>false)
assert.ok(walks.runs.length>0&&walks.crossings.length>0&&walks.humps.length>0)
for(const {road,side,start,end} of walks.runs){
  assert.equal(walks.floor(...road.point((start+end)/2,side*(road.r+1.53))),kerbHeight)
}
for(const {road,u} of walks.crossings){
  assert.ok(!walks.index.obstacleBetween(...road.point(u,-road.r-2),...road.point(u,road.r+2)))
}
for(const {road,u} of walks.humps){
  assert.ok(walks.floor(...road.point(u))>.1)
  assert.equal(walks.floor(...road.point(u+.5)),0)
}
console.log('Spatial checks passed: chart, 6000 grid comparisons, gates, deck, intersections, gaps and detours.')
