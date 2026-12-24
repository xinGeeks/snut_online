import * as T from 'three'
import {mesh,instance,box,block,orb,cyl,rod,paint,shade,label,pi,pick,rnd,V} from './world.js'
import {slab} from './architecture.js'
import {lake,courts} from './ground.js'
import {streetTree,streetModels} from './east/street.js'
import {placeVolume} from './logic/places.js'

const leafTexture=paint(256,256,(c)=>{
  for(let i=0;i<1460;i++){
    const a=rnd(0,2*pi),d=113*Math.sqrt(rnd())*(.86+.08*Math.sin(a*9)+.05*Math.cos(a*17))
    const x=128+Math.cos(a)*d,y=128+Math.sin(a)*d
    c.fillStyle='hsl(70,12%,'+rnd(51,99)+'%)'
    c.beginPath();c.ellipse(x,y,rnd(1.1,4),rnd(2.8,8),a+rnd(-1,1),0,pi*2);c.fill()
  }
})
leafTexture.anisotropy=1
const leaves=new T.MeshLambertMaterial({map:leafTexture,alphaTest:.51,side:T.DoubleSide,vertexColors:true})
leaves.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal *= faceDirection;')}
function cloud(n){
  const g=new T.BufferGeometry(),p=[],color=[],uv=[],norm=[]
  for(let k=0;k<n;k++){
    const a=k*2.39996, h=(k+.5)*2/n-1,r=Math.sqrt(1-h*h)
    const center=V(Math.cos(a)*r,h,Math.sin(a)*r).multiplyScalar(rnd(.51,.92))
    const dir=V(Math.sin(a+1),rnd(-.8,.8),Math.cos(a+1)).normalize()
    const u=dir.clone().cross(V(0,1,0)).normalize().multiplyScalar(rnd(.46,.76))
    const v=dir.clone().cross(u).multiplyScalar(rnd(.8,1.32))
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      const q=center.clone().addScaledVector(u,x).addScaledVector(v,y)
      p.push(...q.toArray());uv.push((x+1)/2,(y+1)/2)
      const b=Math.max(.26,.84+q.y*.52)
      color.push(b,b,b);norm.push(...q.clone().add(V(0,.68,0)).normalize().toArray())
    }
  }
  for(const [key,data] of Object.entries({position:p,color,normal:norm,uv}))g.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:3))
  return g
}
const crown=cloud(30),tuft=cloud(9)
const palette=[0x72973e,0x618c45,0x507c36,0x84a84c,0x427d45,0x97aa40,0x739b37]
const bark=0x624735
function tree(x,z,h=rnd(8,14),kind=0){
  const radius=h*(kind===2?.22:rnd(.32,.47)),a=rnd(0,pi*2)
  const col=kind===1?pick([0xffbdbf,0xf3a5ad,0xffd6ca]):kind===3?0x8fb640:pick(palette)
  block(x,z,.55,.55)
  if(streetModels&&kind===0&&x>815&&Math.abs(z-558)<86){
    streetTree(x,z,h,radius,a)
    return
  }
  cyl(x,h*.28,z,h*.022,h*.56,bark)
  cyl(x,.76,z,h*.023,1.49,0xe3dec6)
  shade(x,z,radius*2.7,radius*2.3)
  for(let i=0;i<4;i++){
    const t=a+i*2.4,px=x+Math.cos(t)*radius*.64,pz=z+Math.sin(t)*radius*.64
    rod(V(x,h*(.27+i*.035),z),V(px,h*.66,pz),h*.011,bark)
  }
  instance(crown,leaves,col,x,h*.74,z,radius,h*(kind===2?.45:.35),radius,a)
  if(kind===3){
    for(let i=0;i<15;i++){
      const t=a+i*2.4,px=x+Math.cos(t)*radius*.79,pz=z+Math.sin(t)*radius*.79
      instance(tuft,leaves,col,px,h*.48,pz,.92,rnd(2.3,4.2),1,t)
    }
  }
}
function shrub(x,z,r=1.3,c=pick(palette)){
  instance(tuft,leaves,c,x,r*.53,z,r*1.4,r*.87,r*1.26,rnd(0,6))
}
function flowerbed(x,z,w,d){
  box(x,.18,z,w,.36,d,0xbdb3a1)
  box(x,.44,z,w-.38,.39,d-.38,0x51752f)
  for(let i=0;i<w*d*.8;i++)shrub(x+rnd(-w/2+.4,w/2-.4),z+rnd(-d/2+.4,d/2-.4),rnd(.65,.99),pick([0xe86456,0xffbd57,0xc42b42,0xff8c9b]))
  block(x,z,w,d)
}
function lamp(x,z){
  cyl(x,3.3,z,.082,6.6,0x36424d);cyl(x,.61,z,.18,1.22,0x384049)
  cyl(x,6.28,z,.22,.38,0x26323b)
  orb(x,6.84,z,.38,.55,.38,0xfff7e2,true)
  cyl(x,7.35,z,.22,.12,0x385059)
  for(const s of [-1,1]){
    rod(V(x,5.5,z),V(x+s*.73,6.15,z),.075,0x48525c)
    orb(x+s*.73,6.36,z,.27,.37,.27,0xfff7e6,true)
  }
  block(x,z,.32,.32)
}
function bench(x,z){
  for(const k of [-1,1])box(x+1.15*k,.34,z,.13,.68,.82,0x303a3e)
  for(let i=-2;i<=2;i++)box(x,.68,z+i*.18,3.1,.09,.153,0x9b5530)
  for(let i=0;i<3;i++)box(x,.95+i*.21,z-.42,3.1,.17,.08,0x824626)
  for(const k of [-1,1])box(x+1.15*k,1,z-.43,.12,.86,.12,0x363633)
  block(x,z,3,.94);shade(x,z,5,2.6)
}
export function greenery(){
  for(const x of [151,177,326,348,647,670,764,787,906])
    for(let z=862;z<1264;z+=rnd(10.5,15)){
      if([886,999,1012,1127,1157,1197,1217].some(q=>Math.abs(z-q)<6))continue
      if(x===647&&z>1140&&z<1192)continue
      if((x===348||x===326)&&z>1135&&z<1215)continue
      if((x===906&&z>1030)||(x===177&&z>982))continue
      tree(x,z,rnd(8,14),x===670?2:0)
    }
  for(const z of [835,860,1001,1021,1117,1136,1256,1279]){
    for(let x=z===1117||z===1021?351:175;x<910;x+=rnd(10,15)){
      if((z===1001||z===1136)&&x>653)break
      if([337,658,775].some(q=>Math.abs(x-q)<12)||Math.abs(x-519)<(z===1279?48:27))continue
      if(z===1117&&x>816||z===1001&&x<372||z===1256&&x<419||z===1256&&x>740||z===860&&x>750)continue
      tree(x,z,rnd(7,12),z===1001?1:0)
    }
  }
  for(const [i,p] of lake.entries()){
    if(Math.abs(p.x-518)<16||Math.abs(p.x-596)<8||p.x>630)continue
    const front=p.z>1062,dz=front?1:-1
    shrub(p.x,p.z+dz*1.6,rnd(.72,1.91))
    if(i%11===0&&(!front||p.x<465||p.x>590))tree(p.x,p.z+dz*4,rnd(7,12),i%3?3:1)
  }
  for(const sign of [-1,1]){
    for(const n of [0,1,2]){
      tree(520+sign*69,1213+n*17,rnd(8,11),1)
      flowerbed(520+sign*27,1215+15*n,15,6)
      lamp(520+sign*16,1217+n*19)
      lamp(518+sign*20,1001-29*n)
    }
    for(let j=0;j<7;j++){
      tree(518+sign*24,936+j*10,8,j%3?2:1)
      shrub(518+sign*19,1029+j,1.7)
    }
    flowerbed(518+sign*13,958,6,31)
    flowerbed(518+sign*13,985,6,11)
    flowerbed(518+sign*19,1104,6,14)
    lamp(518+sign*15,1099)
    bench(518+sign*10,1107)
    lamp(518+sign*14,1036)
    tree(518+sign*26,1101,10,3)
  }
  for(let x=348;x<=641;x+=25)for(const z of [1004,1135])if(Math.abs(x-518)>15)lamp(x,z)
  for(let z=875;z<1256;z+=28)for(const x of [329,650,783])lamp(x,z)
  for(let x=181;x<910;x+=31)lamp(x,857)
  for(let x=668;x<=751;x+=12)for(let z=1167;z<1209;z+=12)tree(x,z,8)
  for(let i=0;i<22;i++){
    const a=i*pi/11
    shrub(296+21*Math.cos(a),1177+21*Math.sin(a),2.6)
  }
  for(const [x,z,w,d,n] of [[823,1092,45,106,21],[376,1173,39,65,15],[495,995,252,7,17],[635,606,63,44,11],[605,654,45,46,11],[576,523,35,33,8],[484,527,81,21,11],[747,490,29,32,6],[626,436,47,28,5],[826,825,102,56,18],[300,346,288,60,65]]){
    for(let i=0;i<n;i++){
      const px=x+rnd(-w/2,w/2),pz=z+rnd(-d/2,d/2)
      if(z===995&&Math.abs(px-518)<30)continue
      tree(px,pz,rnd(6,13),i%5?0:1)
    }
  }
  for(let x=177;x<907;x+=12){
    for(const z of [798,865])if((z!==798||x<252)&&Math.abs(x-650)>=12&&Math.abs(x-336)>=12)tree(x,z)
    tree(x,303-(x-175)*.13,14)
  }
  for(let z=516;z<766;z+=12){
    if(z<650)tree(221+(z-516)*.1,z,11,2)
    tree(397+(z-516)*.1,z,10,2)
    tree(590+(z-516)*.19,z)
    if(Math.abs(z-628)>10&&Math.abs(z-558)>65)tree(902,z,11,2)
  }
  for(let x=259;x<476;x+=12){tree(x,791,8);tree(x,832,8)}
  for(const x of [77,982])for(let z=255;z<=1295;z+=18)if(x===77||Math.abs(z-558)>33)tree(x,z,rnd(9,14))
  for(const z of [193,1346])for(let x=105;x<=944;x+=18)tree(x,z,rnd(9,13))
  for(const x of [140,930])for(let z=357;z<1278;z+=12)if(x!==930||Math.abs(z-558)>32)tree(x,z,14)
  for(const s of [-1,1]){
    for(let x=831;x<884;x+=13)tree(x,558+s*30,6+(x%3))
    // Keep the pool-side pavement and parking lane clear. Preserve the layout
    // seed for subsequent trees and cars (17 former shrubs, colour and angle).
    for(let i=0;i<17*2;i++)rnd()
    for(let x=888;x<923;x+=7)tree(x,558+s*41,11+(x%6))
  }
  for(const [x,z,name] of [[542,1116,'天汉湖'],[632,1002,'明德楼'],[547,1201,'图书馆'],[398,835,'田径场'],[675,867,'玉兰路']]){
    box(x,1.85,z,4.9,3.7,.31,0x214657);label(name,x,2.5,z+.18,4,1,'#fffcf4',0,'Microsoft YaHei')
    box(x,1.7,z+.17,4,.05,.1,0x81b6ad);block(x,z,4.9,.4)
  }
}
export function sports(){
  // Separate vector lane markings avoid blurred lines under a grazing camera.
  const lanes=[]
  const add=(x,z)=>lanes.push(345+x*Math.cos(.102)+z*Math.sin(.102),.055,625-x*Math.sin(.102)+z*Math.cos(.102))
  for(let j=0;j<=9;j++){
    const r=61-1.35*j
    for(const s of [-1,1]){
      add(s*r,-58.5);add(s*(r+.16),-58.5);add(s*r,58.5)
      add(s*r,58.5);add(s*(r+.16),-58.5);add(s*(r+.16),58.5)
      for(let i=0;i<92;i++){
        const p=(k,R)=>add(R*Math.cos(pi*k/92),s*(58.5+R*Math.sin(pi*k/92)))
        p(i,r);p(i,r+.16);p(i+1,r)
        p(i+1,r);p(i,r+.16);p(i+1,r+.16)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(lanes,3))
  const marking=new T.MeshBasicMaterial({color:0xfff6e8,side:T.DoubleSide,transparent:true,depthWrite:false})
  marking.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      diffuseColor.a*=1.-smoothstep(65.,290.,1./gl_FragCoord.w);
      #include <opaque_fragment>`)
  }
  mesh(g,marking,0,0,0,false)
  slab(206,718,62,111,3,5,0,true)
  label('体育馆',206,15,776,16,4)
  placeVolume('体育馆',172,0,660,240,18,778)
  for(let i=0;i<11;i++)box(264-i*1.25,.42+i*.53,634,1.4,.78+i*.99,151,i%3?0x427e99:0xb3becc,.105)
  block(258,634,17,151,.105,true)
  for(let j=-3;j<=3;j++){
    const x=250+j*2.4,z=634+j*23
    cyl(x,6,z,.33,12,0xe5dfd5)
    rod(V(x,11,z),V(x+13,13,z-1.3),.35,0xbbbec0)
  }
  box(257,12.4,634,22,.64,152,0xeeeeed,.105,0,.13)
  for(const s of [-1,1]){
    const x=345+s*6,z=625+s*58.7
    for(const k of [-1,1])cyl(x+k*4,1.47,z-k*.41,.1,2.94,0xfafaf6)
    box(x,2.94,z,8.35,.19,.19,0xffffff,.102)
    for(const m of [-1,1]){
      cyl(345+m*73,11,625+s*101,.19,22,0xb1ac9d)
      box(345+m*73,22,625+s*101,5,2,.35,0xf6f5f4)
    }
  }
  for(const [x,z,w,d,n] of courts){
    const u=Math.max(w,d)/n
    for(let i=0;i<n;i++)for(const s of [-1,1]){
      const t=(i-(n-1)/2)*u+(u/2-2)*s,px=w>d?x+t:x+t*.1,pz=w>d?z:z+t
      cyl(px,1.77,pz,.12,3.54,0x23636a)
      box(px,3.83,pz,w>d?.15:2.1,1.45,w>d?2.1:.15,0xd8deda)
      box(px-(w>d?s*.4:0),3.4,pz-(w>d?0:s*.4),.65,.098,.65,0xed7137)
    }
  }
}
export function car(x,z,a){
  const c=pick([0xf6f5ef,0xc2c6cd,0x36465c,0xa03830,0x4c6d7b])
  function part(u,y,v,w,h,d,col){
    box(x+u*Math.cos(a)+v*Math.sin(a),y,z+v*Math.cos(a)-u*Math.sin(a),w,h,d,col,a)
  }
  part(0,.78,0,2.19,.72,5.13,c);part(0,1.37,-.2,1.96,.72,2.57,0x27394b)
  part(0,1.77,-.25,2.03,.14,2.63,c);part(0,1.45,-.42,2,.61,.17,c)
  for(const s of [-1,1]){
    part(.7*s,.92,2.58,.57,.21,.06,0xffefd0);part(.71*s,.92,-2.58,.56,.24,.07,0xb62121)
    part(1.16*s,1.34,.87,.36,.21,.3,c)
    part(0,.51,2.55*s,1.85,.18,.12,0x494950)
    part(0,.75,2.59*s,.65,.24,.045,0x2063ae)
    for(const k of [-1,1]){
      const p=V(x+1.04*s*Math.cos(a)+k*1.57*Math.sin(a),.43,z+k*1.57*Math.cos(a)-1.04*s*Math.sin(a))
      const d=V(Math.cos(a)*s,0,-Math.sin(a)*s)
      const end=p.clone().addScaledVector(d,.15)
      rod(p.clone().addScaledVector(d,-.15),end,.43,0x1e2024)
      rod(end,end.clone().addScaledVector(d,.04),.26,0x9ba2a5)
    }
  }
  block(x,z,2.25,5.2,a);shade(x,z,6,6)
}
export function streets(){
  // Raised kerbs, dropped at junctions and pedestrian crossings.
  const curb=0xc5c3b8
  for(const [z,width,start,end,gaps] of [
    [1320,39,147,912,[475,521,568]],[1266,10,173,909,[337,410,520,658,775]],
    [1127,11,345,767,[413,515,658]],[1012,12,346,648,[517]],
    [848,14,169,650,[337,518,641]]]){
    for(const s of [-1,1])for(let x=start;x<end-2;x+=2){
      if(gaps.some(t=>Math.abs(t-x)<8))continue
      box(x,.086,z+s*(width/2+.13),1.97,.17,.32,curb)
    }
  }
  for(const [x,d] of [[337,13],[658,14],[775,11]]){
    for(let z=860;z<1258;z+=2){
      if([885,997,1012,1127,1157,1197,1217].some(t=>Math.abs(t-z)<8))continue
      for(const s of [-1,1])box(x+s*(d/2+.13),.086,z,.32,.17,1.97,curb)
    }
  }
  for(let i=0;i<14;i++)car(244+i*5.8,1047,0)
  for(let j=0;j<10;j++)car(674+j*7.7,1236,0)
  for(let j=0;j<10;j++)if(j!==4)car(393+j*29,1308,pi/2)
  for(let j=0;j<25;j++)car(112+j*33+rnd(-8,8),1331,-pi/2)
  for(let x=159;x<927;x+=4){
    if(Math.abs(x-520)<40)continue
    box(x,1.2,1283,4,.44,.62,0x4a5155);box(x,.35,1283,4,.7,.73,0x827f76)
    box(x,1.47,1283,.46,2.94,.63,0xa8a399)
    for(let i=1;i<8;i++)cyl(x+i*.5,1.55,1283,.046,2.2,0x454649)
  }
  block(319,1283,320,1);block(744,1283,368,1)
}
