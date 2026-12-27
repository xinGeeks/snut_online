import * as T from 'three'
import {metresPerUnit} from '../data/spatial.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {block,box,panel,paint,shade,instance,bake,pi,rod,orb,V} from '../world.js'
import {glaze} from './glass.js'
import {sway} from './wind.js'
import carUrl from '../../models/east-car.glb?url'
import treeUrl from '../../models/east-tree.glb?url'

const trees=[],cars=[]
const scale=1/metresPerUnit
export const streetModels=!matchMedia('(pointer:coarse)').matches

// Layout and collisions are available synchronously, before the GLBs arrive.
export function streetTree(x,z,h,r,a){
  const i=trees.length
  const tint=[0xc9ffda,0xb7f7c9,0xdbffc3,0xb8efde,0xbbffd1,0xe7ffbe][(i+Math.floor(a*4))%6]
  const seat=Math.abs(z-558)===30
  const width=(seat?Math.max(3.02,r*1.16):r)/4.78
  trees.push({x,z,a,w:width,h:(seat?h+1.25:h)/14.13,d:width*(.97+.12*Math.cos(x+z)),tint})
  shade(x,z,r*2.2,r*1.94)
  shade(x,z,1.9,1.9)
}

// The front and rear use the same fictional plate for each parked car.
const plates=new T.MeshLambertMaterial({map:paint(512,128*32,c=>{
  c.fillStyle='#134289';c.fillRect(0,0,512,128*32)
  c.strokeStyle=c.fillStyle='#f1f5ef';c.lineWidth=5
  c.textAlign='center';c.font='bold 92px Microsoft YaHei'
  for(let i=0;i<32;i++){
    c.strokeRect(7,i*128+7,498,114)
    c.fillText('陕F·'+(10541+i*2587),256,128*i+97,460)
  }
})})
plates.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`
    vMapUv.y=(vMapUv.y+31.-round(instanceColor.r*31.))/32.;
    vColor=vec3(1.);
  `)
}
export function parkedCar(x,z,angle=0){
  const index=cars.length
  const tint=[0xf7f5ed,0xadb7bf,0x203145,0x921f1a,0xcdd5db,0x24272b,0xe6e6e4,0x355a70,0xfaf7f0,0x4c5153,0x8c9198][index%11]
  // The original model points down -X. Keep both rows parallel to the kerb.
  const a=angle+(z<558?pi:0)+.018*Math.sin(x)
  cars.push({x,z,a,w:scale,h:scale,d:scale,tint})
  block(x,z,4.45*scale,2.01*scale,a)
  for(const end of [-1,1]){
    const dx=Math.cos(a)*end*scale,dz=-Math.sin(a)*end*scale
    const y=(end<0?.46:.806)*scale,offset=end<0?2.235:2.166
    box(x+(offset-.034)*dx,y,z+(offset-.034)*dz,.072*scale,.155*scale,.466*scale,0x252a2f,a)
    panel(plates,x+(offset+.005)*dx,y,z+(offset+.005)*dz,.443*scale,.143*scale,a+end*pi/2,0,new T.Color(index/31,1,1))
  }
  shade(x,z,7.65,4.1)
  for(const end of [-1.46,1.26])for(const side of [-.78,.78]){
    shade(x+scale*(end*Math.cos(a)+side*Math.sin(a)),z+scale*(side*Math.cos(a)-end*Math.sin(a)),1.42,.89)
  }
}

// Small parked electric scooters at the edges of the Zhiyuan approach.
export function scooterRows(entry){
  const tire=new T.TorusGeometry(.277,.064,6,20)
  const rim=new T.TorusGeometry(.202,.023,5,18)
  const rubber=new T.MeshLambertMaterial(),metal=0xb5babc,black=0x26262c
  for(const s of [-1,1])for(let i=0;i<5;i++){
    const x=entry+s*(4.23+.12*Math.cos(i)),z=601.7+i*1.04+.08*s
    const paint=[0x416686,0xe8e6dd,0x711f2e,0x48464a,0xc9c7b2][s===1?i:4-i]
    const p=(dx,y,dz=0)=>V(x+s*dx,y,z+dz)
    for(const d of [-1,1]){
      const hub=p(d*.72,.34)
      for(const [g,c] of [[tire,black],[rim,metal]])instance(g,rubber,c,hub.x,hub.y,z,1,1,1)
      for(let k=0;k<4;k++){
        const a=k*pi/4,dx=.195*Math.cos(a),dy=.195*Math.sin(a)
        rod(p(d*.72+dx,.34+dy),p(d*.72-dx,.34-dy),.012,metal)
      }
      orb(hub.x,.34,z,.092,.092,.104,black)
      rod(hub,p(d*.47,.58),.053,black)
      rod(p(-.45,1.18,.38*d),p(-.45,1.18,.19*d),.039,black)
      rod(p(-.45,1.18,.21*d),p(-.5,1.39,.29*d),.016,metal)
      orb(x-s*.5,1.39,z+.29*d,.079,.067,.045,black)
    }
    box(x,.39,z,1.15,.13,.45,black)
    orb(x+s*.45,.62,z,.54,.24,.256,paint)
    orb(x+s*.37,.86,z,.49,.109,.24,black)
    rod(p(-.69,.34),p(-.45,1.18),.042,metal)
    orb(x-s*.55,.79,z,.105,.39,.24,paint)
    rod(p(-.45,1.18,-.23),p(-.45,1.18,.23),.034,metal)
    orb(x-s*.51,1.16,z,.12,.11,.19,paint)
    orb(x-s*.603,1.17,z,.041,.083,.131,0xfff4ca)
    shade(x,z,2.84,1.42)
    block(x,z,2.13,.72)
  }
}

// Estimate skylight once on the shared crown. A wide column of leaves above
// each vertex blocks more sky than a narrow twig at the edge of a gap.
function skylight(geometry){
  const pos=geometry.attributes.position,n=40
  const density=new Float32Array(n*n*n)
  const cell=i=>Math.floor((pos.getX(i)+7)*2.5)+n*Math.floor((pos.getZ(i)+7)*2.5)+n*n*Math.floor(pos.getY(i)*2.5)
  for(let i=0;i<pos.count;i++)density[cell(i)]+=.25
  for(let i=density.length-n*n-1;i>=0;i--)density[i]+=.81*density[i+n*n]
  const sky=new Float32Array(pos.count)
  for(let i=0;i<pos.count;i++){
    const p=cell(i)
    const cover=density[p]*2+density[p-1]+density[p+1]+density[p-n]+density[p+n]
    sky[i]=1/(1+cover*.012)
  }
  geometry.setAttribute('skyLight',new T.BufferAttribute(sky,1))
}
function canopy(map){
  const m=new T.MeshLambertMaterial({map,alphaTest:.43,side:T.DoubleSide})
  m.name='Leaves'
  m.onBeforeCompile=s=>{
    sway(s,'leaf')
    const varyings='varying vec3 outerNormal; varying float leafLight;\n'
    s.vertexShader='attribute float skyLight;\n'+varyings+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 envelope=(position-vec3(-.25,7.4,0.))*vec3(1.,.72,1.);
      envelope+=.95*sin(position.yzx*2.8);
      outerNormal=normalize(mat3(viewMatrix)*mat3(instanceMatrix)*envelope);
      leafLight=(.37+1.38*skyLight)*(.7+.46*smoothstep(4.,13.,position.y));
    `)
    s.fragmentShader=varyings+s.fragmentShader
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal=normalize(outerNormal+normal*faceDirection*.8);
        float luma=dot(diffuseColor.rgb,vec3(.24,.68,.08));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(luma),.17)*leafLight;
        diffuseColor.rgb*=mix(vec3(.78,.94,1.13),vec3(1.15,1.04,.72),smoothstep(.55,1.65,leafLight));
      `)
      .replace('#include <opaque_fragment>',`
        float through=pow(max(0.,dot(normalize(-vViewPosition),directionalLights[0].direction)),3.);
        outgoingLight+=diffuseColor.rgb*(vec3(.13,.15,.10)+vec3(.68,.46,.08)*through*leafLight);
        #include <opaque_fragment>`)
  }
  return m
}

async function mount(url,placements,tintName){
  if(!placements.length)return
  const {scene}=await new GLTFLoader().loadAsync(url)
  scene.updateMatrixWorld(true)
  scene.traverse(obj=>{
    if(!obj.isMesh)return
    const name=obj.material.name
    const mat=name==='Leaves'?canopy(obj.material.map):obj.material
    if(name==='Bark'){
      mat.roughness=.94
      mat.map.anisotropy=4
      mat.onBeforeCompile=s=>sway(s,'wood')
    }
    if(name==='Paint'||name==='Tint'||name==='Alloy')mat.envMapIntensity=1.5
    if(name==='Tint')glaze(mat,'car')
    if(name==='Headlight')mat.emissive.setHex(0x545e65)
    if(name==='Tail')mat.emissive.setHex(0x510102)
    const geometry=obj.geometry.applyMatrix4(obj.matrixWorld)
    if(name==='Leaves')skylight(geometry)
    for(const p of placements){
      instance(geometry,mat,name===tintName?p.tint:0xffffff,p.x,0,p.z,p.w,p.h,p.d,p.a)
    }
  })
}
export async function loadStreet(parent){
  await Promise.all([mount(carUrl,cars,'Paint'),mount(treeUrl,trees,'Leaves')])
  bake(parent)
}
