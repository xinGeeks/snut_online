import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {box,block,scene,mesh,cyl,rod,boulder,pi,pick,rnd,V,orb} from './world.js'
import {decks,pavilions,pavilionSize} from './data/spatial.js'
import {lake} from './ground.js'
import {hip} from './architecture.js'
let water,falls,mirror
export function pond(){
  const shape=new T.Shape(lake.map(p=>new T.Vector2(p.x,-p.z)))
  const g=new T.ShapeGeometry(shape)
  const shader={
    ...Reflector.ReflectorShader,
    uniforms:{...Reflector.ReflectorShader.uniforms,time:{value:0}},
    vertexShader:'varying vec2 pt;\n'+Reflector.ReflectorShader.vertexShader.replace('vUv =','pt=position.xy;vUv ='),
    fragmentShader:`
      uniform sampler2D tDiffuse;
      uniform float time;
      varying vec4 vUv;
      varying vec2 pt;
      float hash(vec2 v){vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
      float noise(vec2 v){
        vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=pt*vec2(1.25,4.);
        float t=time*.62;
        float a=noise(p-vec2(t,0.))+.44*noise(p*2.+t)+.23*noise(p*4.-t);
        float b=noise(p*.67+t)-.5;
        vec2 uv=vUv.xy/vUv.w+vec2(b*.013,(a-.83)*.029);
        vec3 mirror=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
        float f=normalize(cameraPosition-vec3(pt.x,.12,-pt.y)).y;
        vec3 c=mix(vec3(.016,.177,.156),mirror,clamp(.66-f*.52,.24,.79));
        c+=vec3(.054,.092,.08)*(a-.55)+.67*smoothstep(1.31,1.58,a);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }
  water=new Reflector(g,{textureWidth:860,textureHeight:530,clipBias:.0002,multisample:0,shader})
  water.rotation.x=-pi/2;water.position.y=.14;scene.add(water)
  mirror=water.onBeforeRender.bind(water)
  water.onBeforeRender=(r,s,c)=>{if(water.userData.dirty){mirror(r,s,c);water.userData.dirty=false}}
  for(const p of lake){
    boulder(p.x,.16,p.z,rnd(1.1,2.1),rnd(.45,1),rnd(1.2,2.2),pick([0x969381,0x908575,0xaea992,0x777a69]))
    for(let i=0;i<3;i++){
      const a=V(p.x+rnd(-1.1,1.1),.22,p.z+rnd(-1.1,1.1))
      rod(a,a.clone().add(V(rnd(-.4,.4),rnd(.45,1.5),rnd(-.45,.45))),.075,0x8b9c46)
    }
  }
  tower(518,1031,false)
  for(const [x,z,s] of pavilions)tower(x,z,true,s)
  for(const parts of decks)deck(...parts)
  for(let j=-2;j<=2;j++)box(516+j*3,.34,1096,2.92,.55,17,0xbcb39e)
  for(let j=0;j<4;j++)box(517,.46+j*.17,1089+j*.7,26,.22,.76,0xdaceb2)
  const drops=new Float32Array(2100*3)
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(drops,3))
  falls=new T.Points(geo,new T.PointsMaterial({size:.098,color:0xf3ffff,transparent:true,opacity:.72,depthWrite:false}))
  falls.frustumCulled=false;scene.add(falls)
  for(let k=0;k<7;k++){
    const x=541+k*3
    const ring=mesh(new T.RingGeometry(.72,.82,32),new T.MeshBasicMaterial({color:0xe0fbf9,transparent:true,opacity:.34}),x,.19,1067,false)
    ring.rotation.x=-pi/2
  }
}
export function ripple(time,moved){
  water.userData.dirty ||= moved
  water.material.uniforms.time.value=time
  const p=falls.geometry.attributes.position
  for(let i=0;i<p.count;i++){
    const k=i%7,u=(i/300+time*.63)%1
    const h=8-Math.abs(3-k)*1.55,r=.08+u*u*.82
    p.setXYZ(i,541+k*3+Math.sin(i*43)*r,4*h*u*(1-u)+.2,1067+Math.cos(i*34)*r)
  }
  p.needsUpdate=true
}
function deck(x,z,w,d){
  box(x,.52,z,w,.6,d,0x9c6650)
  const along=d>w
  for(let j=-1;j<=1;j+=2){
    const u=along?(w/2-.18)*j:0,v=along?0:(d/2-.18)*j
    for(let y of [1.23,1.82])box(x+u,y,z+v,along?.16:w,.14,along?d:.16,0x813e30)
    for(let i=-.5;i<.52;i+=.1)box(x+u+(along?0:i*w),1.34,z+v+(along?i*d:0),.21,1.28,.21,0x9f3925)
  }
}
function tower(x,z,open,s=1){
  const red=0x833120,wood=0x482722,slate=0x293948,gold=0xd9a155
  const base=open?pavilionSize:14
  const b=(u,y,v,w,h,d,c,a)=>box(x+u*s,y*s,z+v*s,w*s,h*s,d*s,c,a)
  b(0,.39,0,base,.82,base,0x948e81)
  b(0,.86,0,base-.45,.3,base-.45,0xbcb9aa)
  if(!open){
    b(0,4.9,0,10.2,8,10.2,0x53504c)
    for(let j=0;j<15;j++)b(0,1+j*.53,0,10.3,.05,10.3,0x79736b)
    b(0,2.72,5.22,2.8,3.7,.15,0x211d18)
    b(0,5.58,5.3,2.7,1.1,.21,wood)
    block(x,z,11,11)
  }
  let y=open?1:8.85
  for(let j=0;j<(open?2:3);j++){
    const w=(open?14:10)-j*2.13,h=open?6.7:4.25
    const e=y+h
    if(!open||j>0)b(0,y+h*.49,0,w-.95,h,w-.95,j===2?wood:0xf0dfbd)
    b(0,y,0,w+2.6,.56,w+2.6,wood)
    for(let side=0;side<4;side++){
      const a=side*pi/2
      function beam(t,height,out,len,hei,dep,c){
        b(t*Math.cos(a)+out*Math.sin(a),height,out*Math.cos(a)-t*Math.sin(a),len,hei,dep,c,a)
      }
      for(let k=-2;k<=2;k++){
        beam(k*w/4,y+h/2,w/2,.39,h,.39,red)
        if(!open||j>0)beam(k*w/5,y+h*.59,w/2-.36,w/5-.19,h*.51,.17,0x392728)
        for(let t=0;t<3;t++)beam(k*w/4,e-.8+t*.35,w/2+.39,1+t*.38,.27,1.5+t*.67,red)
      }
      if(!open||j>0)for(let k=-10;k<=10;k++)beam(k*w/22,y+h*.59,w/2-.25,.066,h*.51,.05,0xb27544)
      for(let k=0;k<3;k++)beam(0,e-.98+k*.32,w/2+.23,w+.63,.28,.35,[0x426879,gold,red][k])
      for(let k=-7;k<=7;k++)beam(k*(w+2)/14,y+.62,w/2+1,.105,1.22,.11,wood)
      beam(0,y+1.18,w/2+1,w+2.3,.16,.22,red)
      beam(0,y+.39,w/2+1,w+2.3,.14,.18,wood)
    }
    for(let u of [-1,1])for(let v of [-1,1]){
      orb(x+u*w*.52*s,(e-1.59)*s,z+v*w*.52*s,.4*s,.63*s,.4*s,0xe83e19)
      if(open&&j===0)block(x+u*w*.5*s,z+v*w*.5*s,.57,.57)
    }
    hip(x,e*s,z,(w+6)*s,(w+6)*s,(j===2||open?3.8:2.1)*s,slate,0,.94*s)
    y=e+(open?2.2:1.55)
  }
  const top=y+(open?1.6:2.25)
  cyl(x,top*s,z,.19*s,3.25*s,0x3a4143)
  orb(x,(top+1.14)*s,z,.3*s,.42*s,.3*s,gold)
}
