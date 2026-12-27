import {box,cyl,rod,orb,label,block,shade,pi,V} from './world.js'
import {boundaryRuns,northGate,dongguan,northApproach,eastBranch} from './data/reference-layout.js'
import {createPavingIndex} from './logic/roads.js'
import {placeVolume} from './logic/places.js'

const steel=0x37454b,stone=0xbcb5a7,cap=0xddd8ca,granite=0x625d58
const white=0xeceae3,glass=0x345064

// Local +v points through the entrance into the campus.
function frame(x,z,a){
  const c=Math.cos(a),s=Math.sin(a)
  const point=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
  function part(u,y,v,w,h,d,color){
    const [X,Z]=point(u,v)
    box(X,y,Z,w,h,d,color,a)
  }
  function solid(u,v,w,d,draw=false,name=''){
    return block(...point(u,v),w,d,a,draw,name)
  }
  function text(str,u,y,v,w,h,color,back=false,font='Microsoft YaHei'){
    const [X,Z]=point(u,v)
    label(str,X,y,Z,w,h,color,a+(back?0:pi),font)
  }
  return {point,part,solid,text}
}

function fence([x,z],[X,Z]){
  const length=Math.hypot(X-x,Z-z)
  const {part,solid}=frame(x,z,Math.atan2(z-Z,X-x))
  const bays=Math.ceil(length/5.6),w=length/bays
  solid(length/2,0,length,.64,false,'校园围栏')
  for(let j=0;j<bays;j++){
    const u=(j+.5)*w
    part(u,.26,0,w,.52,.54,stone)
    part(u,.56,0,w,.11,.62,granite)
    for(const h of [.76,2.24])part(u,h,0,w,.085,.11,steel)
    const bars=Math.ceil(w/.34)
    for(let k=1;k<bars;k++)part(j*w+k*w/bars,1.53,0,.048,1.87,.055,steel)
    part(j*w,1.27,0,.56,2.54,.62,stone)
    part(j*w,2.58,0,.7,.16,.73,granite)
    part(j*w,2.7,0,.58,.09,.62,cap)
  }
  part(length,1.27,0,.56,2.54,.62,stone)
}

function guard({point,part,solid,text},u,name){
  const b=solid(u,0,5.4,5.8,true,name)
  placeVolume(name,b.minX,0,b.minZ,b.maxX,4.5,b.maxZ)
  part(u,.69,0,5.4,1.38,5.8,stone)
  part(u,.19,0,5.52,.38,5.92,granite)
  part(u,2.39,0,5.3,2.04,5.7,glass)
  for(const s of [-1,1]){
    part(u,1.36,s*2.88,5.66,.16,.31,cap)
    for(let j=-2;j<=2;j++){
      part(u+j*1.31,2.38,s*2.86,.095,2.1,.13,white)
      part(u+s*2.65,2.38,j*1.42,.14,2.1,.095,white)
    }
    part(u,2.86,s*2.86,5.4,.09,.13,white)
    part(u+s*2.65,2.86,0,.14,.09,5.73,white)
    part(u,3.86,s*3.58,6.42,.69,.1,steel)
    text('陕西理工大学  '+name,u,3.86,s*3.65,5.65,.56,'#fff3d5',s>0)
  }
  part(u,3.43,0,6.61,.22,7.31,cap)
  part(u,3.86,0,6.4,.7,7.04,steel)
  part(u,4.25,0,6.65,.16,7.34,granite)
  part(u,4.39,0,6.5,.14,7.18,cap)
  shade(...point(u,0),10,10)
  for(const v of [-3.2,0,3.2]){
    const [x,z]=point(-4.42,v)
    cyl(x,.56,z,.135,1.12,steel)
    for(const h of [.7,.96])cyl(x,h,z,.143,.12,0xe6bc74)
    solid(-4.42,v,.3,.3)
  }
  part(4.42,.76,0,.64,1.52,.74,0xe3a338)
  part(4.42,1.4,0,.67,.27,.76,steel)
  solid(4.42,0,.67,.76)
  for(let j=0;j<9;j++)part(4.42,j*.5+1.74,0,.14,.505,.17,j%2?white:0xc43a2e)
  for(let i=-4;i<=4;i++)part(i*.92,.039,-6.5,.49,.025,3.4,0xe1ded0)
  for(const s of [-1,1])part(s*3.86,.039,-1.7,.1,.026,12.5,white)
}

function northEntrance(){
  const {x,z,angle}=northGate
  const f=frame(x,z,angle),{point,part,solid,text}=f
  guard(f,9.45,'北门')
  const mid=-17.5,w=17
  fence([508,420],point(-26,0))
  solid(mid,-1.25,w,4,false,'北门')
  part(mid,.43,0,w,.86,1.32,granite)
  for(let j=0;j<w;j++){
    const u=mid+(j-(w-1)/2),s=j/(w-1),h=4.23+1.32*s*s
    part(u,h/2+.56,0,1.003,h,.97,j%3?0x973e30:0x913a2e)
    part(u,h+.56,0,1.005,.09,1.05,0xc2957e)
    part(u-.498,2.66,-.493,.017,4,.014,0x632b22)
  }
  for(const side of [-1,1])text('陕西理工大学',mid,3.02,side*.528,14.1,2.32,'#ffdea1',side>0,'KaiTi')
  part(mid,.32,-1.86,w,.64,2.67,granite)
  part(mid,.65,-1.86,w+.09,.1,2.76,cap)
  for(let i=0;i<42;i++){
    const [X,Z]=point(mid-8+i*.39,-1.18)
    orb(X,1.04,Z,.71,.52+.06*Math.sin(i),.73,i%3?0x476a32:0x567737)
    const [u,v]=point(mid-8+i*.39,-2.36)
    orb(u,.88,v,.55,.36+.075*Math.cos(i*7.2),.62,i%2?0x9ba23d:0x849938)
    for(let j=0;j<4;j++){
      const [px,pz]=point(mid-8+i*.39+.14*Math.cos(j*2+i),-2.45+.34*Math.sin(i*5+j))
      orb(px,1.26+.09*Math.sin(i+j),pz,.116,.085,.12,j%3?0xd87065:0xf2c668)
    }
  }
  for(const u of [-8.9,-5.2]){
    part(u,1.48,0,.48,2.96,.62,steel)
    solid(u,0,.5,.64)
  }
  part(-7.05,3.01,0,4.48,.24,3.41,steel)
  part(-7.05,2.98,-1.7,4.5,.55,.08,steel)
  text('人行通道',-7.05,2.98,-1.76,2.85,.46,'#f5f1df')
  for(const v of [-11,-18,-25,-32,-39,-46,-53,-60,-67,-74,-81]){
    part(0,.038,v,.15,.025,3.5,0xffe5a8)
    for(const side of [-1,1]){
      part(side*3.65,.037,v,.12,.02,6.99,0xe5e1d6)
      part(side*4.14,.085,v,.26,.17,6.97,0xbcbab4)
    }
  }
  const [sx,sz]=point(-9,-72)
  cyl(sx,2.26,sz,.095,4.52,steel)
  solid(-9,-72,.22,.22)
  part(-9,3.97,-72,6.8,1.78,.2,0x205678)
  for(const side of [-1,1]){
    text('东关正街',-9,4.18,-72+side*.12,4.5,.91,'#ffffff',side>0)
    text('DONGGUAN ZHENGJIE',-9,3.58,-72+side*.12,5,.33,'#fffefa',side>0,'Arial')
  }
}

function roadLights([width,...points]){
  for(let j=1;j<points.length;j++){
    const [x,z]=points[j-1],[X,Z]=points[j]
    const f=frame(x,z,Math.atan2(z-Z,X-x))
    const junctions=createPavingIndex(points[j-1],points[j])
    const len=Math.hypot(X-x,Z-z),n=Math.floor(len/30)
    if(width>=9){
      for(let t=9;t<len-6;t+=7){
        if(!junctions.obstacleAt(...f.point(t,0),1.65))f.part(t,.034,0,3.3,.028,.16,0xe8d39e)
      }
      for(const side of [-1,1]){
        for(let t=5;t<len-4;t+=2){
          const v=side*(width/2+.1)
          const [X,Z]=f.point(t,v)
          if(junctions.obstacleAt(X,Z,1.4))continue
          f.part(t,.092,v,1.96,.18,.26,stone)
          f.part(t,.035,side*(width/2-.61),2,.02,.13,white)
        }
      }
    }
    for(let i=0;i<n;i++){
      const t=(i+.5)*len/n-(width===8&&i===n-1?5:0),side=i%2?1:-1,v=side*(width/2+2.45)
      const [u,p]=f.point(t,v),[a,b]=f.point(t,v-side*2)
      if(junctions.obstacleAt(u,p,.65))continue
      cyl(u,4.48,p,.104,8.96,steel)
      cyl(u,.62,p,.24,1.24,granite)
      rod(V(u,8.65,p),V(a,9.38,b),.082,steel)
      f.part(t,9.38,v-side*2,.58,.19,1.25,steel)
      f.part(t,9.27,v-side*2,.47,.05,1.15,0xffefcc)
      f.solid(t,v,.47,.47)
    }
  }
}
export function perimeter(){
  for(const points of boundaryRuns)for(let i=1;i<points.length;i++)fence(points[i-1],points[i])
  northEntrance()
  guard(frame(141,652,pi/2),8.3,'西门')
  for(const road of [dongguan,northApproach,eastBranch])roadLights(road)
  for(const [name,x,z,w,h,a] of [
    ['校医院',547,326,11.6,12,.23],['励志楼',650,326,9.3,23,.202],
    ['博馨楼',655,375,13.3,23,.18],
    ['大学生事务中心',552,378,28.4,18,.215]
  ]){
    const f=frame(x,z,a)
    f.part(0,h,w,name.length*2.1+1,2.6,.2,cap)
    f.text(name,0,h,w+.13,name.length*2,1.9,'#9f3126',true,'KaiTi')
  }
}
