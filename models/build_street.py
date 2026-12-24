"""Build portable GLBs from the two supplied .blend assets in a background Blender.
Run with --factory-startup --disable-autoexec --python models/build_street.py -- ASSET_DIR
Only evaluated mesh data is exported. The input blend files are never saved.
"""
import sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Matrix

OUT=Path(__file__).resolve().parent
SOURCE=Path(sys.argv[sys.argv.index('--')+1])
if not bpy.app.background:
    raise RuntimeError('Use background Blender')

def open_source(name):
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE/(name+'.blend')),load_ui=False,use_scripts=False)
    bpy.ops.object.select_all(action='DESELECT')

def material(name, rgb, rough=.54, metal=0., texture=None):
    mat=bpy.data.materials.new(name)
    if not mat.node_tree: mat.use_nodes=True
    p=mat.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1.)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if texture:
        src,size=texture
        img=bpy.data.images[src]
        img.scale(size,size)
        node=mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image=img
        mat.node_tree.links.new(node.outputs['Color'],p.inputs['Base Color'])
        if name=='Leaves':
            mat.node_tree.links.new(node.outputs['Alpha'],p.inputs['Alpha'])
    return mat

def add(name,mesh):
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    return obj

def simplify(obj,ratio):
    mod=obj.modifiers.new('Web reduction','DECIMATE')
    mod.ratio=ratio
    mod.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=mod.name)

def export(name):
    path=OUT/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,
        export_animations=False,export_cameras=False,export_lights=False,export_extras=False,
        export_image_format='AUTO',export_jpeg_quality=84)
    print('Exported',name,path.stat().st_size,'bytes')

def car():
    open_source('car')
    mats={
        'paint':material('Paint',(1.,1.,1.),.27,.39),
        'trim':material('Trim',(.017,.021,.026),.48,.18),
        'tire':material('Rubber',(.016,.016,.017),.87),
        'glass':material('Tint',(.017,.042,.069),.12,.46),
        'alloy':material('Alloy',(.37,.405,.44),.29,.76),
        'lamp':material('Headlight',(.78,.835,.86),.18,.49),
        'tail':material('Tail',(.55,.008,.012),.26,.21)}
    slots={'car_body':'paint','rearview mirror':'alloy','white_iron':'alloy',
           'ferrule_iron':'alloy','car_glass':'glass','red_taillight':'tail','wheel_rubber':'tire'}
    sources=[o for o in bpy.context.scene.objects if o.type=='MESH' and not o.hide_render]
    for o in sources:
        for mod in o.modifiers:
            if mod.type=='SUBSURF':
                mod.levels=1 if o.name.startswith(('car_body','rubber','steel','wheel')) else 2
            if mod.type in ('NODES','SOLIDIFY'):
                mod.show_viewport=False
    deps=bpy.context.evaluated_depsgraph_get()
    for o in sources:
        ev=o.evaluated_get(deps)
        m=bpy.data.meshes.new_from_object(ev)
        m.transform(Matrix.Translation((0,0,.732))@ev.matrix_world)
        while m.uv_layers: m.uv_layers.remove(m.uv_layers[0])
        for i,src in enumerate(m.materials):
            key=slots.get(src.name,'trim')
            if o.name.startswith('steel rim') and 'inner' not in o.name: key='alloy'
            if o.name.startswith('headlamps'): key='lamp'
            if o.name.startswith('taillight'): key='tail'
            m.materials[i]=mats[key]
        part=add('Web '+o.name,m)
        name=o.name.split('.')[0]
        budget={'car_body':15400,'steel rim':2100,'steel rim_inner':450,'steel rim_wrap':460,
            'rubber_wrap':740,'rubber_inner':660,'wheel_mid':260,'metal net':3500,
            'car window':780,'windshield':530,'queen':450,'rearview mirror':1100}.get(name,620)
        count=sum(len(p.vertices)-2 for p in m.polygons)
        if count>budget*1.15 and name!='car_body':simplify(part,budget/count)
    bpy.ops.object.join()
    obj=bpy.context.object
    obj.name='Coupe'
    obj.data.name='Coupe'
    obj.data.validate()
    obj.data.update()
    print('car bounds',tuple(obj.dimensions))
    export('east-car')

def read(items,prop,n=1,dtype=np.int32):
    data=np.empty(len(items)*n,dtype=dtype)
    items.foreach_get(prop,data)
    return data.reshape(-1,n) if n>1 else data

def tree():
    open_source('tree')
    src=bpy.data.objects['tree.002'].data
    xyz=read(src.vertices,'co',3,np.float32)
    vertex=read(src.loops,'vertex_index')
    uv=read(src.uv_layers.active.data,'uv',2,np.float32)
    starts=read(src.polygons,'loop_start')
    sizes=read(src.polygons,'loop_total')
    slots=read(src.polygons,'material_index')
    bark=material('Bark',(1.,1.,1.),texture=('tree_bark_39_color.jpg.001',1024))
    leaf=material('Leaves',(1.,1.,1.),texture=('1-1.png.001',256))
    # Retain the original trunk and woody boughs. Omit sub-leaf twigs.
    for slot,ratio,name in [(1,.65,'Trunk'),(0,.115,'Branches')]:
        mask=(slots==slot)&(sizes==4)
        loops=starts[mask,None]+np.arange(4)
        ids,faces=np.unique(vertex[loops],return_inverse=True)
        m=bpy.data.meshes.new(name)
        m.from_pydata(xyz[ids].tolist(),[],faces.reshape(-1,4).tolist())
        m.materials.append(bark)
        coords=uv[loops].reshape(-1,2)*[3.5,9.5]
        m.uv_layers.new().data.foreach_set('uv',coords.astype(np.float32).ravel())
        m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),dtype=bool))
        m.update()
        simplify(add(name,m),ratio)
    # Sample full UV quads instead of decimating through leaf edges. Scale the
    # retained leaves about their centres to keep the canopy's projected area.
    rng=np.random.default_rng(789)
    subset=rng.choice(starts[slots==3],20500,replace=False)
    loops=subset[:,None]+np.arange(4)
    points=xyz[vertex[loops]]
    mid=points.mean(axis=1,keepdims=True)
    points=mid+(points-mid)*3.68
    m=bpy.data.meshes.new('Crown')
    m.from_pydata(points.reshape(-1,3).tolist(),[],np.arange(points.shape[0]*4).reshape(-1,4).tolist())
    m.materials.append(leaf)
    m.uv_layers.new().data.foreach_set('uv',uv[loops].ravel())
    m.update()
    add('Crown',m)
    export('east-tree')

car()
tree()
