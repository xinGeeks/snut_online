import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {block,box,cyl,instance,paint,pi,shade,V} from '../world.js'
import {eastDetails} from './materials.js'

// Map units. The fronts sit just inside the arcade, clear of the service desk.
const lanes=[]
const steel=new T.MeshStandardMaterial({color:0xe1e5e9,metalness:.53,roughness:.31,envMapIntensity:2.15})
const trim=new T.MeshStandardMaterial({color:0x53606b,metalness:.6,roughness:.34})
const glass=new T.MeshStandardMaterial({
  color:0xa5c4cd,transparent:true,opacity:.17,roughness:.11,metalness:.27,
  depthWrite:false,side:T.DoubleSide,envMapIntensity:1.7
})
glass.forceSinglePass=true
const rounding=new Map()
function part(material,x,y,z,w,h,d,r=0,ry=0,rx=0){
  const key=[w,h,d,r].join('/')
  if(!rounding.has(key))rounding.set(key,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d))
  instance(rounding.get(key),material,0xffffff,x,y,z,1,1,1,ry,rx,0,material!==glass)
}

// A painted display only. Access is simulated from the player's position.
function display(accepted){
  return paint(256,464,c=>{
    const accent=accepted?'#64ffb7':'#49eaff'
    const bg=c.createLinearGradient(0,0,0,464)
    bg.addColorStop(0,'#081122');bg.addColorStop(.52,accepted?'#06483f':'#004382');bg.addColorStop(1,'#06172d')
    c.fillStyle=bg;c.fillRect(0,0,256,464)
    c.fillStyle='#080e18';c.fillRect(0,0,256,52)
    for(const x of [21,178]){
      c.fillStyle='#eafaff';c.beginPath();c.roundRect(x,21,56,8,4);c.fill()
    }
    const circle=(x,y,r,color)=>{
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill()
    }
    circle(128,24,15,'#283449');circle(128,24,11,'#02050c');circle(124,21,4,'#7797af')
    c.textAlign='center';c.font='bold 21px Microsoft YaHei';c.fillStyle='#eefaff'
    c.fillText('陕西理工大学',128,86)
    c.strokeStyle='#31719e';c.lineWidth=1
    for(let j=0;j<13;j++){
      c.beginPath();c.moveTo(40,111+j*13);c.lineTo(216,111+j*13);c.stroke()
    }
    c.strokeStyle=accent;c.lineWidth=5
    for(const a of [-1,1])for(const b of [-1,1]){
      c.beginPath();c.moveTo(128+a*60,189+b*80)
      c.lineTo(128+a*92,189+b*80);c.lineTo(128+a*92,189+b*49);c.stroke()
    }
    c.shadowBlur=15;c.shadowColor=accent
    circle(128,163,31,accent)
    c.fillStyle=accent;c.beginPath();c.ellipse(128,233,55,31,0,pi,2*pi);c.fill()
    c.font='bold 25px Microsoft YaHei';c.fillText(accepted?'验证通过':'请正视屏幕',128,312)
    c.lineWidth=4;c.beginPath();c.arc(128,385,42,0,2*pi);c.stroke()
    if(accepted){
      c.lineWidth=8;c.beginPath();c.moveTo(105,384);c.lineTo(121,399);c.lineTo(151,368);c.stroke()
    }else{
      for(const r of [18,27]){c.beginPath();c.arc(128,385,r,.13*pi,1.82*pi);c.stroke()}
      circle(128,385,10,'#ddffff')
    }
  })
}
const screens=[display(false),display(true)]
const face=new T.PlaneGeometry(.303,.563)
const frame=new RoundedBoxGeometry(.353,.635,.072,3,.031)
const pedestal=new RoundedBoxGeometry(.36,1.14,.35,2,.052)
const dark=new T.MeshStandardMaterial({color:0x161e29,roughness:.32})
function fixedCabinet(x,z){
  block(x,z,2.47,.35)
  shade(x,z,3.42,1.07)
  part(steel,x,1.307,z,2.5,.141,.37,.048)
  part(steel,x,.205,z,2.4,.28,.317,.035)
  part(glass,x,.78,z,1.83,.91,.044,.018)
  cyl(x,.782,z,.077,.96,0xaab3bb)
  for(const side of [-1,1]){
    const end=x+side*1.06
    instance(pedestal,steel,0xffffff,end,.637,z,1,1,1)
    part(trim,end,.081,z,.366,.092,.357,.026)
    part(trim,x,.217,z+.16*side,1.34,.034,.012,.005)
    for(const h of [.34,1.226])part(trim,x,h,z,1.81,.024,.071,.009)
    for(const h of [.4,1.14])part(trim,x,h,z+side*.177,.17,.14,.045,.019)
  }
}

function indicator(x,z,dir,led){
  const base=x+dir*1.06
  part(led,base,1.221,z,.36,.039,.355,.017)
  for(const offset of [-1,1]){
    part(led,base+dir*.181,.65,z+offset*.118,.006,.78,.009)
    part(led,base+dir*.181,.65+offset*.39,z,.006,.009,.244)
  }
}
function reader(x,z,dir,lane){
  const a=dir*pi/2,base=x+dir*1.06
  indicator(x,z,dir,lane.led)
  part(steel,base,1.41,z,.251,.084,.235,.018)
  part(steel,base-.048*dir,1.519,z,.155,.221,.161,.016,a,-.34)
  const px=base-.085*dir
  part(steel,px,1.871,z,.385,.669,.113,.045,a,-.235)
  instance(frame,dark,0xffffff,px+dir*.036,1.88,z,1,1,1,a,-.235)
  const lcd=new T.Mesh(face,lane.screen)
  lcd.rotation.set(-.235,a,0,'YXZ')
  lcd.position.set(px+dir*.036,1.88,z)
  lcd.translateZ(.038)
  eastDetails.add(lcd)
}

function wing(x,z,side,length){
  // Rounded free corners with a polished rim visible through the clear glass.
  const outline=new T.Shape()
  outline.moveTo(0,0);outline.lineTo(length-.14,0)
  outline.quadraticCurveTo(length,0,length,.14);outline.lineTo(length,.78)
  outline.quadraticCurveTo(length,.92,length-.14,.92);outline.lineTo(0,.92);outline.closePath()
  const g=new T.ExtrudeGeometry(outline,{depth:.023,bevelEnabled:false,curveSegments:8})
  g.translate(0,0,-.0115)
  const group=new T.Group()
  const path=new T.CurvePath()
  const points=outline.getPoints(8).map(p=>V(p.x,p.y,0))
  for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]))
  const edge=new T.TubeGeometry(path,80,.011,6,true)
  group.add(new T.Mesh(g,glass),new T.Mesh(edge,trim))
  for(const h of [.151,.755]){
    const clip=new T.Mesh(new T.BoxGeometry(.112,.108,.054),steel)
    clip.position.set(.049,h,0);group.add(clip)
  }
  group.position.set(x,.299,z)
  group.rotation.y=-side*pi/2
  eastDetails.add(group)
  return group
}

export function pedestrianGates(x,axis,sign){
  const posts=[13.94,16.85,19.12].map(u=>axis+sign*u).sort((a,b)=>a-b)
  for(const z of posts)fixedCabinet(x,z)
  for(let i=0;i<2;i++){
    const lo=posts[i],hi=posts[i+1],half=(hi-lo)/2
    const lane={x,z:(lo+hi)/2,half,progress:0,dir:1,delay:0,
      led:new T.MeshBasicMaterial({color:0x27fafa}),
      screen:new T.MeshBasicMaterial({map:screens[0]}),
      left:wing(x,lo+.193,1,half-.222),right:wing(x,hi-.193,-1,half-.222)}
    reader(x,lo,1,lane)
    reader(x,hi,-1,lane)
    if(!i)indicator(x,lo,-1,lane.led)
    else indicator(x,hi,1,lane.led)
    lanes.push(lane)
  }
}

export function gateBlocked(x,z){
  return lanes.some(l=>l.progress<.92&&Math.abs(x-l.x)<.56&&Math.abs(z-l.z)<l.half)
}

export function updateGates(eye,walking,dt){
  let changed=false
  for(const l of lanes){
    const dx=eye.x-l.x,dz=Math.abs(eye.z-l.z)
    const near=walking&&Math.abs(dx)<3.55&&dz<l.half-.24
    if(near){
      if(l.progress===0)l.dir=Math.sign(dx)||1
      l.delay=.55
    }else l.delay=Math.max(0,l.delay-dt)
    const target=l.delay>0?1:0
    if(target===l.progress)continue
    l.progress=T.MathUtils.clamp(l.progress+(target?dt/.39:-dt/.55),0,1)
    const angle=pi/2*T.MathUtils.smoothstep(l.progress,0,1)
    l.left.rotation.y=-pi/2-l.dir*angle
    l.right.rotation.y=pi/2+l.dir*angle
    l.screen.map=screens[target]
    l.led.color.setHex(target?0x38ff98:0x27fafa)
    changed=true
  }
  return changed
}
