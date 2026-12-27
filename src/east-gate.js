import * as T from 'three'
import {V,pi,box,block,cyl,rod,orb,shade,pick,rnd,instance,panel} from './world.js'
import {pedestrianGates} from './east/pedestrian.js'
import {glaze} from './east/glass.js'
import {gardenPools} from './east/pools.js'
import {facadeDetails} from './east/facades.js'
import {car} from './landscape.js'
import {planting,lawn,treeSeat,rootShade,flowerPot} from './east/trees.js'
import {sideHalls,westParking,parkingPose} from './east/layout.js'
import {parkedCar,streetModels,streetTree,scooterRows} from './east/street.js'
import {eastOrigin as east,eastBuildings,pools,courtyardLanes} from './data/spatial.js'
export {east}
const {x:X,z:Z}=east
const brass=0xc99b44, steel=0xc9cfd1, dark=0x303841, yellow=0xffc329
const local=(u,v,h)=>V(X-v,h,Z-u)
const stone=0xd7cec0
const detailed=streetModels
function base(u,v,w,d,h,t,c){
  box(X-v,h,Z-u,d,t,w,c)
}
function obstacle(u,v,w,d,draw=false){block(X-v,Z-u,d,w,0,draw)}
function pole(u,v,h,r,t,c){cyl(X-v,h,Z-u,r,t,c)}
function post(u,v,h,r,t,c,d=r){const p=local(u,v,h);orb(p.x,h,p.z,d,t,r,c)}
function lamp(u,v){
  pole(u,v,.68,.28,1.36,brass)
  pole(u,v,3.77,.12,6.61,0xf2e9cf)
  pole(u,v,6.95,.34,.56,brass)
  for(let i=0;i<6;i++){
    const a=i*pi/3,du=1.22*Math.cos(a),dv=1.22*Math.sin(a)
    rod(local(u,v,6.51),local(u+du,v+dv,7.16),.061,brass)
    pole(u+du,v+dv,7.27,.085,.37,brass)
    post(u+du,v+dv,7.72,.294,.41,0xfff7e6)
  }
  post(u,v,7.89,.44,.57,0xfff8dc)
  obstacle(u,v,.45,.45)
}
function turnstile(u,v,dir){
  // Barriers stay on the car lanes, with a clear walking route through each arcade.
  base(u,v,.52,.68,.76,1.52,yellow)
  base(u,v,.55,.71,1.59,.17,dark)
  obstacle(u,v,.52,.68)
  base(u-dir*.28,v,.1,.4,1.27,.47,0x242933)
  for(let i=0;i<4;i++){
    base(u,v-.352,.47,.036,.25+.22*i,.097,0x202830)
    base(u,v+.353,.47,.036,.25+.22*i,.097,0x202830)
  }
  pole(u,v,2.25,.063,1.31,steel)
  base(u,v, .26,.49,2.95,.2,dark)
  base(u,v-.252,.17,.023,2.95,.13,0x8d9fab)
  base(u,v-.285,.29,.075,3.08,.039,0xd2d3cf)
  post(u,v-.283,2.95,.067,.067,0x0c1620,.036)
  for(const d of [-1,1])post(u+d*.092,v-.28,2.95,.019,.021,0xa43524)
  base(u,v-.349,1.28,.34,.022,.13,0x30363b)
  for(let j=0;j<3;j++)base(u+(j-1)*.062,v-.365,1.28,.025,.012,.046,0x81e589)
  for(let i=0;i<9;i++)base(u+dir*(i+.5)*.45,v,.452,.124,1.08,.142,i%2?0x244b8c:yellow)
  obstacle(u+dir*2,v,4,.16)
}
function rail(u,a,b){
  const n=Math.ceil((b-a)/2.5)
  for(let j=0;j<n;j++){
    const y=a+(b-a)/n*j
    base(u,y,.13,.16,.42,.84,steel)
    base(u,y,.34,.43,.095,.17,0x52585d)
    base(u,y,.15,.18,.8,.075,0xe2ad46)
  }
  base(u,(a+b)/2,.105,b-a,.72,.097,0xf1f4f3)
  base(u,(a+b)/2,.077,b-a,.38,.067,steel)
  obstacle(u,(a+b)/2,.11,b-a)
}
function inscriptionBed(){
  for(let j=0;j<23;j++){
    const u=(j-11)*.307,h=rnd(.83,1.01)
    post(u,-1.34,.74,.31,h-.64,0x2e4320,.36)
    if(detailed)planting(X+1.33,.595,Z-u,.43,true)
    for(let k=0;k<7;k++){
      const a=u+rnd(-.13,.13),b=rnd(-1.69,-1.08),y=h+rnd(.014,.21)
      rod(local(a+.07,b,.7),local(a,b,y),.008,0x43592d)
      const color=pick([0xc33142,0xb42029,0xe5856d,0x96191c,0xad2337])
      for(let n=0;n<5;n++)post(a+.033*Math.cos(n*1.26),b+.033*Math.sin(n*1.26),y+.009*(n%2),.033,.026,color)
      post(a,b,y+.021,.024,.027,0xffbd4c)
    }
  }
}
const cover=new T.CylinderGeometry(1,1,1,40)
const iron=new T.MeshStandardMaterial({roughness:.75,metalness:.21})
const leaf=new T.BufferGeometry()
leaf.setAttribute('position',new T.Float32BufferAttribute([
  0,0,-.61, -.32,.13,-.35, .01,.04,-.28, .3,.06,-.35, -.48,.11,-.03,
  .05,.02,.04, .49,.16,0, -.31,.19,.25, .05,.04,.27, .29,.15,.32,
  .08,.23,.52, .03,.02,-.82, -.04,0,-.58
],3))
leaf.setIndex([0,1,2, 0,2,3, 1,4,2, 2,4,5, 2,5,6, 2,6,3, 4,7,5, 7,8,5,
  5,8,9, 5,9,6, 7,10,8, 8,10,9, 0,11,12])
leaf.computeVertexNormals()
const dry=new T.MeshLambertMaterial({side:T.DoubleSide})
function streetDrain(s){
  // Flush trench covers across the wheel paths. Keep all detail above the slab.
  for(let i=0;i<8;i++){
    const u=s*(4.61+i*1.02)
    base(u,-6.02,1.008,.33,.046,.019,0x55544f)
    for(let j=-5;j<=5;j++)base(u+.087*j,-6.02,.043,.224,.057,.008,0x24282a)
  }
  for(const [u,v] of [[10.74,14.1],[18.7,25.84],[24.72,-5.9]]){
    for(const [y,r,t,c] of [[.041,.61,.023,0x554e48],[.054,.55,.012,0x302e2b],[.063,.5,.012,0x635e55]])
      instance(cover,iron,c,X-v,y,Z-u*s,r,t,r)
    for(let i=-4;i<=4;i++)base(s*u,v+i*.087,Math.sqrt(.86-.03*i*i),.021,.074,.012,0x44413d)
    for(const d of [-1,1])pole(s*u+d*.33,v,.08,.039,.015,0x1b1f22)
  }
  for(let i=0;i<14;i++){
    const u=s*(14.27+1.49*i)
    base(u,-7.34,1.475,.325,.106,.182,i%3?0x9b9890:0xaba59b)
  }
  // Dry leaves collect at the kerb and outer corners, away from the wheel paths.
  for(let i=0;i<115;i++){
    const u=s*rnd(13.6,32.9),v=i<70?-7.11+Math.pow(rnd(),3)*1.56:rnd(-5.75,-4.35)
    instance(leaf,dry,pick([0x8a5d29,0xad7c40,0x846330,0x787342]),X-v,.039,Z-u,rnd(.05,.098),.083,rnd(.097,.19),rnd(0,pi*2))
  }
}
function checkIn(){
  inscriptionBed()
  const cone=new T.CylinderGeometry(.048,.245,.74,16)
  const stripe=new T.CylinderGeometry(.117,.159,.152,16)
  const plastic=new T.MeshStandardMaterial({roughness:.64})
  for(const s of [-1,1])streetDrain(s)
  shade(X+1,Z,7,11)
  obstacle(0,-.48,7.71,3.11,true)
  for(const s of [-1,1]){
    obstacle(s*28,-3.9,3.64,1.8,true)
    // Slab joints, flush drains, parapet caps and rainwater pipes.
    for(let j=0;j<9;j++){
      base(s*(13.6+j*1.56),1.83,.029,9.86,5.483,.03,0x605853)
    }
    for(let j=0;j<7;j++)base(s*20,-2.73+j*1.53,13.88,.029,5.484,.032,0x605853)
    for(const du of [15,23.71]){
      base(s*du,5.6,.55,.55,5.5,.06,0x343338)
      for(let n=-2;n<=2;n++)base(s*du+.08*n,5.6,.03,.46,5.54,.04,steel)
    }
    for(const v of [-2.65,6.56])pole(33.32*s,v,3.48,.096,6.96,0x6d6564)
    obstacle(s*12.99,1.78,.67,10.08,true)
    obstacle(s*26.44,1.74,13.95,12.8,true)
    shade(923.5,Z-s*25,22,23)
    shade(923.4,Z-s*16.45,17.4,15.2)
    for(const v of [-.65,3.82]){
      base(s*16.25,v,.49,1.48,4.52,.09,0x625c54)
      base(s*16.25,v,.38,1.38,4.46,.04,0xf8f5e3)
    }
    // Pedestrian opening and service desk.
    base(s*19.16,2.1,.87,4,.55,1.1,0x683733)
    base(s*19.16,2.1,1.22,4.3,1.15,.13,0xbcb1a1)
    base(s*19.16,2.1,1.13,4.22,.17,.17,0x343336)
    for(let i=0;i<14;i++)base(s*18.71,.22+i*.288,.047,.035,.56,.97,0x462620)
    base(s*19.07,1.26,.31,.56,1.268,.047,0x25272b)
    base(s*19.12,1.26,.07,.09,1.46,.36,0x25272b)
    base(s*19.12,1.26,.081,.83,1.72,.57,0x202329)
    base(s*19.071,1.26,.026,.764,1.72,.492,0x485662)
    base(s*16.65,-2.06,.45,.37,4.43,.14,0xdad7cc)
    post(s*16.65,-2.06,4.35,.153,.153,0x212733)
    obstacle(s*19.16,2.1,1.22,4.3)
    pedestrianGates(X+1.37,Z,s)
    for(let j=0;j<44;j++){
      const u=s*(33.39+j*.36)
      pole(u,-.4,1.08,.038,2.16,steel)
      if(j%11===0)base(u,-.4,.98,.29,.38,1.96,stone)
    }
    for(const h of [.29,1.77])base(s*41,-.4,15.6,.13,h,.118,steel)
    obstacle(s*41,-.4,15.6,.15)
    rail(s*4.1,-6.5,4.75)
    rail(s*8.57,-6.4,11.45)
    turnstile(s*4.07,1.25,s)
    turnstile(s*12.55,1.25,-s)
    for(let j=0;j<15;j++)base(s*(4.38+j*.54),-3.61,.53,.52,.08,.11,j%2?yellow:dark)
    for(let j=0;j<6;j++){
      const u=s*(7+j*2.65),v=22+j*1.05
      instance(cone,plastic,0xe86e0e,X-v,.48,Z-u,1,1,1)
      instance(stripe,plastic,0xfaf6e5,X-v,.52,Z-u,1,1,1)
      base(u,v,.59,.59,.08,.09,0x423b36)
      shade(X-v,Z-u,1.13,1.04)
    }
  }
  // Splitter island and guard station.
  base(-4.02,7,1.7,2.49,1.54,3.08,0x9a8473)
  base(-4.02,7,1.78,2.58,2.18,1.33,0x263640)
  const boothGlass=glaze(new T.MeshLambertMaterial({color:0x313940}),'curtain')
  for(const s of [-1,1]){
    panel(boothGlass,X-7+s*1.301,2.18,Z+4.02,1.71,1.31,s*pi/2)
    panel(boothGlass,X-7,2.18,Z+4.02+s*.902,2.55,1.31,s>0?0:pi)
  }
  for(const y of [.18,1.48,2.61,2.94,3.08])base(-4.02,7,1.87,2.66,y,.074,steel)
  for(const u of [-4.93,-3.11])for(const v of [6.37,7.59])base(u,v,.069,.052,2.2,1.45,steel)
  for(const v of [5.69,8.31])for(let i=0;i<5;i++)base(-4.02,v,1.73,.046,.36+.195*i,.026,0x61584f)
  shade(X-7,Z+4.02,5.1,3.86)
  base(-4.02,7,2.03,2.83,3.22,.27,0xd3cebf)
  obstacle(-4.02,7,1.8,2.6)
  for(const u of [-4.84,-3.2])for(const v of [5.75,8.25])base(u,v,.08,.08,2.19,1.45,0xf2e7cf)
}
function plaza(){
  gardenPools(X,Z)
  for(const v of [41.2,74,115.9]){
    base(0,v,63,.27,.06,.02,0x888686)
    for(const d of [-1,1])base(0,v+d*.37,63,.29,.061,.025,0xeee7df)
  }
  for(const s of [-1,1]){
    for(const u of [8.8,22.6,27.5]){
      base(s*u,77,.3,75,.062,.022,0xa7a5a0)
      base(s*(u+.23),77,.12,75,.062,.023,0xece1cc)
    }
    for(let k=0;k<5;k++){
      const v=42+13*k,u=30*s
      if(detailed){
        base(u,v,4.84,4.84,.17,.23,0x453f38)
        treeSeat(X-v,Z-u)
        for(let i=-3;i<=3;i++)for(let j=-4;j<=4;j++){
          if(!i&&!j)continue
          planting(X-v+j*.45+.09*Math.sin(11*i+j),.4,Z-u+i*.38+.09*Math.cos(j-i),1.09+.24*Math.sin(12*j+5*i))
        }
      }else{
        base(u,v,4.9,4.9,.242,.38,0x928273)
        base(u,v,4.46,4.46,.48,.12,0x543b2e)
      }
      for(const t of [-1,1]){
        if(!detailed)for(let j=0;j<5;j++)base(u+t*(1.48+j*.17),v,.145,4.49,.66,.145,[0x946344,0x815434,0x965f3e,0x855838,0xa26b47][j])
        for(const end of [-1,1]){
          if(detailed)base(u+t*1.8,v+end*1.86,.73,.118,.455,.148,0x393633)
          base(u+t*1.8,v+end*1.86,.85,.12,.56,.086,0x393633)
          for(let j=0;j<5;j++)pole(u+t*(1.48+j*.17),v+end*1.86,.734,.019,.012,0x433d37)
        }
      }
      obstacle(u,v,4.93,4.93)
    }
    for(const v of [52,95])lamp(s*34.71,v)
    lamp(s*14.55,105.4)
    const {parking}=s<0?sideHalls.art:sideHalls.zhiyuan
    const lane=courtyardLanes.find(l=>l.side===s)
    for(const x of [...parking,...westParking]){
      const {z,angle}=parkingPose(lane,x)
      if(streetModels)parkedCar(x,z,angle)
      else car(x,z,pi*.5+angle)
    }
    obstacle(s*(pools.inner+pools.outer)/2,(pools.near+pools.far)/2,pools.outer-pools.inner+.34,pools.far-pools.near+.2)
    terrace(s)
    sideGarden(s)
    // Stair cheeks and the raised portico.
    obstacle(s*8.15,127.1,.39,33.2)
    obstacle(s*7.48,141.6,.88,.89)
    obstacle(s*20.3,147.3,25,1.3)
    for(let j=0;j<5;j++)obstacle(s*(9.3+j*5.5),143.43,.68,.66)
    obstacle(s*28.6,161,13.9,28.3)
  }
  // Share the distant silhouettes and the radar footprints. Only the rim
  // of the rotunda is solid, leaving the inner court open.
  for(const [name,x,z,w,d,,shape] of eastBuildings){
    if(shape==='rotunda'){
      for(let i=0;i<20;i++){
        const a=i*pi/10,r=w/2-1.06
        block(x+r*Math.sin(a),z+r*Math.cos(a),3.24,1.04,a,true,name)
      }
    }else block(x,z,w,d,0,true,name)
  }
  block(810,500.3,4,2.6)
  block(841,499.09,7.4,.6)
  for(const x of [837.27,844.73])block(x,500.7,.41,.49)
  shade(841,492,91,39)
  // Left-hand Zhiyuan hall and projecting lobby.
  block(852,611.87,8.72,.36)
  for(const x of [847.02,856.98])block(x,611.27,1.06,1.74)
  shade(841,622,106,34)
  obstacle(0,146.1,16.6,5.35)
  shade(765,Z,65,94)
}
export function eastFloor(x,z){
  if(Math.abs(x-sideHalls.art.entry)<4.2&&z>499&&z<=503.685)return Math.min(.4,.13*(1+Math.floor((503.685-z)/.35)))
  if(Math.abs(x-sideHalls.zhiyuan.entry)<6.48&&z>=606.75&&z<613)return Math.min(.6,.15*(1+Math.floor((z-606.75)/.4)))
  if(Math.abs(z-Z)>8.2||x<780||x>814.5)return 0
  const d=814.5-x
  const steps=v=>Math.min(15,Math.max(0,1+Math.floor(v/.38)))
  return .18*(steps(d)+steps(d-8.6))
}
export function eastGate(){
  facadeDetails()
  checkIn()
  plaza()
}

function terrace(s){
  // The two climbing sections and two level sections meet at the same heights
  // as the stone bands in the exported stair mesh.
  const edges=[[110.5,.12],[116.2,2.7],[119.1,2.7],[124.8,5.4],[142.35,5.4]]
  for(let i=1;i<edges.length;i++){
    const [v0,y0]=edges[i-1],[v1,y1]=edges[i],u=s*8.1
    const count=Math.ceil((v1-v0)/.37)
    for(let n=0;n<count;n++){
      const f=n/count
      pole(u,v0+(v1-v0)*f,y0+(y1-y0)*f+.54,n%4?.024:.053,1.09,0x808687)
    }
    for(const h of [.31,.89,1.08])rod(local(u,v0,y0+h),local(u,v1,y1+h),h===1.08?.063:.029,steel)
  }
  for(const [v,y,offset] of [[109.8,0,8.27],[117.7,2.7,4.32],[127.6,5.4,4.32],[135.1,5.4,4.32],[141.2,5.4,3.73]]){
    const u=s*offset
    if(detailed)flowerPot(X-v,y,Z-u)
    else{
      pole(u,v,y+.16,.38,.32,0xbfa482)
      pole(u,v,y+.45,.52,.35,0xd2b695)
      pole(u,v,y+.65,.6,.11,0xe2c6a3)
      post(u,v,y+.73,.54,.19,0x6b2450)
      for(let k=0;k<24;k++){
        const a=k*2.4,r=.5*Math.sqrt(k/24)
        post(u+Math.cos(a)*r,v+Math.sin(a)*r,y+.9-r*.22,.127,.095,[0xc32286,0x932585,0xed518b][k%3],.132)
      }
    }
    obstacle(u,v,1.06,1.06)
  }
  base(s*22.35,113.7,22.4,14,.135,.24,0x819840)
  lawn(811.3,.266,Z-s*22.35,14,22.4,0x778f44)
  if(detailed){
    streetTree(809.1,Z-s*29.72,5.62,3.33,s*2.21)
    rootShade(809.1,.279,Z-s*29.72,3.8)
  }
  for(const v of [106.7,120.7])base(s*22.35,v,22.65,.21,.21,.34,0x9e9d91)
  for(const u of [11.15,33.55])base(s*u,113.7,.22,14,.21,.34,0x9e9d91)
  obstacle(s*22.35,113.7,22.5,14)
  for(let k=0;k<10;k++)for(const v of [107.65,119.76]){
    if(v<115&&k%3!==0)continue
    const u=s*(12.27+2.2*k),r=.68+.14*Math.cos(k*4+v)
    if(detailed)planting(X-v,.26,Z-u,r*1.16,true)
    else post(u,v,.48,r,.64*r,0x45622e,.92*r)
  }
  // Low clipped borders stay within the basin footprint and off the roadway.
  for(const v of [124.35,141.57]){
    if(detailed)base(s*21.74,v,24.88,.69,.53,.31,0x243418)
    else base(s*21.74,v,24.88,.77,.67,.58,0x3e5826)
    for(let j=0;j<32;j++){
      const u=s*(9.78+.77*j)
      if(detailed)planting(X-v,.5,Z-u,.71,true)
      else post(u,v,.91,.62,.36+.06*Math.sin(u*6),j%3?0x526b2c:0x475d27,.51)
    }
  }
  for(let i=0;i<22;i++){
    const v=124.85+.78*i
    if(detailed)planting(X-v,.48,Z-s*34.57,.69,true)
    else post(s*34.57,v,.78,.56,.53,0x435d29,.64)
  }
  // Inactive fountain heads in rows, surrounding two concentric rings.
  for(let j=0;j<7;j++)for(let k=-7;k<=7;k++){
    if(Math.abs(k)<3&&Math.abs(j-3)<3)continue
    pole(s*(21.77+k*1.54),127.1+1.94*j,.674,.057,.14,0x685e43)
  }
  for(const radius of [1.35,3.23]){
    const ring=a=>local(s*(21.77+radius*Math.cos(a)),133+radius*Math.sin(a),.644)
    for(let k=0;k<32;k++){
      const p=ring(k*pi/16)
      rod(p,ring((k+1)*pi/16),.045,0x424b38)
      if(k%2===0)cyl(p.x,.71,p.z,.068,.17,0x877249)
    }
  }
}

function sideGarden(s){
  const art=s<0,{entry,plots}=art?sideHalls.art:sideHalls.zhiyuan
  if(!art&&detailed)scooterRows(entry)
  for(const [a,b,c,d] of plots){
    const x=(a+b)/2,z0=Z+s*(c+d)/2
    lawn(x,.038,z0,b-a,d-c,0x68843b)
    for(const edge of [c,d])box(x,.12,Z+s*edge,b-a,.24,.19,0xbdb9aa)
    for(const end of [a,b])box(end,.12,z0,.19,.24,d-c+.18,0xbdb9aa)
    for(let i=a+1.85;i<b-1.35;i+=3.47){
      const z=Z+s*(47.25+.51*Math.sin(i)),r=1.34+.32*Math.sin(i*4)
      if(detailed)planting(i,.06,z,r,true)
      else orb(i,.63,z,r,r*.64,r,0x375b32)
    }
  }
  if(detailed){
    const positions=art?[806,814,821,830,852,861,868,878]:[806,814,822,830,839,865,871,880]
    for(const [i,x] of positions.entries()){
      const z=Z+s*(49.6+1.3*Math.sin(x)),h=6.12+(i%3)*1.29
      streetTree(x,z,h,3.35+.42*(i%3),i*2.39+s)
      block(x,z,.54,.54)
    }
  }
  for(const side of [-1,1]){
    box(entry+side*5.9,.14,Z+s*48.9,.26,.28,8.05,0xc7c3b6)
    for(let i=0;i<7;i++)box(entry+side*5.37,.039,Z+s*(45.26+1.12*i),.67,.052,.65,0x95928c)
  }
  if(!detailed)for(let x=799;x<890;x+=7.3)box(x,.055,Z+s*38.87,2.98,.022,.124,0xf0e8d7)
  else{
    // Flush storm grates against the garden edge, clear of the entry steps.
    for(const x of [808,825.4,859.1,876.6]){
      const z=Z+s*44.07
      box(x,.034,z,1.19,.023,.54,0x595857)
      box(x,.048,z,1.1,.009,.46,0x232327)
      for(let j=-6;j<=6;j++)box(x+j*.082,.057,z,.034,.013,.46,0x706d64)
      box(x,.059,z,1.108,.012,.032,0x6d6b62)
    }
  }
  shade(entry,Z+s*55,17,13)
}
