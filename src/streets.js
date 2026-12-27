import * as T from 'three'
import {mesh,paint,scene} from './world.js'
import {metresPerUnit} from './data/spatial.js'
import {heightAt,streets,ramp} from './logic/sidewalks.js'

// Longitudinal UVs wrap along the street. Each band includes its own
// mitres, mortar and edge highlights. Leave gutters between atlas bands.
function pavingAtlas(){
  return paint(1024,2048,c=>{
    let seed=729
    const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
    function band(i,background,draw){
      c.save();c.translate(0,i*256+8)
      fill(background,0,-8,1024,256)
      draw();c.restore()
    }
    band(0,'#857f73',()=>{
      for(let j=0;j<4;j++)for(let i=-1;i<10;i++){
        const x=102.4*(i+(j%2)*.5),y=j*60
        const k=Math.round(161+noise()*26)
        fill('rgb('+k+','+(k-3)+','+(k-10)+')',x+1.2,y+1.3,100,57.5)
        fill('#fffae542',x+2,y+1,98,1.6)
        fill('#453d3424',x+1,y+58,100,1.4)
      }
    })
    band(1,'#746f67',()=>{
      for(let j=0;j<5;j++){
        const x=j*204.8
        fill(j%2?'#bcb9b1':'#c4c1b9',x+1.7,0,201,240)
        fill('#ebe5d9',x+2,4,201,9)
        fill('#928e85',x+2,224,201,16)
      }
    })
    band(2,'#948054',()=>{
      for(let i=0;i<12;i++){
        const x=i*1024/12
        fill(i%3?'#c8a05d':'#c7a466',x+1,2,83,236)
        for(let j=0;j<4;j++){
          fill('#917138',x+8,j*58+19,72,28)
          fill('#e5c37b',x+6,j*58+14,72,26)
          fill('#f2d48a',x+6,j*58+14,72,5)
        }
      }
    })
    band(3,'#cfa55e',()=>{
      for(let j=0;j<5;j++)for(let i=0;i<5;i++){
        const x=i*204.8+102,y=j*48+21
        fill('#987544',x-51,y-8,120,27)
        fill('#f4ce82',x-58,y-12,116,24)
      }
    })
    band(4,'#726f69',()=>{
      for(let i=0;i<8;i++){
        fill('#918d84',i*128+1,4,126,232)
        fill('#494542',i*128,186,128,36)
        fill('#c0bdb6',i*128,165,128,13)
      }
    })
    band(5,'#363735',()=>{
      fill('#555854',10,8,1004,222)
      for(let i=0;i<15;i++)for(let j=0;j<2;j++){
        fill('#a3a197',i*65+32,j*105+15,43,96)
        fill('#181c1c',i*65+32,j*105+15,38,88)
      }
    })
    band(6,'#e5dfcc',()=>{
      for(let i=0;i<7000;i++)fill('#70695744',noise()*1024,noise()*240,noise()*6,noise()*5)
    })
    band(7,'#323532',()=>{
      for(let i=0;i<8;i++){
        if(i%2)fill('#dca947',128*i+1,5,126,230)
        for(let j=0;j<7;j++)fill('#27282244',128*i+6,18+j*32,116,7)
      }
    })
    const d=c.getImageData(0,0,1024,2048)
    for(let i=0;i<d.data.length;i+=4){
      const n=(noise()-.5)*27
      for(let k=i;k<i+3;k++)d.data[k]+=n
    }
    c.putImageData(d,0,0)
  })
}

// Batch all kerbs, shoulders, drainage channels, ramps and markings into
// one indexed mesh. No scene objects or draw calls per individual slab.
function batch(){
  const xyz=[],uv=[],indices=[]
  function quad(corners,tex){
    const j=xyz.length/3
    for(let i=0;i<4;i++){xyz.push(...corners[i]);uv.push(...tex[i])}
    // Wind upward even when the local frame runs down the other kerb.
    const [a,b,c]=corners
    if((b[2]-a[2])*(c[0]-a[0])>(b[0]-a[0])*(c[2]-a[2]))
      indices.push(j,j+1,j+2,j,j+2,j+3)
    else indices.push(j,j+2,j+1,j,j+3,j+2)
  }
  function finish(name,mat){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices);g.computeVertexNormals()
    mesh(g,mat,0,0,0,false).name=name
  }
  return {quad,finish}
}

function asphaltSurface(textures){
  const b=batch()
  function face(points){
    b.quad(points.map(([x,z])=>[x,.014,z]),points.map(([x,z])=>[x*metresPerUnit,z*metresPerUnit]))
  }
  for(const {point,len,r,type} of streets){
    if(type!=='campus')continue
    face([point(0,-r),point(len,-r),point(len,r),point(0,r)])
    // Rounded end caps fill the outside of bends. World UVs make overlaps
    // at junctions sample the same aggregate, independent of street heading.
    for(const u of [0,len]){
      const rim=i=>point(u+Math.cos(i*Math.PI/8)*r,Math.sin(i*Math.PI/8)*r)
      for(let j=0;j<16;j+=2)face([point(u),rim(j),rim(j+1),rim(j+2)])
    }
  }
  const mat=new T.MeshStandardMaterial({...textures,color:0xced1d6,roughness:1})
  mat.normalScale.setScalar(.34)
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vMapUv;
      vec3 chips=texture2D(map,p).rgb;
      vec3 fine=texture2D(map,mat2(.8,.6,-.6,.8)*p*1.71).rgb;
      float wear=texture2D(map,p*.16).g;
      vec2 joint=abs(fract(p*vec2(.31,.24))-.5);
      float seam=1.-smoothstep(.0007,.0014+fwidth(p.x)*.31,min(joint.x,joint.y));
      float repair=smoothstep(.094,.113,texture2D(map,(floor(p*vec2(.31,.24))+.5)*.047).r);
      diffuseColor.rgb*=mix(chips,fine,.32)*clamp(.76+2.42*wear,.79,1.25);
      diffuseColor.rgb*=1.-repair*(.12+.31*seam);
    `)
  }
  b.finish('Campus asphalt',mat)
}

// An iron cover and its inset rim share a single instanced draw.
function inspectionCovers(plan){
  const map=paint(256,256,c=>{
    c.fillStyle='#545450';c.fillRect(0,0,256,256)
    c.translate(128,128)
    for(const [r,w,color] of [[125,5,'#1f211f'],[117,4,'#a39a8a'],[108,7,'#242421'],[102,3,'#aaa496'],[49,5,'#282827']]){
      c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
    }
    c.rotate(Math.PI/4)
    for(let i=-96;i<=96;i+=12)for(let j=-96;j<=96;j+=12){
      const r=Math.hypot(i,j)
      if(r<56||r>95)continue
      c.fillStyle='#343531';c.fillRect(i-4,j-1,10,6)
      c.fillStyle='#888779';c.fillRect(i-5,j-3,10,4)
    }
    c.rotate(-Math.PI/4)
    c.font='bold 30px Microsoft YaHei';c.textAlign='center';c.fillStyle='#b1aa9c'
    c.fillText('雨水',0,10)
    for(const s of [-1,1]){
      c.fillStyle='#1d201f';c.fillRect(-10,s*86-4,20,8)
    }
  })
  const positions=[]
  for(const road of streets){
    if(road.type!=='campus'||road.len<54)continue
    for(let t=19+Math.abs(road.x%23);t<road.len-9;t+=88){
      if([...plan.humps,...plan.crossings].some(v=>road===v.road&&Math.abs(t-v.u)<5))continue
      positions.push(road.point(t,road.r-1.13))
    }
  }
  const covers=new T.InstancedMesh(new T.CircleGeometry(.51,28),
    new T.MeshStandardMaterial({map,roughness:.72,metalness:.32}),positions.length)
  positions.forEach(([x,z],i)=>covers.setMatrixAt(i,new T.Matrix4().makeRotationX(-Math.PI/2).setPosition(x,.033,z)))
  covers.receiveShadow=true;covers.name='Storm drain covers'
  scene.add(covers)
}

export function streetSurfaces(plan,textures){
  asphaltSurface(textures)
  inspectionCovers(plan)
  const b=batch(),map=pavingAtlas()
  map.wrapS=T.RepeatWrapping;map.anisotropy=8
  function strip(road,side,u,U,v,V,h,H,band,period=6,base=null){
    const xyz=(x,y,d)=>{const [a,c]=road.point(x,d*side);return [a,y,c]}
    const y=1-(band+.042)/8,Y=1-(band+.958)/8
    const x=period?u/period:0,X=period?U/period:1
    b.quad([xyz(u,base??h,v),xyz(U,base??H,v),xyz(U,H,V),xyz(u,h,V)],[[x,y],[X,y],[X,Y],[x,Y]])
  }
  for(const {road,side,start,end} of plan.runs){
    const {r}=road,w=plan.width
    const cuts=[start,start+ramp,start+ramp+.6,end-ramp-.6,end-ramp,end]
    for(let i=1;i<cuts.length;i++){
      const u=cuts[i-1],U=cuts[i]
      const h=heightAt(u-start,end-start)+.026,H=heightAt(U-start,end-start)+.026
      const lane=(d,D,k,y=0,p=6)=>strip(road,side,u,U,r+d,r+D,h+y,H+y,k,p)
      lane(0,.28,1,.012,7)
      lane(.28,w,0)
      // Ribbed guide tiles end in square warning fields at the lowered kerb.
      if(i>=2&&i<=4)lane(1.23,1.83,i===3?2:3,.018,i===3?7.2:0)
      strip(road,side,u,U,r,r,h+.012,H+.012,1,7,.012)
      strip(road,side,u,U,r+w,r+w,h,H,1,7,.005)
    }
    strip(road,side,start,end,r-.36,r,.029,.029,4,6)
    for(let t=start+4;t<end-2;t+=21)
      strip(road,side,t,t+1.29,r-.48,r-.015,.036,.036,5,0)
    if(end-start>12&&road.type==='campus')
      strip(road,side,start+2,end-2,r-.63,r-.52,.025,.025,6)
  }
  for(const {road,u} of plan.crossings){
    const r=road.type==='parking'?road.r-.25:road.r-.46
    const count=Math.floor(r*2/.98)
    for(let i=0;i<count;i++){
      const v=(i-(count-1)/2)*.98
      strip(road,1,u-1.8,u+1.8,v-.28,v+.28,.043,.043,6)
    }
  }
  for(const {road,u} of plan.humps){
    // Run the alternating blocks across the carriageway.
    const across={point:(v,d)=>road.point(u+d,v)}
    for(const s of [-1,1])strip(across,s,-road.r+.45,road.r-.45,.34,0,.127,.127,7,0,.019)
  }
  b.finish('Sidewalks and road markings',new T.MeshLambertMaterial({map,side:T.DoubleSide}))
}
