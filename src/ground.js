import * as T from 'three'
import {paint,mesh,pi,rnd,V,mapBlocks} from './world.js'
import {sideHalls} from './east/layout.js'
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
export const routes=[
  [14,[151,848],[647,848],[658,859],[658,1266]],
  [13,[337,848],[337,1137],[320,1155]],
  [12,[337,1012],[658,1012],[776,996],[922,996]],
  [11,[337,1127],[658,1127],[776,1127]],
  [11,[337,1217],[410,1217],[410,1127]],
  [11,[319,1200],[337,1217]], [10,[410,1197],[658,1197]],
  [10,[166,1266],[913,1266]],[10,[165,850],[165,1266]],
  [11,[775,875],[775,1266]],[10,[917,770],[917,1266]],
  [10,[658,889],[911,884]],[10,[658,1157],[914,1157]],
  [11,[658,848],[645,764],[594,482],[579,335]],
  [12,[163,789],[431,777],[656,750],[772,734],[912,721]],
  [12,[226,516],[254,786]],
  [10,[431,777],[405,524],[389,490]],
  [9,[598,759],[546,486]],
  [11,[407,579],[915,485]],
  [12,[402,501],[908,407]],
  [11,[728,735],[693,531],[661,399]],
  [10,[761,522],[744,427],[724,307]],
  [11,[648,639],[916,602]],
  [10,[583,333],[734,301],[748,379],[918,345]],
  [11,[914,338],[915,724]],
  [10,[245,675],[123,675]],
  [12,[116,418],[520,321],[585,290],[685,265]],
  [13,[559,305],[569,223]],
  [9,[520,1276],[520,1319]]
]
export const courts=[[360,810,211,36,6],[448,704,31,88,3],[432,620,30,76,2],[393,468,66,27,2]]
function groundMap(ctx,w){
  ctx.scale(w/1280,w/1280);ctx.translate(105,-133)
  function rect(x,z,a,b,c){ctx.fillStyle=c;ctx.fillRect(x-a/2,z-b/2,a,b)}
  function line(c,width,...points){
    ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath()
    for(const p of points)ctx.lineTo(...p)
    ctx.stroke()
  }
  function circle(x,z,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,z,r,0,2*pi);ctx.fill()}
  rect(530,780,1300,1300,'#9eaa82')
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
  for(const [x,z,r] of [[520,1207,23],[520,1027,19],[296,1177,44],[643,837,19],[716,732,13],[350,981,18],[834,1090,35],[835,838,19]]){
    circle(x,z,r,'#e4d2b8');circle(x,z,r*.8,'#bda285');circle(x,z,r*.73,'#e8d9bd');circle(x,z,r*.58,'#729344')
  }
  circle(520,1207,14,'#e3d8c2')
  for(const [x,z] of [[377,1181],[830,1094],[821,837],[704,1174]]){
    for(let a=0;a<pi;a+=pi/4)line('#d9caa6',3,[x+34*Math.cos(a),z+34*Math.sin(a)],[x-34*Math.cos(a),z-34*Math.sin(a)])
  }
  for(const x of [458,583]){
    rect(x,1232,5,74,'#dbcab0')
    for(const z of [1214,1229,1244,1259])rect(x,z,76,3,'#dfcdad')
  }
  for(const z of [902,947,984,1032,1075,1118])line('#d9d3bd',5,[659,z],[775,z])
  for(const z of [1040,1085])line('#d5d3bb',4,[200,z],[338,z])
  for(let j=0;j<5;j++)line('#cfcab7',4,[464+j*8,611+j*45],[566+j*8,591+j*45])
  line('#ccbda0',11,...lake.map(p=>[p.x,p.z]))
  line('#93a85b',6,...lake.map(p=>[p.x,p.z]))
  for(const [width,...points] of routes)line('#e5deca',width+6,...points)
  for(const [width,...points] of routes)line('#73797a',width,...points)
  ctx.setLineDash([3,5])
  for(const [width,...points] of routes)if(width>=11)line('#f4e7bb',.19,...points)
  ctx.setLineDash([])
  // East entrance. Two lanes flank the inscription and reach the forecourt.
  rect(855,558,154,96,'#d9d3c5')
  for(const s of [-1,1]){
    rect(811.3,558+s*22.35,14,22.4,'#819840')
    rect(792,558+s*21,16,25,'#526c64')
    rect(844,558+s*54,90,20,'#d9d3c5')
    const {plots,entry}=s<0?sideHalls.art:sideHalls.zhiyuan
    for(const [a,b,c,d] of plots)rect((a+b)/2,558+s*(c+d)/2,b-a,d-c,'#789548')
    rect(entry,558+s*47,10.6,13,'#a4a09c')
    line('#838386',10,[913,558+s*37],[890,558+s*39.4],[784,558+s*39.4],[710,558+s*46])
    for(let i=0;i<5;i++)rect(831+13*i,558+s*30,5,4,'#70934a')
    rect(904,558+s*8,54,15,'#c6bfb6')
  }
  rect(861,558,70,10,'#cab59e')
  rect(861,558,68,9,'#ebdfcd')
  for(const [x,z,wid,dep] of [[107,782,37,1125],[539,1320,1109,39],[951,780,37,1120],[533,220,890,36]]){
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
  for(const [x,z,wid] of [[568,1320,37],[475,1320,37],[521,1266,9],[517,1012,12],[515,1127,11],[340,848,14],[653,848,14]])
    for(let k=-5;k<=5;k++)rect(x+k*1.15,z,.58,wid,'#f3efe3')
  function track(x,z,r,len,angle){
    ctx.save();ctx.translate(x,z);ctx.rotate(angle)
    for(let i=0;i<10;i++){
      const b=r-i*1.35
      ctx.beginPath();ctx.roundRect(-b,-len/2-b,2*b,len+2*b,b)
      ctx.fillStyle=i===9?'#528c4e':'#b95544';ctx.fill();ctx.strokeStyle='#ffefdc';ctx.lineWidth=r<30?.22:.09;ctx.stroke()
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
  track(345,625,61,117,-.102);track(889,1092,26,54,0)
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
  for(const x of [167,199]){rect(x,574,32,85,'#e7ddd0');rect(x,574,27,78,'#47bbd7')
    for(let i=-2;i<=2;i++)rect(x+i*5,574,.35,70,'#297298')}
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
      vec2 p=vMapUv*1280.;
      float light=diffuseColor.r;
      vec2 t=p*vec2(.78,1.42);
      vec2 gap=abs(fract(t-.5)-.5)/max(fwidth(t),vec2(.012));
      float line=1.-smoothstep(.0,.68,min(gap.x,gap.y));
      float tile=texture2D(grit,(floor(t)+.5)/512.).r;
      float paved=smoothstep(.34,.56,light);
      float grass=smoothstep(.05,.19,diffuseColor.g-diffuseColor.r);
      diffuseColor.rgb*=1.+(tile-.74-line)*.22*paved;
      diffuseColor.rgb*=1.+grass*(texture2D(grit,p/390.).r-.74)*.64;
      diffuseColor.rgb*=texture2D(grit,vMapUv*78.).r+.20;
    `)
  }
  const g=mesh(new T.PlaneGeometry(1280,1280),mat,535,0,773,false);g.rotation.x=-pi/2
  mesh(new T.PlaneGeometry(4000,4000),new T.MeshLambertMaterial({color:0x929b80}),525,-2.5,815,false).rotation.x=-pi/2
  return map.image
}
export function overview(img){
  const c=document.createElement('canvas');c.width=c.height=1280
  const ctx=c.getContext('2d')
  ctx.filter='saturate(.56) brightness(.75)';ctx.drawImage(img,0,0,1280,1280);ctx.filter='none'
  ctx.translate(105,-133)
  ctx.beginPath();for(const p of lake)ctx.lineTo(p.x,p.z)
  ctx.fillStyle='#53bdd1';ctx.fill()
  for(const {x,z,w,d,a} of mapBlocks){
    ctx.save();ctx.translate(x,z);ctx.rotate(-a)
    ctx.fillStyle='#d3d3be';ctx.fillRect(-w/2,-d/2,w,d)
    ctx.strokeStyle='#434d51';ctx.strokeRect(-w/2,-d/2,w,d)
    ctx.restore()
  }
  return c
}

