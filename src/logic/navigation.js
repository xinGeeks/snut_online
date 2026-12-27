// Logic layer: walking/flying rules and place names. These functions only
// depend on collision data handed in by the composition root, so the Three.js
// scene and DOM never leak into navigation rules.
import {EAST_GATE_VIEW_INDEX} from '../data/views.js'
import {walkBounds as BOUNDS,flightBounds as FLY_BOUNDS,walkRadius} from '../data/spatial.js'
import {inBounds,onDeck} from './spatial.js'

export function createNavigation({spatial,gateBlocked,inLake}){
  function free(x,z){
    return inBounds(x,z)&&!gateBlocked(x,z)&&(!inLake(x,z)||onDeck(x,z))&&
      !spatial.obstacleAt(x,z,walkRadius)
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
    if(eye.y<=150){
      if(x>505&&x<570&&z>392&&z<430)return '北门'
      if(x<170&&Math.abs(z-652)<24)return '西门'
      if(z<245)return '莲湖路'
      if(x<515&&Math.abs(z-(441-.23*x))<19||x>=515&&x<705&&Math.abs(z-(407-.21*x))<14)return '东关正街'
      if(x>521&&x<577&&z>304&&z<345)return '校医院'
      if(x>449&&x<611&&z>428&&z<479)return '博文楼'
      if(x>577&&x<722&&z>298&&z<348)return '励志楼'
      if(x>584&&x<722&&z>348&&z<403)return '博馨楼'
      if(x>165&&x<336&&z>862&&z<977)return '博学楼'
      if(x>165&&x<335&&z>=977&&z<1168)return '博思楼'
      if(x>165&&x<375&&z>=1168&&z<1282)return '博远楼'
      if(x>665&&x<761&&z>885&&z<1116)return '学生公寓'
      if(x>850&&x<922&&z>1035&&z<1152)return '小操场'
      if(x>147&&x<220&&z>527&&z<620)return '游泳池'
      if(x>238&&x<280&&z>555&&z<715)return '主席台'
      if(x>815&&x<919&&z>998&&z<1035)return '12号学生公寓'
      if(x>775&&x<910&&z>691&&z<792)return '学生公寓'
    }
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
  if((state.active===8||state.active===9)&&nearPreset(eye,views[state.active],.1))
    eye.x=(state.active===8?sideHalls.art:sideHalls.zhiyuan).entry
  eye.x=clamp(eye.x,BOUNDS.minX+3,BOUNDS.maxX-2)
  eye.z=clamp(eye.z,BOUNDS.minZ+2,BOUNDS.maxZ-3)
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
