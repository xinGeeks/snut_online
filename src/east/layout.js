// Ground paint, raised kerbs and pedestrian routes share these footprints.
// Each plot gives west/east X and the two distances from the plaza axis.
export const sideHalls={
  art:{entry:841,parking:[804,812,820,828,852,860,868,876],plots:[[804,834,44.9,55.2],[848,884,44.9,54.4]]},
  zhiyuan:{entry:852,parking:[804,812,820,828,836,864,872,880],plots:[[803,833,44.9,57.8],[835,844,44.9,52.54],[860,885,44.9,52.54]]}
}
// Match the slot centres, car bodies and collision boxes to the asphalt.
export const westParking=Array.from({length:7},(_,i)=>787-i*6.9)
export function parkingPose({points,side},x){
  const i=points.findIndex(([u])=>u>=x)
  const [a,z]=points[i-1],[b,Z]=points[i]
  const slope=(Z-z)/(b-a)
  return {z:z+(x-a)*slope+side*2.55,angle:-Math.atan(slope)}
}
