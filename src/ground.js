import * as T from 'three'
import {paint,mesh,pi,rnd,V,spatial} from './world.js'
import {sideHalls} from './east/layout.js'
import {chartFrame,tracks,courts,swimmingPools,forecourt,ringRoads,courtyardLanes,courtyardLinks,pools,eastOrigin,decks,pavilions,pavilionSize} from './data/spatial.js'
import {worldToChart} from './logic/spatial.js'
import {surfaceRoads as routes} from './logic/roads.js'
import {curves,residenceRows,boundaryRuns,dongguan,northApproach,eastBranch,northGate} from './data/reference-layout.js'
export const lake=new T.CatmullRomCurve3([
  [391,1067],[396,1046],[411,1036],[432,1039],[449,1072],[460,1063],[462,1039],
  [486,1031],[517,1043],[548,1035],[590,1026],[620,1029],[638,1048],[633,1076],
  [613,1088],[579,1086],[546,1095],[516,1082],[481,1094],[452,1090],[420,1102],[398,1092]
].map(([x,z])=>V(x,0,z)),true).getSpacedPoints(260)
export function inLake(x,z){
  if(x<388||x>644||z<1020||z>1105)return false
  let hit=false
  for(let i=1;i<lake.length;i++){
    const a=lake[i-1],b=lake[i]
    if((a.z>z)!=(b.z>z)&&x<a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z))hit=!hit
  }
  return hit
}
export {routes}

// Courtyards on the two city ground planes share the centres of the blocks
// in architecture.js and city.js. Paint only the blocks beyond the ring road.
function cityLots(ctx,outer){
  let seed=217
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function lot(x,z,w,d){
    ctx.fillStyle=next()>.53?'#969783':'#91927f'
    ctx.fillRect(x-w/2,z-d/2,w,d)
    ctx.fillStyle=next()>.4?'#bbb4a8':'#aca9a1'
    ctx.fillRect(x-w/2+5,z-d/2+4,w-10,d-8)
    ctx.fillStyle='#78766f'
    ctx.fillRect(x-w/2+4,z-3,w-8,6)
    ctx.fillRect(x+w/2-14,z-d/2,5,d)
    for(let i=0;i<12;i++){
      const s=i<6?-1:1
      const u=x-w*.37+(i%6)*w*.135,v=z+s*(d*.5-4)
      ctx.fillStyle=next()>.53?'#727c58':'#667355'
      ctx.beginPath();ctx.arc(u,v,1.6+next()*2.5,0,2*pi);ctx.fill()
      if(next()>.32){
        ctx.fillStyle=next()>.65?'#d9d4c6':'#676a6a'
        ctx.fillRect(u-2,v-s*7,4.5,2)
      }
    }
  }
  if(outer){
    ctx.fillStyle='#828589';ctx.fillRect(-1475,-1185,4000,4000)
    for(let x=-11;x<=21;x++)for(let z=-10;z<=26;z++){
      if(Math.hypot(x*94-533,z*84-770)<1610)lot(x*94,z*84,84,74)
    }
  }
  for(let side of [-1,1])for(let i=0;i<16;i++){
    for(let j=0;j<2;j++){
      lot(side<0?28-j*106:1030+j*106,258+i*68,82,60)
      if(i<14)lot(4+i*80,side<0?158-j*91:1388+j*94,71,58)
    }
  }
}
function groundMap(ctx,w){
  ctx.scale(w/chartFrame.size,w/chartFrame.size);ctx.translate(...worldToChart(0,0))
  function rect(x,z,a,b,c){ctx.fillStyle=c;ctx.fillRect(x-a/2,z-b/2,a,b)}
  function line(c,width,...points){
    ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath()
    for(const p of points)ctx.lineTo(...p)
    ctx.stroke()
  }
  function circle(x,z,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,z,r,0,2*pi);ctx.fill()}
  rect(530,780,1300,1300,'#9eaa82')
  cityLots(ctx,false)
  for(const x of [-24,1084])rect(x,768,17,1280,'#808485')
  for(const z of [184,1355,1436,498,772,1044]){
    if(z===184||z>=1355)rect(535,z,1280,13,'#808485')
    else for(const x of [-9,1061])rect(x,z,190,13,'#808485')
  }
  rect(535,897,792,770,'#82a450')
  ctx.fillStyle='#86a659';ctx.beginPath()
  for(const p of [[130,518],[596,428],[577,318],[910,278],[928,607],[130,600]])ctx.lineTo(...p)
  ctx.fill()
  for(let i=0;i<31000;i++)circle(rnd(120,931),rnd(370,1282),rnd(.4,9),i%2?'#394b1408':'#fff2920e')
  ctx.lineJoin='round';ctx.lineCap='round'
  for(const [x,z,a,b] of [[520,1251,34,86],[520,1198,210,25],[522,1282,107,38],[520,956,65,126],[516,1104,68,28],[800,557,134,91],[640,819,110,45],[830,836,116,39],[340,984,113,45],[195,625,102,263],[873,1213,109,99],[304,1167,104,69],[824,932,88,96],[705,791,113,73],[339,1120,20,203],[370,1068,75,24]])rect(x,z,a,b,'#d9ceb7')
  for(const [x,z,r] of [[520,1207,23],[520,1027,19],[296,1177,44],[643,837,19],[716,732,13],[350,981,18],[813,1092,30],[835,838,19]]){
    circle(x,z,r,'#e4d2b8');circle(x,z,r*.8,'#bda285');circle(x,z,r*.73,'#e8d9bd');circle(x,z,r*.58,'#729344')
  }
  circle(520,1207,14,'#e3d8c2')
  for(const [x,z] of [[377,1181],[813,1092],[821,837],[704,1174]]){
    for(let a=0;a<pi;a+=pi/4)line('#d9caa6',3,[x+34*Math.cos(a),z+34*Math.sin(a)],[x-34*Math.cos(a),z-34*Math.sin(a)])
  }
  // Garden between the eastern residences and the short running track.
  for(const s of [-1,1]){
    circle(813,1092+s*40,8,'#deceb2')
    line('#deceb2',4,[813,1092+s*33],[813,1092+s*56])
    line('#deceb2',3,[813+s*27,1092],[813+s*45,1092])
  }
  for(const x of [458,583]){
    rect(x,1232,5,74,'#dbcab0')
    for(const z of [1214,1229,1244,1259])rect(x,z,76,3,'#dfcdad')
  }
  // West teaching courts, including the south exit of the Boxue court.
  rect(263,918.5,101,39,'#d9c39f')
  rect(282,919,108,9,'#eadbc1')
  rect(304,954,10,51,'#ded8c6')
  for(const z of [904,933])rect(265,z,61,6,'#839d53')
  for(const z of [909.4,927.6])rect(264,z,54,6.5,'#94918b')
  circle(299,919,8,'#b99d77')
  circle(299,919,6,'#729444')
  rect(251,1064,69,23,'#d6c4ab')
  circle(238,1064,13,'#bba690')
  circle(238,1064,11,'#e3d7c3')
  rect(245,1105,64,7,'#dcd1ba')
  rect(245,1125,64,5,'#dcd1ba')
  rect(219,1102,6,58,'#dcd1ba')
  rect(272,1102,5,53,'#dcd1ba')
  rect(208,1177,65,14,'#ded5c0')
  rect(243,1216,48,42,'#ded5c0')
  rect(275,1232,51,5,'#8c9f56')
  rect(290,1238,55,7,'#d7c6ad')
  for(const z of [923,1076]){
    rect(709,z,108,18,'#ded0b5')
    for(const x of [689,729])rect(x,z,23,6,'#7c9844')
  }
  for(const z of [966,984,1032,1118])line('#d9d3bd',5,[659,z],[775,z])
  rect(715,996,76,50,'#dbd1b9')
  rect(715,996,67,42,'#658447')
  rect(715,996,59,34,'#d9c79f')
  rect(715,996,48,25,'#90b35a')
  for(const x of [684,746])rect(x,996,4,37,'#e9dabe')
  for(const z of [996,1018])rect(709,z,109,4,'#e6d7bf')
  line('#ddd2ba',4,[724,625],[718,661],[729,736])
  rect(860,663,72,32,'#83954f')
  rect(860,663,60,21,'#99ae61')
  line('#d5c9b4',4,[822,690],[822,652],[892,652],[892,686])
  for(const z of [672,697,722]){
    line('#dfd5bf',3,[720,z],[822,z-20])
  }
  rect(848,747,142,5,'#dbc7a8')
  rect(843,742,8,35,'#decfb9')
  for(const [,z] of residenceRows){
    rect(707,z+16,11,12,'#ded2be')
    rect(707,z+12,13,3,'#c5bdaf')
  }
  rect(857,1028,16,9,'#ded2be')
  rect(843,754,13,10,'#ded2be')
  rect(866,721,7,13,'#e0d6bd')
  for(const z of [1040,1085])line('#d5d3bb',4,[214,z],[338,z])
  for(const z of [1047,1074]){
    rect(279,z,94,8,'#bdbdb1')
    for(let i=0;i<15;i++)rect(241.1+i*5.8,z,.18,6,'#f8f6e9')
  }
  for(let j=0;j<5;j++)line('#cfcab7',4,[464+j*8,611+j*45],[566+j*8,591+j*45])
  line('#ccbda0',11,...lake.map(p=>[p.x,p.z]))
  line('#93a85b',6,...lake.map(p=>[p.x,p.z]))
  ctx.fillStyle='#8caa63';ctx.beginPath()
  for(const p of [[129,245],[928,245],[928,413],[440,443],[141,490]])ctx.lineTo(...p)
  ctx.fill()
  for(const [x,z,w,d,a] of [[547,326,54,36,.23],[552,378,31,64,.215],[650,326,148,29,.202],[656,375,134,34,.18],[531,452,152,34,.052],[801,357,94,19,.183],[899,366,39,24,.166],[910,444,19,85,0]]){
    ctx.save();ctx.translate(x,z);ctx.rotate(-a)
    rect(0,0,w,d,'#cfc5af');ctx.restore()
  }
  line('#dfd6bd',5,[563,423],[565,474],[577,481])
  line('#ded3bb',4,[471,479],[471,426],[510,421])
  line('#ddcfb1',5,[596,358],[702,338],[727,346])
  line('#ddcfb1',5,[738,378],[834,357],[909,377])
  line('#d3c5a6',4,[174,454],[240,440],[311,410],[410,392],[520,379])
  line('#dfd1b8',4,[168,282],[290,300],[362,292],[476,265],[563,279])
  for(const run of boundaryRuns)line('#7f8954',2.3,...run)
  ctx.save();ctx.translate(northGate.x,northGate.z);ctx.rotate(-northGate.angle)
  rect(-8,-1,42,21,'#ded2bc')
  rect(-7,-26,6,58,'#dfd8cc')
  ctx.restore()
  rect(141,652,22,22,'#d6cebd')
  for(const [width,...points] of routes)line('#e5deca',width+6,...points)
  for(const [width,...points] of routes)line('#73797a',width,...points)
  for(const [width,...points] of [dongguan,northApproach,eastBranch]){
    line('#d9d6c7',width+.65,...points)
    line('#5e6568',width,...points)
    line('#f0e6cc',width-1.12,...points)
    line('#5e6568',width-1.56,...points)
  }
  ctx.setLineDash([3,5])
  for(const [width,...points] of routes)if(width>=11)line('#f4e7bb',.19,...points)
  ctx.setLineDash([])
  for(const road of [northApproach,eastBranch])line('#f4e7bb',.2,...road.slice(1))
  for(const [x,z,a] of [[490,327,.28],[519,347,.255],[549,292,.22]]){
    ctx.save();ctx.translate(x,z);ctx.rotate(-a)
    for(let k=-4;k<=4;k++){
      if(x===519)rect(k*.83,0,.46,3.5,'#efeade')
      else rect(0,k*1.03,3.5,.52,'#efeade')
    }
    ctx.restore()
  }
  // Bowen's south entry meets the path between the avenue trees.
  rect(532,468.7,10.4,10.7,'#c9c5bc')
  // East entrance. Two lanes flank the inscription and reach the forecourt.
  rect(...forecourt,'#d9d3c5')
  for(const {side:s,width,points,drive} of courtyardLanes){
    rect(811.3,558+s*22.35,14,22.4,'#819840')
    rect(eastOrigin.x-(pools.near+pools.far)/2,eastOrigin.z+s*(pools.outer+pools.inner)/2,
      pools.far-pools.near,pools.outer-pools.inner,'#526c64')
    rect(844,558+s*54,90,20,'#d9d3c5')
    const {plots,entry}=s<0?sideHalls.art:sideHalls.zhiyuan
    for(const [a,b,c,d] of plots)rect((a+b)/2,558+s*(c+d)/2,b-a,d-c,'#789548')
    rect(entry,558+s*47,10.6,13,'#a4a09c')
    line('#73797a',6,...drive)
    ctx.save()
    ctx.lineCap='butt'
    line('#73797a',width,...points)
    ctx.restore()
    for(let i=0;i<5;i++)rect(831+13*i,558+s*30,5,4,'#70934a')
    rect(904,558+s*8,54,15,'#c6bfb6')
  }
  // Continue the campus roads through the repaved edge of the plaza.
  for(const [width,...points] of courtyardLinks)line('#73797a',width,...points)
  rect(861,558,70,10,'#cab59e')
  rect(861,558,68,9,'#ebdfcd')
  for(const [x,z,wid,dep] of ringRoads){
    rect(x,z,wid+11,dep+11,'#c2bfaf');rect(x,z,wid,dep,'#525963')
    const v=wid<dep
    for(const n of [-.4,-.14,.14,.4]){
      if(Math.abs(n)<.2)ctx.setLineDash([5,6])
      if(v)line('#faf9eb',.24,[x+n*wid,z-dep/2],[x+n*wid,z+dep/2])
      else line('#faf9eb',.24,[x-wid/2,z+n*dep],[x+wid/2,z+n*dep])
      ctx.setLineDash([])
    }
    rect(x,z,v?1:wid,v?dep:1,'#e4b564')
  }
  for(const [x,z,wid] of [[568,1320,37],[475,1320,37]])
    for(let k=-5;k<=5;k++)rect(x+k*1.15,z,.58,wid,'#f3efe3')
  function track(x,z,r,len,angle){
    ctx.save();ctx.translate(x,z);ctx.rotate(angle)
    for(let i=0;i<10;i++){
      const b=r-i*1.35
      ctx.beginPath();ctx.roundRect(-b,-len/2-b,2*b,len+2*b,b)
      ctx.fillStyle=i===9?'#528c4e':'#b95544';ctx.fill();ctx.strokeStyle='#ffefdc';ctx.lineWidth=.09;ctx.stroke()
    }
    if(r>30){
      for(let i=-5;i<5;i++)rect(0,i*12+6,75,12,i%2?'#4f9351':'#5d9f56')
      ctx.lineWidth=.28;ctx.strokeRect(-37,-59,74,118)
      line('#fff',.26,[-37,0],[37,0])
      ctx.beginPath();ctx.arc(0,0,10,0,pi*2);ctx.stroke()
      for(const s of [-1,1]){ctx.strokeRect(-21,s*59,42,-s*18);ctx.strokeRect(-10,s*59,20,-s*6)}
    }
    ctx.restore()
  }
  for(const [x,z,r,len,angle] of tracks)track(x,z,r,len,-angle)
  for(const [x,z,a,b,count] of courts){
    ctx.save();ctx.translate(x,z);if(a<b)ctx.rotate(pi/2-.1)
    const u=Math.max(a,b)/count,v=Math.min(a,b)
    for(let j=0;j<count;j++){
      const cx=(j-(count-1)/2)*u
      rect(cx,0,u,v,'#b66253');rect(cx,0,u-2,v-3,'#45938a')
      ctx.strokeStyle='#fff';ctx.lineWidth=.2;ctx.strokeRect(cx-u/2+2,-v/2+3,u-4,v-6)
      line('#fff',.2,[cx,-v/2+3],[cx,v/2-3]);ctx.beginPath();ctx.arc(cx,0,2,0,pi*2);ctx.stroke()
      for(const s of [-1,1])ctx.strokeRect(cx+s*(u/2-2),-3,-s*5,6)
    }
    ctx.restore()
  }
  for(const [x,z,w,d] of swimmingPools){
    rect(x,z,w+5,d+7,'#e7ddd0');rect(x,z,w,d,'#47bbd7')
    for(let i=-2;i<=2;i++)rect(x+i*5,z,.35,d-8,'#297298')}
}
export function terrain(low){
  const size=low?2048:4096
  const map=paint(size,size,groundMap)
  const grit=paint(512,512,(ctx,w,h)=>{
    const data=ctx.createImageData(w,h)
    for(let i=0;i<data.data.length;i+=4){
      const v=rnd(138,244)
      data.data.set([v,v,v,255],i)
    }
    ctx.putImageData(data,0,0)
  })
  grit.colorSpace=T.NoColorSpace;grit.wrapS=grit.wrapT=T.RepeatWrapping
  const mat=new T.MeshLambertMaterial({map})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grit={value:grit}
    shader.fragmentShader='uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 p=vMapUv*${chartFrame.size.toFixed(1)};
      float light=diffuseColor.r;
      vec2 t=p*vec2(.78,1.42);
      vec2 gap=abs(fract(t-.5)-.5)/max(fwidth(t),vec2(.012));
      float line=1.-smoothstep(.0,.68,min(gap.x,gap.y));
      float tile=texture2D(grit,(floor(t)+.5)/512.).r;
      float paved=smoothstep(.34,.56,light);
      float grass=smoothstep(.055,.141,diffuseColor.g-diffuseColor.r)*smoothstep(.02,.095,diffuseColor.r-diffuseColor.b);
      diffuseColor.rgb*=1.+(tile-.74-line)*.22*paved;
      // Maintain the map-defined edges. Larger patches remain visible from
      // flight height, while fine dry blades resolve at walking distance.
      vec2 q=mat2(.86,.51,-.51,.86)*p;
      float damp=texture2D(grit,q/5300.).r;
      float tuft=texture2D(grit,q/647.).r;
      float tips=texture2D(grit,q*vec2(.037,.093)).r;
      float vigour=smoothstep(.60,.88,damp*.6+tuft*.4);
      vec3 turf=mix(vec3(.245,.289,.083),vec3(.079,.211,.049),vigour);
      float mow=sin(q.y*1.15+2.*tuft)*.028;
      turf*=.98+mow+(tuft-.75)*.51+(tips-.74)*1.15;
      diffuseColor.rgb=mix(diffuseColor.rgb,turf,.91*grass);
      diffuseColor.rgb*=texture2D(grit,vMapUv*78.).r+.20;
    `)
  }
  const {x,z,size:span}=chartFrame
  const g=mesh(new T.PlaneGeometry(span,span),mat,x+span/2,0,z+span/2,false);g.rotation.x=-pi/2
  const streets=paint(size/2,size/2,(ctx,w)=>{
    ctx.scale(w/4000,w/4000)
    ctx.translate(1475,1185)
    cityLots(ctx,true)
  })
  mesh(new T.PlaneGeometry(4000,4000),new T.MeshLambertMaterial({map:streets}),525,-2.5,815,false).rotation.x=-pi/2
  return map.image
}
export function overview(img){
  const c=document.createElement('canvas');c.width=c.height=chartFrame.size
  const ctx=c.getContext('2d')
  ctx.filter='saturate(.56) brightness(.75)';ctx.drawImage(img,0,0,c.width,c.height);ctx.filter='none'
  ctx.translate(...worldToChart(0,0))
  ctx.beginPath();for(const p of lake)ctx.lineTo(p.x,p.z)
  ctx.fillStyle='#53bdd1';ctx.fill()
  ctx.fillStyle='#d6ba8e'
  for(const [x,z,w,d] of decks)ctx.fillRect(x-w/2,z-d/2,w,d)
  for(const [x,z,s] of pavilions){
    const width=pavilionSize*s
    ctx.fillRect(x-width/2,z-width/2,width,width)
  }
  for(const points of boundaryRuns){
    ctx.beginPath()
    for(const [x,z] of points)ctx.lineTo(x,z)
    ctx.strokeStyle='#33463c';ctx.lineWidth=1.8;ctx.stroke()
  }
  ctx.lineWidth=1
  for(const {x,z,w,d,a,draw,curved} of spatial.objects){
    if(!draw||curved)continue
    ctx.save();ctx.translate(x,z);ctx.rotate(-a)
    ctx.fillStyle='#d3d3be';ctx.fillRect(-w/2,-d/2,w,d)
    ctx.strokeStyle='#434d51';ctx.strokeRect(-w/2,-d/2,w,d)
    ctx.restore()
  }
  // Draw a single outline per rotunda, not the individual collision strips.
  for(const {x,z,r,start,end} of curves){
    ctx.beginPath();ctx.moveTo(x,z);ctx.arc(x,z,r,start,end);ctx.closePath()
    ctx.fillStyle='#d3d3be';ctx.fill()
    ctx.strokeStyle='#434d51';ctx.stroke()
  }
  return c
}
