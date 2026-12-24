import * as T from 'three'

export const scene = new T.Scene()
export const colliders = [], mapBlocks = []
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
export function block(x,z,w,d,a=0,draw=false){
  colliders.push({x,z,w:w/2,d:d/2,cos:Math.cos(a),sin:Math.sin(a)})
  if(draw)mapBlocks.push({x,z,w,d,a})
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

// Daylight is tone mapped once at output (see main.js and east/contact.js).
// Keep the sun clearly stronger than the sky fill so corners and undersides read.
export const sun=new T.DirectionalLight(0xfff1dc,3.35)
// One direction for both the close and wide shadow fitting. The more oblique
// azimuth puts modelling light on the east-gate facades instead of raking
// almost straight toward the camera.
const sunDirection=new T.Vector3(.388,.569,.724).normalize()
export function environment(renderer){
  scene.background=new T.Color(0xcce3f3)
  scene.fog=new T.FogExp2(0xd4e3f0,.0011)
  scene.add(new T.HemisphereLight(0xbcd8ff,0xd8cbc0,.82),sun,sun.target)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize,matchMedia('(pointer:coarse)').matches?2048:4096))
  sun.shadow.bias=-.000085
  sun.shadow.normalBias=.05
  const noiseGLSL=`
      float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float fb(vec2 p){
        float v=0.,a=.53;
        for(int i=0;i<6;i++){v+=noise(p)*a;p=mat2(1.62,1.26,-1.26,1.62)*p+5.;a*=.5;}
        return v;
      }
  `
  const sky=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{hdri:{value:null},hdriGain:{value:0}},
    vertexShader:`varying vec3 v;
      void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`varying vec3 v;
      uniform sampler2D hdri;
      uniform float hdriGain;
      ${noiseGLSL}
      void main(){
        vec3 d=normalize(v);float y=max(.0,d.y);
        vec3 s=normalize(vec3(.61,1.,.84));float h=max(.0,dot(s,d));
        vec3 c=mix(vec3(.68,.84,.99),vec3(.018,.24,.64),1.-exp(-y*3.9));
        vec2 p=d.xz/(y+.062)*1.85;
        float cloud=fb(p), k=smoothstep(.55,.77,cloud)*smoothstep(.01,.17,y);
        c=mix(c,mix(vec3(.74,.85,.95),vec3(1.12,1.1,1.06),smoothstep(.55,.79,cloud)),k);
        c+=vec3(1.,.78,.55)*(.32*pow(h,8.)+.55*pow(h,120.)+2.*smoothstep(.9997,.99994,h));
        if(hdriGain>.001){
          vec2 uv=vec2(fract(atan(d.z,d.x)*.15915494+.28),.5+asin(clamp(y,0.,1.))*.31830989);
          vec3 e=texture2D(hdri,uv).rgb;
          vec3 skyColor=1.-exp(-e*vec3(1.55,2.05,2.16));
          skyColor=mix(vec3(.81,.866,.945),skyColor,smoothstep(.01,.48,y));
          c=mix(c,skyColor,hdriGain*.89);
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const dome=mesh(new T.SphereGeometry(2200,32,16),sky,0,0,0,false)
  dome.name='Sky'
  dome.frustumCulled=false;dome.renderOrder=-5
  for(let j=0;j<2;j++){
    const g=new T.PlaneGeometry(1,1,980,1)
    const pos=g.attributes.position
    for(let i=0;i<=980;i++){
      const a=i*pi/490,r=1450+j*270
      const h=103+69*j+26*Math.sin(a*11+j)+16*Math.sin(a*24)+11*Math.sin(a*64)+rnd(-5,5)
      for(let k=0;k<2;k++)pos.setXYZ(i+981*k,530+r*Math.cos(a),k?-5:h,825+r*Math.sin(a))
    }
    const mountains=new T.ShaderMaterial({
      side:T.DoubleSide,uniforms:{layer:{value:j}},
      vertexShader:`varying vec2 ridge;
        void main(){
          ridge=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 ridge;
        uniform float layer;
        ${noiseGLSL}
        void main(){
          float a=ridge.x*6.2831853;
          vec2 p=vec2(sin(a),cos(a))*41.;
          float v=ridge.y;
          float slope=fb(p+v*vec2(.85,1.7));
          float detail=fb(5.*p+vec2(v*3.,slope*4.));
          float haze=smoothstep(.09,1.,v)*(.25+.56*slope+.19*detail);
          vec3 valley=vec3(.654,.745,.825);
          vec3 crest=mix(vec3(.34,.465,.575),vec3(.519,.612,.739),layer);
          gl_FragColor=vec4(mix(valley,crest,haze),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    mesh(g,mountains,0,0,0,false)
  }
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
