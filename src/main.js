// Composition root. This file owns the renderer, wires the layers together
// and runs the frame loop; rules live in logic/, DOM painting in ui/ and static
// configuration in data/. Dependencies point one way: main -> logic/ui -> data.
import * as T from 'three'
import {scene,environment,updateShadow,colliders} from './world.js'
import {inLake} from './ground.js'
import {ripple} from './lakeside.js'
import {east,eastFloor} from './east-gate.js'
import {setQuality,eastVisibility,eastDetails} from './east/materials.js'
import {captureCourtyard} from './east/glass.js'
import {contactPass} from './east/contact.js'
import {updateGrass} from './east/trees.js'
import {updateWind} from './east/wind.js'
import {updatePools} from './east/pools.js'
import {sideHalls} from './east/layout.js'
import {gateBlocked,updateGates} from './east/pedestrian.js'
import {buildCampus} from './app/campus.js'
import {createState,isOverview} from './logic/state.js'
import {createViews,OVERVIEW_INDEX,QUALITY_STORAGE_KEY,BASE_QUALITY} from './data/views.js'
import {createNavigation,movePlayer,descendForWalk} from './logic/navigation.js'
import {createRadar} from './ui/radar.js'
import {createPersonPin} from './ui/person-pin.js'
import {createBuildingTooltip} from './ui/building-tooltip.js'
import {createControls} from './ui/controls.js'

const $=s=>document.querySelector(s)
const canvas=$('#world')
const touch=matchMedia('(pointer:coarse)').matches
const context=canvas.getContext('webgl2',{antialias:!touch,powerPreference:'high-performance'})
if(!context){
  $('#loading').textContent='无法启动 WebGL 2，请在浏览器中开启硬件加速后重试。'
  throw new Error('WebGL2 unavailable')
}
const renderer=new T.WebGLRenderer({canvas,context})
// PBR Neutral rolls off clipped plaster and sky highlights without the hue
// shift of a filmic curve. The direct path and the courtyard composite both
// end with this tone mapping and the same exposure.
renderer.toneMapping=T.NeutralToneMapping
renderer.toneMappingExposure=1.15
const renderCourtyard=touch?null:contactPass(renderer)
const camera=new T.PerspectiveCamera(55,1,.13,2600)
const eye=camera.position,dialog=$('dialog')
camera.rotation.order='YXZ'
environment(renderer)

const quality=$('#quality')
try{quality.value=localStorage.getItem(QUALITY_STORAGE_KEY)||BASE_QUALITY}catch{}
const low=()=>quality.value==='low'||(quality.value==='auto'&&touch)
const {eastReady,chart}=buildCampus(renderer,low)

// Wiring between layers. State is the single mutable source; navigation is a
// pure rules service; the UI components only read state snapshots.
const state=createState(eye)
const views=createViews(east)
const navigation=createNavigation({colliders,gateBlocked,inLake})
const free=navigation.free
const radar=createRadar($('#map'),chart)
const personPin=createPersonPin($('#personPin'),camera)
const tooltip=createBuildingTooltip({canvas,camera,dialog,touch})

function resize(){
  camera.aspect=innerWidth/innerHeight
  const [,,,vertical,horizontal]=views[state.active]
  if(horizontal){
    const fit=2*Math.atan(Math.tan(horizontal*Math.PI/360)/camera.aspect)*180/Math.PI
    camera.fov=T.MathUtils.clamp(fit,vertical,96)
  }else camera.fov=camera.aspect<.65?86:camera.aspect<1?74:state.active===6?61:56
  if(state.active===2&&eye.x===570&&eye.z===1111&&Math.abs(state.yaw)<.65){
    camera.lookAt(camera.aspect<.86?520:555,camera.aspect<.86?12:9,1031)
    state.yaw=camera.rotation.y;state.pitch=camera.rotation.x
  }
  camera.updateProjectionMatrix()
  // High quality supersamples by 1.3x on HiDPI and uses a larger pixel budget
  // for antialiasing. Auto and smooth keep their original resolution budget.
  const ultra=quality.value==='high'&&!low()
  const budget=low()?1100000:ultra?4400000:2900000
  renderer.setPixelRatio(Math.min(devicePixelRatio*(ultra?1.3:1),ultra?2:low()?1.2:1.6,Math.sqrt(budget/innerWidth/innerHeight)))
  renderer.setSize(innerWidth,innerHeight,false)
  state.dirty=true
}
resize();addEventListener('resize',resize)
quality.onchange=()=>{
  try{localStorage.setItem(QUALITY_STORAGE_KEY,quality.value)}catch{}
  setQuality(!low(),renderer)
  resize()
}

function setFlight(flag){
  state.fly=flag
  $('#fly span').textContent=flag?'飞行':'步行'
  $('#fly').title=flag?'切换到步行 (V)':'切换到飞行 (V)'
  $('.lift').style.visibility=flag?'visible':'hidden'
  state.dirty=true
}
function toggleFlight(){
  if(state.fly){
    descendForWalk(state,views,sideHalls,free)
    setFlight(false)
  }else setFlight(true)
}
function jump(i){
  state.active=i
  const [name,pos,target]=views[i]
  eye.set(...pos)
  if(i!==OVERVIEW_INDEX)Object.assign(state.person,{x:eye.x,y:eye.y,z:eye.z,yaw:state.yaw})
  camera.lookAt(...target)
  if(camera.aspect<.86&&i===2)camera.lookAt(520,12,1031)
  state.yaw=camera.rotation.y;state.pitch=camera.rotation.x
  setFlight(true)
  resize()
  $('nav').querySelectorAll('button').forEach((b,j)=>b.classList.toggle('active',j===i))
  $('#name').textContent=name
}
views.slice(0,7).forEach(([name],i)=>{
  const b=document.createElement('button')
  b.textContent=name;b.title=(i+1)+' · '+name;b.onclick=()=>jump(i)
  $('nav').append(b)
})
jump(6)

function toggleHide(){
  document.body.classList.toggle('hide')
  tooltip.refresh()
}
async function toggleFullscreen(){
  if(document.fullscreenElement)await document.exitFullscreen()
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
}
let controls
function openGuide(){
  if(document.pointerLockElement===canvas)document.exitPointerLock()
  controls.reset()
  dialog.showModal()
  tooltip.refresh()
}
$('#fly').onclick=toggleFlight
$('#clean').onclick=$('#restore').onclick=toggleHide
$('#full').onclick=toggleFullscreen
if(!document.fullscreenEnabled)$('#full').style.display='none'
$('#guide').onclick=openGuide
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
controls=createControls({
  canvas,dialog,state,isTouch:touch,commands:{
    jump,toggleFlight,hideUi:toggleHide,showHelp:openGuide,fullscreen:toggleFullscreen,
    onPointerLockChange:()=>tooltip.refresh()
  }
})

let last=0,rendered=0,nearPool=false
function animate(now){
  requestAnimationFrame(animate)
  const dt=Math.min(.065,(now-last)/1000)
  last=now
  const name=movePlayer(state,dt,views,east,free)
  if(name)$('#name').textContent=name
  if(!isOverview(state))Object.assign(state.person,{x:eye.x,y:eye.y,z:eye.z,yaw:state.yaw})
  if(updateGates(eye,!state.fly,dt))state.dirty=true
  const nearLake=Math.hypot(eye.x-515,eye.y,eye.z-1063)<330
  const detail=!touch&&!low()
  const windy=updateWind(eye,now*.001,detail)
  if(!state.dirty&&(!(nearLake||nearPool||windy)||now-rendered<(touch?62:40)))return
  if(!state.fly)eye.y=2.12+(navigation.onDeck(eye.x,eye.z)?.84:0)+eastFloor(eye.x,eye.z)
  camera.rotation.set(state.pitch,state.yaw,0)
  if(state.dirty){
    radar.draw(state)
    $('nav').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.textContent===$('#name').textContent))
  }
  const near=eye.y>150?6:eye.y>45?.85:.16
  if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
  scene.fog.density=.0011/(1+Math.max(0,eye.y-28)*.0072)
  eastVisibility(eye)
  if(state.dirty)updateGrass(eastDetails,eye,detail)
  if(eye.y>195)updateShadow(renderer,529,805,true)
  else updateShadow(renderer,eye.x,eye.z,eye.y>92)
  if(state.active>=6)captureCourtyard(renderer)
  nearPool=updatePools(camera,now*.001,state.dirty)
  ripple(now*.001,state.dirty)
  const contact=1-T.MathUtils.smoothstep(Math.hypot(eye.x-855,eye.y,eye.z-558),142,227)
  if(renderCourtyard&&!low()&&contact>0)renderCourtyard(scene,camera,contact)
  else renderer.render(scene,camera)
  rendered=now;state.dirty=false
  personPin.update(state)
  tooltip.refresh()
  if($('#loading')){const loading=$('#loading');loading.style.opacity=0;setTimeout(()=>loading.remove(),450)}
}
eastReady.then(()=>{
  setQuality(!low(),renderer)
  requestAnimationFrame(animate)
}).catch(error=>{
  console.error(error)
  $('#loading').textContent='东门资源载入失败，请重新打开完整的离线文件。'
})
