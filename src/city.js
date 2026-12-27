import * as T from 'three'
import {scene,paint,block,pi} from './world.js'

// Hanzhong seen from the gate. Only the silhouettes are matched to the
// supplied panorama. The city is scenery and never enters campus navigation.
let seed=80229
const random=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const pick=a=>a[Math.floor(random(0,a.length))]
const housing=[0xe7c3a2,0xd4a288,0xf7e0ce,0xc0927c,0xe3c5b9,0xbcb9b6]
const lowrise=[0xffffff,0xe9dfd3,0xdfcabe,0xd6d9db]
const office=[0x7191ae,0x7190aa,0x8a9eae]
const roof=[0x837670,0x94a0aa,0x9c5146,0x5c6b78]

// Eight floors per repeat. Store deep balcony reveals, window divisions and
// ledge shadows in mipmaps so the subpixel edges settle during flight.
function facade(style){
  const map=paint(512,512,c=>{
    const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      c.save();c.translate(i*64,j*64)
      const tower=style===1,glass=style===2,balcony=tower&&(i%4===0||i%4===3)
      const w=glass?63:balcony?57:tower?37:44
      const h=glass?58:balcony?49:36
      const x=(64-w)/2,y=glass?3:9
      rect(balcony?'#aca6a3':i%4===1&&tower?'#e1dedc':'#faf8f2',0,0,64,64)
      rect('#2c263c33',0,0,64,4)
      rect('#191e2a',x-1,y-2,w+2,h+5)
      rect(pick(glass?['#9fb1ce','#b6c5dc','#9aafcf','#7888a8','#aec4df']:
        ['#445061','#53515a','#747781','#293141','#404656']),x+1,y+3,w-2,h-3)
      if(!glass&&random()>.58)rect('#d4d0c8aa',x+2,y+3,w*.45,h*random(.33,.92))
      rect('#1314267a',x,y,w,7)
      rect('#d7d8d8',31,y,2,h)
      rect('#ddd9d2',x,y+h*.28,w,1)
      if(balcony){
        rect('#25242b99',0,34,64,16)
        rect('#e0e4dc',1,36,62,2)
        for(let k=3;k<64;k+=6)rect('#a0a3a3',k,37,1,16)
      }
      rect('#f9f5ee',x-1,y+h,w+2,2)
      if(!glass&&!balcony&&random()>.66)rect('#a6a49e',x+2,51,16,10)
      c.restore()
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=2
  return map
}

function urbanMaterial(style){
  const m=new T.MeshLambertMaterial({fog:false})
  if(style!==3)m.map=facade(style)
  m.onBeforeCompile=s=>{
    const prefix='varying vec3 site; varying float level;\n'
    s.vertexShader=prefix+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      site=(instanceMatrix*vec4(position,1.)).xyz;
      level=position.y+.5;
      #ifdef USE_MAP
        float span=abs(normal.x)>.5?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
        vMapUv=uv*max(vec2(1.),round(vec2(span/3.85,length(instanceMatrix[1].xyz)/3.88)))*.125;
      #endif`)
    s.fragmentShader=prefix+s.fragmentShader.replace('#include <opaque_fragment>',`
      float dist=length(cameraPosition-site);
      float haze=1.-exp(-.00000015*dist*dist*exp(-site.y*.008));
      float street=1.-smoothstep(.0,26.,site.y);
      outgoingLight*=1.-.3*street-.15*(1.-smoothstep(0.,.23,level));
      outgoingLight=mix(outgoingLight,vec3(.72,.81,.98),min(.95,haze+.03*street));
      outgoingLight=mix(outgoingLight,vec3(1.09,1.19,1.38),smoothstep(1790.,2450.,dist));
      #include <opaque_fragment>`)
  }
  return m
}

export function cityBlocks(){
  const batches=[[],[],[],[]]
  const piece=(style,x,y,z,w,h,d,color,a=0)=>batches[style].push({x,y,z,w,h,d,color,a})
  function tower(x,z,w,d,f,style,a=0,tint){
    const h=f*3.88
    const c=tint??pick([lowrise,housing,office][style])
    piece(style,x,h/2-1.5,z,w,h+3,d,c,a)
    piece(3,x,h+.33,z,w+.95,.77,d+.95,style===0?pick(roof):0xbeb7ab,a)
    piece(3,x,h+1.68,z,w*.38,2.5,d*.42,c,a)
    if(style===0)return
    // Lift cores and split balcony stacks give the tower a stepped outline.
    const part=(u,v,level,width,height,depth,material,kind=3)=>{
      piece(kind,x+u*Math.cos(a)+v*Math.sin(a),level,z+v*Math.cos(a)-u*Math.sin(a),
        width,height,depth,material,a)
    }
    for(const sign of [-1,1]){
      part(sign*w*.34,0,h*.5,w*.21,h+3.2,d+2.9,style===2?0x7992a6:c,style)
      part(sign*w*.34,0,h+1.55,w*.24,.89,d+3.1,0xaaa099)
      part(0,sign*d*.5,h*.5,w*.083,h+6.8,1.5,style===2?0x495d72:0x93817b)
    }
  }
  function fringe(x,z,w,d,f,id){
    block(x,z,w,d,0,true)
    const count=Math.min(f,6+Math.floor(random(0,3)))
    tower(x,z,w,d,count,0,0,lowrise[id%4])
  }
  function finish(){
    // Offset the low-rise streets behind the campus edge. Keep the two
    // taller clusters on either side of the central sight line.
    for(let i=-11;i<=28;i++)for(let j=-10;j<=25;j++){
      const x=i*94,z=j*84
      if(x>-165&&x<1210&&z>-35&&z<1580)continue
      if(Math.hypot(x-533,z-770)>1540||random()<.16)continue
      const high=random()<.125&&(x>1200||z<0||z>1430||x< -420)
      if(high){
        const belowMast=x> -100&&x<350&&z<0&&z> -460
        tower(x,z,random(32,53),random(19,28),Math.floor(belowMast?random(8,13):random(12,24)),random()>.86?2:1,random(-.17,.17))
      }else{
        const tint=pick(lowrise)
        for(const side of [-1,1])tower(x+random(-10,10),z+side*18,random(41,68),random(15,23),
          Math.floor(random(3,10)),0,random(-.07,.07),tint)
      }
    }
    // The entrance photo has two dark towers on the left, pale apartment
    // groups and a blue glass slab to the right, and a thin radio mast.
    for(const [z,floors,style,tint] of [
      [792,25,1,0x897876],[847,23,1,0xa1867b],[911,15,1,0xbb9383],
      [1007,16,1,0xccae95],[1072,17,1,0xc4b29d],[1255,21,0,0xe2dee0],
      [173,19,1,0xc8c8c6],[114,20,1,0xefe9e1],[54,21,1,0xc1c3ce],
      [-151,18,1,0xe0b393],[-215,19,1,0xe2ba94],[-277,19,1,0xdab190],
      [-339,20,1,0xe1bfa0],[-453,30,2,0x5685b9]
    ])tower(-145+random(-9,9),z,style===2?62:38,24,floors,style,pi*.5+.135,tint)
    const mast=(x,z,h)=>{
      piece(3,x,h/2,z,2.4,h,2.4,0x767a7d)
      piece(3,x,h*.74,z,10.5,3.6,10.5,0x656477)
      piece(3,x,h*.77,z,14.6,1.4,14.6,0xa4a3a3)
      piece(3,x,h+8,z,.84,16,.84,0x635c5d)
    }
    mast(-146,-377,130)
    mast(-181,1546,109)
    for(let i=0;i<8;i++){
      const style=i%2?1:0
      tower(116+113*i,-84,49,24,i===1?10:style?21:9,style,.11)
      tower(144+113*i,1560,48,25,style?15:8,style,-.09)
    }
    const geometry=new T.BoxGeometry()
    const matrix=new T.Matrix4()
    batches.forEach((items,style)=>{
      const batch=new T.InstancedMesh(geometry,urbanMaterial(style),items.length)
      batch.castShadow=style!==3
      batch.receiveShadow=true
      batch.name=['City streets','Apartment towers','Office towers','City roof details'][style]
      items.forEach(({x,y,z,w,h,d,color,a},i)=>{
        matrix.makeRotationY(a).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
        batch.setMatrixAt(i,matrix)
        batch.setColorAt(i,new T.Color(color))
      })
      scene.add(batch)
    })
    basinRidges()
  }
  return {fringe,finish}
}

// A low basin rim. Several depth rings make foreshortened slopes rather than
// vertical cutouts. The western skyline is almost lost in the valley haze.
function basinRidges(){
  const segments=768,rows=12
  for(let layer=0;layer<2;layer++){
    const g=new T.PlaneGeometry(1,1,segments,rows)
    const p=g.attributes.position
    for(let i=0;i<segments;i++){
      const a=i*2*pi/segments,b=a+.71*layer
      const amp=.65+.26*Math.cos(2*a+.66)+.09*Math.sin(a*5)
      const crest=94+23*layer+amp*(19*Math.sin(b*6)+9*Math.sin(16*b)+6*Math.cos(37*b)
        +3*Math.sin(79*b)+1.8*Math.cos(170*b)+random(-1,1))
      for(let j=0;j<=rows;j++){
        const t=j/rows,r=1655+layer*230+t*280+37*Math.sin(b*19+2*t)+19*Math.cos(41*b+t)
        const h=crest*t+(1-t)*(-6+18*Math.sin(b*24+4*t)*t)
        p.setXYZ(j*(segments+1)+i,525+r*Math.cos(a),h,789+r*Math.sin(a))
      }
    }
    for(let j=0;j<=rows;j++){
      const k=j*(segments+1)
      p.setXYZ(k+segments,p.getX(k),p.getY(k),p.getZ(k))
    }
    g.computeVertexNormals()
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,uniforms:{layer:{value:layer}},
      vertexShader:`varying vec3 slope;
        void main(){
          slope=vec3(normal.y,position.y,distance(cameraPosition,position));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 slope;
        uniform float layer;
        void main(){
          float depth=smoothstep(540.,2360.,slope.z);
          float relief=.31+.39*abs(slope.x);
          vec3 hill=mix(vec3(.235,.312,.41),vec3(.51,.64,.78),relief);
          float amount=(1.-.64*depth)*(.92-.26*layer)*(.49+.51*smoothstep(.0,83.,slope.y));
          gl_FragColor=vec4(mix(vec3(1.15,1.24,1.42),hill,amount),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.Mesh(g,mat)
    mesh.name='Basin ridge '+layer
    scene.add(mesh)
  }
}
