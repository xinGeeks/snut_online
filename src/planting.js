import * as T from 'three'
import {scene,spatial,block,shade,pi} from './world.js'
import {chartFrame} from './data/spatial.js'
import {canopyTree,lowShrub} from './woodland.js'
import {createSpatialIndex} from './logic/spatial.js'
import {inLake} from './ground.js'

// Sample the actual terrain paint before the radar adds its overlays.
// A one-unit lookup grid keeps grass blades off paths and sports courts.
function grassMask(image){
  const {size,x,z}=chartFrame
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const c=canvas.getContext('2d')
  c.drawImage(image,0,0,size,size)
  const rgba=c.getImageData(0,0,size,size).data
  const mask=new Uint8Array(size*size)
  for(let i=0;i<mask.length;i++){
    const r=rgba[4*i],g=rgba[4*i+1],b=rgba[4*i+2]
    mask[i]=g>r+16&&r>b+16&&g>113&&r<173?1:0
  }
  return (u,v)=>mask[Math.floor(v-z)*size+Math.floor(u-x)]===1
}
function stream(seed){
  return (a=0,b=1)=>a+(b-a)*(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
}

// The campus lawn reuses one blade patch in a moving local grid. Matrices
// depend on world cells, so walking away and returning restores every tuft.
function meadow(isClear){
  const rand=stream(5138),position=[],color=[],normal=[]
  for(let i=0;i<181;i++){
    const x=rand(-.98,.98),z=rand(-.98,.98),angle=rand(0,2*pi)
    const len=rand(.04,.143),tint=rand(.68,1.23)
    for(let j=0;j<3;j++){
      const a=angle+j*2.14,dx=Math.cos(a),dz=Math.sin(a)
      const w=rand(.007,.016),bend=rand(.018,.061)
      position.push(x-w*dz,0,z+w*dx,x+w*dz,0,z-w*dx,x+bend*dx,len*rand(.73,1),z+bend*dz)
      for(const y of [.39,.51,1.48]){
        normal.push(.65*dx,.8,.65*dz)
        color.push(tint*y,y,.76*y)
      }
    }
  }
  const g=new T.BufferGeometry()
  for(const [k,v] of Object.entries({position,color,normal}))g.setAttribute(k,new T.Float32BufferAttribute(v,3))
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 base=(instanceMatrix*vec4(position,1.)).xyz;
      float fade=1.-smoothstep(6.,16.,distance(base,cameraPosition));
      transformed.y*=fade;`)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  const patches=new T.InstancedMesh(g,m,361),matrix=new T.Matrix4()
  patches.setColorAt(0,new T.Color())
  patches.name='Campus lawn blades'
  patches.frustumCulled=false;patches.visible=false;patches.receiveShadow=true
  scene.add(patches)
  let lastX,lastZ
  return (eye,enabled)=>{
    patches.visible=enabled&&eye.y<16
    if(!patches.visible)return
    const cx=Math.round(eye.x/2),cz=Math.round(eye.z/2)
    if(cx===lastX&&cz===lastZ){patches.visible=patches.count>0;return}
    lastX=cx;lastZ=cz
    patches.count=0
    for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
      if(i*i+j*j>86)continue
      const x=(cx+i)*2,z=(cz+j)*2
      if(!isClear(x,z,1.08))continue
      const r=stream(Math.imul(x,852373)^Math.imul(z,239401))
      matrix.makeRotationY(Math.floor(r(0,4))*pi/2)
      matrix.scale(new T.Vector3(1,r(.73,1.18),1))
      matrix.setPosition(x,-.003,z)
      patches.setMatrixAt(patches.count,matrix)
      patches.setColorAt(patches.count++,new T.Color(r(.12,.25),r(.23,.33),r(.044,.081)))
    }
    patches.visible=patches.count>0
    patches.instanceMatrix.needsUpdate=patches.instanceColor.needsUpdate=true
  }
}

export function plantCampus(image,paving,walks){
  const grass=grassMask(image),rand=stream(25721)
  const trees=[],shrubs=[],groves=createSpatialIndex()
  function clear(x,z,r){
    if(!grass(x,z)||inLake(x,z)||paving.obstacleAt(x,z,r)||walks.index.obstacleAt(x,z,r)||spatial.obstacleAt(x,z,r))return false
    for(const side of [-r,r])for(const end of [-r,r])if(!grass(x+side,z+end))return false
    return true
  }
  function group(x,z,count,span){
    for(let j=0;j<count;j++){
      const a=rand(0,pi*2),d=rand(.9,span),r=rand(.42,1.13)
      const u=x+d*Math.cos(a),v=z+.77*d*Math.sin(a)
      if(!clear(u,v,r*1.22))continue
      const color=[0x617c35,0x879944,0x57763c,0x547d3b,0xa6a948][j%5]
      lowShrub(u,v,r,color,a)
      shade(u,v,2.7*r,2.7*r)
      shrubs.push([u,v,r])
    }
  }
  function plant(x,z,kind=0,height=rand(8.2,12.6)){
    if(!clear(x,z,2.48)||groves.obstacleAt(x,z,3.3))return
    const r=height*(kind===2?.23:rand(.32,.44))
    canopyTree(x,z,height,r,rand(0,pi*2),kind)
    block(x,z,.62,.62,0,false,'校园乔木')
    groves.block(x,z,r*2,r*2)
    trees.push([x,z])
    if(rand()<.64)group(x,z,10,3.28)
  }
  // Keep the plaza and lawns open down their long axes.
  for(const [x,z] of [[724,615],[738,614],[752,612],[766,612],[783,610],[794,615],
    [742,628],[773,622],[706,535],[728,543],[704,561],[722,578],[710,585],
    [719,532],[690,987],[733,990],[722,1003],[696,1003]]){
    plant(x,z,x===773||x===719||x===733?1:0)
  }
  for(const [x,z,n] of [[733,613,19],[760,614,29],[705,534,18],[721,539,23],
    [715,581,15],[730,990,18],[693,1003,19],[725,1003,12]])group(x,z,n,5.4)
  // Small groves occupy the margins of teaching courts and residual lawns.
  for(const [x,z,w,d,n] of [
    [446,586,57,158,20],[480,711,91,121,20],[574,631,138,259,44],
    [692,498,185,61,21],[798,441,150,76,21],[715,680,156,76,17],
    [815,675,178,50,11],[594,849,225,27,16],[370,944,39,98,10],
    [631,937,38,93,10],[309,986,73,24,8],[290,1121,112,84,14],
    [821,814,114,64,14],[717,1000,88,255,17],[430,1217,80,41,9],
    [398,397,225,45,19],[747,335,66,67,8],[605,454,68,33,5],
    [727,552,22,73,6],[766,613,70,14,7]
  ]){
    for(let i=0;i<n;i++){
      const u=x+rand(-w/2,w/2),v=z+rand(-d/2,d/2)
      if(i%4===3)group(u,v,9,3.5)
      else plant(u,v,i%9===0?1:i%5===0?2:0)
    }
  }
  for(let i=0;i<15;i++){
    group(244+i*11.2,790.45,6,2.4)
    group(246+i*11.2,830,6,2.2)
  }
  for(let i=0;i<20;i++){
    const x=191+i*15.3
    group(x,445-.23*x,9,3)
    group(x,470-.23*x,8,3.6)
  }
  return {trees,shrubs,update:meadow(clear)}
}
