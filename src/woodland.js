import * as T from 'three'
import {V,pi,paint,instance,shade} from './world.js'
import {sway} from './east/wind.js'

// Private random stream. Changing a branch must not change a parking space.
function random(seed){
  return (min=0,max=1)=>min+(max-min)*(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
}
const radial=(angle,r,y)=>V(Math.cos(angle)*r,y,Math.sin(angle)*r)
const leafMap=paint(1024,1024,c=>{
  const rand=random(457)
  function blade(x,y,a,w,l,b){
    c.save();c.translate(x,y);c.rotate(a)
    c.fillStyle='hsl(69,16%,'+b+'%)'
    c.beginPath();c.moveTo(0,0)
    c.quadraticCurveTo(-w,l*.44,0,l)
    c.quadraticCurveTo(w,l*.62,0,0);c.fill()
    c.fillStyle='#fffbd247';c.beginPath();c.moveTo(0,0)
    c.quadraticCurveTo(-w,l*.44,0,l);c.fill()
    c.restore()
  }
  for(let k=0;k<4;k++){
    c.save();c.translate(k%2*512,k<2?0:512)
    c.beginPath();c.rect(4,4,504,504);c.clip()
    if(k===3){
      // Each willow spray has many fine, independently curved pendants.
      for(let j=0;j<17;j++){
        const base=rand(34,478),phase=rand(0,6),end=rand(267,487)
        let x=256
        for(let y=0;y<end;y+=8){
          const X=base+(256-base)*Math.exp(-y*.025)+14*Math.sin(y*.019+phase)
          c.strokeStyle='#847f53';c.lineWidth=1.9
          c.beginPath();c.moveTo(x,y);c.lineTo(X,y+8);c.stroke()
          blade(X,y,rand(.13,.75)*(y%16?-1:1),rand(4,10),rand(22,52),rand(58,95))
          x=X
        }
      }
    }else{
      // Layer separate sprays with gaps between them, not a solid ellipse.
      for(let j=0;j<34;j++){
        const theta=rand(0,2*pi),d=rand(38,193)
        const x=256+Math.cos(theta)*d,y=256+Math.sin(theta)*d
        const tone=rand(52,78)+(256-y)*.042
        c.strokeStyle='#615b3ecc';c.lineWidth=2.8
        c.beginPath();c.moveTo(256,298);c.quadraticCurveTo(256,y+30,x,y);c.stroke()
        for(let i=0;i<37;i++){
          const a=rand(0,2*pi),r=rand(0,64)
          blade(x+r*Math.cos(a),y+r*Math.sin(a),a-pi/2+rand(-.54,.54),rand(9,21),rand(18,37),tone+rand(-13,16))
        }
      }
    }
    c.restore()
  }
})
leafMap.anisotropy=2
const foliage=new T.MeshLambertMaterial({map:leafMap,side:T.DoubleSide,alphaTest:.34,vertexColors:true})
foliage.onBeforeCompile=s=>{
  sway(s,'leaf')
  s.fragmentShader=s.fragmentShader
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
    .replace('#include <opaque_fragment>',`
      float through=pow(max(0.,dot(directionalLights[0].direction,-normalize(vViewPosition))),3.);
      outgoingLight+=diffuseColor.rgb*(vec3(.09,.076,.025)+through*vec3(.38,.34,.09));
      #include <opaque_fragment>`)
}
const bark=new T.MeshLambertMaterial({vertexColors:true,map:paint(256,512,c=>{
  const rand=random(923)
  c.fillStyle='#dcdad5';c.fillRect(0,0,256,512)
  for(let i=0;i<2300;i++){
    const x=rand(0,256),y=rand(-90,512)
    c.strokeStyle=i%4?'#564d4240':'#fffbed91'
    c.lineWidth=rand(.5,4)
    c.beginPath();c.moveTo(x,y)
    c.lineTo(x+rand(-3,3),y+rand(2,27));c.lineTo(x+rand(-4,4),y+rand(30,108));c.stroke()
  }
})})
bark.onBeforeCompile=s=>sway(s,'wood')

function surface(){
  const position=[],color=[],normal=[],uv=[],indices=[]
  return {
    vertex(p,n,t,u,v){
      position.push(...p.toArray());normal.push(...n.toArray())
      color.push(...t.toArray());uv.push(u,v)
      return position.length/3-1
    },
    quad(a,b,c,d){indices.push(a,b,c,a,c,d)},
    build(){
      const g=new T.BufferGeometry()
      for(const [name,values] of Object.entries({position,color,normal,uv}))
        g.setAttribute(name,new T.Float32BufferAttribute(values,name==='uv'?2:3))
      g.setIndex(indices)
      return g
    }
  }
}

// Share one forked trunk and one compound canopy per habit. All dimensions
// here use a ten-unit tree with a nominal crown radius of four.
function grow(kind){
  const rand=random(303+kind*131),wood=surface(),leaves=surface()
  const willow=kind===3,column=kind===2,bush=kind===4
  function limb(a,b,r,R,n=5,white=false){
    const axis=b.clone().sub(a).normalize()
    const u=axis.clone().cross(V(0,0,1)).normalize(),v=axis.clone().cross(u)
    const tint=new T.Color(white?0xe1dbca:0x826853)
    for(let j=0;j<=n;j++){
      const t=2*pi*j/n,dir=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t))
      const base=wood.vertex(a.clone().addScaledVector(dir,r),dir,tint,j/n,0)
      wood.vertex(b.clone().addScaledVector(dir,R),dir,tint,j/n,1)
      if(j)wood.quad(base-2,base,base+1,base-1)
    }
  }
  function spray(center,w,h,theta,pitch,k){
    const u=radial(theta,w,0),v=radial(theta+pi/2,h*Math.sin(pitch),h*Math.cos(pitch))
    const tone=rand(.78,1.22),normal=center.clone().sub(V(0,bush?.42:5.65,0)).normalize()
    const offset=rand(-.28,.28)
    let j
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const p=center.clone().addScaledVector(u,x).addScaledVector(v,y)
      const norm=normal.clone().addScaledVector(u,x*.4).addScaledVector(v,y*.32)
      norm.y+=.46;norm.normalize()
      const light=tone*(.47+.69*T.MathUtils.clamp((bush?p.y*5:p.y-3.1)/5,0,1)+.12*y)
      const tint=new T.Color(.89+offset+.18*y,1,.84-offset*.4).multiplyScalar(Math.max(.22,light))
      j=leaves.vertex(p,norm,tint,(k%2+.5+.489*x)*.5,((k<2?1:0)+.5+.489*y)*.5)
    }
    leaves.quad(j-3,j-2,j-1,j)
  }
  if(bush){
    for(let i=0;i<16;i++){
      const a=2.4*i,r=rand(.08,.69)
      spray(radial(a,r,.53-r*.28),rand(.39,.61),rand(.39,.56),a+rand(-1,1),rand(-1.6,1.6),i%3)
    }
    return {leaves:leaves.build()}
  }
  const fork=V(rand(-.15,.15),column?2.35:3.05,rand(-.14,.14))
  const diameter=column?.29:.225
  limb(V(0,0,0),V(0,1.22,0),diameter*1.29,diameter,9,kind!==3)
  limb(V(0,1.22,0),fork,diameter,diameter*.86,9)
  const tip=V(rand(-.42,.42),8.63,rand(-.38,.38))
  limb(fork,tip,diameter*.88,.035,7)
  const count=column?14:11
  for(let i=0;i<count;i++){
    const theta=2.39996*i+rand(-.25,.25),f=i/count
    const base=fork.clone().lerp(tip,f*(column?.95:.64))
    const spread=(column?2.16:2.85)*Math.sqrt(1-f*f)*rand(.82,1.2)
    const mid=base.clone().add(radial(theta,spread*.51,column?.92:1.48))
    const end=radial(theta,spread,4.94+f*4.11+rand(-.36,.33))
    limb(base,mid,.126-.045*f,.078)
    limb(mid,end,.081,.022,4)
    for(const sign of [-1,1]){
      const b=end.clone().lerp(mid,.26).add(radial(theta+sign*1.4,rand(.46,1.05),rand(.04,.86)))
      limb(mid,b,.051,.014,3)
      for(let j=0;j<6;j++){
        const a=rand(0,pi*2),p=b.clone().add(radial(a,rand(.1,.83),rand(-.55,.55)))
        spray(p,rand(.89,1.46),rand(.85,1.51),a+rand(-1,1),rand(-1.55,1.55),j%3)
      }
    }
    if(willow)for(let j=0;j<5;j++){
      const a=theta+rand(-.21,.21),drop=rand(1.14,2.19)
      const top=radial(a,spread+rand(.16,.84),end.y+rand(-.24,.31))
      limb(end,top,.032,.016,3)
      spray(top.clone().add(V(0,-drop,0)),rand(.39,.82),drop,a+1.55,0,3)
    }
  }
  return {wood:wood.build(),leaves:leaves.build()}
}
const petals=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
let flowers
function blooms(){
  const s=surface(),rand=random(1199)
  for(let i=0;i<16;i++){
    const p=radial(i*2.4,rand(.05,.67),rand(.62,.88))
    const normal=radial(i*2.4,.36,1).normalize()
    const stem=new T.Color(.048,.64,.024)
    const k=s.vertex(p.clone().add(V(-.009,0,0)),normal,stem,0,0)
    s.vertex(V(p.x*.78,0,p.z*.78),normal,stem,0,0)
    s.vertex(V(p.x*.78+.018,0,p.z*.78),normal,stem,0,0)
    s.vertex(p.clone().add(V(.009,0,0)),normal,stem,0,0)
    s.quad(k,k+1,k+2,k+3)
    for(let j=0;j<5;j++){
      const a=j*2*pi/5,r=rand(.052,.087)
      const tip=p.clone().add(radial(a,r,.018))
      const offset=radial(a+pi/2,.031,0)
      const k=s.vertex(p,normal,new T.Color(.41,.19,.04),0,0)
      s.vertex(p.clone().lerp(tip,.55).sub(offset),normal,new T.Color(.92,.72,.6),0,0)
      s.vertex(tip,normal,new T.Color(1.5,1.13,1),0,0)
      s.vertex(p.clone().lerp(tip,.55).add(offset),normal,new T.Color(.85,.74,.65),0,0)
      s.quad(k,k+1,k+2,k+3)
    }
  }
  return s.build()
}
export function flowerClump(x,z,r,c,a){
  lowShrub(x,z,r,0x638239,a,.52)
  instance(flowers??=blooms(),petals,c,x,.57,z,r,r,r,a,0,0,false)
}
const models=new Map()
function model(kind){
  if(!models.has(kind))models.set(kind,grow(kind))
  return models.get(kind)
}
const tones=[0x709346,0x779d47,0x507f41,0x839c43,0x63873e,0x89a450,0x568445]
export function canopyTree(x,z,h,r,a,kind){
  // Flowering broadleaves share branch geometry with the green rows.
  const shape=model(kind===1?0:kind),rand=random((x*331+z*1703)|0)
  const w=r*.243,d=w*rand(.79,1.02),height=h*rand(.089,.105)
  const tint=kind===1?[0xf3b8cb,0xffdae2,0xe6b4c1][Math.floor(rand(0,3))]:
    kind===3?0x91ac51:tones[Math.floor(rand(0,tones.length))]
  instance(shape.wood,bark,0xffffff,x,0,z,w,height,d,a)
  instance(shape.leaves,foliage,tint,x,0,z,w,height,d,a)
  shade(x,z,r*2.55,r*2.52)
  shade(x,z,2.35,2.22)
}
export function lowShrub(x,z,r,c,a,y=0){
  instance(model(4).leaves,foliage,c,x,y,z,r,r*.91,r*.89,a,0,0,false)
}
