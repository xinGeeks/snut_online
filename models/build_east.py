"""Run in a separate Blender background process with --factory-startup.
Coordinates are in map units. The .blend and GLB use metres, +Y points into campus.
"""
import bpy, bmesh
import math
from pathlib import Path
from mathutils import Vector
from math import cos, sin, pi

ROOT = Path(__file__).resolve().parent
M = .78
if not bpy.app.background:
    raise RuntimeError("Build from a clean background session only")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.render.engine='CYCLES'
scene.render.resolution_x,scene.render.resolution_y=1967,1188
scene.render.resolution_percentage=100
scene.render.use_persistent_data=False
scene.render.film_transparent=False
scene.render.image_settings.file_format='PNG'
scene.render.fps=30
scene.cycles.samples=16
scene.world=bpy.data.worlds.new("Overcast")
scene.world.color=(.68,.78,.95)
materials={}
def material(name,rgb,rough=.75,metal=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    c=[(a/255.)**2.2 for a in bytes.fromhex(rgb)]+[1.]
    m.diffuse_color=c
    p.inputs['Base Color'].default_value=c
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    materials[name]=m

for args in [
 ('Limestone','e9e3dc'),('Ivory','f8f5ef'),('Stone','99867c'),('Cap','cdbdb0'),
 ('DarkStone','70605b'),('Paving','cbc5be'),('Cream','ffe5ac',.42,.12),
 ('Soffit','b88e5f'),('Gold','efc47d',.35,.36),('Slate','3a5159',.6),
 ('Bronze','56403b',.55,.24),('Aluminium','b3bec2',.39,.4),
 ('Graphite','33414a',.45,.3),('Glass','394e64',.18,.31),
 ('Canopy','26323e',.38),('Red','872934',.45),('Sign','f7f3df',.62),
 ('Lettering','171a29',.32,.44),('Flashing','98918b',.41,.48),
 ('Steps','bbb1a5'),('Shadow','4b4645'),('Concrete','a1998d')]:
    material(*args)

# Group objects by architectural component. UVs are planar at metre scale.
verts=[]; faces=[]; slots=[]
def solid(points,quads,mat):
    base=len(verts)
    verts.extend(tuple(v*M for v in p) for p in points)
    for q in quads:
        faces.append([base+i for i in q]);slots.append(mat)
def cube(x,y,h,w,d,t,mat):
    p=[(x+i*w*.5,y+j*d*.5,h+k*t*.5) for k in [-1,1] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    solid(p,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)
def prism(a,b,mat):
    n=len(a)
    solid(a+b,[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],mat)
def front(profile,y,d,mat):
    prism([(x,y,z) for x,z in profile],[(x,y+d,z) for x,z in profile],mat)
def side(profile,x,w,mat):
    prism([(x,y,z) for y,z in profile],[(x+w,y,z) for y,z in profile],mat)
def roof(x,y,z,w,d,h,mat='Slate'):
    a=[(x+i*w/2,y+j*d/2,z) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    b=[(x+i*max(.1,(w-1.35*h)/2),y+j*max(.1,(d-1.6*h)/2),z+h) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    prism(a,b,mat)
    cube(x,y,z-.12,w+.18,d+.18,.25,'Bronze')
def flush(name,bevel=0):
    g=bpy.data.meshes.new(name)
    g.from_pydata(verts,[],faces); g.update()
    obj=bpy.data.objects.new(name,g)
    scene.collection.objects.link(obj)
    idx=list(dict.fromkeys(slots))
    for s in idx:g.materials.append(materials[s])
    for p,m in zip(g.polygons,slots):p.material_index=idx.index(m)
    bm=bmesh.new();bm.from_mesh(g)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(g);bm.free();g.update()
    uv=g.uv_layers.new(name='Metres')
    for p in g.polygons:
        axis=max(range(3),key=lambda i:abs(p.normal[i]))
        for i in p.loop_indices:
            x,y,z=g.vertices[g.loops[i].vertex_index].co
            uv.data[i].uv=[(y,z),(x,z),(x,y)][axis]
    if bevel:
        mod=obj.modifiers.new('Edge highlights','BEVEL')
        mod.width=bevel*M;mod.segments=2;mod.limit_method='ANGLE';mod.angle_limit=.42
        mod.harden_normals=True
    verts.clear();faces.clear();slots.clear()

# Ribbon. The outer curve is deliberately wider at the springing.
N=128
def arc(i,outer,back):
    t=i/N*2-1
    h=(16.75 if outer else 16.14)*(1-t*t)
    return ((29.5 if outer else 26.45)*t,(-3.1 if back else -4.65),h)
# Use one closed strip so the bevel follows the full intrados and extrados.
for i in range(N+1):
    for k in [0,1,3,2]:verts.append(tuple(f*M for f in arc(i,k&1,k&2)))
    if not i:continue
    for j,mat in enumerate(['Cream','Gold','Cream','Soffit']):
        k=(i-1)*4; m=(j+1)%4
        faces.append([k+j,k+m,k+m+4,k+j+4]);slots.append(mat)
faces.extend([[3,2,1,0],[4*N+j for j in range(4)]])
slots.extend(['Gold','Gold'])
flush('01 · Golden arch',.042)
# Two stone entrance lodges. Open pedestrian arcade and sweeping stone parapets.
for s in (-1,1):
    def block(u,y,h,w,d,t,m): cube(s*u,y,h,w,d,t,m)
    block(30,3,3.1,6,11,6.2,'Stone')
    block(24.3,5,2.62,5.9,7,5.24,'Stone')
    block(24.2,1.35,2.22,3.85,.32,2.02,'Graphite')
    block(24.2,1.15,2.22,3.57,.12,1.76,'Glass')
    block(24.2,1.03,2.22,.09,.12,1.82,'Aluminium')
    block(24.2,1.03,2.22,3.6,.12,.09,'Aluminium')
    block(23.5,-1.31,1.45,6.8,5.45,2.9,'Stone')
    block(23.5,-1.31,3.9,6.8,5.45,2,'Stone')
    block(23.3,-4.1,2.16,.96,.15,.73,'Graphite')
    block(13.05,1.8,2.49,.55,10,4.98,'Stone')
    block(19.92,1.9,1.22,.74,11.8,2.44,'Stone')
    # True curved opening over a 6-unit clear path
    shape=[(s*13.29,5.05),(s*20.25,5.05),(s*20.25,1.96)]
    for j in range(17):
        a=pi*.5*j/16
        shape.append((s*(16.59+3.03*cos(a)),1.96+2.27*sin(a)))
    shape.append((s*13.29,4.23))
    front(shape,-3.28,1.22,'Stone')
    front(shape,5.5,1.22,'Stone')
    block(20,1.82,5.08,14.5,10.22,.57,'Cap')
    block(19.95,1.94,5.39,14.1,9.75,.16,'DarkStone')
    for d in [-3.29,6.9]:
        block(19.97,d,5.63,14.5,.23,.76,'Stone')
        block(19.97,d,6.04,14.62,.34,.085,'Flashing')
        block(19.97,d,4.91,14.53,.35,.059,'DarkStone')
    block(12.87,1.8,5.56,.23,10.3,.73,'Cap')
    block(30,-.75,3.08,6.6,7.1,6.16,'Stone')
    for j in range(20):
        a,b=j/20,(j+1)/20
        def edge(t):return s*(20+13.2*t),-3.3-1.2*t,5.65+.26*t+2.45*t**3
        x0,y0,h0=edge(a);x1,y1,h1=edge(b)
        for y in [0,10.45]:
            def pt(x,d,h):return (x,y+d,h)
            p=[pt(x0,y0,4.9),pt(x1,y1,4.9),pt(x1,y1,h1),pt(x0,y0,h0)]
            prism(p,[(x,d+.28,h) for x,d,h in p],'Stone')
            p=[pt(x0,y0-.08,h0),pt(x1,y1-.08,h1),pt(x1,y1+.36,h1),pt(x0,y0+.36,h0)]
            prism(p,[(x,d,h+.12) for x,d,h in p],'Cap')
    block(33.08,.99,4.11,.31,10.8,8.22,'Stone')
    block(33.08,.99,8.28,.48,10.8,.15,'Cap')
    block(30.05,1.53,6.21,5.75,10.1,.16,'DarkStone')
    block(16.34,1.7,4.75,5.96,7.62,.38,'Ivory')
    # Glazed service window, deep reveals and a continuous stone sill.
    block(20.01,1.73,3.5,.5,7.5,2.19,'Shadow')
    block(19.74,1.73,3.5,.08,7.4,2.05,'Glass')
    block(19.46,1.73,2.44,.76,7.59,.12,'Cap')
    for j in range(6):block(19.63,-1.99+j*1.49,3.49,.15,.082,2.13,'Graphite')
    for h in (2.54,4.02,4.5):block(19.63,1.73,h,.15,7.53,.08,'Graphite')
    for u in (13.39,19.48):block(u,1.7,.19,.13,9.95,.32,'DarkStone')
    for u in (13.79,18.87):block(u,1.7,4.55,.05,7.54,.04,'Flashing')
    # Rainwater flashings at the ends of the curved parapets.
    for v in (-3.2,6.86):block(16.36,v,5.42,6.75,.34,.09,'Flashing')
    flush('02 · Arcade '+str(s),.038)
side([(-.88,.35),(.83,.35),(.83,3.45),(-.37,3.45)],-3.775,7.55,'Sign')
cube(0,-.16,.28,7.7,2.04,.48,'DarkStone')
cube(0,-1.32,.3,7.68,1.34,.56,'Sign')
cube(0,-1.32,.57,7.38,1.01,.075,'Shadow')
cube(0,-1.92,.603,7.69,.16,.096,'Cap')
for s in (-1,1):cube(3.76*s,-1.29,.603,.16,1.18,.096,'Cap')
flush('03 · Inscription base',.074)

# Hand-drawn contours in the coordinate system of the dusk close-up.
# Rectify perspective per glyph, then lay the strokes on the sloping stone.
def glyph(index,cx,cy,scale,*strokes):
    for layer,stroke in enumerate(strokes):
        pts=[tuple(map(float,p.split(','))) for p in stroke.split()]
        for iteration in range(2):
            pts=[(x+(u-x)*t,y+(v-y)*t) for (x,y),(u,v) in zip(pts,pts[1:]+pts[:]) for t in (.16,.84)]
        def vertex(px,py,relief):
            u=(index-2.5)*1.023+(px-cx)*scale
            h=2.055+(cy-py+.055*(px-cx))*scale
            return (u,-.88+.51*(h-.35)/3.1-relief,h)
        prism([vertex(*p,.048+layer*.0015) for p in pts],[vertex(*p,-.012) for p in pts],'Lettering')
glyph(0,227,521,.0088,
    '181,512 203,504 211,500 214,508 191,553 217,526 222,527 204,544 191,563 187,575 181,566 185,546 198,517 185,522',
    '219,506 237,503 240,461 252,466 246,502 261,497 266,505 242,511 237,532 248,525 247,513 258,521 265,537 258,541 252,531 236,538 228,556 215,568 186,569 209,565 222,554 228,535 217,528 218,515 230,524 233,513 219,516',
    '237,537 250,555 260,564 276,565 263,574 252,574 245,563')
glyph(1,346,529,.0097,
    '321,505 344,500 373,490 381,499 357,510 337,516 348,509 320,515',
    '314,554 317,544 325,551 327,563 318,561',
    '323,546 333,539 336,522 343,524 344,534 349,531 351,516 360,515 357,525 369,520 378,525 370,547 360,566 352,569 350,563 358,558 368,527 357,531 358,539 351,543 344,537 337,549 326,549',
    '335,554 348,554 352,562 341,563')
glyph(2,455,532,.0103,
    '423,519 443,506 449,509 442,518 443,536 451,534 442,547 439,566 433,571 426,565 433,560 435,546 422,546 436,539 437,520 426,522',
    '450,506 457,506 468,496 482,490 487,496 478,511 477,521 464,532 463,522 471,512 475,500 457,511 455,519 467,513 466,524 456,525 453,531 448,525',
    '458,507 466,502 465,530 461,536 465,545 474,544 472,550 465,556 466,566 477,562 483,567 478,572 461,573 456,567 462,562 459,554 455,550 459,547 456,540 461,530')
glyph(3,555,536,.0108,
    '547,515 560,515 576,511 583,517 557,546 579,541 581,552 563,554 548,562 536,560 527,552 549,550 565,520 555,522')
glyph(4,653,537,.011,
    '620,546 632,550 655,541 656,515 651,501 665,511 664,538 677,526 682,531 663,545 658,560 647,569 630,570 648,562 653,547 624,560 619,555',
    '669,555 684,561 688,570 678,572')
glyph(5,764,540,.0102,
    '734,502 752,515 756,531 749,534 745,521',
    '732,532 741,539 740,549 734,545',
    '755,508 768,503 774,489 778,492 774,508 792,507 795,514 783,532 771,535 780,525 785,513 771,514 763,522 754,526 760,518 755,516 766,513 763,510',
    '763,515 773,518 771,525 780,531 775,536 765,527 760,529 766,522',
    '734,554 750,547 776,533 790,538 784,549 766,554 779,538 753,551',
    '732,567 744,567 765,556 780,556 782,564 771,568 776,581 770,588 756,588 767,582 767,568 737,581')
flush('08 · Raised calligraphy',.0018)


# Zhixing building. Recessed ground floor, two glazed strips, stone ribs,
# projected corner towers, three rooflines and staircase to the piano nobile.
cube(0,165,24.4,71,31.8,48.8,'Ivory')
cube(0,148.82,25.48,14.4,.99,42.9,'Glass')
for s in [-1,1]:
    x=s*28.65
    cube(x,161,23.8,13.8,28,47.6,'Ivory')
    cube(x,161,45.32,14.6,29,.6,'Bronze')
    cube(x,161,46.02,15.1,29.3,.31,'Limestone')
    cube(x,161,47.85,13.95,28.2,3.46,'Ivory')
    roof(x,161,49.52,15.44,30.2,1.47)
    cube(s*21.67,148.17,23.5,.78,2.46,45.2,'Limestone')
    cube(s*7.32,148.36,24.7,.6,2.14,44.4,'Limestone')
    cube(s*14.45,148.8,45.8,14.3,1.8,.54,'Bronze')
    cube(s*14.45,148.79,47.54,14.15,1.6,2.67,'Glass')
    cube(s*14.45,147.86,47.49,14.5,.31,.13,'Aluminium')
    for j in range(6):cube(s*(8.5+j*2.46),147.9,47.52,.22,.42,2.79,'Ivory')
    cube(s*20.3,147.4,2.4,25,1,4.8,'Canopy')
    cube(s*20.3,145.1,4.91,25,6.5,.61,'Concrete')
    cube(s*20.3,141.91,5.16,25,.34,.53,'Bronze')
    for j in range(5):cube(s*(9.3+j*5.5),143.43,2.34,.68,.66,4.68,'Limestone')
    for j in range(4):
        center=s*(23.5+j*3.43)
        # Small arches in the upper gallery
        profile=[(center-.89,46.5),(center+.89,46.5)]
        for k in range(13):
            a=k*pi/12
            profile.append((center+.89*cos(a),47.75+.96*sin(a)))
        front(profile,146.82,.15,'Glass')
        cube(center,146.65,47.4,.105,.21,1.84,'Ivory')
cube(0,164,49.32,44,33.4,.68,'Bronze')
roof(0,164,49.65,44.6,34,1.13)
cube(0,162.6,50.6,15.3,31.2,2.66,'Limestone')
cube(0,146.95,50.74,15.65,.41,.49,'Ivory')
roof(0,162.6,51.97,16.55,32.72,3.05)
cube(0,162.6,55.1,12.4,28,.37,'Graphite')
cube(0,146.96,45.54,16,2.05,.51,'Limestone')
cube(0,148,47.65,13.9,.28,3.43,'Glass')
for i in range(-2,3):cube(i*3.64,147.24,47.7,.6,1.4,3.9,'Ivory')
cube(0,145.9,7.47,16.55,4.6,4.91,'Glass')
cube(0,144.48,9.97,43,7.62,.61,'Bronze')
cube(0,140.67,9.82,43.3,.32,1.15,'Red')
cube(0,140.52,10.63,43.4,.48,.22,'Limestone')
for i in range(-3,4):cube(i*2.41,143.51,7.23,.16,.18,3.85,'Aluminium')
for s in [-1,1]:
    cube(s*7.5,141.6,7.42,.8,.89,4.12,'Graphite')
flush('04 · Zhixing main building')

# Two flights with a mid-landing and a broad elevated walk between the pools.
def deck(v,depth,h):
    cube(0,v+depth/2,h/2,16.35,depth,h,'Paving')
    for s in (-1,1):
        cube(s*4.32,v+depth/2,h+.009,.55,depth,.022,'Graphite')
        cube(s*8.06,v+depth/2,h+.035,.24,depth,.08,'Stone')
for j,v in enumerate([110.5,119.1]):
    for n in range(15):
        h=(15*j+n+1)*.18
        y=v+.38*n
        cube(0,y+.19,h/2,16.35,.38,h,'Steps')
        cube(0,y+.02,h-.024,16.35,.058,.042,'Cap')
        for s in (-1,1):
            cube(s*4.32,y+.18,h+.006,.55,.407,.017,'Graphite')
            cube(s*4.32,y-.023,h-.082,.55,.03,.18,'Graphite')
    for s in (-1,1):
        side([(v,0),(v,.28+2.7*j),(v+5.7,2.98+2.7*j),(v+5.7,0)],s*8.12-.15,.3,'Stone')
deck(116.2,2.9,2.7)
deck(124.8,18.9,5.4)
# Flanking garden pools
for s in [-1,1]:
    cube(s*21.76,133,.29,25.62,16.6,.58,'DarkStone')
    for y in [124.8,141.2]:cube(s*21.76,y,.64,25.7,.43,.21,'Cap')
    for u in [9.15,34.4]:cube(s*u,133,.64,.43,16.8,.21,'Cap')
flush('05 · Terrace and stair')

# The lateral buildings use map X along the front, d measured away from the plaza.
def hall(s,x,d,h,length,depth,height,mat='Ivory'):
    cube(s*d,925-x,h,depth,length,height,mat)
def hip(s,x,d,h,length,depth,rise):
    roof(s*d,925-x,h,depth,length,rise)

# North (viewer right): School of Art, flat parapet, tapered end fin, sign
# tower, recessed glazed entry, circular studio and connecting gallery.
def art(x,d,h,length,depth,height,mat='Ivory'):
    hall(1,x,d,h,length,depth,height,mat)
art(826,68,12.42,38,18,24.84)
art(826,68,.47,38.2,18.2,.94,'Concrete')
art(826,68,24.94,38.3,18.25,.33,'Limestone')
for i in range(9):
    art(811.4+4.05*i,58.84,22.36,.32,.51,5.7,'Limestone')
art(827.6,58.83,19.6,32.9,.48,.19,'Concrete')
side([(925-812,0),(925-808,0),(925-808,27.5),(925-812,25)],56.4,2.75,'Ivory')
art(808.84,59.26,12.56,.36,3.82,25.12)
art(849.4,64.5,12,8.8,17,24)
hip(1,849.4,64.5,24.04,10.1,18.3,1.48)
art(849.4,55.91,10.7,1.12,.23,21.4,'Glass')
art(849.4,55.88,21.25,3.17,.29,2.63,'Glass')
art(849.4,55.87,19.58,2.13,.32,1.05,'Glass')
art(841,58.85,2.18,7.3,.38,4.36,'Glass')
art(841,56.84,4.75,8.35,5.12,1.06)
art(841,56.85,4.16,8.37,5.14,.14,'Graphite')
art(841,57.35,.2,8,3.7,.4,'Steps')
for i in range(3):
    art(841,54.49+i*.35,.065*(i+1),8.5,.36,.13*(i+1),'Steps')
# Round studio, open gallery on ground level and continuous upper balustrade.
def drum(x,d,r,h0,h1,mat):
    a=[(d+r*sin(i*pi/36),925-x+r*cos(i*pi/36),h0) for i in range(72)]
    prism(a,[(u,v,h1) for u,v,_ in a],mat)
drum(865,69,9.45,0,2.72,'Glass')
drum(865,69,11.15,2.72,13.86,'Ivory')
drum(865,69,11.3,13.86,14.14,'Limestone')
drum(865,69,10.8,14.14,14.22,'Concrete')
drum(865,69,4.15,14.2,14.62,'Glass')
art(862.5,77.5,9.55,19.4,6,19.1)
art(862.5,77.5,19.18,19.8,6.4,.24,'Limestone')
hip(1,870.5,77,19.31,5.9,7.4,1.25)
art(855.4,70,7.5,5.4,11,15.)
hip(1,855.4,70,15.02,6.6,12,1.14)
flush('06 · Art building')

# South (viewer left): Zhiyuan, dark pitched roofs and a high glazed stair tower.
def zy(x,d,h,length,depth,height,mat='Ivory'):
    hall(-1,x,d,h,length,depth,height,mat)
zy(835,67.5,12.65,62,15,25.3)
zy(835,67.5,.46,62.2,15.16,.92,'Concrete')
zy(835,67.5,25.35,62.6,15.8,.47,'Limestone')
hip(-1,835,67.5,25.6,63.8,16.65,2.08)
zy(852,64,15.54,10.64,14.7,31.08)
zy(852,56.52,20.35,8.5,.36,20.24,'Glass')
zy(852,56.35,25.3,8.89,.48,1.48)
zy(852,64,31.1,11.8,15.55,.48,'Limestone')
hip(-1,852,64,31.44,14.35,16.1,2.17)
zy(818.7,59.4,24,8.95,1.7,4.6)
zy(818.7,58.49,24.44,8.3,.25,2.2,'Glass')
zy(818.7,59.4,26.42,9.43,2,.32,'Limestone')
zy(821.6,59.57,8.6,35.2,1.2,.43,'Limestone')
hip(-1,821.6,59.78,8.89,35.56,2.7,.74)
# Low return with a recessed double-height portal and tall strip windows.
zy(857.5,62.85,5.76,45,17.5,11.52)
zy(857.5,62.85,11.59,45.3,17.72,.35,'Limestone')
zy(857.5,62.85,11.85,44.9,17.25,.24,'Concrete')
for edge in (54.13,71.56):zy(857.5,edge,12.09,45.11,.28,.82)
zy(852,53.96,4.08,8.72,.32,7.9,'Glass')
zy(852,52.92,6.17,6.36,2.75,1.01)
zy(852,52.73,5.64,6.38,2.4,.14,'Graphite')
zy(852,53.39,8.07,11,.98,.64,'Limestone')
for s in (-1,1):
    zy(852+s*4.98,53.27,4.06,1.06,1.74,8.12)
    zy(852+s*6.65,54.03,4.4,1.35,.27,6.81,'Concrete')
zy(852,52.4,.3,12.96,4.1,.6,'Steps')
for i in range(4):
    zy(852,48.95+i*.4,.075*(i+1),13.18,.41,.15*(i+1),'Steps')
flush('07 · Zhiyuan building')
# Browser adds instanced windows, hardware, foliage, campus signs and texture maps.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(ROOT/'east.glb'),export_format='GLB',
    export_apply=True,export_animations=False,export_cameras=False,export_lights=False)

# Orthographic ground visibility bake. Rays are cosine weighted so nearby walls
# and the low soffit remove more sky irradiance than the arch high overhead.
def bake_apron():
    from mathutils.bvhtree import BVHTree
    from array import array
    from random import Random
    points=[];polygons=[]
    for ob in scene.objects:
        if ob.name[:2] not in ('01','02','03'):continue
        start=len(points)
        points.extend(v.co.copy() for v in ob.data.vertices)
        polygons.extend([i+start for i in p.vertices] for p in ob.data.polygons)
    tree=BVHTree.FromPolygons(points,polygons)
    n=64
    rays=[]
    for phase in range(16):
        group=[]
        for k in range(n):
            r=((k+.5)/n)**.5
            a=k*2.399963+phase*.391
            group.append(Vector((r*cos(a),r*sin(a),(1-r*r)**.5)))
        rays.append(group)
    # The main architectural masses are symmetric. Store only one half.
    w,h=320,320
    rng=Random(3421)
    pixels=array('f')
    for j in range(h):
        v=-8+(j+.5)*36/h
        for i in range(w):
            origin=Vector(((i+.5)*36/w,v,.072))*M
            occlusion=0.
            for direction in rng.choice(rays):
                distance=tree.ray_cast(origin,direction,14.)[3]
                if distance is not None:occlusion+=(1.-distance/14.)**1.3
            level=1.-occlusion/n
            pixels.extend((level,level,level,1.))
    img=bpy.data.images.new('Gate sky visibility',width=w,height=h,alpha=False)
    img.colorspace_settings.name='Non-Color'
    img.pixels.foreach_set(pixels)
    img.file_format='PNG'
    img.filepath_raw=str(ROOT.parent/'src'/'east'/'maps'/'gate_ao.png')
    img.save()
    bpy.data.images.remove(img)
bake_apron()
def aim(obj,at):
    obj.rotation_euler=(Vector(at)*M-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-56*M,26.8*M))
cam=bpy.context.object
cam.data.lens=18
cam.data.clip_end=600
aim(cam,(0,90,17.8))
scene.camera=cam
bpy.ops.object.light_add(type='SUN',location=(60,-80,90))
light=bpy.context.object
light.data.energy=2.1
light.data.angle=.15
aim(light,(0,80,0))
scene.render.resolution_percentage=100
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'east.blend'),compress=True)


