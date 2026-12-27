// X increases to the right of the plan, Z down the page. All extents are
// full world units, angles are Three.js rotations about +Y in radians.
export const chartFrame={x:-105,z:133,size:1280}
export const walkBounds={minX:105,maxX:976,minZ:220,maxZ:1339}
export const flightBounds={minX:65,maxX:982,minZ:180,maxZ:1540}
export const metresPerUnit=.78
export const eastOrigin={x:925,z:558}
export const walkRadius=.51

// [centre X, centre Z, width, depth]. Also used for the four arterial axes.
export const ringRoads=[[107,782,37,1125],[539,1320,1109,39],[951,780,37,1120],[533,220,890,36]]
// The forecourt repaves the old map roads. Car tyre marks are offset
// toward the plaza so the outer half of each strip remains for parking.
export const forecourt=[855,558,154,96]
export const driveOffset=2.31
// The west junctions meet the road behind Zhixing. Keep clear of both
// projecting corners before tapering towards the pool-side kerbs.
export const courtyardLanes=[-1,1].map(side=>{
  const points=[[side<0?733:737,43.5],[779,41.4],[795,39.4],[898,39.4]]
    .map(([x,d])=>[x,eastOrigin.z+side*d])
  const drive=points.map(([x,z])=>[x,z-side*driveOffset])
  return {side,width:10,points,drive}
})
export const courtyardLinks=courtyardLanes.map(({side,drive})=>
  [6,drive.at(-1),[898,side<0?499:606]])
export const pools={near:124.8,far:141.2,inner:9.15,outer:34.4,inset:.18}
export const eastBuildings=[
  // Name, centre, width, depth, proxy height, optional shape
  ['知行楼',760,558,32,71,49],
  ['艺术楼',826,490,38,18,25],['艺术楼',849.4,493.5,8.8,17,29],
  ['艺术楼',862.5,480.5,19.4,6,12],['艺术楼',855.4,488,5.4,11,12],
  ['艺术楼',865,489,22,22,15,'rotunda'],
  ['致远楼',835,625.5,62,15,27],['致远楼',857.5,620.85,45,17.5,12.5],
  ['致远楼',852,621,9,13,33.6]
]
export const decks=[[596,1036,5,25],[611,1051,19,4],[620,1054,5,11],[632,1057,17,4]]
export const pavilions=[[596,1050,1],[626,1057,.53]]
export const pavilionSize=21

// [x,z,radius,straight length,rotation], [x,z,w,d,count], [x,z,w,d]
export const tracks=[[345,625,61,117,.102],[889,1092,26,54,0]]
export const courts=[[360,810,211,36,6],[448,704,31,88,3],[440,620,30,76,2],[393,468,66,27,2]]
export const swimmingPools=[[167,574,27,78],[199,574,27,78]]
