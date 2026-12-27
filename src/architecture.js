import {lakeResidence,photoSlab,mingdeCourt,libraryDetails} from './photo-facades.js'
import * as T from 'three'
import {box,boulder,block,mesh,paint,panel,cyl,rod,label,shade,orb,pi,pick,rnd,V} from './world.js'
import {placeVolume} from './logic/places.js'
import {referenceBlocks} from './data/reference-layout.js'
import {buildWing,finishComplexes} from './complexes.js'
import {cityBlocks} from './city.js'
const tile=0x385769, edge=0xede5d3, glass=0x294353, granite=0x565962
const wallColors=['#dddccf','#e9e3d7','#d4c6ad','#a58672','#75767a','#b9bfbb','#e4e4da','#b9c1c4']
const facades=wallColors.map((color,id)=>{
  const map=paint(1024,1024,(c)=>{
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.save();c.translate(i*128,j*128)
      c.fillStyle=color;c.fillRect(0,0,128,128)
      c.fillStyle='#52505238';c.fillRect(0,1,128,2);c.fillRect(1,1,1,127)
      const w=[92,69,87,90,104,99,115,74][id]
      c.translate((128-w)/2,17)
      c.fillStyle='#ffffffaa';c.fillRect(-3,-3,w+6,85)
      c.fillStyle='#242e33';c.fillRect(0,0,w,77)
      const grad=c.createLinearGradient(0,0,0,80)
      grad.addColorStop(0,pick(['#2d414d','#263342','#41535b']))
      grad.addColorStop(1,pick(['#7499ae','#517889','#9ab6c2','#43647a']))
      c.fillStyle=grad;c.fillRect(3,3,w-6,71)
      if(rnd()<.65){
        c.fillStyle=pick(['#dddfd5a8','#bdd2de8a','#f6e2b979'])
        c.fillRect(4,17,w/2-5,rnd(7,55))
      }
      const n=w>80?3:2
      c.fillStyle=id===4?'#7f919a':'#ced2cf'
      for(let k=1;k<n;k++)c.fillRect(Math.floor(w*k/n),1,3,75)
      c.fillRect(0,16,w,3)
      c.fillStyle='#070f1d55';c.fillRect(0,0,w,7);c.fillRect(0,0,4,77)
      c.fillStyle='#fff9e8';c.fillRect(-5,77,w+10,3)
      c.fillStyle='#17110f55';c.fillRect(-4,80,w+8,5)
      c.restore()
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  const m=new T.MeshLambertMaterial({map})
  m.onBeforeCompile=s=>s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
  vMapUv=uv * floor(vec2(length(instanceMatrix[0].xyz)/3.95,length(instanceMatrix[1].xyz)/4.4)+.5)/8.;`)
  return m
})
export function slab(x,z,w,d,f,id=0,angle=0,roof=false,y0=0,name){
  const h=f*4.4,y=y0+h/2
  box(x,y,z,w,h,d,wallColors[id],angle)
  const b=block(x,z,w,d,angle,true,name)
  if(name)placeVolume(name,b.minX,y0,b.minZ,b.maxX,y0+h+3,b.maxZ)
  shade(x,z,w*1.7,d*1.9)
  for(let i=0;i<4;i++){
    const a=angle+i*pi/2,l=i%2?d:w,r=(i%2?w:d)/2+.06
    panel(facades[id],x+Math.sin(a)*r,y,z+Math.cos(a)*r,l-.18,h,a)
  }
  box(x,y0+.4,z,w+.28,.8,d+.28,granite,angle)
  box(x,h+y0-.2,z,w+.85,.62,d+.85,edge,angle)
  box(x,h+y0+.2,z,w+.4,.38,d+.4,tile,angle)
  box(x,h+y0+.43,z,w-.8,.2,d-.8,0xb2b3ac,angle)
  if(roof)hip(x,h+y0+.34,z,w+2,d+2,Math.min(3,d*.14),tile,angle)
  else box(x,h+y0+1.5,z,w*.22,2.4,Math.min(8,d*.64),wallColors[id],angle)
  return h+y0
}
// Hipped roofs with a raised ridge and projecting eaves.
export function hip(x,y,z,w,d,h,color=tile,a=0,curve=0){
  const points=[], u=w/2,v=d/2,r=Math.max(0,u-v*.85)
  for(let i=0;i<4;i++){
    const p=[[-u,v],[u,v],[u,-v],[-u,-v]]
    const [ax,az]=p[i],[bx,bz]=p[(i+1)%4]
    const k=Math.sign(ax)*r,l=Math.sign(bx)*r
    const point=(t,s)=>[T.MathUtils.lerp(ax+(bx-ax)*t,k+(l-k)*t,s),h*s+curve*(1-s)**3*(2*t-1)**4,T.MathUtils.lerp(az+(bz-az)*t,0,s)]
    const seg=curve?14:1
    for(let j=0;j<seg;j++){
      const t=j/seg,b=(j+1)/seg
      points.push(...point(t,0),...point(b,0),...point(t,1),...point(b,0),...point(b,1),...point(t,1))
      if(curve){
        const p1=V(...point(t,0)).add(V(x,y,z)),p2=V(...point(b,0)).add(V(x,y,z))
        rod(p1,p2,.14,0x687580)
        rod(p1.clone().add(V(0,-.16,0)),p2.clone().add(V(0,-.16,0)),.075,0xb69569)
        rod(p1,V(x+k+(l-k)*t,y+h,z),.063,0x415362)
      }
    }
    if(curve)rod(V(x+ax*1.035,y+curve+.25,z+az*1.035),V(x+k,y+h+.12,z),.19,0x596369)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.computeVertexNormals()
  mesh(g,new T.MeshLambertMaterial({color,side:T.DoubleSide}),x,y,z).rotation.y=a
  box(x,y-.12,z,w-curve*2,.32,d-curve*2,tile,a)
}
function stairs(x,z,w,n){
  for(let i=0;i<n;i++)box(x,.105*(i+1),z-i*.51,w,.21*(i+1),.54,i%2?0xb5afb0:0xc4bfba)
}
function portico(x,z,w,h,count){
  box(x,h,z,w+1,.7,6,edge);box(x,h+.44,z,w+1.4,.23,6.5,tile)
  box(x,h/2,z-2.85,w,h,.36,glass)
  for(let i=0;i<count;i++){
    const px=x+w*(i/(count-1)-.5)
    cyl(px,h/2,z+2.25,.54,h,edge);cyl(px,.45,z+2.25,.76,.9,granite)
    box(px,h-.65,z+2.25,1.7,.6,1.7,0xa6a395)
  }
  for(let i=-5;i<=5;i++){
    box(x+i*1.7,2.96,z-1.98,1.62,3.71,.13,i%2?0x496779:0x324856)
    box(x+i*1.7+.79,2.96,z-1.85,.13,3.83,.2,edge)
    box(x+i*1.7+.57,2.72,z-1.72,.052,1.16,.05,edge)
  }
  box(x,4.87,z-1.91,18.8,.2,.36,edge)
  stairs(x,z+5.6,w,6)
  block(x,z-1,w,4)
}
export function library(){
  libraryDetails()
  photoSlab(520,1163,112,32,11,'library','图书馆')
  hip(520,49.19,1163,114,34,2.14,0x365971)
  photoSlab(520,1179,160,16,3,'granite','图书馆')
  for(const s of [-1,1]){
    photoSlab(520+s*83,1160,21,42,4,'granite','图书馆')
    photoSlab(520+s*51,1164,11,34,11,'library','图书馆')
    for(let j=0;j<6;j++)box(520+s*(7.97+j*7.97),29,1179.2,.32,32,.53,edge)
    box(520+s*44,26,1180,1.2,45,2,edge)
  }
  slab(520,1164,36,21,1,6,0,true,48.7)
  box(520,46.2,1180,99,.83,2.6,edge)
  box(520,13.6,1187,157,.62,1.4,edge)
  box(520,7.4,1187,59,12,.8,glass)
  for(let j=0;j<3;j++)box(520,4.5+j*4.14,1187.46,59,.37,.4,0x86929a)
  for(let i=-5;i<=5;i++){
    box(520+i*4.02,8,1187.71,3.83,3.25,.18,i%3?0x385872:0x4c6984)
    box(520+i*4.02,11.89,1187.71,3.84,2.21,.18,0x304c64)
  }
  for(let i=-12;i<=12;i++)box(520+i*2.38,7.4,1187.46,.15,12,.2,0x728088)
  portico(520,1190,48,10,7)
  hip(520,10.55,1190,51,8,2)
  for(let j=-2;j<=2;j++)box(520+j*3.84,13.29,1192.67,.14,6.21,.16,0x676869)
  for(const y of [12.95,15.48])box(520,y,1192.77,17.1,.095,.092,0x4f5456)
  label('图 书 馆',520,14.37,1193,17.4,3.87,'#bc2025',0,'Microsoft YaHei')
  for(const s of [-1,1]){
    box(520+s*30,7.8,1188,2,15.6,5,granite)
    hip(520+s*30,15.6,1188,5,7,1)
  }
  for(let i=0;i<3;i++)cyl(520,.24+i*.42,1207,6.63-i*1.15,.52,i===2?0x464244:0xaca497)
  boulderStone()
  block(520,1207,11,7)
  placeVolume('图书馆',424,0,1137,616,56,1195)
}
function boulderStone(){
  const g=new T.IcosahedronGeometry(1,3)
  const p=g.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const n=Math.sin(x*11+3*y)*Math.cos(z*14-y*8)+.46*Math.sin(36*y+9*x)
    const h=1+.09*n
    p.setXYZ(i,4.73*x*h,Math.max(-1.53,1.87*y*h+.92*x-.31*Math.sin(6*x)),2.01*z*h)
    const tint=.35+.08*n
    colors.push(tint,tint*.98,tint*.94)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  mesh(g,new T.MeshLambertMaterial({vertexColors:true}),520,2.68,1207)
  boulder(515,1.9,1208,2,1.64,1.26,0x999184)
  boulder(523,1.84,1209,2.7,1.17,1.1,0x928b7c)
}
export function mingde(){
  function wing(x,z,w,d,f,style='mingde'){
    const h=photoSlab(x,z,w,d,f,style,'明德楼')
    hip(x,h+.81,z,w+1.5,d+1.5,Math.min(2.22,d*.135),0x365655)
  }
  wing(518,902,188,24,7)
  wing(518,906,32,26,8)
  mingdeCourt()
  for(const s of [-1,1]){
    wing(518+s*94,901,23,39,7)
    wing(518+s*68,970,70,23,5)
    wing(518+s*99,950,17,64,5)
    const x=518+s*38
    wing(x,975,14,26,5)
    box(x,11,988.28,13.95,22,.44,0xdddcd3)
    box(x,22.33,988.14,14.21,.88,.64,edge)
    label('9',x-1,6,988.55,2.5,3,'#343944')
    label(s<0?'B':'A',x+.3,5.04,988.55,1.1,1.24,'#aa2426')
    for(const j of [-1,1])box(x+j*5.82,11,988.51,.22,21.9,.12,0xc1bdb2)
    box(x,3.91,988.52,13.8,.33,.4,0x858b89)
    placeVolume(s<0?'9B 教学楼':'9A 教学楼',x-7,0,962,x+7,25,988.7)
  }
  placeVolume('明德楼',410,0,879,626,40,933)
}
export function gate(){
  const stone=0xa49d90,red=0xaf281d
  for(const s of [-1,1]){
    for(let j=0;j<2;j++){
      const px=520+s*(14+11*j),h=17-j*5
      for(const z of [1272,1279]){
        box(px,h/2,z,3.4,h,3.7,stone)
        box(px,h/2,z+1.89,2.68,h-.65,.23,0x7b756c)
        box(px,.62,z,3.88,1.24,4.1,0x756e66)
        block(px,z,3.7,4)
        for(let k=0;k<3;k++){
          const len=4.3+k*1.13
          for(let t=-1;t<=1;t++){
            box(px+t*len*.32,h+k*.83,z,.66,.78,len,red)
            box(px,h+k*.83+.31,z+t*len*.32,len,.5,.7,red)
          }
        }
        box(px,h+2.35,z,6.9,.49,7,edge)
        box(px,h+2.9,z,5.2,.9,5.6,granite)
      }
    }
    slab(520+s*34,1275,12,9,1,5)
    for(const z of [1272,1279]){
      box(520+s*22.5,16,z,16,2.6,3,stone)
      box(520+s*22.5,17.5,z,17,.47,3.8,edge)
    }
    for(let i=0;i<6;i++)box(520+s*(16+i*2.42),16.82,1275.5,1,1,8.8,edge)
    for(let j=0;j<4;j++){
      const px=520+s*(7+j*1.4)
      cyl(px,.73,1276,.23,1.46,0x313944);cyl(px,1.1,1276,.24,.18,0xf4be47)
    }
    for(let k=0;k<2;k++){
      const x=520+s*(29+10*k)
      cyl(x,4.8,1285,.17,9.6,0xf3e8cd);cyl(x,.99,1285,.35,2,0xc79a4a)
      for(let j=-2;j<=2;j++){
        const a=V(x,8.6,1285),b=V(x+j*.72,10.8-.6*Math.abs(j),1285)
        rod(a,b,.092,0xd8ad67);orb(b.x,b.y,b.z,.41,.57,.41,0xfff6df,true)
      }
    }
  }
  for(const s of [-1,1]){
    const z=1275.5+s*3.5
    box(520,21,z,40,3.4,3.1,stone)
    box(520,22.9,z,41,.55,3.9,edge)
    box(520,19.3,z,39,.32,3.3,0x746e65)
    for(let j=-9;j<=9;j++)box(520+j*2.05,21,z+s*1.56,.044,3.3,.03,0x706e68)
    label(s>0?'陕西理工大学':'笃学  砺志',520,21,z+s*1.64,15.4,2.64,'#171c23',s>0?0:pi)
  }
  for(let j=-7;j<=7;j++)box(520+j*2.52,20.4,1275.5,1.15,2.45,9,edge)
  for(const [x,y,w] of [[520,23.33,41],[496,17.92,16],[544,17.92,16]]){
    box(x,y,1275.5,w,.27,11.28,0x797e7c)
    for(let j=0;j<w/1.38;j++)box(x-w/2+j*1.38,y-.23,1281.17,.048,.71,.033,0x575a5a)
  }
  for(const s of [-1,1]){
    const x=520+s*34
    box(x,2.33,1279.71,10.92,4.63,.32,0x87847d)
    box(x,2.16,1279.91,6.62,2.81,.18,0x243338)
    for(let i=-2;i<=2;i++)box(x+i*1.62,2.16,1280.04,.11,2.84,.14,edge)
    box(x,2.68,1280.04,6.67,.11,.13,edge)
    for(const j of [-1,1])box(x+j*5.38,2.38,1280.06,.58,4.88,.61,0x716e66)
    box(x,5.05,1275,12.6,.55,10.65,0xb6b1a4)
  }
  placeVolume('南门',476,0,1269,564,30,1288)
}
export function districts(){
  lakeResidence()
  // Campus massing traced from the supplied reference map. The hand-built
  // hero halls, library and Mingde complex are not repeated here.
  for(const row of referenceBlocks){
    const [x,z,w,d,f,id,a,name,role]=row
    if(role)buildWing(row,facades,wallColors)
    else slab(x,z,w,d,f,id,a,id!==3,0,name)
  }
  finishComplexes()
  const {fringe,finish}=cityBlocks()
  for(let i=0;i<16;i++){
    for(const side of [-1,1]){
      for(let j=0;j<2;j++){
        const x=side<0?28-j*106:1030+j*106
        const z=258+i*68
        if(rnd()>.14)fringe(x,z,Math.floor(rnd(32,62)),25,Math.floor(rnd(4,19)),pick([0,1,5,7]))
        const north=side<0?158-j*91:1388+j*94
        if(i<14&&rnd()>.2)fringe(4+i*80,north,Math.floor(rnd(32,60)),23,Math.floor(rnd(4,20)),pick([0,1,5,7]))
      }
    }
  }
  finish()
}
