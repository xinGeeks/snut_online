import * as T from 'three'
import {box,block,cyl,mesh,label,paint,panel,pi,shade,V,rod} from './world.js'
import {placeVolume} from './logic/places.js'

// A01–A12 and B02–B06. Local u runs along the elevation, v points outside.
// Each opening is a shared instance, with relief a few cm in front of its wall.
const ivory=0xe8e6dc,zinc=0xb7bdbb,sill=0xd9dad3,coal=0x414951,green=0x37565b
const palette={
 bowen:[0x888d8e,4.7,.54,2.96,3],mingde:[0xe0e0d9,4.55,.85,2.71,4],
 boxue:[0xebeae5,4.55,.59,2.38,3],library:[0xe3d8c5,4.55,.48,2.18,3],
 granite:[0x595d5f,5.12,.59,2.29,3],dorm:[0xe6e4df,4.13,.58,2.36,2],
 tower:[0xb2aaa0,4.25,.55,2.46,3]
}

// A05, A06. The drum has a solid white shell and separate window openings.
export function courtHall(x,z,r){
 const n=23,h=12.96
 const shell=(radius,y,height,color)=>mesh(new T.CylinderGeometry(radius,radius,height,n*2,1,false,0,pi),new T.MeshLambertMaterial({color}),x,y,z)
 shell(r,h/2,h,0xe4e1d9)
 shell(r+.09,.7,1.4,0x474e53)
 shell(r+.48,h,.43,green)
 shell(r+.24,h+.36,.29,0x888580)
 for(let i=-11;i<=11;i++){
  const a=pi/2+i*pi/n
  const f=face(x+r*Math.sin(a),z+r*Math.cos(a),a)
  if(i%2===0)for(const y of [2.87,7.11,11.26]){
   if(y<3&&Math.abs(i)<=2)continue
   f.window(0,y,2.12,1.93,3,i+5)
  }
  if(Math.abs(i)<=1)f.sign('博学楼'[i+1],0,9.31,.36,1.76,1.54,'#ac2631')
 }
 // A05: three additional levels above the rear of the circular foyer.
 const upper=face(x-3.32,z,pi/2)
 upper.part(0,19.9,-10.5,32,13.56,21,0xedece3)
 upper.part(0,26.66,-10.5,32.68,.53,21.62,green)
 upper.part(0,27.12,-10.5,31.87,.44,20.85,0xa7a398)
 upper.part(0,28.37,-13,8,2.62,6,0xe2ded3)
 for(let j=0;j<3;j++){
  for(let i=-3;i<=3;i++)upper.window(i*4.31,15.98+4.25*j,2.63,2.39,3,7*j+i)
  for(let i=-3;i<=3;i++)face(x-24.32,z,-pi/2).window(i*4.31,15.98+4.25*j,2.63,2.39,3,5*j+i)
  for(const side of [-1,1]){
   const flank=face(x-13.82,z+16*side,side===1?0:pi)
   for(let i=-2;i<=2;i++)flank.window(i*3.83,15.98+4.25*j,2.33,2.33,3,j+5*i)
  }
 }
 placeVolume('博学楼',x-24.32,13.2,z-16,x-3.32,29.8,z+16)
 const f=face(x+r,z,pi/2)
 f.part(0,2.17,.17,9.78,4.34,.52,coal)
 for(let j=-2;j<=2;j++)f.plate(panes[0],1.85*j,2.16,.48,1.79,3.78,0x93999c)
 f.part(0,4.49,1.08,12,.38,3.41,ivory)
 f.part(0,4.68,2.66,12.2,.13,.31,green)
 for(const u of [-4.7,4.7]){
  f.part(u,2.17,2.16,.48,4.34,.54,sill)
  f.post(u,2.16,.48,.54)
 }
 shade(x+r,z,15,29)
 shade(x+r*.5,z,r*2,r*1.9)
}

// The lake and library photographs place a bent pair of high wings east
// of the library. The two footprints and height here are estimates.
export function lakeResidence(){
 for(const [x,z,w,d,h] of [[695,1190,76,18,14],[724,1166,18,30,14]]){
  const top=envelope(x,z,w,d,h,0,'tower')
  block(x,z,w,d,0,true,'湖畔高层')
  placeVolume('湖畔高层',x-w/2,0,z-d/2,x+w/2,top+3,z+d/2)
  box(x,top+.31,z,w+1,.56,d+1,0x696e71)
  box(x,top+.87,z,w+.69,.28,d+.69,ivory)
  for(const s of [-1,1]){
   const u=x+s*(w/2-2.1),v=z-d/2
   box(u,top/2+.52,v,3.94,top+1.04,.98,0xcac4b5)
   box(u,top+1.17,v,5,.38,2.14,coal)
  }
 }
 const entrance=face(691,1181,pi)
 entrance.part(0,2.16,.21,9,4.32,.59,coal)
 entrance.plate(panes[2],0,2.12,.54,8.18,3.96,0x9eacab)
 entrance.part(0,4.49,1.16,10,.4,2.8,green)
}

export function photoSlab(x,z,w,d,f,style,name){
 const h=envelope(x,z,w,d,f,0,style)
 block(x,z,w,d,0,true,name)
 return h
}

export function mingdeCourt(){
 const entrance=face(518,919,0)
 const {part,plate,sign}=entrance
 part(0,4.94,.54,31.6,9.88,1.12,0x394148)
 for(let i=-7;i<=7;i++){
  plate(panes[0],i*1.99,2.45,1.13,1.95,4.18,0x909898)
  plate(panes[0],i*1.99,7.1,1.13,1.95,3.46,0x788994)
 }
 for(let j=-7;j<=7;j++){
  part(j*1.99+.97,2.47,1.22,.086,4.31,.17,zinc)
  if(Math.abs(j)<=3)part(j*1.99+.68,2.12,1.39,.069,1.02,.07,zinc)
 }
 part(0,3.59,1.27,30.2,.13,.12,ivory)
 for(const y of [4.99,8.67])part(0,y,1.34,31.9,.78,.65,ivory)
 for(const u of [-15.3,-8.9,8.9,15.3]){
  part(u,5.08,4.47,1.27,10.16,1.45,0xc4b9a1)
  part(u,.63,4.47,1.44,1.26,1.62,coal)
  entrance.post(u,4.47,1.44,1.62)
  if(Math.abs(u)>10){
   part(u,10.87,4.47,1.87,2.13,1.96,ivory)
   part(u,11.05,5.5,1.2,1.2,.12,green)
   for(const side of [-1,1])box(518+u,11.05,924.59,.12,1.46,.1,ivory,0,0,side*pi/4)
  }
 }
 part(0,9.23,3,30.2,.52,6.09,ivory)
 box(518,9.95,922,29.52,.21,6.5,green,0,.19)
 for(let i=-2;i<=2;i++)part(4.4*i,11.04,4.35,.1,3,.16,zinc)
 for(const h of [11.22,12.88])part(0,h,4.31,13,.074,.064,coal)
 sign('明 德 楼',0,12.13,4.53,13.4,2.74,'#ab202a','KaiTi')
 sign('A',0,5.01,1.74,1.05,.71,'#782321')
 for(let i=0;i<4;i++)part(0,.092+i*.184,7.53-i*.43,26,.184,.46,0xb8b9b5)
 for(const s of [-1,1]){
  const x=518+s*66
  for(const k of [1,2,3]){
   box(x,k*4.4,936,9.5,.32,45,ivory)
   if(k<3)box(x,k*4.4+.66,936,9.5,1.05,45,0xb4b7b3)
  }
  for(let i=0;i<8;i++)for(const j of [-1,1]){
   const u=x+j*4.04,v=915+i*6
   box(u,6.6,v,.64,13.2,.69,ivory);block(u,v,.64,.69)
  }
  box(x,13.56,936,10.5,.54,45.7,green)
 }
 // A02: stone plinth, four-sided balustrade and static folded flag.
 const x=518,z=946
 for(let i=0;i<4;i++)box(x,.14+.28*i,z,8.8-i*.62,.28,7.72-i*.56,0xddd9cf)
 for(const s of [-1,1]){
  box(x+3.07*s,1.58,z,.23,.8,5.54,ivory)
  for(const t of [-1,1])box(x+2.19*t,1.58,z+2.69*s,1.87,.8,.22,ivory)
  for(let i=-2;i<=2;i++)box(x+3.07*s,1.67,z+1.34*i,.39,1.39,.39,ivory)
 }
 block(x,z,8.62,7.44)
 cyl(x,13,z,.098,25,0xbab8ac)
 const cloth=paint(720,480,c=>{
  c.fillStyle='#d62128';c.fillRect(0,0,720,480)
  function star(x,y,r,a){
   c.fillStyle='#ffe275';c.beginPath()
   for(let i=0;i<10;i++){
    const b=a+i*pi/5,h=i%2?r*.382:r
    c.lineTo(x+h*Math.cos(b),y+h*Math.sin(b))
   }
   c.closePath();c.fill()
  }
  star(120,120,72,-pi/2)
  for(const [x,y] of [[240,48],[288,96],[288,168],[240,216]])star(x,y,24,Math.atan2(120-y,120-x))
 })
 const g=new T.PlaneGeometry(6,4,24,8),pos=g.attributes.position
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i)+3
  pos.setXYZ(i,u,pos.getY(i)-.12*u+.17*Math.sin(u*1.8),.45*Math.sin(u*2))
 }
 g.computeVertexNormals()
 mesh(g,new T.MeshLambertMaterial({map:cloth,side:T.DoubleSide}),x,23.21,z).rotation.y=.36
}

export function libraryDetails(){
 // Deep graphite base wraps the lake elevation. Narrow pylons flank the stack.
 photoSlab(520,1148,161,15,3,'granite','图书馆')
 for(const s of [-1,1]){
  const x=520+s*50.96
  const end=face(520+s*56.5,1164,s*pi/2)
  for(const side of [-1,1]){
   end.part(side*11.04,24.91,.57,11.46,49.82,1.5,0xd9cfbc)
   end.part(side*11.04,49.88,.81,12.19,.26,2.6,ivory)
   end.part(side*11.04,50.13,.81,12.43,.26,2.7,0x384d5a)
   end.part(side*5.78,25,.84,.46,49.34,1.17,ivory)
  }
  for(let k=4;k<11;k++)end.window(0,4.4*k+2.4,6.6,2.93,4,k,1.32)
  end.part(0,30,.68,10.1,38.82,1.35,0xc1b7a6)
  for(const y of [43.13,46.98])end.part(0,y,1.59,9.68,.23,.62,ivory)
  for(const side of [-1,1]){
   box(x,25,1164+side*17.14,9.8,50,.7,0xddd3bf)
   box(x,50.25,1164+side*16.44,12,.42,5.6,coal)
   for(let j=0;j<2;j++)box(x,49.48+j*.45,1164+side*16.44,11.5+j,.28,5.54,ivory)
  }
  box(520+s*81,18.56,1160,21.68,.36,43,coal)
 }
 const f=face(520,1140.5,pi)
 f.part(0,6.2,.39,43,12.4,.94,0x4a5156)
 for(let i=-7;i<=7;i++)for(const y of [3,9.35])f.plate(panes[1],i*2.72,y,.91,2.63,5.7,0x9fa59f)
 for(const u of [-19,-10,0,10,19])f.part(u,6.39,1.14,.46,12.8,.54,0x6c7275)
 f.part(0,6.14,1.33,44,.41,1.32,sill)
 f.part(0,12.65,1.33,44,.54,1.32,green)
}

export function grandstand(){
 const a=pi/2+.105,f=face(258,634,a),{part,at}=f
 for(let j=0;j<11;j++){
  const v=6.25-j*1.24,y=.67+j*.63
  part(0,y/2,v,150.9,y,1.27,0xafa9a0)
  part(0,y,v+.56,150.9,.14,.22,0xe1d9c8)
  for(let k=-5;k<=5;k++){
   const u=k*13.43
   if(j>4&&Math.abs(k)<=2)continue
   part(u,y+.22,v,11.53,.45,.73,k%2?0x8b9aa5:0x668595)
   for(let t=-6;t<=6;t++)part(u+t*.87,y+.61,v-.24,.79,.67,.14,j<3?0x688392:0x91a4b3)
  }
 }
 part(0,5.38,-3.82,61,4.43,8.99,0xaaa392)
 for(let j=-8;j<=8;j++)part(j*3.51,5.11,.742,3.27,2.52,.13,0x777e80)
 for(let i=-20;i<=20;i++)part(i*1.48,7.98,.72,.054,1,.07,coal)
 part(0,8.45,.72,59.6,.09,.12,coal)
 part(0,7.16,.77,61.2,1.03,.37,0xe9e2d1)
 for(let j=-23;j<=23;j++){
  const u=j*1.25
  part(u,7.92,-1.83,1.05,.67,.91,0x9b5142)
  part(u,8.4,-2.17,1.05,.82,.22,0xbd6451)
 }
 for(let i=-4;i<=4;i++){
  const u=i*7.07
  const p=at(u,8.82,-6.46)
  cyl(p.x,p.y,p.z,.36,17.64,0xc6c5ba)
  part(u,16.48,1,.32,.34,21.6,coal)
  for(let j=-3;j<4;j++)for(const side of [-1,1])
   rod(at(u,16.48,j*3+1.4),at(u,18.43,j*3+1.4+side*1.5),.111,zinc)
  if(i<4)for(const side of [-1,1])rod(at(u+3.535,16.45,10.49),at(u+3.535+3.535*side,18.36,10.49),.107,zinc)
 }
 part(0,16.45,10.49,57,.22,.24,zinc)
 for(let j=-2;j<=2;j++)part(0,17.94,j*4,64,.33,.25,coal)
 part(0,18.56,1.29,65,.41,22.64,0x9b9d9d)
 part(0,18.1,12.48,65,1.28,.37,0xe0dbd1)
 for(const sign of [-1,1])part(32.35*sign,18.1,1.29,.32,1.28,22.55,0xe0dbd1)
 for(let j=-16;j<=16;j++)part(j*1.96,18.1,12.69,.044,1.18,.03,0x797a77)
}
function surface(w,h,draw){
 const map=paint(w,h,draw)
 map.wrapS=map.wrapT=T.RepeatWrapping
 return new T.MeshLambertMaterial({map})
}
const panes=[2,3,4].map(n=>{
 const mat=surface(384,256,c=>{
  c.fillStyle='#daddd6';c.fillRect(0,0,384,256)
  const g=c.createLinearGradient(0,0,15,256)
  for(const [k,col] of [[0,'#1c2a37'],[.18,'#3d505e'],[.68,'#677c85'],[1,'#435460']])g.addColorStop(k,col)
  for(let i=0;i<n;i++){
   const x=i*384/n+4,w=384/n-8
   c.fillStyle=g;c.fillRect(x,5,w,246)
   c.fillStyle='#131f26a8';c.fillRect(x,5,w,8);c.fillRect(x,5,5,246)
   c.fillStyle='#f0f2ea';c.fillRect(x,57,w,5)
   c.fillStyle='#0e202965';c.fillRect(x,62,w,4)
   for(let j=0;j<12;j++){
    c.fillStyle='rgba(210,215,204,'+(.06+.05*Math.sin(j*1.75))+')'
    c.fillRect(x+j*w/12,69,w/12,180)
   }
  }
  c.fillStyle='#0d1d2c75';c.fillRect(0,0,384,12);c.fillRect(0,0,7,256)
 })
 mat.onBeforeCompile=s=>{
  const header='flat varying vec2 room;\n'
  s.vertexShader=header+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 p=instanceMatrix[3].xyz;
    vec3 q=fract(p*.1031);
    q+=dot(q,q.yzx+33.33);
    room=vec2(fract((q.x+q.y)*q.z),step(3.,p.y)*step(length(instanceMatrix[1].xyz),3.1));`)
  s.fragmentShader=header+s.fragmentShader.replace('#include <opaque_fragment>',`
    float blind=smoothstep(.97-room.x*.48,1.-room.x*.48,vMapUv.y)*step(.66,room.x)*room.y;
    float fold=.77+.16*sin(83.*vMapUv.x+room.x*6.);
    float pane=1.-smoothstep(.19,.33,diffuseColor.r);
    outgoingLight=mix(outgoingLight,vec3(.245,.232,.19)*fold,blind*pane*.72);
    outgoingLight*=1.-.59*step(room.x,.19)*room.y*pane;
    float edge=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
    float sky=smoothstep(-.36,.42,inverseTransformDirection(-normalize(vViewPosition),viewMatrix).y);
    outgoingLight+=vec3(.05,.083,.12)*(.15+edge+sky*.44)*step(diffuseColor.r,.29);
    #include <opaque_fragment>`)
 }
 return mat
})
const masonry=surface(512,512,c=>{
 c.fillStyle='#fff';c.fillRect(0,0,512,512)
 for(let i=0;i<16;i++)for(let j=0;j<16;j++){
  const d=246+Math.floor(6*Math.sin(i*73+j*36))
  c.fillStyle='rgb('+d+','+d+','+d+')';c.fillRect(32*i,32*j,32,32)
  c.fillStyle='#493e3426';c.fillRect(32*i,32*j,32,1);c.fillRect(32*i,32*j,1,32)
  c.fillStyle='#ffffff85';c.fillRect(32*i,32*j+1,32,1)
 }
})
masonry.onBeforeCompile=s=>s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
 vMapUv=uv*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))/3.65;`)
const fan=surface(192,144,c=>{
 c.fillStyle='#d7d5c9';c.fillRect(0,0,192,144)
 c.fillStyle='#41474a';c.beginPath();c.arc(70,72,60,0,2*pi);c.fill()
 c.strokeStyle='#babeba';c.lineWidth=3
 for(let r=5;r<61;r+=6){c.beginPath();c.arc(70,72,r,0,2*pi);c.stroke()}
 for(let i=0;i<9;i++){c.beginPath();c.moveTo(70,72);c.lineTo(70+60*Math.cos(i*.7),72+60*Math.sin(i*.7));c.stroke()}
 c.fillStyle='#878885';c.fillRect(143,9,2,130);c.fillStyle='#76493b';c.fillRect(150,20,31,7)
})
function face(x,z,a){
 const c=Math.cos(a),s=Math.sin(a)
 const at=(u,y,v)=>V(x+u*c+v*s,y,z-u*s+v*c)
 const part=(u,y,v,w,h,d,col)=>box(...at(u,y,v).toArray(),w,h,d,col,a)
 const plate=(m,u,y,v,w,h,col)=>panel(m,...at(u,y,v).toArray(),w,h,a,0,col)
 const sign=(name,u,y,v,w,h,col='#b82122',font='Microsoft YaHei')=>label(name,...at(u,y,v).toArray(),w,h,col,a,font)
 const post=(u,v,w,d)=>{const p=at(u,0,v);block(p.x,p.z,w,d,a)}
 function vent(u,y){
  part(u,y,.41,1.13,.83,.64,0xbabbb5);plate(fan,u,y,.746,1.09,.8)
  for(const j of [-.38,.38])part(u+j,y-.46,.41,.064,.065,.79,coal)
  part(u+.61,y+.22,.23,.055,.84,.12,zinc)
 }
 function windowBay(u,y,w,h,n,seed=0,depth=0){
  const tint=[0xd3dbdb,0xa5afb1,0xedf1eb,0xc1caca,0x99a6aa,0xe3ded0][Math.abs(Math.round(seed))%6]
  plate(panes[n-2],u,y,depth+.098,w,h,tint)
  part(u,y-h/2-.05,depth+.158,w+.22,.104,.34,sill)
  part(u,y+h/2+.035,depth+.105,w+.1,.077,.21,zinc)
 }
 return {at,part,plate,sign,post,vent,window:windowBay}
}

function elevation(f,style,w,floors,end,front){
 const [color,pitch,ratio,height,n]=palette[style],h=4.4*floors
 const {part,plate,window:openingBay,vent,sign}=f
 const teaching=style==='mingde',tower=style==='tower',old=style==='bowen'
 const sparse=end&&['boxue','tower','dorm','library'].includes(style)&&w<38
 plate(masonry,0,h/2,.028,w-.07,h-.04,color)
 const skirt=style==='boxue'?1.22:.71
 part(0,skirt/2,.056,w-.02,skirt,.13,style==='boxue'?0x515963:coal)
 part(0,h-.22,.135,w,.28,.37,style==='boxue'?green:sill)
 const count=sparse?1:Math.max(1,Math.round((w-.9)/pitch)),bay=(w-.9)/count
 if(sparse){
  const stripe=style==='dorm'?0x6193a8:ivory
  for(const side of [-1,1]){
   part(side*(style==='dorm'?w*.32:w*.41),h/2,.077,.21,h-.35,.106,stripe)
   if(tower||style==='library')part(side*2.46,h/2,.09,.42,h,.21,ivory)
  }
 }
 for(let k=0;k<floors;k++){
  const y=k*4.4+2.47
  if(teaching&&k%3===1)part(0,y-1.96,.062,w-.08,1.22,.086,0x989d9d)
  if(old&&k)part(0,y-1.99,.055,w-.1,.16,.14,0xbebdb1)
  if(sparse&&style==='boxue'&&k>=floors-2){
   if(k===floors-2)for(let i=-2;i<=2;i++)part(i*2.6,y,.08,.41,.4,.13,coal)
   continue
  }
  for(let i=0;i<count;i++){
   const u=(i-(count-1)/2)*bay
   if(old&&front&&Math.abs(u)<7.1)continue
   if(sparse&&style==='dorm'&&k===0)continue
   const seed=Math.floor(1e4*Math.abs(Math.sin(37.281*i+573.1*k+w)))
   const opening=sparse?(style==='library'||tower?3.8:2.36):bay*ratio
   openingBay(u,y,opening,height,n,seed)
   if((style==='dorm'||style==='boxue'||old||tower)&&k>0&&!sparse&&seed%7<2)
    vent(u+.18,y-height/2-.62)
   if(teaching&&k===0&&i%4===0)vent(u+.24,y+1.72)
  }
 }
 if(teaching||tower||old){
  for(let j=0;j<=count;j+=teaching?2:1){
   if(sparse||old&&front&&Math.abs(j-count/2)*bay<7.1)continue
   const u=bay*(j-count/2)
   part(u,h/2,.16,tower?.68:.37,h-.39,.36,tower?0xd6cec0:old?0xbbb9ac:ivory)
  }
 }
 if(style==='boxue'&&sparse&&floors===5){
  part(-.5,4.36,.16,2.63,1.21,.12,0x496272)
  sign('1  博学楼',-.5,4.36,.237,2.32,.59,'#fffdf2')
 }
}

// Retain the map footprints even where the photographed end walls have few windows.
export function envelope(x,z,w,d,floors,a,style){
 const h=floors*4.4
 box(x,h/2,z,w,h,d,palette[style][0],a)
 shade(x,z,w*1.35,d*1.58)
 for(let i=0;i<4;i++){
  const angle=a+i*pi/2,r=(i%2?w:d)/2,len=i%2?d:w
  if(len<3)continue
  const f=face(x+Math.sin(angle)*r,z+Math.cos(angle)*r,angle)
  if(style==='mingde'&&i===0&&w===14)continue
  elevation(f,style,len,floors,i%2?d<w:w<d,i%2===0&&style==='bowen'&&w>70)
  f.part(0,h+.44,-.13,len-.02,.79,.29,style==='boxue'?green:ivory)
  f.part(0,h+.87,-.13,len+.1,.12,.49,style==='bowen'?0x355b71:coal)
  if(len>19){
   for(const u of [len/2-.45,-len/2+.45]){
    const p=f.at(u,h/2,.29)
    cyl(p.x,p.y,p.z,.085,h,zinc)
    for(let j=0;j<floors;j++)f.part(u,1+4.4*j,.19,.23,.092,.39,coal)
   }
  }
  if(i%2===0&&w>70&&style==='bowen')bowen(f)
 }
 box(x,h+.08,z,w-.36,.16,d-.36,0x908d85,a)
 if(w>45)for(let i=-2;i<=2;i++)box(x+Math.cos(a)*i*w/6,h+.19,z-Math.sin(a)*i*w/6,.092,.09,d-.74,zinc,a)
 return h
}
function bowen({part,window,sign,post,plate}){
 part(0,7.8,.16,13.91,10.1,.37,0x9a9890)
 for(let i=-1;i<=1;i++){
  const u=i*4.3
  for(const y of [6.36,11.12])window(u,y,2.96,2.93,2,i+3,.31)
  part(u,9.01,.36,3.28,1.63,.21,0xbab4a6)
  part(u,9.02,.487,2.86,1.28,.12,0x99978f)
  sign('博文楼'[i+1],u,6.71,.75,2.22,1.83,'#ab1620')
 }
 for(let j=-1.5;j<=1.5;j++)part(j*4.3,8.61,.49,.58,8.77,.54,0xdcd9c8)
 part(0,4.16,1.69,14.9,.32,3.8,ivory)
 part(0,4.35,3.57,15.36,.19,.24,0xf6f5ea)
 part(0,2,.33,13.86,4,.6,0x353a3b)
 for(const u of [-4.43,0,4.43]){
  plate(panes[1],u,2,.68,3.88,3.52,0x829094)
  for(const k of [-1,1])part(u+k*.23,1.78,.79,.056,1.05,.09,zinc)
 }
 for(const u of [-6.65,-2.18,2.18,6.65]){
  part(u,2,3.06,.42,4,.44,ivory);post(u,3.06,.42,.44)
 }
 for(let j=0;j<3;j++)part(0,.06+j*.12,4.12-.41*j,14.3,.12,.45,0x989c98)
 for(const s of [-1,1])for(let k=0;k<3;k++){
  const u=s*8.98
  for(let j=-6;j<=6;j++)part(u+j*.172,k*4.4+2.43,.4,.038,2.97,.044,zinc)
 }
}
