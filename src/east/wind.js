import * as T from 'three'
import {metresPerUnit} from '../data/spatial.js'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const time={value:0},strength={value:0}

export function updateWind(eye,seconds,enabled){
  strength.value=enabled&&!reduced.matches?1-T.MathUtils.smoothstep(eye.y,15,53):0
  time.value=seconds
  return strength.value>0
}

// Displace after instancing so nearby branches share the same gust even on
// rotated trees. Keep the shadow depth pass in the neutral pose.
const breeze=`
  uniform float windTime,windStrength;
  float gust(vec2 p){
    float phase=dot(p,vec2(.46,.22))-windTime*1.85;
    return windStrength*(.62*sin(phase)+.38*sin(phase*1.81+.34*p.y+windTime*.39));
  }
`
function uniforms(s){
  s.uniforms.windTime=time
  s.uniforms.windStrength=strength
}
export function sway(s,kind){
  uniforms(s)
  const tree=kind==='leaf'||kind==='wood'
  const motion=tree?`
    float nearTree=1.-smoothstep(32.,112.,distance(cameraPosition,mvPosition.xyz));
    float weight=smoothstep(1.8,12.,position.y)*nearTree;
    float bend=gust(mix(instanceMatrix[3].xz,mvPosition.xz,.35))*weight;
    mvPosition.xz+=vec2(.158,.062)*bend;
    ${kind==='leaf'?`
      float flutter=sin(dot(mvPosition.xyz,vec3(2.6,3.4,1.7))-windTime*6.4);
      mvPosition.xyz+=vec3(.021,.024,-.013)*flutter*(windStrength*.38*nearTree+abs(bend));
    `:''}
  `:`
    mvPosition.xz+=vec2(.11,.046)*gust(mvPosition.xz)*position.y*position.y;
  `
  s.vertexShader=breeze+s.vertexShader.replace('#include <project_vertex>',
    T.ShaderChunk.project_vertex.replace('mvPosition = instanceMatrix * mvPosition;',
      'mvPosition = instanceMatrix * mvPosition;'+motion))
}

// Only perturb the shadow lookup inside the projected crowns of the south
// row. Seats, lamps, paving joints and the buildings stay fixed.
export function plazaShade(s){
  uniforms(s)
  s.fragmentShader=breeze+s.fragmentShader.replace('#include <lights_fragment_begin>',`
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vec2 point=vMapUv*(5.7/${metresPerUnit});
      float row=clamp(round((point.x+4.-831.)/13.),0.,4.);
      vec2 trunk=vec2(831.+13.*row,588.);
      vec2 delta=point-trunk;
      float crown=1.-smoothstep(2.,3.9,length(delta+vec2(3.8,5.4)));
      vec4 treeShadow=vDirectionalShadowCoord[0];
      float swayAmount=gust(trunk+delta*.24)*crown;
      treeShadow.xy+=vec2(-.00019,.00016)*swayAmount;
    #endif
    ${T.ShaderChunk.lights_fragment_begin.replace('vDirectionalShadowCoord[ i ]','treeShadow')}
  `)
}
