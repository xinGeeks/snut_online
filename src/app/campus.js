// Application layer: assembles the static campus once, then hands the runtime
// only the asynchronous readiness promise and the finished minimap chart.
import {bake} from '../world.js'
import {terrain,overview} from '../ground.js'
import {library,gate,mingde,districts} from '../architecture.js'
import {pond} from '../lakeside.js'
import {greenery,sports,streets} from '../landscape.js'
import {eastGate} from '../east-gate.js'
import {loadEast,eastDetails} from '../east/materials.js'
import {loadStreet} from '../east/street.js'

export function buildCampus(renderer,low){
  const buildingsReady=loadEast(renderer,low)
  const terrainImage=terrain(low)
  library();gate();mingde();districts();pond();sports();greenery();streets();bake()
  eastGate();bake(eastDetails)
  const eastReady=Promise.all([buildingsReady,loadStreet(eastDetails)])
  const chart=overview(terrainImage)
  return {eastReady,chart}
}
