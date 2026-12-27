"""Bake the east courtyard's sky visibility and diffuse first bounce in Blender.

Run with --background --factory-startup --disable-autoexec. Reads east.glb,
writes only the RG8 probe volume. Coordinates are Three.js map units.
"""
import bpy
from math import sin, cos, sqrt, pi
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

if not bpy.app.background:
    raise RuntimeError('Use a separate background process')
root = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root / 'east.glb'))
points, faces, diffuse = [], [], []
for obj in bpy.context.scene.objects:
    if obj.type != 'MESH':
        continue
    start = len(points)
    for vertex in obj.data.vertices:
        u, v, h = (obj.matrix_world @ vertex.co) / .78
        points.append((925-v, h, 558-u))
    for poly in obj.data.polygons:
        faces.append(tuple(start+i for i in poly.vertices))
        mat = obj.data.materials[poly.material_index].name
        diffuse.append(.08 if mat in ('Glass','Slate','Graphite') else .52 if mat in ('Ivory','Limestone') else .29)
# Horizontal paving catches sunlight below doors, windows and the arch.
base = len(points)
points.extend([(660,0,400),(660,0,710),(1040,0,710),(1040,0,400)])
faces.append(tuple(range(base,base+4)))
diffuse.append(.32)
tree = BVHTree.FromPolygons(points,faces)
sun = Vector((.48,.79,.67)).normalized()
samples = 44
dirs = []
for i in range(samples):
    y = (i+.5)*2/samples-1
    a = i*pi*(3-sqrt(5))
    r = sqrt(1-y*y)
    dirs.append(Vector((cos(a)*r,y,sin(a)*r)))
data = bytearray()
# X runs fastest, followed by world Z, then elevation. Dense slices at grade.
for layer in range(24):
    height = .35+.58*layer+.084*layer*layer
    for row in range(92):
        for col in range(120):
            pos = Vector((729+2*col,height,467+2*row))
            sky = bounce = 0.
            for ray in dirs:
                p, n, idx, d = tree.ray_cast(pos,ray,112.)
                if idx is None:
                    if ray.y>0:
                        sky += 1.
                    continue
                if n.dot(ray)>0:
                    n.negate()
                light = max(0.,n.dot(sun))
                if light and tree.ray_cast(p+n*.035,sun,120.)[0] is not None:
                    light = 0.
                bounce += diffuse[idx]*(.17+.83*light)/(1+.0007*d*d)
            data.extend((min(255,round(sky*510/samples)),min(255,round(bounce*1020/samples))))
    print('Probe slice',layer+1,flush=True)
out = root.parent / 'src/east/maps/daylight.bin'
out.write_bytes(data)
print(out,len(data))
