import * as T from 'three'

// Two stable orthographic cascades. The near map follows the current district;
// the far map is computed once for the whole campus. The second light has no
// radiance: its depth map only extends the coverage of the actual sun.
export function campusShadows(scene,sunDirection,renderer){
  const far=new T.DirectionalLight(0xffffff,0)
  far.name='Campus shadow coverage'
  far.castShadow=true
  far.target.position.set(530,0,810)
  far.position.copy(far.target.position).addScaledVector(sunDirection,1510)
  const shadow=far.shadow
  shadow.mapSize.setScalar(Math.min(3072,renderer.capabilities.maxTextureSize))
  Object.assign(shadow.camera,{near:1,far:3020,left:-1024,right:1024,top:1024,bottom:-1024})
  shadow.camera.updateProjectionMatrix()
  shadow.bias=-.00013
  shadow.normalBias=.39
  shadow.intensity=0 // The pool uses Three’s stock shadow mask, which multiplies both maps.
  shadow.autoUpdate=false
  shadow.needsUpdate=true
  scene.add(far,far.target)
  // Registration follows sun so directionalShadowMap[0] is always the near map.
  const materials=new Set()
  scene.traverse(o=>{
    const m=o.material
    if(o.receiveShadow&&(m?.isMeshLambertMaterial||m?.isMeshStandardMaterial))materials.add(m)
  })
  for(const m of materials){
    const previous=m.onBeforeCompile
    const key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-campus-shadow'
    m.onBeforeCompile=function(s,r){
      previous.call(this,s,r)
      // Some materials already expand this chunk to perturb just the tree shadows.
      s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin)
        .replace(/directLight\.color \*= .*getShadow\( directionalShadowMap\[ i \].*;/,line=>`
          #if NUM_DIR_LIGHT_SHADOWS == 2
            #if UNROLLED_LOOP_INDEX == 0
              vec2 border=abs(vDirectionalShadowCoord[0].xy-.5);
              float weight=smoothstep(.42,.49,max(border.x,border.y));
              float nearShadow=1.;
              float farShadow=1.;
              if(directLight.visible&&receiveShadow&&weight<1.){
                nearShadow=getShadow(directionalShadowMap[0],directionalLightShadow.shadowMapSize,
                  directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,
                  directionalLightShadow.shadowRadius,${line.includes('treeShadow')?'treeShadow':'vDirectionalShadowCoord[0]'});
              }
              if(directLight.visible&&receiveShadow&&weight>0.){
                DirectionalLightShadow coverage=directionalLightShadows[1];
                farShadow=getShadow(directionalShadowMap[1],coverage.shadowMapSize,
                  directionalLightShadow.shadowIntensity,coverage.shadowBias,coverage.shadowRadius,vDirectionalShadowCoord[1]);
                vec2 edge=abs(vDirectionalShadowCoord[1].xy-.5);
                farShadow=mix(farShadow,1.,smoothstep(.42,.498,max(edge.x,edge.y)));
              }
              directLight.color*=mix(nearShadow,farShadow,weight);
            #endif
          #else
            ${line}
          #endif`)
    }
  }
  renderer.shadowMap.needsUpdate=true
}
