import * as T from 'three'
import {scene,V,pi,bake,environment,updateShadow,colliders} from './world.js'
import {terrain,overview,inLake} from './ground.js'
import {library,gate,mingde,districts} from './architecture.js'
import {pond,ripple} from './lakeside.js'
import {greenery,sports,streets} from './landscape.js'
import {eastGate,east,eastFloor} from './east-gate.js'
import {loadEast,setQuality,eastVisibility,eastDetails} from './east/materials.js'
import {captureCourtyard} from './east/glass.js'
import {contactPass} from './east/contact.js'
import {loadStreet} from './east/street.js'
import {updateGrass} from './east/trees.js'
import {updateWind} from './east/wind.js'
import {updatePools} from './east/pools.js'
import {sideHalls} from './east/layout.js'
import {gateBlocked,updateGates} from './east/pedestrian.js'

const $=s=>document.querySelector(s)
const canvas=$('#world')
const touch=matchMedia('(pointer:coarse)').matches
const context=canvas.getContext('webgl2',{antialias:!touch,powerPreference:'high-performance'})
if(!context){
  $('#loading').textContent='无法启动 WebGL 2，请在浏览器中开启硬件加速后重试。'
  throw new Error('WebGL2 unavailable')
}
const renderer=new T.WebGLRenderer({canvas,context})
const renderCourtyard=touch?null:contactPass(renderer)
const camera=new T.PerspectiveCamera(55,1,.13,2600)
const eye=camera.position,keys=new Set(),dialog=$('dialog')
camera.rotation.order='YXZ'
environment(renderer)
const quality=$('#quality')
try{quality.value=localStorage.getItem('campus.quality')||'auto'}catch{}
const low=()=>quality.value==='low'||(quality.value==='auto'&&touch)
const buildingsReady=loadEast(renderer,low())
const terrainImage=terrain(low())
library();gate();mingde();districts();pond();sports();greenery();streets();bake()
eastGate();bake(eastDetails)
const eastReady=Promise.all([buildingsReady,loadStreet(eastDetails)])
const chart=overview(terrainImage)
const views=[
  ['南门',[515,3,1324],[520,11.5,1276]],
  ['图书馆',[551,9,1263],[518,21,1169]],
  ['天汉湖',[570,15,1111],[555,9,1031]],
  ['明德楼',[517,5,1007],[518,12,912]],
  ['田径场',[411,28,732],[333,6,618]],
  ['全景',[498,695,1512],[522,0,971]],
  ['东门',[east.x+56,26.8,east.z],[east.x,23.35,east.z]],
  // The last two values are vertical FOV and minimum horizontal FOV.
  ['知行楼',[856,36.6,558],[777,14.9,558],60,60],
  ['艺术楼',[833,21.7,583],[833,8.4,501],56,64],
  ['致远楼',[841,21,561],[841,10.9,617],53,79]
]
let fly=true,yaw=0,pitch=0,active=2,dirty=true,stickX=0,stickY=0
function resize(){
  camera.aspect=innerWidth/innerHeight
  const [,,,vertical,horizontal]=views[active]
  if(horizontal){
    const fit=2*Math.atan(Math.tan(horizontal*pi/360)/camera.aspect)*180/pi
    camera.fov=T.MathUtils.clamp(fit,vertical,96)
  }else camera.fov=camera.aspect<.65?86:camera.aspect<1?74:active===6?61:56
  if(active===2&&eye.x===570&&eye.z===1111&&Math.abs(yaw)<.65){
    camera.lookAt(camera.aspect<.86?520:555,camera.aspect<.86?12:9,1031)
    yaw=camera.rotation.y;pitch=camera.rotation.x
  }
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,low()?1.2:1.6,Math.sqrt((low()?1100000:2900000)/innerWidth/innerHeight)))
  renderer.setSize(innerWidth,innerHeight,false);dirty=true
}
resize();addEventListener('resize',resize)
quality.onchange=()=>{
  try{localStorage.setItem('campus.quality',quality.value)}catch{}
  setQuality(!low(),renderer)
  resize()
}
function setFlight(flag){
  fly=flag
  $('#fly span').textContent=fly?'飞行':'步行'
  $('#fly').title=fly?'切换到步行 (V)':'切换到飞行 (V)'
  $('.lift').style.visibility=fly?'visible':'hidden'
  dirty=true
}
function jump(i){
  active=i
  const [name,pos,target]=views[i]
  eye.set(...pos)
  camera.lookAt(...target)
  if(camera.aspect<.86&&i===2)camera.lookAt(520,12,1031)
  yaw=camera.rotation.y;pitch=camera.rotation.x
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
function onDeck(x,z){
  return (Math.abs(x-596)<1.95&&z>=1020&&z<1050)||
    (Math.abs(x-596)<9.7&&Math.abs(z-1050)<9.7)||
    (Math.abs(z-1051)<1.55&&x>=603&&x<=621)||
    (Math.abs(x-620)<1.95&&Math.abs(z-1054)<4.8)||
    (Math.abs(x-626)<5&&Math.abs(z-1057)<5)||
    (Math.abs(z-1057)<1.55&&x>626&&x<641)
}
function free(x,z){
  if(x<105||x>976||z<220||z>1339)return false
  if(gateBlocked(x,z))return false
  if(inLake(x,z)&&!onDeck(x,z))return false
  for(const b of colliders){
    const u=x-b.x,v=z-b.z
    if(Math.abs(u*b.cos-v*b.sin)<b.w+.51 && Math.abs(u*b.sin+v*b.cos)<b.d+.51)return false
  }
  return true
}
function toggleFlight(){
  if(fly){
    if(active===6&&eye.distanceTo(V(...views[6][1]))<.1){
      eye.x=950
      pitch=.204
    }
    // At the two broadside presets, descend onto the axis of the actual door.
    if(active>=8&&eye.distanceTo(V(...views[active][1]))<.1)
      eye.x=(active===8?sideHalls.art:sideHalls.zhiyuan).entry
    eye.x=T.MathUtils.clamp(eye.x,108,974);eye.z=T.MathUtils.clamp(eye.z,222,1336)
    find:for(let i=0;i<140;i++)for(let j=0;j<=i*6;j++){
      const a=j/Math.max(1,i),x=eye.x+Math.cos(a)*i,z=eye.z+Math.sin(a)*i
      if(free(x,z)){eye.x=x;eye.z=z;break find}
    }
    eye.y=2.12;pitch=T.MathUtils.clamp(pitch,-.1,.15)
  }
  setFlight(!fly)
}
$('#fly').onclick=toggleFlight
$('#clean').onclick=$('#restore').onclick=()=>document.body.classList.toggle('hide')
$('#full').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen()
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
}
if(!document.fullscreenEnabled)$('#full').style.display='none'
function resetControls(){
  keys.clear()
  stickX=stickY=0
  $('.stick b').style.transform=''
}
$('#guide').onclick=()=>{
  if(document.pointerLockElement===canvas)document.exitPointerLock()
  resetControls()
  dialog.showModal()
}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||dialog.open)return
  if(e.code.startsWith('Arrow'))e.preventDefault()
  keys.add(e.code)
  if(e.repeat)return
  if(/^Digit[0-9]$/.test(e.code))jump((+e.code.slice(-1)+9)%10)
  if(e.code==='KeyV')toggleFlight()
  if(e.code==='KeyU')$('#clean').click()
  if(e.code==='KeyH')$('#guide').click()
  if(e.code==='KeyF')$('#full').click()
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',resetControls)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)resetControls()
})
function drag(el,move,up=()=>{}){
  let pointer=null,last
  el.onpointerdown=e=>{
    if(pointer!==null)return
    pointer=e.pointerId;last=e;el.setPointerCapture(pointer)
  }
  el.onpointermove=e=>{if(pointer===e.pointerId){move(e,e.clientX-last.clientX,e.clientY-last.clientY);last=e}}
  el.onlostpointercapture=e=>{if(pointer===e.pointerId){pointer=null;up()}}
}
function look(dx,dy){
  yaw-=dx*.004;pitch=T.MathUtils.clamp(pitch-dy*.004,-1.53,1.53)
  dirty=true
}
drag(canvas,(e,dx,dy)=>{
  if(document.pointerLockElement!==canvas)look(dx,dy)
})
// Retain drag controls when the browser or embedding host disallows pointer lock.
if(canvas.requestPointerLock&&!touch){
  canvas.ondblclick=async()=>{
    if(document.pointerLockElement||dialog.open)return
    try{await canvas.requestPointerLock()}catch{showDragHint()}
  }
  function showDragHint(){
    $('#lookHint').textContent='浏览器未允许锁定鼠标，请按住鼠标拖动转向'
    setTimeout(()=>{$('#lookHint').textContent=''},3000)
  }
  document.addEventListener('pointerlockchange',()=>{
    const locked=document.pointerLockElement===canvas
    $('#lookHint').textContent=locked?'移动鼠标转向 · Esc 释放鼠标':''
    if(!locked)resetControls()
  })
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas&&!dialog.open)look(e.movementX,e.movementY)
  })
}
canvas.onwheel=e=>{
  if(!fly)return
  eye.y=T.MathUtils.clamp(eye.y+Math.sign(e.deltaY)*Math.max(1.8,eye.y*.1),2.12,820)
  dirty=true
}
const stick=$('.stick')
drag(stick,e=>{
  const r=stick.getBoundingClientRect(),x=e.clientX-r.x-45,y=e.clientY-r.y-45
  const l=Math.max(30,Math.hypot(x,y))
  stickX=x/l;stickY=-y/l
  stick.firstChild.style.transform='translate('+stickX*30+'px,'+(-stickY*30)+'px)'
},()=>{stickX=stickY=0;stick.firstChild.style.transform=''})
$('.lift').querySelectorAll('button').forEach((b,i)=>{
  const key=i?'KeyQ':'KeyE'
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(key)}
  b.onlostpointercapture=()=>keys.delete(key)
})
function move(dt){
  const key=k=>+keys.has(k)
  const f=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')+stickY
  const r=key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft')+stickX
  const v=fly?key('KeyE')-key('KeyQ'):0
  if(!f&&!r&&!v)return
  const s=dt*(fly?Math.max(17,eye.y*.67):5.9)*(key('ShiftLeft')||key('ShiftRight')?2.85:1)/Math.max(1,Math.hypot(f,r,v))
  const x=(r*Math.cos(yaw)-f*Math.sin(yaw))*s,z=(-f*Math.cos(yaw)-r*Math.sin(yaw))*s
  if(fly){
    eye.x=T.MathUtils.clamp(eye.x+x,65,982)
    eye.z=T.MathUtils.clamp(eye.z+z,180,1540)
    eye.y=T.MathUtils.clamp(eye.y+v*s,2.12,820)
  }else{
    const n=Math.ceil(s/.35)
    for(let i=0;i<n;i++){
      if(free(eye.x+x/n,eye.z))eye.x+=x/n
      if(free(eye.x,eye.z+z/n))eye.z+=z/n
    }
  }
  dirty=true
  if(eye.y<75&&eye.x>796&&eye.x<900&&Math.abs(eye.z-east.z)>43&&Math.abs(eye.z-east.z)<78){
    $('#name').textContent=eye.z<east.z?'艺术楼':'致远楼'
  }else if(eye.y<75&&Math.abs(eye.z-east.z)<43&&eye.x>875){
    $('#name').textContent='东门'
  }else if(eye.distanceTo(V(...views[active][1]))>25){
    const [x,z]=[eye.x,eye.z]
    $('#name').textContent=eye.y>150?'南校区':z>1260?'南门':z>1132?(x<400?'博远楼':'图书馆'):x>664&&z>880?'学生公寓':z>1014?'天汉湖':z>852?(x<345?'博思楼':'明德楼'):x<430?'运动区':x>700&&z<624?'知行楼':z>733?'玉兰路':'教学区'
  }else $('#name').textContent=views[active][0]
}
function radar(){
  const c=$('#map').getContext('2d'),w=320,l=Math.max(236,eye.y*2.6)
  c.fillStyle='#5b724a';c.fillRect(0,0,w,w)
  c.drawImage(chart,eye.x+105-l/2,eye.z-133-l/2,l,l,0,0,w,w)
  c.save();c.translate(160,160);c.rotate(-yaw)
  const g=c.createLinearGradient(0,0,0,-130)
  g.addColorStop(0,'#ffffffb8');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.arc(0,0,130,-2.28,-.86);c.fill()
  c.lineWidth=5;c.strokeStyle='#fff';c.fillStyle='#187bf4';c.lineJoin='round'
  c.shadowBlur=8;c.shadowColor='#000'
  c.beginPath();c.moveTo(0,-27);c.lineTo(19,20);c.lineTo(0,11);c.lineTo(-19,20);c.closePath();c.fill();c.stroke()
  c.restore()
  c.fillStyle='#152933c9';c.beginPath();c.arc(223,50,22,0,pi*2);c.fill()
  c.fillStyle='#fff';c.font='bold 24px Arial';c.textAlign='center';c.fillText('N',223,58)
}
let last=0,rendered=0,nearPool=false
function animate(now){
  requestAnimationFrame(animate)
  const dt=Math.min(.065,(now-last)/1000)
  last=now
  move(dt)
  if(updateGates(eye,!fly,dt))dirty=true
  const nearLake=Math.hypot(eye.x-515,eye.y,eye.z-1063)<330
  const detail=!touch&&!low()
  const windy=updateWind(eye,now*.001,detail)
  if(!dirty&&(!(nearLake||nearPool||windy)||now-rendered<(touch?62:40)))return
  if(!fly)eye.y=2.12+(onDeck(eye.x,eye.z)?.84:0)+eastFloor(eye.x,eye.z)
  camera.rotation.set(pitch,yaw,0)
  if(dirty){radar();$('nav').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.textContent===$('#name').textContent))}
  const near=eye.y>150?6:eye.y>45?.85:.16
  if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
  scene.fog.density=.0022/(1+Math.max(0,eye.y-28)*.0072)
  eastVisibility(eye)
  if(dirty)updateGrass(eastDetails,eye,detail)
  if(eye.y>195)updateShadow(renderer,529,805,true)
  else updateShadow(renderer,eye.x,eye.z,eye.y>92)
  if(active>=6)captureCourtyard(renderer)
  nearPool=updatePools(camera,now*.001,dirty)
  ripple(now*.001,dirty)
  const contact=1-T.MathUtils.smoothstep(Math.hypot(eye.x-855,eye.y,eye.z-558),142,227)
  if(renderCourtyard&&!low()&&contact>0)renderCourtyard(scene,camera,contact)
  else renderer.render(scene,camera)
  rendered=now;dirty=false
  if($('#loading')){const loading=$('#loading');loading.style.opacity=0;setTimeout(()=>loading.remove(),450)}
}
eastReady.then(()=>{
  setQuality(!low(),renderer)
  requestAnimationFrame(animate)
}).catch(error=>{
  console.error(error)
  $('#loading').textContent='东门资源载入失败，请重新打开完整的离线文件。'
})

