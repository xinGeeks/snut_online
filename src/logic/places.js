import * as T from 'three'

// Named building volumes for pointer picking. Loose bounding volumes are
// enough here: a hover only asks which named building is in front of the
// cursor, not which individual window or roof tile is under it.
const places=[]
const hitPoint=new T.Vector3()
const size=new T.Vector3()

export function placeVolume(name,minX,minY,minZ,maxX,maxY,maxZ){
  placeBox(name,new T.Box3(new T.Vector3(minX,minY,minZ),new T.Vector3(maxX,maxY,maxZ)))
}

export function placeBox(name,box){
  if(!box.isEmpty())places.push({name,box:box.clone()})
}

export function placeObject(name,object,expand){
  object.updateWorldMatrix(true,true)
  const box=new T.Box3().setFromObject(object)
  if(expand)box.expandByObject(expand)
  placeBox(name,box)
}

export function placeAt(raycaster){
  let name='',nearest=Infinity
  const ray=raycaster.ray
  for(const place of places){
    // A loose volume can enclose the camera when standing beside a facade.
    // In that case every ray would start inside the box, so skip it instead
    // of sticking its label to the whole view.
    if(place.box.containsPoint(ray.origin))continue
    const hit=ray.intersectBox(place.box,hitPoint)
    if(!hit)continue
    hit.sub(ray.origin)
    const distance=hit.lengthSq()
    if(distance<nearest){nearest=distance;name=place.name}
  }
  return name
}
