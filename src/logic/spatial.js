import {chartFrame,walkBounds,walkRadius,decks,pavilions,pavilionSize} from '../data/spatial.js'

export const worldToChart=(x,z)=>[x-chartFrame.x,z-chartFrame.z]
export const chartToWorld=(u,v)=>[u+chartFrame.x,v+chartFrame.z]
export function inBounds(x,z,b=walkBounds){
  return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ
}
export function onDeck(x,z){
  return decks.some(([cx,cz,w,d])=>Math.abs(x-cx)<=w/2-walkRadius&&Math.abs(z-cz)<=d/2-walkRadius)||
    pavilions.some(([cx,cz,s])=>Math.max(Math.abs(x-cx),Math.abs(z-cz))<=pavilionSize*s/2-walkRadius)
}

export function footprint(x,z,w,d,a=0,draw=false,name=''){
  const cos=Math.cos(a),sin=Math.sin(a)
  const dx=(Math.abs(cos)*w+Math.abs(sin)*d)/2
  const dz=(Math.abs(sin)*w+Math.abs(cos)*d)/2
  return {x,z,w,d,a,draw,name,cos,sin,minX:x-dx,maxX:x+dx,minZ:z-dz,maxZ:z+dz}
}
export function contains(b,x,z,pad=0){
  const u=x-b.x,v=z-b.z
  // Adjacent slices of one rotunda share their horizontal seam.
  const depth=Math.abs(u*b.sin+v*b.cos)
  return Math.abs(u*b.cos-v*b.sin)<b.w/2+pad&&
    (b.curved?depth<=b.d/2+pad:depth<b.d/2+pad)
}

// Clip the entire segment in local box coordinates, including narrow posts.
// Inflate both local axes, matching the pedestrian clearance rule.
export function crosses(b,x,z,X,Z,pad=0){
  const u=x-b.x,v=z-b.z,dx=X-x,dz=Z-z
  let lo=0,hi=1
  function axis(origin,delta,half,closed=false){
    if(Math.abs(delta)<1e-10)return closed?Math.abs(origin)<=half:Math.abs(origin)<half
    const a=(-half-origin)/delta,c=(half-origin)/delta
    lo=Math.max(lo,Math.min(a,c))
    hi=Math.min(hi,Math.max(a,c))
    return lo<hi
  }
  return axis(u*b.cos-v*b.sin,dx*b.cos-dz*b.sin,b.w/2+pad)&&
    axis(u*b.sin+v*b.cos,dx*b.sin+dz*b.cos,b.d/2+pad,b.curved)
}

// Only the broad phase uses axis-aligned bounds. The radar, narrow phase,
// and road queries all read the same oriented footprints.
export function createSpatialIndex(){
  const objects=[],cells=new Map(),cell=v=>Math.floor(v/32)
  function register(b){
    objects.push(b)
    for(let i=cell(b.minX);i<=cell(b.maxX);i++)for(let j=cell(b.minZ);j<=cell(b.maxZ);j++){
      const key=i+','+j
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(b)
    }
    return b
  }
  function hit(x,z,X,Z,pad){
    // The projection of a rotated local margin is at most sqrt(2)*pad.
    const r=pad*Math.SQRT2
    const right=cell(Math.max(x,X)+r),bottom=cell(Math.max(z,Z)+r)
    for(let i=cell(Math.min(x,X)-r);i<=right;i++)for(let j=cell(Math.min(z,Z)-r);j<=bottom;j++){
      const bucket=cells.get(i+','+j)
      if(!bucket)continue
      for(const b of bucket){
        if(x===X&&z===Z?contains(b,x,z,pad):crosses(b,x,z,X,Z,pad))return b
      }
    }
    return null
  }
  return {objects,register,block:(...args)=>register(footprint(...args)),
    obstacleAt:(x,z,pad=0)=>hit(x,z,x,z,pad),
    obstacleBetween:(x,z,X,Z,pad=0)=>hit(x,z,X,Z,pad)}
}
