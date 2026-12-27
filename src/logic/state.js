import {OVERVIEW_INDEX} from '../data/views.js'

// Session state: the one mutable description of what the visitor is doing.
// Input actions write it; navigation reads and moves it; the view layer only
// reads it to paint the HUD and camera. Three.js objects are referenced, not
// copied, so there is only one source of truth for every value.
export function createState(eye){
  return {
    eye,
    fly:true,
    showRoads:false,
    yaw:0,
    pitch:0,
    active:2,
    dirty:true,
    stickX:0,
    stickY:0,
    keys:new Set(),
    // The overview is a viewing point rather than where the visitor stands.
    // person keeps the last ground/camera position for the "我" marker.
    person:{x:eye.x,y:eye.y,z:eye.z,yaw:0}
  }
}

export const isOverview=state=>state.active===OVERVIEW_INDEX&&state.eye.y>195
