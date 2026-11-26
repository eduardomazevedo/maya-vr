"""Generate a first editable unicorn blockout and render in Blender."""
import bpy
import math
from mathutils import Vector
from pathlib import Path

OUT = Path(__file__).parent
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for datablocks in (bpy.data.materials, bpy.data.curves, bpy.data.meshes, bpy.data.cameras, bpy.data.lights):
    pass

def principled(name, color, roughness=.55, metallic=0.0, subsurface=0.0):
    mat=bpy.data.materials.new(name); mat.diffuse_color=(*color,1); mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*color,1)
    bs.inputs['Roughness'].default_value=roughness
    bs.inputs['Metallic'].default_value=metallic
    bs.inputs['Subsurface Weight'].default_value=subsurface
    return mat

coat=principled('Warm ivory coat',(0.78,.66,.52),.48,0,.06)
muzzle=principled('Soft muzzle',(0.48,.31,.24),.62,0,.03)
hoofmat=principled('Deep horn hooves',(.12,.095,.075),.34)
eyemat=principled('Eyes',(.025,.018,.015),.16)
white=principled('Eye catchlights',(1,.9,.7),.12)
hornmat=principled('Pearl horn',(.92,.77,.49),.24,.25)
rainbow=[principled('Mane '+n,c,.31,.03) for n,c in [
    ('Ruby',(.65,.055,.09)),('Tangerine',(.95,.29,.06)),('Gold',(.98,.68,.08)),
    ('Leaf',(.12,.48,.22)),('Azure',(.08,.32,.76)),('Violet',(.35,.16,.68)),('Rose',(.75,.15,.48))]]

def uv(name, loc, scale, mat, seg=40, rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, location=loc)
    o=bpy.context.object; o.name=name; o.scale=scale; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    return o

def capsule(name, a, b, radius, mat, radius2=None):
    a,b=Vector(a),Vector(b); d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=radius, radius2=radius2 or radius, depth=d.length, location=(a+b)/2)
    o=bpy.context.object;o.name=name;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    uv(name+' upper joint',a,(radius,radius,radius),mat,24,16)
    uv(name+' lower joint',b,(radius2 or radius,radius2 or radius,radius2 or radius),mat,24,16)
    return o

def lock(name, points, bevel, mat, resolution=16):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=16;cu.bevel_depth=bevel;cu.bevel_resolution=4
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(points)-1)
    for bp,co in zip(sp.bezier_points,points):bp.co=co;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
    ob=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(ob);ob.data.materials.append(mat);return ob

# Horse silhouette: long barrel, deep chest and sloping shoulder.
uv('Barrel',(.15,0,1.48),(.94,.39,.51),coat)
uv('Chest',(-.48,0,1.46),(.48,.4,.56),coat)
uv('Rump',(.78,0,1.53),(.48,.4,.54),coat)
# Neck rises from shoulder; overlapping forms will be refined after silhouette review.
neck=uv('Neck',(-.72,0,1.98),(.31,.31,.72),coat);neck.rotation_euler[1]=-.42
uv('Throat',(-.88,0,2.05),(.25,.27,.46),coat).rotation_euler[1]=-.32
uv('Cheek',(-1.03,0,2.45),(.31,.28,.35),coat)
uv('Long face',(-1.23,0,2.31),(.19,.205,.39),coat).rotation_euler[1]=-.28
uv('Muzzle',(-1.39,0,2.08),(.22,.21,.17),muzzle)
# Eyes and nostrils on both visible sides.
for s in (-1,1):
    uv('Eye socket',(-1.13,s*.245,2.48),(.105,.045,.12),muzzle,32,20)
    uv('Eye',(-1.145,s*.282,2.49),(.066,.032,.078),eyemat,32,20)
    uv('Eye shine',(-1.17,s*.309,2.52),(.021,.012,.025),white,20,12)
    uv('Nostril',(-1.48,s*.16,2.13),(.045,.025,.032),eyemat,24,16)
    ear=uv('Ear',(-.91,s*.15,2.88),(.105,.09,.28),coat,32,20);ear.rotation_euler[1]=-.2
    uv('Inner ear',(-.91,s*.206,2.9),(.048,.018,.18),muzzle,24,16).rotation_euler[1]=-.2

# Four articulated-looking legs with tapered cannon bones and compact hooves.
legs=[(-.48,-.24,1.25),(-.48,.24,1.25),(.72,-.24,1.31),(.72,.24,1.31)]
for i,(x,y,z) in enumerate(legs):
    front=i<2
    shoulder=uv('Leg muscle', (x,y,z-.17),(.19,.17,.38),coat);shoulder.rotation_euler[1]=-.08 if front else .08
    knee_z=.67 if front else .72
    capsule('Cannon bone',(x+(.02 if front else -.03),y,z-.38),(x+(.05 if front else -.07),y,knee_z),.085,coat,.065)
    capsule('Fetlock',(x+(.05 if front else -.07),y,knee_z),(x+(.05 if front else -.07),y,.19),.067,coat,.055)
    hoof=uv('Hoof',(x+.05,y,.105),(.13,.115,.115),hoofmat,32,20)

# Sculptural swept horn, tapered toward its tip, with a fine spiral ridge.
base=Vector((-1.12,0,2.68));tip=Vector((-1.36,0,3.36));vec=tip-base
bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=.105,radius2=.006,depth=vec.length,location=(base+tip)/2)
horn=bpy.context.object;horn.name='Spiral unicorn horn';horn.rotation_mode='QUATERNION';horn.rotation_quaternion=vec.to_track_quat('Z','Y');horn.data.materials.append(hornmat)
for p in horn.data.polygons:p.use_smooth=True
# Spiral groove as a fine raised gold thread wrapping the horn.
axis=vec.normalized();u=axis.cross(Vector((0,1,0))).normalized();v=axis.cross(u).normalized();pts=[]
for i in range(120):
    t=i/119;angle=t*math.pi*2*5;radius=.102*(1-t)+.004
    p=base+vec*t+u*math.cos(angle)*radius+v*math.sin(angle)*radius;pts.append(tuple(p))
lock('Horn spiral',pts,.009,hornmat)

# Thick, groomed rainbow locks follow the crest and pour from the dock of the tail.
for i,mat in enumerate(rainbow):
    y=(i-3)*.055
    lock('Mane lock %02d'%i,[(-1.18,y,2.71),(-.99,y*1.4,2.85),(-.79,y*1.5,2.72),(-.58,y*1.45,2.42),(-.32,y*1.3,2.1)],.055,mat)
    lock('Forelock %02d'%i,[(-1.23,y,2.67),(-1.08,y*1.3,2.9),(-.96,y*1.5,2.78),(-1.02,y*1.2,2.56)],.045,mat)
    lock('Tail strand %02d'%i,[(1.12,y*.55,1.78),(1.36,y,1.73),(1.58,y*1.5,1.43),(1.78,y*1.9,1.18+math.sin(i)*.1),(1.96,y*2,1.0+math.sin(i*1.4)*.12)],.055,mat)

# Floor, studio light, camera and transparent-free simple backdrop.
groundmat=principled('Warm studio floor',(.16,.19,.15),.82)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.025));floor=bpy.context.object;floor.name='Ground';floor.data.materials.append(groundmat)
world=bpy.data.worlds.new('Soft studio world');bpy.context.scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs['Color'].default_value=(.20,.24,.31,1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value=.35
def area(name,loc,power,size,color):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,1.6))-o.location).to_track_quat('-Z','Y').to_euler()
area('Large warm key',(-3,-4,6),650,4.0,(1,.82,.65));area('Cool fill',(1,4,4),480,3.5,(.62,.76,1));area('Hair rim',(2,-2,3.5),550,2.5,(1,.45,.22))
bpy.ops.object.camera_add(location=(-.05,-8.6,2.75));cam=bpy.context.object;cam.name='Portrait camera';cam.rotation_euler=(Vector((0,0,1.68))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=4.35;bpy.context.scene.camera=cam
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=32
scene.render.resolution_x=1100;scene.render.resolution_y=850;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.render.image_settings.file_format='PNG';scene.render.filepath=str(OUT/'preview.png')
scene.camera.data.lens=50
# Keep model selected on open and frame the camera in the saved viewport.
bpy.ops.object.select_all(action='DESELECT')
bpy.data.objects['Barrel'].select_set(True);bpy.context.view_layer.objects.active=bpy.data.objects['Barrel']
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'unicorn_blockout.blend'))
bpy.ops.render.render(write_still=True)
