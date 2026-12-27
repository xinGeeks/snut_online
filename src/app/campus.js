// Application layer: assembles the static campus once, then hands the runtime
// only the asynchronous readiness promise and the finished minimap chart.
import {bake,spatial} from '../world.js'
import {createRoadNetwork} from '../logic/roads.js'
import {planSidewalks} from '../logic/sidewalks.js'
import {streetSurfaces} from '../streets.js'
import {terrain,overview,lake,inLake} from '../ground.js'
import {library,gate,mingde,districts} from '../architecture.js'
import {pond} from '../lakeside.js'
import {perimeter} from '../perimeter.js'
import {plantCampus} from '../planting.js'
import {greenery,sports,streets,paving} from '../landscape.js'
import {eastGate} from '../east-gate.js'
import {loadEast,eastDetails} from '../east/materials.js'
import {loadStreet,streetModels} from '../east/street.js'

export function buildCampus(renderer,low){
  const buildingsReady=loadEast(renderer,low)
  const terrainImage=terrain(low)
  library();gate();mingde();districts();pond();sports();perimeter();greenery();streets();bake()
  eastGate();bake(eastDetails)
  const walks=planSidewalks(spatial,inLake)
  const planting=streetModels?plantCampus(terrainImage,paving,walks):null
  bake()
  const eastReady=Promise.all([buildingsReady.then(textures=>streetSurfaces(walks,textures)),loadStreet(eastDetails)])
  const chart=overview(terrainImage)
  // Build only after all synchronous collision registrations, on first use.
  let graph
  const roadNetwork=()=>(graph??=createRoadNetwork({spatial,lake,inLake}))
  return {eastReady,chart,roadNetwork,walks,planting}
}
