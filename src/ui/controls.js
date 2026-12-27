import {NORTH_GATE_VIEW_INDEX} from '../data/views.js'
// Presentation layer adapter: keyboard, pointer, wheel and touch gestures.
// It translates raw DOM events into state changes and named commands; it never
// touches the scene graph or renders anything.
export function createControls({canvas,dialog,state,isTouch,commands}){
  const lookHint=document.querySelector('#lookHint')
  const stick=document.querySelector('.stick')
  const lift=document.querySelector('.lift')

  function reset(){
    state.keys.clear()
    state.stickX=state.stickY=0
    document.querySelector('.stick b').style.transform=''
  }

  function drag(el,move,up=()=>{}){
    let pointer=null,last
    el.onpointerdown=e=>{
      if(pointer!==null)return
      pointer=e.pointerId;last=e;el.setPointerCapture(pointer)
    }
    el.onpointermove=e=>{if(pointer===e.pointerId){move(e,e.clientX-last.clientX,e.clientY-last.clientY);last=e}}
    el.onlostpointercapture=e=>{if(pointer===e.pointerId){pointer=null;up()}}
  }

  function look(dx,dy){
    state.yaw-=dx*.004
    state.pitch=Math.min(1.53,Math.max(-1.53,state.pitch-dy*.004))
    state.dirty=true
  }
  drag(canvas,(e,dx,dy)=>{
    if(document.pointerLockElement!==canvas)look(dx,dy)
  })

  // Retain drag controls when the browser or an embedding host disallows pointer lock.
  if(canvas.requestPointerLock&&!isTouch){
    canvas.ondblclick=async()=>{
      if(document.pointerLockElement||dialog.open)return
      try{await canvas.requestPointerLock()}catch{showDragHint()}
    }
    function showDragHint(){
      lookHint.textContent='浏览器未允许锁定鼠标，请按住鼠标拖动转向'
      setTimeout(()=>{lookHint.textContent=''},3000)
    }
    document.addEventListener('pointerlockchange',()=>{
      const locked=document.pointerLockElement===canvas
      lookHint.textContent=locked?'移动鼠标转向 · Esc 释放鼠标':''
      if(!locked)reset()
      commands.onPointerLockChange()
    })
    document.addEventListener('mousemove',e=>{
      if(document.pointerLockElement===canvas&&!dialog.open)look(e.movementX,e.movementY)
    })
  }

  canvas.onwheel=e=>{
    if(!state.fly)return
    state.eye.y=Math.min(820,Math.max(2.12,state.eye.y+Math.sign(e.deltaY)*Math.max(1.8,state.eye.y*.1)))
    state.dirty=true
  }

  drag(stick,e=>{
    const r=stick.getBoundingClientRect(),x=e.clientX-r.x-45,y=e.clientY-r.y-45
    const l=Math.max(30,Math.hypot(x,y))
    state.stickX=x/l;state.stickY=-y/l
    stick.firstChild.style.transform='translate('+state.stickX*30+'px,'+(-state.stickY*30)+'px)'
  },()=>{
    state.stickX=state.stickY=0
    stick.firstChild.style.transform=''
  })

  lift.querySelectorAll('button').forEach((b,i)=>{
    const key=i?'KeyQ':'KeyE'
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);state.keys.add(key)}
    b.onlostpointercapture=()=>state.keys.delete(key)
  })

  addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||dialog.open)return
    if(e.code.startsWith('Arrow'))e.preventDefault()
    state.keys.add(e.code)
    if(e.repeat)return
    if(/^Digit[0-9]$/.test(e.code))commands.jump((+e.code.slice(-1)+9)%10)
    if(e.code==='KeyB')commands.jump(NORTH_GATE_VIEW_INDEX)
    if(e.code==='KeyN'){state.showRoads=!state.showRoads;state.dirty=true}
    if(e.code==='KeyV')commands.toggleFlight()
    if(e.code==='KeyU')commands.hideUi()
    if(e.code==='KeyH')commands.showHelp()
    if(e.code==='KeyF')commands.fullscreen()
  })
  addEventListener('keyup',e=>state.keys.delete(e.code))
  addEventListener('blur',reset)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})

  return {reset,look}
}
