import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import {scene,mesh,pi,sun} from '../world.js'
import {glaze} from './glass.js'
import {plazaShade} from './wind.js'
import {courtyardRoads} from './roads.js'
import {placeBox} from '../logic/places.js'
import eastAsset from '../../models/east.glb?url'
import skyMask from './maps/gate_ao.png?url'
import skyAsset from './maps/kloofendal_48d_partly_cloudy_puresky_hdri.hdr?url'
const files=import.meta.glob('./maps/*.jpg',{eager:true,query:'?url',import:'default'})
const loader=new T.TextureLoader()
const metre=.78
let campus,sky,proxy
export const eastDetails=new T.Group()
scene.add(eastDetails)
const nearMaterials=new Set()
const highMaps=new Map()
let grade=true
const modelMaterials=new Set()
async function finish(asset,low){
  const layers=await Promise.all(['Diffuse','Rough','nor_gl'].map(async key=>{
    const texture=await loader.loadAsync(files['./maps/'+asset+'_'+key+'.jpg'])
    texture.wrapS=texture.wrapT=T.RepeatWrapping
    texture.colorSpace=key==='Diffuse'?T.SRGBColorSpace:T.NoColorSpace
    texture.anisotropy=low?2:16
    if(low){
      const c=document.createElement('canvas');c.width=c.height=512
      c.getContext('2d').drawImage(texture.image,0,0,512,512)
      texture.image=c
    }
    return texture
  }))
  return (span)=>{
    const [map,roughnessMap,normalMap]=layers.map(m=>{
      const t=m.clone()
      t.repeat.setScalar(1/span)
      return t
    })
    return {map,roughnessMap,normalMap}
  }
}
function textured(m,textures,gain,strength){
  Object.assign(m,textures)
  m.normalScale.setScalar(strength)
  m.color.multiplyScalar(gain)
  m.roughness=1
  nearMaterials.add(m)
  highMaps.set(m,[m.normalMap,m.roughnessMap])
}
// Preserve the pores and roughness of scanned concrete without repeating
// large stains across a pale sign or the entrance plaza.
function honed(m,textures,strength){
  textured(m,textures,1,strength)
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 texel=texture2D(map,vMapUv).rgb;
      float tone=dot(texel,vec3(.26,.66,.08));
      diffuseColor.rgb*=.79+.48*clamp(tone,0.,.6);
    `)
  }
}
function arcade(m,stone){
  textured(m,stone(3.65),10.8,.53)
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 masonry;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      masonry=(modelMatrix*vec4(position,1.)).xyz;`)
    s.fragmentShader='varying vec3 masonry;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float vertical=abs(masonry.z-558.);
      float entrance=smoothstep(917.,921.,masonry.x)*(1.-smoothstep(926.,929.,masonry.x));
      float tunnel=smoothstep(12.5,13.4,vertical)*(1.-smoothstep(19.5,21.,vertical));
      float seepage=texture2D(map,vMapUv*vec2(2.46,.35)).g*12.;
      float damp=exp(-masonry.y*(1.9+seepage));
      vec2 slab=vMapUv*vec2(4.,6.);
      vec2 fw=max(fwidth(slab),vec2(.0001));
      vec2 joint=abs(fract(slab+.5)-.5)/fw;
      float groove=(1.-smoothstep(.18,1.,min(joint.x,joint.y)))*min(1.,.022/max(fw.x,fw.y));
      float slabTone=texture2D(map,(floor(slab)+.5)*.087).g;
      float run=texture2D(map,vMapUv*vec2(5.,.43)).r;
      float drip=exp(-max(0.,5.1-masonry.y)*1.5)*smoothstep(4.8,5.4,masonry.y+run);
      diffuseColor.rgb*=clamp(.84+slabTone*1.7,.85,1.2)*(1.-.52*groove);
      diffuseColor.rgb*=1.-min(.3,run*1.45)*(.21+drip+.8*damp);
      diffuseColor.rgb*=(1.-.61*damp)*(1.-.49*entrance*tunnel*(1.-smoothstep(4.3,5.1,masonry.y)));
    `)
  }
}
// UV coordinates on the imported mesh are planar metres. Keep the fine joints
// filtered beyond walking distance, with water streaks at a much larger scale.
function cladding(m,textures,kind){
  const roof=kind==='Slate', arch=['Cream','Gold','Soffit'].includes(kind)
  const wall=kind==='Ivory'||kind==='Limestone'
  textured(m,textures,wall?.97:1,roof?.44:arch?.09:.19)
  m.roughness=arch?.59:.94
  m.customProgramCacheKey=()=>'cladding-'+kind
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 surfacePos; varying vec2 metres;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        surfacePos=(modelMatrix*vec4(position,1.)).xyz;
        metres=uv;`)
    s.fragmentShader=`
      varying vec3 surfacePos;
      varying vec2 metres;
      vec2 joint(vec2 p,float width){
        vec2 fw=max(fwidth(p),vec2(.0001));
        vec2 dist=abs(fract(p+.5)-.5);
        return (1.-smoothstep(vec2(width),vec2(width)+fw,dist))*min(vec2(1.),width/fw);
      }
    `+s.fragmentShader.replace('#include <map_fragment>',`
      float grain=texture2D(map,vMapUv).g;
      float drip=texture2D(map,metres*vec2(.41,.047)).g;
      float mottle=texture2D(map,metres*.062).g;
      float foot=exp(-max(surfacePos.y,0.)*1.55);
      diffuseColor.rgb*=clamp(.86+.34*grain+.17*mottle,.81,1.09);
      diffuseColor.rgb*=1.-foot*(.42+drip*.55);
      ${roof?`
        vec2 lines=joint(metres*vec2(3.2,4.),.054);
        diffuseColor.rgb*=.91+.47*grain-.38*lines.x-.46*lines.y;
      `:arch?`
        float seam=joint(metres/vec2(1.52,3.),.004).x;
        diffuseColor.rgb*=(1.-.41*seam)*(.86+.46*grain+.19*mottle);
      `:`
        vec2 lines=joint(metres/vec2(1.5,.76),.006);
        vec2 section=floor(metres/vec2(1.5,.76));
        float slab=texture2D(map,(section+.5)*.067).r;
        float splash=exp(-surfacePos.y*1.9)*smoothstep(.14,.38,drip+.24*grain);
        float seam=max(lines.x,lines.y);
        diffuseColor.rgb*=.865+.18*drip+.15*slab-.28*seam;
        diffuseColor.rgb*=1.-.26*splash-.17*max(.0,.43-drip);
      `}
    `)
  }
}
function paving(x,z,w,d,height,mat){
  const g=new T.PlaneGeometry(w,d)
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,(x+(uv.getX(i)-.5)*w)*metre,(z+(.5-uv.getY(i))*d)*metre)
  mesh(g,mat,x,height,z,false).rotation.x=-pi/2
}
export async function loadEast(renderer,low){
  const [glb,stone,concrete,hdr,visibility,asphalt]=await Promise.all([
    new GLTFLoader().loadAsync(eastAsset),finish('granite_tile',low),finish('concrete_floor_02',low),
    new HDRLoader().loadAsync(skyAsset),loader.loadAsync(skyMask),finish('asphalt_02',low)
  ])
  hdr.mapping=T.EquirectangularReflectionMapping
  const env=new T.PMREMGenerator(renderer)
  scene.environment=env.fromEquirectangular(hdr).texture
  env.dispose()
  scene.environmentIntensity=.32
  // Keep the horizon in the hand-built mountain mesh, blend a real daylight sky above it.
  sky=scene.getObjectByName('Sky')
  const root=glb.scene
  root.position.set(925,0,558)
  root.rotation.y=pi/2
  root.scale.setScalar(1/metre)
  root.traverse(o=>{
    if(!o.isMesh)return
    o.receiveShadow=true
    o.castShadow=true
    const m=o.material
    if(modelMaterials.has(m))return
    modelMaterials.add(m)
    if(m.name==='Stone')arcade(m,stone)
    if(m.name==='Cap')honed(m,concrete(4.9),.21)
    if(m.name==='Steps'||m.name==='Paving')textured(m,stone(4.3),9.4,.34)
    if(m.name==='Sign'){
      m.color.setHex(0xe3ded6)
      honed(m,concrete(2.35),.19)
      const finishStone=m.onBeforeCompile
      m.onBeforeCompile=s=>{
        finishStone(s)
        s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 p=vMapUv*2.35;
          float wet=texture2D(map,p*vec2(2.76,.27)).g;
          float edge=exp(-abs(p.y-2.69)*(7.+wet*25.));
          float soil=1.-smoothstep(.48,1.19,p.y+.21*wet);
          float joint=abs(fract(p.x/1.472)-.5);
          diffuseColor.rgb*=(1.-(.12+.51*wet)*edge-.31*soil)*(1.-.13*(1.-smoothstep(.001,.004,joint)));
        `)
      }
    }
    if(['Ivory','Limestone','Concrete','Slate','Cream','Gold','Soffit','DarkStone'].includes(m.name))
      cladding(m,concrete(4.6),m.name)
    if(m.name==='Glass'||m.name==='Canopy')glaze(m,'block')
  })
  scene.add(root);campus=root
  // The GLB groups map directly to the three hero halls. Their geometry gives
  // accurate world-space hover volumes without hand-written coordinates.
  root.updateMatrixWorld(true)
  const names={'04':'知行楼','06':'艺术楼','07':'致远楼'}
  const gateBox=new T.Box3()
  for(const object of root.children){
    const code=object.name.slice(0,2)
    if(names[code])placeBox(names[code],new T.Box3().setFromObject(object))
    if(code==='02'||code==='03')gateBox.expandByObject(object)
  }
  placeBox('东门',gateBox)
  proxy=new T.Group()
  const wall=new T.MeshLambertMaterial({color:0xcdcac5})
  const roof=new T.MeshLambertMaterial({color:0x53656d})
  for(const [x,z,w,d,h] of [
    [760,558,32,71,49],[826,490,38,18,25],[849.4,493.5,8.8,17,29],[865,489,22,22,15],
    [835,625.5,62,15,27],[857.5,620.85,45,17.5,12.5],[852,621,9,13,33.6]
  ]){
    const body=new T.Mesh(new T.BoxGeometry(w,h,d),wall)
    const lid=new T.Mesh(new T.BoxGeometry(w+1,1,d+1),roof)
    body.position.set(x,h/2,z);lid.position.set(x,h+.5,z)
    proxy.add(body,lid)
  }
  scene.add(proxy)
  const granite=new T.MeshStandardMaterial({color:0xe4ded9})
  textured(granite,stone(5.7),7.35,.33)
  granite.onBeforeCompile=s=>{
    plazaShade(s)
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 pos=vMapUv*(5.7/.78);
      float edge=abs(pos.y-558.);
      vec2 tree=vec2(abs(mod(pos.x-824.5,13.)-6.5),abs(edge-30.));
      float bed=distance(tree,min(tree,vec2(2.45)));
      float seat=exp(-bed*2.8)*step(825.,pos.x)*step(pos.x,886.);
      float canopy=exp(-dot(tree,tree)*.079)*step(825.,pos.x)*step(pos.x,886.);
      float stair=exp(-max(.0,pos.x-814.5)*1.8)*(1.-smoothstep(8.55,9.6,edge));
      float variation=texture2D(map,vMapUv*.23).g;
      diffuseColor.rgb*=(.89+min(.21,1.4*variation))*(1.-.69*max(seat,stair))*(1.-.34*canopy);
    `)
  }
  const apron=new T.MeshStandardMaterial({color:0xc9c1ba})
  textured(apron,concrete(5.8),1,.42)
  apron.onBeforeCompile=s=>{
    s.uniforms.skyVisibility={value:visibility}
    s.fragmentShader='uniform sampler2D skyVisibility;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 pos=vMapUv*(5.8/.78);
      float u=abs(pos.y-558.), v=925.-pos.x;
      float fine=texture2D(map,vMapUv).g;
      float broad=texture2D(map,vMapUv*.31).g;
      float grit=texture2D(map,vMapUv*3.7).g;
      float walk=smoothstep(12.6,12.75,u)*(1.-smoothstep(10.,10.2,v));
      vec2 p=vec2(u,v+3.32)/mix(vec2(4.26,4.13),vec2(1.06,.69),walk);
      vec2 gap=abs(fract(p+.5)-.5);
      vec2 fw=max(fwidth(p),vec2(.0001));
      vec2 lines=(1.-smoothstep(vec2(.002),.002+fw,gap))*min(vec2(1.),.014/fw);
      vec2 cell=floor(p);
      float tint=fract(sin(dot(mod(cell,137.),vec2(16.68,57.45)))*4375.32);
      float seam=max(lines.x,lines.y);
      float edge=exp(-min(gap.x,gap.y)*64.);
      float darkTile=walk*(1.-smoothstep(.5,.54,abs(u-13.64)));
      // Paired tracks gently spread as traffic clears the boom barriers.
      float lane=u-.0039*pow(max(0.,v-6.),2.)+.054*sin(v*.73);
      float tyre=abs(min(abs(lane-6.3),abs(lane-10.51))-.99);
      float track=exp(-tyre*4.7)*(1.-smoothstep(13.,37.,v));
      float wear=texture2D(map,vMapUv*vec2(.34,2.5)).g;
      float contact=exp(-min(abs(u-8.57),abs(u-4.1))*3.8)*(1.-smoothstep(3.,12.,v));
      diffuseColor.rgb*=clamp(.605+fine*.59+broad*.64+grit*.12,.55,1.21);
      diffuseColor.rgb*=1.+(tint-.5)*(.12+.28*walk)-.43*seam-.09*edge-.36*darkTile;
      diffuseColor.rgb*=1.-track*(.09+.43*wear)-.16*contact;
      // Worn traffic arrows lie directly on the concrete. Both directions
      // share the same distance field, filtered in screen space.
      float ax=min(abs(u-6.33),abs(u-10.46));
      float ay=(v<0.?v+4.64:v-8.)*sign(558.-pos.y);
      float shaft=max(ax-.083,abs(ay+.22)-.65);
      float head=max(ax*.82+ay*.58-.52,.19-ay);
      float stroke=min(shaft,head);
      float paint=1.-smoothstep(-.007,.007+fwidth(stroke),stroke);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.784,.669),paint*smoothstep(.075,.35,grit));
      vec2 maskUV=vec2(u,v+8.)/36.;
      float sky=mix(texture2D(skyVisibility,maskUV,.8).r,1.,smoothstep(32.,36.,u));
      diffuseColor.rgb*=mix(vec3(.24,.215,.188),vec3(1.),sky);
    `)
  }
  paving(846,558,76,65,.046,granite)
  paving(908.25,558,48.5,69,.035,apron)
  const road=new T.MeshStandardMaterial({color:0xbfc2ce})
  textured(road,asphalt(4.9),1,.38)
  road.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec2 pos=vMapUv*(4.9/.78);
      vec2 q=pos-vec2(951.,558.);
      float d=abs(q.x);
      float grain=texture2D(map,vMapUv*2.3).r;
      float wear=texture2D(map,vMapUv*.17).g;
      vec2 uv=vMapUv+vec2(.037*sin(q.y*1.31)+.12*sin(q.y*.32),0.);
      vec3 macadam=mix(texture2D(map,uv).rgb,texture2D(map,mat2(.82,.57,-.57,.82)*uv*1.37).rgb,.44);
      diffuseColor.rgb*=macadam*(.74+min(.66,wear*3.5));
      float faded=smoothstep(.046,.115,grain)*.48+.37;
      float white=min(abs(d-14.8),abs(d-5.18));
      float dash=1.-smoothstep(2.82,3.,mod(q.y+2.,8.));
      float stripe=(1.-smoothstep(.085,.12+fwidth(d),white))*mix(dash,1.,step(10.,d));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.7,.64),stripe*faded);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.64,.16),(1.-smoothstep(.42,.5,d))*faded);
      diffuseColor.rgb*=1.-.5*exp(-max(.0,pos.x-932.5)*2.4);
    `)
  }
  paving(951,558,37,114,.029,road)
  if(!matchMedia('(pointer:coarse)').matches){
    const lanes=new T.MeshStandardMaterial({color:0xc6cacf})
    textured(lanes,asphalt(4.9),1,.52)
    courtyardRoads(lanes)
    const walk=new T.MeshStandardMaterial({color:0xc3c0ba})
    textured(walk,concrete(4.1),1,.18)
    walk.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
        vec2 p=vMapUv*(4.1/.78);
        float south=step(558.,p.y);
        float d=abs(p.y-558.);
        float hall=mix(841.,852.,south);
        float entry=1.-smoothstep(5.5,5.55,abs(p.x-hall));
        vec2 block=vec2(p.x-hall,d)/vec2(1.1,.63);
        block.x+=.5*mod(floor(block.y),2.)*(1.-entry);
        vec2 gap=abs(fract(block+.5)-.5);
        vec2 fw=max(fwidth(p)*vec2(.91,1.59),vec2(.0001));
        vec2 seam=(1.-smoothstep(vec2(.003),.004+fw,gap))*min(vec2(1.),.016/fw);
        float speck=texture2D(map,vMapUv*3.1).r;
        float joint=max(seam.x,seam.y);
        float tile=texture2D(map,(floor(block)+.5)*.086).g;
        float wall=mix(59.,54.1,south);
        float edge=min(abs(d-wall),abs(d-44.4));
        float stair=exp(-abs(d-mix(54.3,48.75,south))*3.)*entry;
        diffuseColor.rgb*=(.39+.73*texture2D(map,vMapUv).g)*(.86+.44*tile+.32*speck);
        diffuseColor.rgb*=(1.-.55*joint)*(1.-.19*entry-.47*stair)*(1.-.52*exp(-edge*3.3));
      `)
    }
    for(const side of [-1,1])paving(844,558+side*52.7,82,16.6,.02,walk)
  }
  for(const side of [-1,1])paving(798,558+side*21,20,27,.045,granite)
  sky.material.uniforms.hdri.value=hdr
  renderer.shadowMap.needsUpdate=true
}
export function setQuality(high,renderer){
  grade=high
  for(const m of nearMaterials){
    const [n,r]=highMaps.get(m)
    m.normalMap=high?n:null;m.roughnessMap=high?r:null;m.needsUpdate=true
  }
  const size=Math.min(renderer.capabilities.maxTextureSize,high?4096:1536)
  if(sun.shadow.mapSize.x!==size){
    sun.shadow.mapSize.setScalar(size)
    if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
  }
  renderer.shadowMap.needsUpdate=true
}
export function eastVisibility(eye){
  if(!campus)return
  const dist=Math.hypot(eye.x-855,eye.z-558)
  campus.visible=dist<(grade?485:338)||eye.y>100
  proxy.visible=!campus.visible
  eastDetails.visible=campus.visible&&(dist<(grade?400:253)||eye.y>100)
  sky.material.uniforms.hdriGain.value=1-T.MathUtils.smoothstep(dist,155,385)
}
