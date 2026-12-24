import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {instance,panel,V,pi,paint} from '../world.js'
import {sway} from './wind.js'

// Separate seed so changing plant detail never moves campus props.
let seed=98731
const rand=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const radial=(a,r,h)=>V(Math.cos(a)*r,h,Math.sin(a)*r)
const noise=new T.DataTexture(Uint8Array.from({length:256*256},()=>rand(0,256)),256,256,T.RedFormat)
noise.magFilter=T.LinearFilter
noise.minFilter=T.LinearMipmapLinearFilter
noise.wrapS=noise.wrapT=T.RepeatWrapping
noise.generateMipmaps=noise.needsUpdate=true

const turf=new T.MeshLambertMaterial()
turf.onBeforeCompile=s=>{
  s.uniforms.turfNoise={value:noise}
  s.vertexShader='varying vec2 turfPos, border;\n'+s.vertexShader.replace(
    '#include <worldpos_vertex>',`#include <worldpos_vertex>
      turfPos=worldPosition.xz;
      border=min(uv,1.-uv)*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));`)
  s.fragmentShader='uniform sampler2D turfNoise; varying vec2 turfPos,border;\n'+s.fragmentShader.replace(
    '#include <color_fragment>',`#include <color_fragment>
    vec2 p=turfPos*mat2(.83,.56,-.56,.83);
    float wet=texture2D(turfNoise,p*.0021).r;
    float clump=texture2D(turfNoise,p*.013).r;
    float tips=texture2D(turfNoise,p*vec2(.098,.23)).r;
    float dry=smoothstep(.22,.84,.6*wet+.4*clump);
    diffuseColor.rgb*=mix(vec3(.48,.69,.63),vec3(1.36,1.14,.91),dry);
    diffuseColor.rgb*=(.44+.44*texture2D(turfNoise,p*.048).r+.65*tips)
                      *(.48+.52*smoothstep(0.,.46,min(border.x,border.y)));`)
}

const plots=[]
export function lawn(x,y,z,w,d,color){
  panel(turf,x,y,z,w,d,0,-pi/2,color)
  plots.push({x,y,z,w,d,color})
}

// Only submit tiles within walking distance. Blades sink into the short
// grass texture well before a tile disappears.
let meadow
const tiles=[]
function makeMeadow(parent){
  const p=[],c=[],n=[]
  for(let i=0;i<650;i++){
    const x=rand(-.49,.49),z=rand(-.49,.49),a=rand(0,2*pi)
    const hue=rand(.67,1.36)
    for(let j=-1;j<=1;j++){
      const angle=a+j*1.32,dx=Math.cos(angle),dz=Math.sin(angle)
      const bx=x+dx*.008,bz=z+dz*.008,w=rand(.002,.005)
      const h=rand(.035,.101),r=rand(.009,.043)
      p.push(bx-dz*w,0,bz+dx*w,bx+dz*w,0,bz-dx*w,bx+dx*r,h,bz+dz*r)
      for(const b of [.41,.45,rand(1.1,1.93)]){
        c.push(b*hue,b,b*.76)
        n.push(dx*.72,1,dz*.72)
      }
    }
  }
  const geo=new T.BufferGeometry()
  for(const [k,v] of Object.entries({position:p,normal:n,color:c}))geo.setAttribute(k,new T.Float32BufferAttribute(v,3))
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float dist=distance(cameraPosition, (instanceMatrix*vec4(position,1.)).xyz);
      float fade=smoothstep(4.,18.,dist);
      transformed.y*=1.-fade;
      vColor=mix(vColor,instanceColor*vec3(.9,.91,.78),fade*fade);`)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  for(const {x,y,z,w,d,color} of plots){
    const nx=Math.ceil(w/2),nz=Math.ceil(d/2),sx=(w-.2)/nx,sz=(d-.2)/nz
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const matrix=new T.Matrix4().makeScale(sx,1,sz)
      matrix.setPosition(x+(i+.5-nx/2)*sx,y-.004,z+(j+.5-nz/2)*sz)
      tiles.push({matrix,color:new T.Color(color).multiplyScalar(rand(.95,1.05))})
    }
  }
  meadow=new T.InstancedMesh(geo,mat,tiles.length)
  // Allocate the instance colour attribute before the first shader compile,
  // including approaches where all lawn tiles are still out of range.
  meadow.setColorAt(0,tiles[0].color)
  meadow.name='Near lawn blades'
  meadow.receiveShadow=true
  meadow.frustumCulled=false
  parent.add(meadow)
}
export function updateGrass(parent,eye,enabled){
  if(!meadow&&enabled)makeMeadow(parent)
  if(!meadow)return
  meadow.visible=enabled&&eye.y<24&&eye.x>777&&eye.x<910&&Math.abs(eye.z-558)<84
  if(!meadow.visible)return
  meadow.count=0
  for(const {matrix,color} of tiles){
    const e=matrix.elements
    if((eye.x-e[12])**2+(eye.z-e[14])**2+eye.y**2>20*20)continue
    meadow.setMatrixAt(meadow.count,matrix)
    meadow.setColorAt(meadow.count++,color)
  }
  meadow.visible=meadow.count>0
  if(!meadow.visible)return
  meadow.instanceMatrix.needsUpdate=true
  meadow.instanceColor.needsUpdate=true
}

function surface(){
  const pos=[],normal=[],color=[],idx=[]
  return {
    vertex(p,n,c){
      pos.push(p.x,p.y,p.z)
      normal.push(n.x,n.y,n.z)
      color.push(c.r,c.g,c.b)
      return pos.length/3-1
    },
    quad(a,b,c,d){idx.push(a,b,c,a,c,d)},
    triangle(a,b,c){idx.push(a,b,c)},
    geometry(){
      const g=new T.BufferGeometry()
      for(const [k,data] of Object.entries({position:pos,normal,color}))g.setAttribute(k,new T.Float32BufferAttribute(data,3))
      g.setIndex(idx)
      return g
    }
  }
}

const foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
foliage.onBeforeCompile=s=>{
  sway(s,'shoot')
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\nnormal*=faceDirection;')
    .replace('#include <opaque_fragment>',`
      float backlight=pow(max(0.,dot(normalize(-vViewPosition),directionalLights[0].direction)),3.);
      outgoingLight+=diffuseColor.rgb*vec3(.18,.15,.045)*backlight;
      #include <opaque_fragment>`)
}

// Folded, arching blades. Outer blades droop below the new inner growth.
function liriope(){
  const g=surface()
  for(let i=0;i<87;i++){
    const a=rand(0,2*pi),r=Math.sqrt(rand())
    const root=radial(a,r*.11,0)
    const len=rand(.29,.59),reach=.11+.36*r*r,side=radial(a+pi/2,rand(.009,.021),0)
    const hue=new T.Color(rand(.7,1.24),1,rand(.61,1.08)).multiplyScalar(rand(.55,1.36))
    const normal=radial(a,.74,.74).normalize()
    let prev
    for(const f of [0,.43,.75,1]){
      const mid=root.clone().add(radial(a,reach*f*f,len*f*(1.52-(.62+.71*r*r)*f)))
      const col=hue.clone().multiplyScalar(.16+f*1.16)
      const k=g.vertex(mid.clone().addScaledVector(side,1-f*f),normal,col)
      if(f===1){g.triangle(prev,prev+1,k);break}
      g.vertex(mid.addScaledVector(side,f*f-1),normal,col)
      if(f)g.quad(prev,prev+1,k+1,k)
      prev=k
    }
  }
  return g.geometry()
}

// Boxwood sprig: pairs of rounded leaves, with a light midrib and two
// differently lit faces. Alpha testing also cuts out the cast shadow.
const boxwood=foliage.clone()
boxwood.onBeforeCompile=foliage.onBeforeCompile
boxwood.alphaTest=.33
boxwood.map=paint(256,256,c=>{
  c.strokeStyle='#928968'
  c.lineWidth=5
  c.beginPath();c.moveTo(128,256);c.lineTo(128,31);c.stroke()
  function oval(x,y,a,length,w,tone){
    c.save()
    c.translate(x,y);c.rotate(a)
    const fill=c.createLinearGradient(-w,0,w,0)
    for(const [at,l] of [[0,67],[.44,90],[.49,98],[.52,71],[1,85]])
      fill.addColorStop(at,'hsl(70,15%,'+l*tone+'%)')
    c.fillStyle=fill
    c.beginPath();c.moveTo(0,0)
    c.bezierCurveTo(-w*.88,-length*.24,-w*1.68,-length*.94,0,-length)
    c.bezierCurveTo(w*1.54,-length,w*.95,-length*.31,0,0)
    c.fill()
    c.strokeStyle='#fff8cd77';c.lineWidth=1.4
    c.beginPath();c.moveTo(0,-1);c.lineTo(0,-length*.89);c.stroke()
    c.restore()
  }
  for(let j=0;j<4;j++)for(const sign of [-1,1])
    oval(128,242-48*j+sign*4,sign*(1.31-j*.13),121-j*10,32-j*1.4,.83+.05*j)
  oval(128,95,.1,91,27,1.04)
})
boxwood.map.anisotropy=1

function shrub(){
  const g=surface()
  const uv=[]
  for(let i=0;i<225;i++){
    const a=i*2.399963,t=rand(-.26,1),r=Math.sqrt(1-t*t)
    const dir=radial(a,r,t)
    const extent=rand(.83,1.03)*(.94+.06*Math.sin(a*5+t*4))
    const center=V(0,.17,0)
    const hue=rand(.78,1.18)
    for(let j=0;j<4;j++){
      const v=j/3,b=a+j*2.4+rand(-.57,.57)
      const root=center.clone().addScaledVector(dir,extent*(.36+.38*v))
      root.y=.17+(root.y-.17)*.86
      const tip=root.clone().addScaledVector(dir,.144).add(radial(b,rand(.075,.18),rand(.033,.142)))
      const side=radial(b+pi/2,rand(.078,.126),rand(-.065,.065))
      const norm=dir.clone().add(radial(b,.53,.42)).normalize()
      const c=new T.Color(.79+.41*v,1,.97-.22*v).multiplyScalar(hue*rand(.68,1.32)*(.29+1.24*v)*(.8+.44*t))
      const base=c.clone().multiplyScalar(.43)
      const k=g.vertex(root.clone().sub(side),norm,base)
      g.vertex(root.add(side),norm,base)
      g.vertex(tip.clone().add(side),norm,c.clone().multiplyScalar(1.39))
      g.vertex(tip.sub(side),norm,c)
      g.quad(k,k+1,k+2,k+3)
      uv.push(0,0,1,0,1,1,0,1)
    }
  }
  return g.geometry().setAttribute('uv',new T.Float32BufferAttribute(uv,2))
}

const contact=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#141b0afa');g.addColorStop(.52,'#182411ae');g.addColorStop(1,'#20291200')
  c.fillStyle=g;c.fillRect(0,0,64,64)
})})
export function rootShade(x,y,z,r){
  panel(contact,x,y,z,2*r,2*r,0,-pi/2)
}
let grass,hedge
export function planting(x,y,z,r,bush=false){
  const model=bush?(hedge??=shrub()):(grass??=liriope())
  const c=bush?[0x557533,0x6e8339,0x406732,0x4a713d]:[0x71883f,0x567538,0x526f2e,0x68813c]
  instance(model,bush?boxwood:foliage,c[Math.floor(rand(0,4))],x,y,z,r,r*rand(.87,1.15),r,rand(0,pi*2))
  if(bush&&y<.3)rootShade(x,y+.016,z,1.34*r)
}

// Rounded seat slats, split granite skirt and recessed soil share the same
// filtered noise as the turf. Use model coordinates for the grain direction.
const plank=new RoundedBoxGeometry(4.49,.145,.145,2,.014)
const stone=new RoundedBoxGeometry(1.207,.36,.26,1,.012)
const bed=new T.BoxGeometry(4.4,.114,4.4)
const finish=new T.MeshLambertMaterial()
finish.onBeforeCompile=s=>{
  s.uniforms.grain={value:noise}
  s.vertexShader='varying vec3 localPos,origin;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    localPos=position;
    origin=instanceMatrix[3].xyz;`)
  s.fragmentShader='uniform sampler2D grain; varying vec3 localPos,origin;\n'+s.fragmentShader.replace(
    '#include <color_fragment>',`#include <color_fragment>
    vec2 p=localPos.xz+vec2(.26,1.)*localPos.y+fract(origin.zx*.71)*4.;
    float grit=texture2D(grain,p*.27).r;
    float mottle=texture2D(grain,p*.018).r;
    if(origin.y>.6){
      vec2 uv=p*vec2(.007,.47);
      uv.y+=.043*texture2D(grain,p*vec2(.007,.026)).r;
      float fibre=texture2D(grain,uv).r;
      float streak=texture2D(grain,uv*.41).r;
      float worn=smoothstep(.05,.072,abs(localPos.z))*smoothstep(.024,.072,localPos.y);
      diffuseColor.rgb*=.44+.46*fibre+.37*streak+.21*grit+.43*worn;
    }else if(origin.y>.3){
      diffuseColor.rgb*=(.26+.89*grit+.51*mottle)*(.44+.56*smoothstep(0.,2.1,length(localPos.xz)));
    }else{
      float damp=1.-smoothstep(-.19,-.018,localPos.y+.046*mottle);
      diffuseColor.rgb*=(.65+.47*grit+.23*mottle)*(1.-.56*damp);
    }`)
}
export function treeSeat(x,z){
  instance(bed,finish,0x473427,x,.347,z,1,1,1)
  for(const t of [-1,1]){
    for(let j=0;j<5;j++){
      instance(plank,finish,[0xa47756,0x976444,0xad7856,0x976946,0xb27c55][j],x,.66,z+t*(1.48+j*.17),1,1,1)
    }
    for(let j=0;j<4;j++){
      const offset=(j-1.5)*1.224
      instance(stone,finish,0xb2a79a,x+offset,.25,z+t*2.32,1,1,1)
      instance(stone,finish,0xada395,x+t*2.32,.25,z+offset*.89,.89,1,1,pi/2)
    }
  }
}

// Tapered stone pots on the two landings. A single mesh of folded petals and
// leaves is turned differently at each existing location.
let vessel,bouquet
const ceramic=new T.MeshStandardMaterial({roughness:.86})
const petals=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
function flowers(){
  const g=surface()
  function blade(root,a,length,w,dy,colour){
    const edge=radial(a+pi/2,w,0)
    const mid=root.clone().add(radial(a,length*.54,dy*.53+.012))
    const tip=root.clone().add(radial(a,length,dy))
    const n=radial(a,.36,.95)
    const start=g.vertex(root,n,colour.clone().multiplyScalar(.33))
    g.vertex(mid.clone().sub(edge),n,colour)
    g.vertex(tip.clone().addScaledVector(edge,-.58),n,colour)
    g.vertex(tip.clone().addScaledVector(edge,.58),n,colour.clone().multiplyScalar(1.27))
    g.vertex(mid.add(edge),n,colour.clone().multiplyScalar(.8))
    g.quad(start,start+3,start+2,start+1)
    g.triangle(start,start+4,start+3)
  }
  for(let i=0;i<92;i++){
    const a=i*2.4,r=.48*Math.sqrt(i/92),y=.89-.17*r+Math.sin(i*37)*.049
    const p=radial(a,r,y)
    for(let j=0;j<11;j++){
      const b=a+j*2.4
      blade(radial(a,r*.92,.64+j*.009),b,.112+.052*Math.sin(b),.043,.068+.052*Math.cos(b),
        new T.Color(j%2?0x41652c:0x607637))
    }
    if(i%4===0)continue
    blade(radial(a,r*.92,.632),a,r*.08,.008,y-.632,new T.Color(0x375423))
    const tint=new T.Color([0xb11655,0xdc2559,0xb83269,0xe54c80,0x9d1a46][i%5])
    for(let j=0;j<10;j++){
      const b=a+j*2.4
      blade(p,b,j<5?.077:.046,j<5?.035:.022,(j<5?.031:.062)+.018*Math.cos(b),tint)
    }
  }
  return g.geometry()
}
export function flowerPot(x,y,z){
  vessel??=new T.LatheGeometry([[.001,0],[.326,0],[.343,.04],[.343,.112],[.321,.138],
    [.334,.17],[.408,.226],[.486,.35],[.528,.51],[.535,.583],[.575,.602],
    [.577,.664],[.559,.69],[.499,.69],[.487,.634],[.001,.634]].map(v=>new T.Vector2(...v)),40)
  bouquet??=flowers()
  instance(vessel,ceramic,0xc8b59a,x,y,z,1,1,1)
  instance(bouquet,petals,0xffffff,x,y,z,1,1,1,x+z)
  rootShade(x,y+(y===0?.06:.028),z,.79)
}
