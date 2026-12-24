// Presentation layer: projects the visitor's remembered position to screen
// space for the overview "我" marker. Writes DOM only, reads state only.
import * as T from 'three'
import {isOverview} from '../logic/state.js'

export function createPersonPin(pin,camera){
  const point=new T.Vector3()
  function update(state){
    if(isOverview(state)){
      point.set(state.person.x,.18,state.person.z).project(camera)
      const visible=point.z>-1&&point.z<1&&Math.abs(point.x)<1.08&&Math.abs(point.y)<1.08
      pin.classList.toggle('on',visible)
      pin.setAttribute('aria-hidden',visible?'false':'true')
      if(visible)pin.style.transform=`translate(${(point.x*.5+.5)*innerWidth}px,${(-point.y*.5+.5)*innerHeight}px) translate(-50%,-100%)`
    }else{
      pin.classList.remove('on')
      pin.setAttribute('aria-hidden','true')
    }
  }
  return {update}
}
