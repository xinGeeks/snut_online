// Presentation layer: pointer hover -> ray -> building name tooltip.
// Owns only transient hover state; the canvas, camera and dialog are injected.
import * as T from 'three'
import {placeAt} from '../logic/places.js'

export function createBuildingTooltip({canvas,camera,dialog,touch}){
  const tip=document.querySelector('#buildingTip')
  const hover={x:0,y:0,inside:false,pressed:false,name:'',visible:false}
  const picker=new T.Raycaster()
  const rayNdc=new T.Vector2()

  function setTip(name,x,y){
    if(name!==hover.name){hover.name=name;tip.textContent=name}
    const on=!!name
    if(on!==hover.visible){
      hover.visible=on
      tip.classList.toggle('on',on)
      tip.setAttribute('aria-hidden',on?'false':'true')
    }
    if(!on)return
    let left=x+18,top=y+20
    if(left+tip.offsetWidth>innerWidth-8)left=x-tip.offsetWidth-14
    if(top+tip.offsetHeight>innerHeight-8)top=y-tip.offsetHeight-14
    tip.style.transform=`translate(${Math.max(8,left)}px,${Math.max(8,top)}px)`
  }

  function refresh(){
    const blocked=!hover.inside||hover.pressed||touch||!!document.pointerLockElement||dialog.open||document.body.classList.contains('hide')
    let name=''
    if(!blocked){
      const rect=canvas.getBoundingClientRect()
      rayNdc.set((hover.x-rect.left)/rect.width*2-1,1-(hover.y-rect.top)/rect.height*2)
      camera.updateMatrixWorld()
      picker.setFromCamera(rayNdc,camera)
      name=placeAt(picker)
    }
    setTip(name,hover.x,hover.y)
  }

  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return
    hover.inside=true;hover.x=e.clientX;hover.y=e.clientY
    refresh()
  })
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch')return
    hover.inside=true;hover.x=e.clientX;hover.y=e.clientY
    hover.pressed=true
    refresh()
  })
  addEventListener('pointerup',()=>{if(hover.pressed){hover.pressed=false;refresh()}})
  addEventListener('pointercancel',()=>{hover.pressed=false;refresh()})
  canvas.addEventListener('pointerleave',()=>{hover.inside=false;refresh()})
  addEventListener('blur',()=>{hover.inside=false;hover.pressed=false;refresh()})
  dialog.addEventListener('close',refresh)

  return {refresh}
}
