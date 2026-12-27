import * as T from 'three'
import {createSpatialIndex} from './logic/spatial.js'

export const scene = new T.Scene()
export const spatial=createSpatialIndex()
export const block=spatial.block
export const pi = Math.PI
let seed=5731
export const rnd=(min=0,max=1)=>min+(max-min)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
export const pick = a => a[Math.floor(rnd(0,a.length))]
export const V = (x,y,z)=>new T.Vector3(x,y,z)
export function paint(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
export function mesh(g,m,x=0,y=0,z=0,shade=true){
  const o=new T.Mesh(g,m)
  o.position.set(x,y,z)
  o.castShadow=shade;o.receiveShadow=true
  scene.add(o)
  return o
}
const stone=new T.MeshLambertMaterial()
const unlit=new T.MeshBasicMaterial()
const cube=new T.BoxGeometry()
const pole=new T.CylinderGeometry(1,1,1,8)
const ball=new T.IcosahedronGeometry(1,1)
const rock=new T.IcosahedronGeometry(1,0)
const plane=new T.PlaneGeometry()
const tmp=new T.Object3D()
const batches=new Map()
// Static props share geometry and materials within spatial cells for frustum culling.
export function instance(g,m,col,x,y,z,w,h,d,ry=0,rx=0,rz=0,shade=true){
  const id=[g.id,m.id,Math.floor(x/175),Math.floor(z/175),+shade].join('/')
  if(!batches.has(id))batches.set(id,{g,m,shade,items:[]})
  tmp.position.set(x,y,z)
  tmp.scale.set(w,h,d)
  if(ry?.isQuaternion)tmp.quaternion.copy(ry)
  else tmp.rotation.set(rx,ry,rz,'YXZ')
  tmp.updateMatrix()
  batches.get(id).items.push([tmp.matrix.clone(),new T.Color(col)])
}
export function bake(parent=scene){
  for(const {g,m,items,shade} of batches.values()){
    const o=new T.InstancedMesh(g,m,items.length)
    for(let i=0;i<items.length;i++){
      o.setMatrixAt(i,items[i][0])
      o.setColorAt(i,items[i][1])
    }
    o.castShadow=shade;o.receiveShadow=m!==unlit
    parent.add(o)
  }
  batches.clear()
}
export const box=(x,y,z,w,h,d,c,a=0,rx=0,rz=0)=>instance(cube,stone,c,x,y,z,w,h,d,a,rx,rz)
export const cyl=(x,y,z,r,h,c)=>instance(pole,stone,c,x,y,z,r,h,r)
export const orb=(x,y,z,w,h,d,c,lit=false)=>instance(ball,lit?unlit:stone,c,x,y,z,w,h,d,0,0,0,!lit)
export const boulder=(x,y,z,w,h,d,c)=>instance(rock,stone,c,x,y,z,w,h,d,rnd(0,6),rnd(-.3,.3))
export const panel=(mat,x,y,z,w,h,a=0,rx=0,c=0xffffff)=>instance(plane,mat,c,x,y,z,w,h,1,a,rx,0,false)
export function rod(a,b,r,c,square=false){
  const dir=b.clone().sub(a),mid=b.clone().lerp(a,.5)
  const len=dir.length()
  const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize())
  instance(square?cube:pole,stone,c,mid.x,mid.y,mid.z,r,len,r,q)
}
const shadeMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,ctx=>{
  const g=ctx.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#101821b0');g.addColorStop(.55,'#19242856');g.addColorStop(1,'#14272900')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
})})
export function shade(x,z,w,d){panel(shadeMat,x,.068,z,w,d,0,-pi/2)}
const labels=new Map()
export function label(text,x,y,z,w,h,color='#d53620',angle=0,font='KaiTi',bg=''){
  const n=Math.ceil(176*w/h),key=[text,color,n,font,bg].join()
  if(!labels.has(key))labels.set(key,new T.MeshBasicMaterial({map:paint(n,176,(ctx)=>{
    if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,n,176)}
    ctx.font='bold 144px '+font+', STKaiti, serif'
    ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.shadowBlur=4;ctx.shadowColor='#0009';ctx.shadowOffsetY=4
    const step=n/text.length
    for(let i=0;i<text.length;i++)ctx.fillText(text[i],(i+.5)*step,92,step*.98)
  }),transparent:true,depthWrite:false}))
  panel(labels.get(key),x,y,z,w,h,angle)
}

// Tileable, filtered noise for wind-stretched ice clouds. Keep sky textures
// independent of the sequence used for placing trees and buildings.
function skyNoise(){
  let n=719
  const texels=new Uint8Array(256*256)
  for(let i=0;i<texels.length;i++){
    n=(Math.imul(n,1664525)+1013904223)>>>0
    texels[i]=n>>>24
  }
  const map=new T.DataTexture(texels,256,256,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// All reflectors, the shadow camera and the offline bounce volume use
// the same sun. Match the brightest pixel of the local HDR (609,119).
export const sun=new T.DirectionalLight(0xfff1df,2.84)
export const sunDirection=new T.Vector3(.48,.79,.67).normalize()
export function environment(renderer){
  scene.background=new T.Color(0xd3e3f4)
  scene.fog=new T.FogExp2(0xc9d5e3,.00086)
  scene.add(new T.HemisphereLight(0xc5deff,0xe2cab5,1.04),sun,sun.target)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize,matchMedia('(pointer:coarse)').matches?2048:4096))
  sun.shadow.bias=-.000061
  sun.shadow.normalBias=.044
  const hdrSun=V().setFromSphericalCoords(1,pi*119.5/512,pi/2-2*pi*(609.5/1024-.5))
  const rotation=new T.Quaternion().setFromUnitVectors(sunDirection,hdrSun)
  const angles=new T.Euler().setFromQuaternion(rotation)
  scene.environmentRotation.set(-angles.x,-angles.y,-angles.z)
  const sky=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{hdri:{value:null},wisps:{value:skyNoise()},
      toHdr:{value:new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(rotation))}},
    vertexShader:`varying vec3 v;
      void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`
      varying vec3 v;
      uniform sampler2D hdri,wisps;
      uniform mat3 toHdr;
      float cloudNoise(vec2 p){
        vec2 f=fract(p);
        return texture2D(wisps,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
      }
      float cirrus(vec3 dir){
        vec2 p=dir.xz/(max(dir.y,0.)+.06);
        float cover=cloudNoise(p*.69+13.3);
        p.y+=.19*cloudNoise(p*1.3)+.05*cloudNoise(p*4.4);
        float gap=smoothstep(.02,.69,abs(p.y+.21)+.19*cloudNoise(p*1.78));
        p*=vec2(1.26,3.4);
        float density=0.,amp=.4;
        for(int i=0;i<6;i++){
          density+=amp*cloudNoise(p);
          p=mat2(2.07,.13,-.13,2.07)*p+19.36;
          amp*=.62;
        }
        return smoothstep(.28,.83,.4*cover+.6*density)*smoothstep(.045,.34,dir.y)*(.1+.9*gap);
      }
      void main(){
        vec3 ray=normalize(v),d=toHdr*ray;
        vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5,.5+asin(clamp(d.y,-1.,1.))*.31830989);
        vec3 hdr=texture2D(hdri,uv).rgb;
        vec3 haze=vec3(1.08,1.25,1.64);
        float y=max(0.,ray.y);
        float air=exp(-y*8.6);
        vec3 skylight=hdr*vec3(1.1,2.,2.52)+vec3(.02,.045,.09);
        vec3 blue=mix(vec3(.178,.37,.69),vec3(.064,.17,.44),smoothstep(.08,.78,y));
        skylight=mix(skylight,blue,.68*(1.-smoothstep(1.,3.,hdr.r)));
        skylight+=cirrus(ray)*vec3(.34,.38,.47);
        vec3 color=mix(skylight,haze,air);
        gl_FragColor=vec4(min(color,vec3(32.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const dome=mesh(new T.SphereGeometry(2200,32,16),sky,0,0,0,false)
  dome.name='Sky'
  dome.frustumCulled=false;dome.renderOrder=5
  // Preserve downstream layout randomness after replacing the old two ridge strips.
  for(let i=0;i<1962;i++)rnd()
}
export function updateShadow(renderer,x,z,wide){
  const east=!wide&&x>719&&Math.abs(z-558)<106
  const size=wide?686:east?146:196
  if(east){x=858;z=558}
  if(sun.userData.size===size&&Math.hypot(sun.target.position.x-x,sun.target.position.z-z)<size*.42)return
  sun.userData.size=size
  const cam=sun.shadow.camera
  Object.assign(cam,{left:-size,right:size,bottom:-size,top:size,near:1,far:1500})
  cam.updateProjectionMatrix()
  sun.target.position.set(x,0,z)
  sun.position.copy(sun.target.position).addScaledVector(sunDirection,800)
  renderer.shadowMap.needsUpdate=true
}
