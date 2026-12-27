import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import volumeUrl from './maps/daylight.bin?url'

// RG8 radiance samples baked from east.glb by models/bake_daylight.py.
async function daylightVolume(){
  const response=await fetch(volumeUrl)
  if(!response.ok)throw Error('Cannot load courtyard light volume')
  const bytes=new Uint8Array(await response.arrayBuffer())
  if(bytes.length!==120*92*24*2)throw Error('Invalid courtyard light volume')
  const t=new T.Data3DTexture(bytes,120,92,24)
  t.format=T.RGFormat
  t.minFilter=t.magFilter=T.LinearFilter
  t.needsUpdate=true
  return t
}

// Screen-space contact shading for the desktop courtyard. Reuse scene depth,
// avoiding a second geometry/normal pass over all the instanced foliage.
const vertexShader=`
  varying vec2 st;
  void main(){
    st=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }`
const depth=`
  varying vec2 st;
  uniform sampler2D depthMap;
  uniform vec2 pixel, clipPlanes, scale;
  float distanceAt(vec2 p){
    float d=texture2D(depthMap,p).x;
    return clipPlanes.x*clipPlanes.y/mix(clipPlanes.y,clipPlanes.x,d);
  }`
const occlusion=depth+`
  uniform highp sampler3D irradiance;
  uniform mat4 toWorld;
  vec3 viewAt(vec2 uv){
    return vec3((uv-.5)*scale,-1.)*distanceAt(uv);
  }
  // Use the neighbour on the same surface at silhouettes.
  vec3 tangentAt(vec3 p,vec2 d){
    vec3 a=p-viewAt(st-d),b=viewAt(st+d)-p;
    return abs(a.z)<abs(b.z)?a:b;
  }
  void main(){
    vec3 p=viewAt(st);
    if(p.z< -245.){gl_FragColor=vec4(0.);return;}
    vec3 n=normalize(cross(tangentAt(p,vec2(pixel.x,0.)),tangentAt(p,vec2(0.,pixel.y))));
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float angle=noise*.785398;
    vec2 ray=vec2(cos(angle),sin(angle));
    float unit=-p.z*pixel.y*scale.y;
    float radius=clamp(1.95/unit,7.,88.);
    float ao=0.;
    for(int i=0;i<8;i++){
      float horizon=0.;
      for(int j=0;j<4;j++){
        float f=(float(j)+.48+.48*noise)*.25;
        vec2 tap=st+floor((1.+radius*f*f)*ray+.5)*pixel;
        vec3 delta=viewAt(tap)-p;
        float d=length(delta);
        float slope=dot(n,delta)/max(.001,d)-.085;
        horizon=max(horizon,slope*(1.-smoothstep(.05,2.1,d)));
      }
      ao+=horizon;
      ray=mat2(.707107,.707107,-.707107,.707107)*ray;
    }
    vec3 world=(toWorld*vec4(p+1.05*n,1.)).xyz;
    float slice=(sqrt(.58*.58+.336*max(0.,world.y-.35))-.58)/.168;
    vec3 coord=vec3((world.xz-vec2(729.,467.))*.5,slice);
    vec3 edge=min(coord,vec3(119.,91.,23.)-coord);
    float weight=smoothstep(0.,4.,min(edge.x,min(edge.y,23.-slice)));
    vec2 light=texture(irradiance,(coord+.5)/vec3(120.,92.,24.)).rg;
    float fade=1.-smoothstep(193.,245.,-p.z);
    gl_FragColor=vec4(ao*.125,(1.-light.r)*weight,light.g*weight,1.)*fade;
  }`
const composite=depth+`
  uniform sampler2D colorMap, shadow;
  uniform float strength;
  void main(){
    float center=distanceAt(st);
    vec3 color=texture2D(colorMap,st).rgb;
    vec3 sum=vec3(0.);
    float weights=0.;
    if(center<245.){
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 uv=st+pixel*vec2(float(i),float(j));
        float delta=abs(distanceAt(uv)-center);
        float w=1./(1.+delta*300./center);
        sum+=texture2D(shadow,uv).rgb*w;
        weights+=w;
      }
      vec3 fields=sum/weights;
      float fill=1.-smoothstep(.08,.73,dot(color,vec3(.22,.68,.10)));
      color*=1.-strength*fields.g*(.19+.51*fill);
      color+=sqrt(max(vec3(0.),color))*vec3(.104,.077,.048)*fields.b*fill*strength;
      color*=exp(-vec3(1.82,1.72,1.64)*strength*fields.r);
    }
    // The beauty target stays linear; tone map and encode here.
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
export async function contactPass(renderer){
  const volume=await daylightVolume()
  const beauty=new T.WebGLRenderTarget(1,1,{
    type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
    samples:4,depthTexture:new T.DepthTexture(1,1)
  })
  const shade=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const uniforms={
    irradiance:{value:volume},toWorld:{value:new T.Matrix4()},
    depthMap:{value:beauty.depthTexture},colorMap:{value:beauty.texture},shadow:{value:shade.texture},
    pixel:{value:new T.Vector2()},clipPlanes:{value:new T.Vector2()},scale:{value:new T.Vector2()},strength:{value:1}
  }
  const screen=fragmentShader=>new FullScreenQuad(new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false
  }))
  const ao=screen(occlusion),finish=screen(composite)
  return (scene,camera,strength)=>{
    const {width,height}=renderer.domElement
    beauty.setSize(width,height)
    shade.setSize(width,height)
    uniforms.pixel.value.set(1/width,1/height)
    uniforms.clipPlanes.value.set(camera.near,camera.far)
    const proj=camera.projectionMatrix.elements
    uniforms.scale.value.set(2/proj[0],2/proj[5])
    uniforms.strength.value=strength
    camera.updateMatrixWorld()
    uniforms.toWorld.value.copy(camera.matrixWorld)
    renderer.setRenderTarget(beauty)
    renderer.render(scene,camera)
    renderer.setRenderTarget(shade)
    ao.render(renderer)
    renderer.setRenderTarget(null)
    finish.render(renderer)
  }
}
