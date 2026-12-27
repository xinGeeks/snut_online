import * as T from 'three'
import {scene,V} from '../world.js'
import {interior} from './interior.js'

// Capture once, then project rays into the courtyard bounds to reduce parallax
// errors when walking up to the facade. The sky and static scene share the probe.
const probe={value:null}
const centre={value:V(842,14,558)}
export function captureCourtyard(renderer){
  if(probe.value)return
  const target=new T.WebGLCubeRenderTarget(512,{
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  const camera=new T.CubeCamera(.35,2400,target)
  camera.position.copy(centre.value)
  camera.update(renderer,scene)
  probe.value=target.texture
}

// Distinguish frames and glass by the alpha mask of the window atlas.
// Tint and partial blinds vary by pane, independent of the camera position.
export function glaze(m,style){
  const room=style==='lobby'||style==='window'
  const span=room?'flat varying vec2 aperture;\n':''
  m.customProgramCacheKey=()=>'courtyard-'+style
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{courtyard:probe,probePos:centre})
    s.vertexShader=span+'varying vec3 glassWorld; flat varying vec3 paneOrigin; varying vec2 paneUV;\n'+s.vertexShader
      .replace('#include <worldpos_vertex>',`
        #include <worldpos_vertex>
        glassWorld=worldPosition.xyz;
        paneUV=uv;
        #ifdef USE_INSTANCING
          paneOrigin=instanceMatrix[3].xyz;
          ${room?'aperture=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));':''}
        #else
          paneOrigin=vec3(0.);
        #endif`)
    s.fragmentShader=span+(room?interior:'')+`
      uniform samplerCube courtyard;
      uniform vec3 probePos;
      varying vec3 glassWorld;
      flat varying vec3 paneOrigin;
      varying vec2 paneUV;
      float paneHash(vec3 p){
        p=fract(p*vec3(.1031,.103,.0973));
        p+=dot(p,p.yxz+33.33);
        return fract((p.x+p.y)*p.z);
      }
    `+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eyeDir=normalize(glassWorld-cameraPosition);
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      // Quantize along the glass, never across its constant depth. At 611.8
      // the Zhiyuan portal sat exactly on a hash boundary and shimmered.
      vec3 paneId=${style==='block'?'floor((glassWorld+.17)/vec3(2.3,3.92,2.3))':'paneOrigin'};
      float seed=paneHash(paneId);
      float incidence=abs(dot(n,eyeDir));
      vec3 ray=reflect(eyeDir,n);
      // Slight panel bow and changes in mounting angle break the perfect mirror.
      vec2 bow=sin(paneUV*6.28318);
      ray.xy+=vec2(.024,.036)*(vec2(seed,paneHash(paneId.yzx+5.))-.5);
      ${style==='block'?'':'ray.y+=.004*bow.y; ray.xz+=vec2(n.z,-n.x)*bow.x*.004;'}
      vec3 boundsMin=vec3(776.,0.,499.),boundsMax=vec3(931.,72.,617.);
      vec3 plane=mix(boundsMin,boundsMax,step(vec3(0.),ray));
      vec3 origin=clamp(glassWorld,boundsMin+.01,boundsMax-.01);
      vec3 t=abs(plane-origin)/max(abs(ray),vec3(.00001));
      vec3 lookup=origin+ray*min(min(t.x,t.y),t.z)-probePos;
      vec3 reflected=textureCube(courtyard,lookup,.48).rgb;
      float fresnel=.19+.49*pow(1.-incidence,3.);
      vec3 inside=vec3(.018,.031,.045)*(.48+seed);
      ${room?`
        vec3 localRay=vec3(dot(eyeDir,vec3(n.z,0.,-n.x)),eyeDir.y,max(.03,incidence));
        float viewDist=distance(glassWorld,cameraPosition);
        if(viewDist<85.){
          vec3 litRoom=roomView(paneUV,aperture,localRay,seed,${style==='lobby'?'true':'false'});
          inside=mix(litRoom,inside,smoothstep(45.,85.,viewDist));
        }
      `:''}
      ${style==='car'?`
        outgoingLight=outgoingLight*.4+reflected*vec3(.71,.87,.99)*(.19+.58*pow(1.-incidence,3.));
      `:style==='lobby'?`
        vec2 pos=paneUV*aperture;
        float strip=abs(pos.y-1.38);
        float fw=max(fwidth(pos.y),.002);
        float frost=1.-smoothstep(.066,.073+fw,strip);
        frost+=.86*(1.-smoothstep(.006,.01+fw,abs(strip-.102)));
        vec3 glass=inside*vec3(.76,.88,.92)+reflected*vec3(.61,.78,.91)*(fresnel*.51+.028);
        glass*=.66+.34*smoothstep(.0,.46,min(pos.y,aperture.y-pos.y));
        outgoingLight=mix(glass,vec3(.45,.54,.55),.46*frost);
      `:style==='window'?`
        float closed=smoothstep(.58,.94,seed)*.95;
        float blind=smoothstep(1.-closed-.012,1.-closed,paneUV.y);
        float ripple=sin(paneUV.x*57.+seed*13.)*.15+sin(paneUV.x*117.)*.06;
        inside=mix(inside,vec3(.168,.155,.134)*(.9+ripple),blind*.93);
        vec2 edge=min(paneUV,1.-paneUV);
        inside*=.38+.62*smoothstep(.02,.14,min(edge.x,edge.y));
        float mask=1.-smoothstep(.55,.97,diffuseColor.a);
        vec3 glass=inside*vec3(.73,.84,.96)+reflected*vec3(.63,.78,.96)*(fresnel+.05*seed)*.61;
        outgoingLight=mix(outgoingLight,glass,mask);
        // Keep thin aluminium profiles visible when mipmapping the atlas.
        vec2 fw=max(fwidth(paneUV),vec2(.001));
        vec2 line=abs(paneUV-vec2(.5,.73));
        vec2 bar=(1.-smoothstep(vec2(.004),.004+.74*fw,line))*min(vec2(1.),.04/fw);
        outgoingLight=mix(outgoingLight,vec3(.51,.51,.48),max(bar.x,bar.y)*.85);
      `:`
        vec3 glass=inside*.68+reflected*vec3(.69,.81,1.)*(fresnel+.16*seed+.016);
        // A03: the tall central curtain wall is less blue than the side windows.
        ${style==='curtain'?'glass=mix(glass,vec3(dot(glass,vec3(.21,.72,.07))),.44)+vec3(.032,.035,.02);':''}
        outgoingLight=mix(outgoingLight,glass,.94);
      `}
      #include <opaque_fragment>`)
  }
  return m
}
