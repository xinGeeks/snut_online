import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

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
    gl_FragColor=vec4(ao*.125*(1.-smoothstep(155.,245.,-p.z)));
  }`
const composite=depth+`
  uniform sampler2D colorMap, shadow;
  uniform float strength;
  void main(){
    float center=distanceAt(st);
    vec3 color=texture2D(colorMap,st).rgb;
    float sum=0.,weights=0.;
    if(center<245.){
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 uv=st+pixel*vec2(float(i),float(j));
        float delta=abs(distanceAt(uv)-center);
        float w=1./(1.+delta*300./center);
        sum+=texture2D(shadow,uv).r*w;
        weights+=w;
      }
      float ao=sum/weights;
      color*=exp(-vec3(1.65,1.56,1.44)*strength*ao);
    }
    // Gentle shadow contrast, retaining detail in pale masonry and the sky.
    vec3 graded=pow(color,vec3(1.075,1.085,1.09))*vec3(1.12,1.095,1.065);
    graded-=.48*max(graded-.78,vec3(0.));
    color=mix(color,graded,strength);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`
export function contactPass(renderer){
  const beauty=new T.WebGLRenderTarget(1,1,{
    colorSpace:T.SRGBColorSpace,samples:4,depthTexture:new T.DepthTexture(1,1)
  })
  const shade=new T.WebGLRenderTarget(1,1,{depthBuffer:false,format:T.RedFormat})
  const uniforms={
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
    renderer.setRenderTarget(beauty)
    // Three blends fog in linear light on render targets, unlike the canvas.
    const density=scene.fog.density
    scene.fog.density*=.61
    renderer.render(scene,camera)
    scene.fog.density=density
    renderer.setRenderTarget(shade)
    ao.render(renderer)
    renderer.setRenderTarget(null)
    finish.render(renderer)
  }
}
