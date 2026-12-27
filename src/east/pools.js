import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {pools} from '../data/spatial.js'
import {scene,V} from '../world.js'

// Metres in the GLB have already been converted back to map units.
// These are the four coping centre lines in build_east.py, with a narrow
// overlap under the stone lip so no seam opens at a grazing angle.
const {near,far,inner,outer,inset}=pools
const depth=far-near-2*inset,width=outer-inner-2*inset
const offset=(inner+outer)/2
const waterLevel=.623
const bounds=[]
let water,mainCamera,refresh=false,visible=false

const shader={
  name:'Garden pools',
  uniforms:{
    ...T.ShaderLib.shadow.uniforms,...Reflector.ReflectorShader.uniforms,
    time:{value:0},mirrorWeight:{value:0},span:{value:new T.Vector2(depth,width)}
  },
  vertexShader:`
    uniform mat4 textureMatrix;
    varying vec4 reflected;
    varying vec3 surface;
    varying vec2 poolUV;
  `+T.ShaderLib.shadow.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      reflected=textureMatrix*vec4(position,1.);
      surface=(modelMatrix*vec4(position,1.)).xyz;
      poolUV=uv;
    `),
  fragmentShader:`
    #include <common>
    #include <packing>
    #include <fog_pars_fragment>
    #include <bsdfs>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>
    uniform float time,mirrorWeight;
    uniform sampler2D tDiffuse;
    uniform vec2 span;
    varying vec4 reflected;
    varying vec3 surface;
    varying vec2 poolUV;

    float hash(vec2 p){
      vec3 q=fract(p.xyx*.1031);
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
        mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 viewDir=normalize(cameraPosition-surface);
      vec2 edge=min(poolUV,1.-poolUV)*span;
      float rim=min(edge.x,edge.y);
      vec2 p=surface.xz;
      float t=time*.54;
      vec2 flow=vec2(noise(p*.8+t*.15),noise(p.yx*1.1-t*.22));
      vec2 q=p+flow*.39;
      float a=noise(q*vec2(5.,1.4)-vec2(t,.27*t))-.5;
      float b=noise(mat2(2.,-3.,1.,5.)*q+t*.82)-.5;
      float detail=1.-smoothstep(.04,.38,length(fwidth(p)));
      float c=(noise(q*vec2(13.,4.)+vec2(-2.*t,t))-.5)*detail;
      vec2 slope=vec2(a+.48*c,b+.4*a+.23*c)*smoothstep(.0,.44,rim);
      float facing=clamp(viewDir.y+.048*slope.x,0.,1.);
      float fresnel=.23+.66*pow(1.-facing,2.8);
      float sunlit=getShadowMask();
      // A muted tiled floor is most visible when looking straight down.
      vec2 tile=(poolUV*span+flow*.045+.044*slope)/.55;
      vec2 line=abs(fract(tile+.5)-.5);
      vec2 fw=max(fwidth(tile),vec2(.001));
      float grout=1.-smoothstep(.0,1.,min(line.x/fw.x,line.y/fw.y));
      float clarity=smoothstep(.15,.84,facing)*(1.-smoothstep(.12,.55,max(fw.x,fw.y)));
      vec3 base=vec3(.085,.149,.062)*(.59+.41*sunlit);
      base*=1.+.15*a+.09*b+clarity*(.1*hash(floor(tile))-.15*grout);
      vec3 mirror=vec3(.29,.44,.54);
      if(mirrorWeight>0.){
        vec2 uv=reflected.xy/reflected.w;
        vec2 distort=vec2(viewMatrix[0].x*slope.x+viewMatrix[2].x*slope.y,slope.x+.72*slope.y);
        uv+=vec2(.006,.013)*distort*(.47+.53*detail);
        mirror=mix(mirror,texture2D(tDiffuse,clamp(uv,.001,.999)).rgb,mirrorWeight);
      }
      vec3 color=mix(base,mirror*vec3(.9,.96,.84),fresnel);
      color+=vec3(.058,.089,.10)*smoothstep(.34,.68,a+b+c*.6)*sunlit*detail;
      color*=.58+.42*smoothstep(.0,.46,rim);
      gl_FragColor=vec4(color,1.);
      #include <fog_fragment>
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}

export function gardenPools(x,z){
  const centre=x-(near+far)/2
  // One reflector for both coplanar surfaces. Local Y maps to world -Z.
  const planes=[-1,1].map(side=>{
    const pos=V(centre,waterLevel,z-side*offset)
    bounds.push(new T.Box3().setFromCenterAndSize(pos,V(depth,.1,width)))
    return new T.PlaneGeometry(depth,width).translate(0,side*offset,0)
  })
  water=new Reflector(mergeGeometries(planes),{
    shader,textureWidth:1024,textureHeight:768,multisample:0,clipBias:.00008
  })
  water.name='Zhixing garden pools'
  water.position.set(centre,waterLevel,z)
  water.rotation.x=-Math.PI/2
  water.material.lights=true
  water.material.fog=true
  water.receiveShadow=true
  const renderMirror=water.onBeforeRender.bind(water)
  water.onBeforeRender=(renderer,world,cam)=>{
    if(cam!==mainCamera||!refresh)return
    refresh=false
    renderMirror(renderer,world,cam)
  }
  scene.add(water)
}

const frustum=new T.Frustum(),projection=new T.Matrix4()
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
export function updatePools(camera,seconds,moved){
  mainCamera=camera
  const uniforms=water.material.uniforms
  if(moved){
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const distance=camera.position.distanceTo(water.position)
    visible=distance<120&&bounds.some(b=>frustum.intersectsBox(b))
    uniforms.mirrorWeight.value=visible?1-T.MathUtils.smoothstep(distance,78,120):0
    refresh=visible
  }
  uniforms.time.value=reduceMotion.matches?0:seconds
  return visible&&!reduceMotion.matches
}
