// Logic layer: walking/flying rules and place names. These functions only
// depend on collision data handed in by the composition root, so the Three.js
// scene and DOM never leak into navigation rules.
import {EAST_GATE_VIEW_INDEX} from '../data/views.js'

const BOUNDS={minX:105,maxX:976,minZ:220,maxZ:1339}
const FLY_BOUNDS={minX:65,maxX:982,minZ:180,maxZ:1540}
const WALK_CLEARANCE=.51

export function onDeck(x,z){
  return (Math.abs(x-596)<1.95&&z>=1020&&z<1050)||
    (Math.abs(x-596)<9.7&&Math.abs(z-1050)<9.7)||
    (Math.abs(z-1051)<1.55&&x>=603&&x<=621)||
    (Math.abs(x-620)<1.95&&Math.abs(z-1054)<4.8)||
    (Math.abs(x-626)<5&&Math.abs(z-1057)<5)||
    (Math.abs(z-1057)<1.55&&x>626&&x<641)
}

export function createNavigation({colliders,gateBlocked,inLake}){
  function free(x,z){
    if(x<BOUNDS.minX||x>BOUNDS.maxX||z<BOUNDS.minZ||z>BOUNDS.maxZ)return false
    if(gateBlocked(x,z))return false
    if(inLake(x,z)&&!onDeck(x,z))return false
    for(const b of colliders){
      const u=x-b.x,v=z-b.z
      if(Math.abs(u*b.cos-v*b.sin)<b.w+WALK_CLEARANCE&&Math.abs(u*b.sin+v*b.cos)<b.d+WALK_CLEARANCE)return false
    }
    return true
  }
  return {free,onDeck}
}

function clamp(v,min,max){return Math.min(max,Math.max(min,v))}

// Advance the visitor from the current input set. Returns the label to show,
// or '' when there was no input (the HUD keeps its previous name in that case).
export function movePlayer(state,dt,views,east,free){
  const key=k=>+state.keys.has(k)
  const {eye,fly,yaw}=state
  const f=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')+state.stickY
  const r=key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft')+state.stickX
  const v=fly?key('KeyE')-key('KeyQ'):0
  if(!f&&!r&&!v)return ''
  const s=dt*(fly?Math.max(17,eye.y*.67):5.9)*(key('ShiftLeft')||key('ShiftRight')?2.85:1)/Math.max(1,Math.hypot(f,r,v))
  const x=(r*Math.cos(yaw)-f*Math.sin(yaw))*s,z=(-f*Math.cos(yaw)-r*Math.sin(yaw))*s
  if(fly){
    eye.x=clamp(eye.x+x,FLY_BOUNDS.minX,FLY_BOUNDS.maxX)
    eye.z=clamp(eye.z+z,FLY_BOUNDS.minZ,FLY_BOUNDS.maxZ)
    eye.y=clamp(eye.y+v*s,2.12,820)
  }else{
    const n=Math.ceil(s/.35)
    for(let i=0;i<n;i++){
      if(free(eye.x+x/n,eye.z))eye.x+=x/n
      if(free(eye.x,eye.z+z/n))eye.z+=z/n
    }
  }
  state.dirty=true
  return zoneName(state,views,east)
}

export function zoneName(state,views,east){
  const eye=state.eye
  if(eye.y<75&&eye.x>796&&eye.x<900&&Math.abs(eye.z-east.z)>43&&Math.abs(eye.z-east.z)<78){
    return eye.z<east.z?'艺术楼':'致远楼'
  }
  if(eye.y<75&&Math.abs(eye.z-east.z)<43&&eye.x>875)return '东门'
  const preset=views[state.active][1]
  if(Math.hypot(eye.x-preset[0],eye.y-preset[1],eye.z-preset[2])>25){
    const [x,z]=[eye.x,eye.z]
    return eye.y>150?'南校区':z>1260?'南门':z>1132?(x<400?'博远楼':'图书馆'):x>664&&z>880?'学生公寓':z>1014?'天汉湖':z>852?(x<345?'博思楼':'明德楼'):x<430?'运动区':x>700&&z<624?'知行楼':z>733?'玉兰路':'教学区'
  }
  return views[state.active][0]
}

// Snap down to a walkable spot when leaving flight mode. The special cases
// descend onto the east gate axis and the two broadside hall entrances.
export function descendForWalk(state,views,sideHalls,free){
  if(!state.fly)return false
  const eye=state.eye
  if(state.active===EAST_GATE_VIEW_INDEX&&nearPreset(eye,views[state.active],.1)){
    eye.x=950
    state.pitch=.204
  }
  if(state.active>=8&&nearPreset(eye,views[state.active],.1))
    eye.x=(state.active===8?sideHalls.art:sideHalls.zhiyuan).entry
  eye.x=clamp(eye.x,108,974)
  eye.z=clamp(eye.z,222,1336)
  find:for(let i=0;i<140;i++)for(let j=0;j<=i*6;j++){
    const a=j/Math.max(1,i),x=eye.x+Math.cos(a)*i,z=eye.z+Math.sin(a)*i
    if(free(x,z)){eye.x=x;eye.z=z;break find}
  }
  eye.y=2.12
  state.pitch=clamp(state.pitch,-.1,.15)
  state.fly=false
  state.dirty=true
  return true
}

function nearPreset(eye,view,distance){
  return Math.hypot(eye.x-view[1][0],eye.y-view[1][1],eye.z-view[1][2])<distance
}
