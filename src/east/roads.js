import * as T from 'three'
import {mesh,paint} from '../world.js'
import {courtyardLanes,driveOffset,metresPerUnit} from '../data/spatial.js'
import {sideHalls,westParking} from './layout.js'

// Two strips in one mesh, following the same bends as the map. Keep the
// paint and repaired cracks in a single mipmapped mask, even at grazing angles.
function roadMask(){
  return paint(4096,512,c=>{
    c.fillStyle='#000';c.fillRect(0,0,4096,512)
    c.scale(4096/203,512/20)
    let seed=52
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    for(const hall of [sideHalls.art,sideHalls.zhiyuan]){
      c.save()
      c.translate(-710,0)
      c.strokeStyle='#f00'
      c.lineWidth=.105
      for(const x of westParking)c.strokeRect(x-3.45,5.86,6.9,3.35)
      for(const x of hall.parking)c.strokeRect(x-4,5.86,8,3.35)
      c.fillStyle='#ff0000'
      for(let x=742;x<892;x+=7.3)c.fillRect(x,4.1,2.97,.124)
      // Repaired asphalt, branching hairline cracks and cut seams at drains.
      c.strokeStyle='#00bf00';c.lineWidth=.052
      for(const x of [808,825.4,859.1,876.6])c.strokeRect(x-.86,9.08,1.72,.89)
      for(let i=0;i<37;i++){
        let x=730+random()*166,y=1+random()*8
        const a=random()*Math.PI*2,len=8+random()*39
        c.beginPath();c.moveTo(x,y)
        for(let j=0;j<len;j++){
          x+=Math.cos(a)*.094+(random()-.5)*.14
          y+=Math.sin(a)*.094+(random()-.5)*.14
          if(y<.08||y>9.93)break
          c.lineTo(x,y)
          if(j%12===4){
            const s=random()-.5
            c.lineTo(x+s,y+.07);c.lineTo(x+s*1.48,y+.18);c.moveTo(x,y)
          }
        }
        c.lineWidth=.018+random()*.037;c.stroke()
      }
      c.restore()
      c.translate(0,10)
    }
  })
}
export function courtyardRoads(mat){
  const xyz=[],uv=[],lane=[],indices=[]
  for(const {side,width,points} of courtyardLanes){
    const start=xyz.length/3
    for(const [x,center] of points){
      for(const t of [-width/2,width/2]){
        const z=center+t*side
        xyz.push(x,.023,z)
        uv.push(x*metresPerUnit,z*metresPerUnit)
        lane.push(t,(side<0?5:15)+t,points[0][0])
      }
    }
    for(let j=start;j<start+2*(points.length-1);j+=2){
      if(side<0)indices.push(j,j+2,j+1,j+1,j+2,j+3)
      else indices.push(j,j+1,j+2,j+1,j+3,j+2)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('lane',new T.Float32BufferAttribute(lane,3))
  g.setIndex(indices);g.computeVertexNormals()
  const mask=roadMask()
  // Blend the textured ends into the actual intersection below, including
  // shadow and lighting differences between the two ground materials.
  mat.transparent=true
  mat.onBeforeCompile=s=>{
    s.uniforms.roadMask={value:mask}
    s.vertexShader='attribute vec3 lane; varying vec3 road;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nroad=lane;')
    s.fragmentShader='uniform sampler2D roadMask; varying vec3 road;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vMapUv*(4.9/${metresPerUnit});
      vec2 marking=texture2D(roadMask,vec2((p.x-710.)/203.,1.-road.y/20.)).rg;
      vec3 fine=texture2D(map,vMapUv).rgb;
      vec3 crossed=texture2D(map,mat2(.8,.6,-.6,.8)*vMapUv*1.63).rgb;
      float stain=texture2D(map,vMapUv*.19).g;
      float grain=texture2D(map,vMapUv*3.4).r;
      float d=road.x;
      float tyre=abs(abs(d+${driveOffset}+.13*sin(p.x*.29))-1.04);
      float dirt=exp(-max(0.,4.93-abs(d))*2.25);
      float strip=smoothstep(4.31,4.36,d);
      float fade=smoothstep(road.z,road.z+7.,p.x)*(1.-smoothstep(890.,898.,p.x));
      float wear=smoothstep(.032,.136,grain+.34*fine.r);
      vec3 color=diffuseColor.rgb*mix(fine,crossed,.36);
      color*=clamp(.71+2.82*stain,.73,1.26);
      color*=1.-.22*exp(-tyre*3.4)*(.32+.68*wear);
      color=mix(color,vec3(.19,.176,.154)*(.56+3.4*crossed.r),strip*.87);
      float joint=abs(fract(p.x*.747)-.5);
      color*=1.-.43*strip*(1.-smoothstep(.001,.016+fwidth(joint),joint));
      color*=1.-.38*exp(-abs(d-4.34)*26.);
      color*=1.-.45*dirt-.64*marking.g;
      color=mix(color,vec3(.71,.672,.564),marking.r*(.25+.62*wear));
      diffuseColor.rgb=color;
      diffuseColor.a*=fade;
    `)
  }
  const asphalt=mesh(g,mat,0,0,0,false)
  asphalt.name='Courtyard lanes'
  asphalt.renderOrder=-1 // draw before contact shadows
}
