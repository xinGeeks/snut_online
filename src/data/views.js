// Data layer: camera presets and the indices other layers need.
// The east gate sits at the east end of the central axis; only its position
// is injected so this module stays free of scene or render dependencies.
export const OVERVIEW_INDEX=5
export const EAST_GATE_VIEW_INDEX=6
export const NORTH_GATE_VIEW_INDEX=10
export const BASE_QUALITY='auto'
export const QUALITY_STORAGE_KEY='campus.quality'

export function createViews(east){
  return [
    ['南门',[515,3,1324],[520,11.5,1276]],
    ['图书馆',[551,9,1263],[518,21,1169]],
    ['天汉湖',[570,15,1111],[555,9,1031]],
    ['明德楼',[517,5,1007],[518,12,912]],
    ['田径场',[411,28,732],[333,6,618]],
    ['全景',[498,695,1512],[522,0,971]],
    ['东门',[east.x+56,26.8,east.z],[east.x,23.35,east.z]],
    // The last two values are vertical FOV and minimum horizontal FOV.
    ['知行楼',[856,36.6,558],[777,14.9,558],60,60],
    ['艺术楼',[833,21.7,583],[833,8.4,501],56,64],
    ['致远楼',[841,21,561],[841,10.9,617],53,79],
    ['北门',[527.4,4.3,380],[536,4.1,413],60,92]
  ]
}
