import {envelope,courtHall} from './photo-facades.js'
import * as T from 'three'
import {block,box,cyl,mesh,panel,shade,label,pi} from './world.js'
import {curves,residenceRows} from './data/reference-layout.js'
import {placeVolume} from './logic/places.js'

const trim=0xe6e3d7, coping=0xb6b7b0, base=0x686967, dark=0x354454
const glass=0x3b5969, clay=0x99604a, concrete=0xd0c9b9
const fin=0xc9c3b6
const level=4.4

// A face's horizontal u follows its facade, v points out from the wall.
function face(x,z,a){
  const c=Math.cos(a),s=Math.sin(a)
  return (u,y,v,w,h,d,col)=>box(x+c*u+s*v,y,z-s*u+c*v,w,h,d,col,a)
}
function register(x,z,w,d,a,name,h){
  const b=block(x,z,w,d,a,true,name)
  placeVolume(name,b.minX,0,b.minZ,b.maxX,h+1,b.maxZ)
  return b
}

export function buildWing([x,z,w,d,f,id,a,name,role],facades,colors){
  const h=f*level
  const b=register(x,z,w,d,a,name,h)
  // Curves are registered here, then drawn once by finishComplexes.
  if(role==='curve'){
    // The curved surface is drawn once for the whole fan.
    b.curved=true
    return
  }
  if(name==='博文楼'||name==='博学楼'||residenceRows.some(([n])=>name===n)){
    const style=name==='博文楼'?'bowen':name==='博学楼'?'boxue':'dorm'
    envelope(x,z,w,d,f,a,style)
    return
  }
  const stair=role==='stair',residence=role==='dorm'||role==='end'
  const wall=stair?clay:colors[id]
  box(x,h/2,z,w,h,d,wall,a)
  shade(x,z,w*1.34,d*1.46)
  // Inset the membrane so coplanar sections of adjoining roofs never fight.
  box(x,h+.12,z,w-.12,.24,d-.12,0x898d88,a)
  for(let i=0;i<4;i++){
    const angle=a+i*pi/2,len=i%2?d:w,dist=(i%2?w:d)/2
    const px=x+Math.sin(angle)*dist,pz=z+Math.cos(angle)*dist
    const part=face(px,pz,angle)
    part(0,h+.34,-.17,len-.04,.74,.34,trim)
    part(0,h+.76,-.17,len-.02,.13,.46,coping)
    part(0,.35,.04,len-.1,.7,.15,base)
    if(len<3)continue
    if(stair){
      const width=Math.min(5,len*.64)
      part(0,h/2,.08,width,h-1,.2,glass)
      for(const side of [-1,1])part(width*side/2,h/2,.24,.32,h,.53,trim)
      for(let k=1;k<f;k++)part(0,k*level,.2,width,.4,.22,dark)
      for(const j of [-1,0,1])part(j*width/4,h/2,.22,.08,h,.12,trim)
      continue
    }
    panel(facades[id],px+Math.sin(angle)*.065,h/2,pz+Math.cos(angle)*.065,len-.7,h,angle)
    if(len<12)continue
    part(0,h-.38,.12,len-.12,.46,.46,trim)
    for(let k=1;k<f;k++)part(0,k*level,.075,len-.12,.18,.27,k===1?base:trim)
    if(len<21)continue
    // Align pilasters to the same window pitch as the instanced facade shader.
    const windows=Math.round((len-.7)/3.95),bays=Math.ceil(windows/2)
    const mullion=j=>(len-.7)*(Math.min(2*j,windows)/windows-.5)
    for(let j=0;j<=bays;j++){
      const u=mullion(j)
      part(u,h/2,.19,.39,h-.58,.45,residence?fin:trim)
    }
    if(residence&&i===0&&w>d){
      // Recessed-looking balconies with a slab, metal rail and dividing fins.
      for(let k=1;k<f;k++){
        const y=k*level
        part(0,y,.65,len-.36,.19,1.38,concrete)
        part(0,y+.53,1.23,len-.46,.88,.12,0x849397)
        part(0,y+1.06,1.23,len-.3,.11,.15,dark)
        for(let j=0;j<=bays;j++){
          const u=mullion(j)
          part(u,y+1.77,.74,.18,3.55,1.18,trim)
        }
      }
    }
  }
  // Lift housings indicate access cores instead of repeating a full hip roof.
  if(Math.max(w,d)>32&&Math.min(w,d)>8){
    const u=w>d?w*.29:0,v=w>d?0:d*.27
    const roof=face(x,z,a)
    // Low roof service curbs and exhaust stacks sit behind the parapet.
    if(Math.max(w,d)>50){
      for(let j=0;j<3;j++){
        const offset=-Math.max(w,d)*.3+j*4.1
        const U=w>d?offset:0,V=w>d?0:offset
        roof(U,h+.59,V,2.14,.75,2.14,0x7c807b)
        roof(U,h+1.03,V,2.45,.17,2.45,0xc3c1b3)
      }
    }
    roof(u,h+1.43,v,7,2.52,5.4,concrete)
    roof(u,h+2.77,v,7.55,.22,5.9,trim)
    for(let i=0;i<4;i++)roof(u,h+.88+.26*i,v+2.73,3.9,.14,.1,dark)
  }
}

function roundHall({name,x,z,r,start,end,floors}){
  if(name==='博学楼')return courtHall(x,z,r)
  const h=floors*level,span=end-start,n=Math.ceil(span*r/3.8)
  function shell(radius,y,height,color){
    const geo=new T.CylinderGeometry(radius,radius,height,n*2,1,false,pi/2-end,span)
    mesh(geo,new T.MeshLambertMaterial({color}),x,y,z)
  }
  shell(r-.08,h/2,h,glass)
  shell(r+.3,h+.14,.43,trim)
  shell(r-.24,h+.43,.18,0x8a8e86)
  const step=span/n
  for(let i=0;i<n;i++){
    const a=start+(i+.5)*step,dir=pi/2-a
    const part=face(x,z,dir),width=2*r*Math.tan(step/2)
    for(let j=0;j<floors;j++){
      const y=j*level
      part(0,y+.46,r,width+.08,.92,.45,j?concrete:base)
      part(0,y+1,r+.16,width+.14,.16,.57,trim)
      part(0,y+3.46,r,width,.12,.16,dark)
    }
    part(0,h/2,r,.11,h,.19,trim)
    part(-width/2,h/2,r,.29,h,.59,trim)
  }
  const middle=(start+end)*.5
  shade(x+Math.cos(middle)*r*.5,z+Math.sin(middle)*r*.5,r*2,r*2)
  if(name==='博远楼'&&end===0)entry(x+r*Math.cos(middle),z+r*Math.sin(middle),pi/2-middle,name,14)
}

function entry(x,z,a,name,width){
  const part=face(x,z,a)
  part(0,2.5,.18,width,5,.55,base)
  part(0,2.19,.51,width-1.4,4.35,.16,glass)
  for(let j=-3;j<=3;j++)part(j*(width-1.4)/6,2.15,.63,.09,4.3,.12,trim)
  part(0,3.46,.64,width-1.4,.11,.14,trim)
  part(0,4.93,1.88,width+2,.43,4.8,trim)
  part(0,4.92,4.27,width+2,.56,.16,dark)
  part(0,6.29,.37,width,2.55,.54,concrete)
  for(const sign of [-1,1]){
    const u=sign*(width/2-.6),v=3.7
    const X=x+u*Math.cos(a)+v*Math.sin(a),Z=z-u*Math.sin(a)+v*Math.cos(a)
    cyl(X,2.4,Z,.24,4.8,base)
    block(X,Z,.52,.52)
  }
  label(name,x+Math.sin(a)*.66,6.28,z+Math.cos(a)*.66,Math.min(width-.8,name.length*1.86),1.68,'#862f1d',a)
}

export function finishComplexes(){
  for(const curve of curves)roundHall(curve)
  entry(218,1063.5,pi/2,'博思楼',16)
  for(const [name,z] of residenceRows)entry(707,z+12,0,name,7.6)
  entry(857,1024,0,'12号学生公寓',13)
  entry(843,757.5,pi,'6号楼',10)
  entry(866+11*Math.sin(.061),706+11*Math.cos(.061),.061,'5号楼',10)
}
