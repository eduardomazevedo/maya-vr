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

coat=principled('Chestnut coat',(.34,.12,.052),.47,0,.045)
muzzle=principled('Muzzle shading',(.23,.075,.045),.54,0,.02)
hoofmat=principled('Deep horn hooves',(.12,.095,.075),.34)
eyemat=principled('Eyes',(.025,.018,.015),.16)
white=principled('Eye catchlights',(1,.9,.7),.12)
hornmat=principled('Pearl horn',(.92,.77,.49),.24,.25)
rainbow=[principled('Mane '+n,c,.31,.03) for n,c in [
    ('Ruby',(.65,.055,.09)),('Tangerine',(.95,.29,.06)),('Gold',(.98,.68,.08)),
    ('Leaf',(.12,.48,.22)),('Azure',(.08,.32,.76)),('Violet',(.35,.16,.68)),('Rose',(.75,.15,.48))]]
dark_hair=principled('Chestnut mane undercoat',(.12,.035,.018),.48)
for mat in [coat,muzzle]:
    bs=mat.node_tree.nodes.get('Principled BSDF')
    noise=mat.node_tree.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=145
    noise.inputs['Detail'].default_value=2
    bump=mat.node_tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.12;bump.inputs['Distance'].default_value=.018
    mat.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    mat.node_tree.links.new(bump.outputs['Normal'],bs.inputs['Normal'])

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
    upper=uv(name+' upper joint',a,(radius,radius,radius),mat,24,16)
    lower=uv(name+' lower joint',b,(radius2 or radius,radius2 or radius,radius2 or radius),mat,24,16)
    return o,upper,lower

def lock(name, points, bevel, mat, resolution=16):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=16;cu.bevel_depth=bevel;cu.bevel_resolution=4
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(points)-1)
    count=len(points)
    for i,(bp,co) in enumerate(zip(sp.bezier_points,points)):
        bp.co=co;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
        bp.radius=.18+.82*math.sin(math.pi*i/(count-1))**.65
    ob=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(ob);ob.data.materials.append(mat);return ob

def hair_ribbon(name, points, width, mat, lane=0, depth=0.0):
    """A smooth tapered sheet of hair, spread in the horse's side-view plane."""
    path=[Vector(p) for p in points]
    centers=[]
    for i in range(len(path)-1):
        p0=path[max(0,i-1)];p1=path[i];p2=path[i+1];p3=path[min(len(path)-1,i+2)]
        for step in range(12):
            t=step/12;t2=t*t;t3=t2*t
            centers.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3))
    centers.append(path[-1])
    verts=[];faces=[];count=len(centers)
    for j,c in enumerate(centers):
        tangent=(centers[min(j+1,count-1)]-centers[max(j-1,0)]).normalized()
        normal=tangent.cross(Vector((0,1,0))).normalized()
        t=j/(count-1)
        taper=.035+.965*math.sin(math.pi*t)**.7
        center=c+normal*lane+Vector((0,depth,0))
        half=width*.5*taper
        for side in (-1,1):verts.append(tuple(center+normal*half*side))
    for j in range(count-1):faces.append((j*2,j*2+1,j*2+3,j*2+2))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.materials.append(mat);mesh.update()
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
    for p in mesh.polygons:p.use_smooth=True
    solid=ob.modifiers.new('Hair thickness','SOLIDIFY');solid.thickness=.012
    bevel=ob.modifiers.new('Soft hair edges','BEVEL');bevel.width=.008;bevel.segments=3
    return ob

def horse_head_mesh():
    """A long tapered equine head built from smooth profile rings."""
    sections=[
        (-.98,2.72,.075,.13),(-.985,2.62,.13,.17),(-1.02,2.51,.17,.185),
        (-1.08,2.40,.165,.17),(-1.16,2.28,.145,.15),(-1.26,2.17,.12,.135),
        (-1.37,2.08,.095,.13),(-1.47,2.035,.075,.13),(-1.52,2.025,.045,.115)]
    verts=[];faces=[];sides=32
    for i,(x,z,rad,width) in enumerate(sections):
        prev=sections[max(0,i-1)];nxt=sections[min(len(sections)-1,i+1)]
        tangent=Vector((nxt[0]-prev[0],0,nxt[1]-prev[1])).normalized()
        normal=Vector((-tangent.z,0,tangent.x))
        for j in range(sides):
            a=2*math.pi*j/sides
            p=Vector((x,0,z))+normal*(rad*math.cos(a))+Vector((0,width*math.sin(a),0))
            verts.append(tuple(p))
    for i in range(len(sections)-1):
        for j in range(sides):
            a=i*sides+j;b=i*sides+(j+1)%sides
            faces.append((a,b,b+sides,a+sides))
    faces.append(tuple(reversed(range(sides))))
    faces.append(tuple((len(sections)-1)*sides+j for j in range(sides)))
    mesh=bpy.data.meshes.new('Equine head profile');mesh.from_pydata(verts,[],faces);mesh.materials.append(coat);mesh.update()
    obj=bpy.data.objects.new('Tapered horse head',mesh);bpy.context.collection.objects.link(obj)
    for poly in mesh.polygons:poly.use_smooth=True
    return obj

# Horse silhouette: merge the overlapping anatomical masses into one continuous skin.
skin=[]
def skin_uv(*args,**kwargs):
    o=uv(*args,**kwargs);skin.append(o);return o
skin_uv('Barrel',(.15,0,1.48),(.94,.39,.51),coat)
skin_uv('Chest',(-.48,0,1.46),(.48,.4,.56),coat)
skin_uv('Rump',(.78,0,1.53),(.48,.4,.54),coat)
neck=skin_uv('Neck',(-.72,0,1.98),(.31,.31,.72),coat);neck.rotation_euler[1]=-.42
skin_uv('Throat',(-.88,0,2.05),(.25,.27,.46),coat).rotation_euler[1]=-.32
skin.append(horse_head_mesh())
# Eyes and nostrils on both visible sides.
for s in (-1,1):
    uv('Eye socket',(-1.075,s*.172,2.49),(.065,.025,.075),muzzle,32,20)
    uv('Eye',(-1.09,s*.194,2.495),(.038,.018,.05),eyemat,32,20)
    uv('Eye shine',(-1.105,s*.211,2.513),(.012,.007,.015),white,20,12)
    uv('Nostril',(-1.49,s*.108,2.055),(.034,.019,.021),eyemat,24,16)
    ear=skin_uv('Ear',(-.91,s*.15,2.87),(.078,.065,.21),coat,32,20);ear.rotation_euler[1]=-.16
    uv('Inner ear',(-.91,s*.204,2.89),(.036,.012,.13),muzzle,24,16).rotation_euler[1]=-.16

# Four articulated-looking legs with tapered cannon bones and compact hooves.
legs=[(-.48,-.24,1.25),(-.48,.24,1.25),(.72,-.24,1.31),(.72,.24,1.31)]
for i,(x,y,z) in enumerate(legs):
    front=i<2
    shoulder=skin_uv('Leg muscle', (x,y,z-.17),(.17,.145,.34),coat);shoulder.rotation_euler[1]=-.08 if front else .08
    knee_z=.67 if front else .72
    for part in capsule('Cannon bone',(x+(.02 if front else -.03),y,z-.38),(x+(.05 if front else -.07),y,knee_z),.072,coat,.055):skin.append(part)
    for part in capsule('Fetlock',(x+(.05 if front else -.07),y,knee_z),(x+(.05 if front else -.07),y,.19),.06,coat,.05):skin.append(part)
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x+.015,y,.105))
    hoof=bpy.context.object;hoof.name='Hoof';hoof.dimensions=(.235,.205,.19);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    hoof.rotation_euler[1]=-.10
    hoof.data.materials.append(hoofmat)
    bevel=hoof.modifiers.new('Rounded hoof wall','BEVEL');bevel.width=.045;bevel.segments=4
    hoof.modifiers.new('Weighted hoof corners','WEIGHTED_NORMAL')

# Fuse the coat surfaces, then smooth the voxel boundary to remove the toy-like seams.
bpy.ops.object.select_all(action='DESELECT')
for o in skin:o.select_set(True)
bpy.context.view_layer.objects.active=skin[0];bpy.ops.object.join()
body=bpy.context.object;body.name='Continuous horse anatomy'
rem=body.modifiers.new('Blend anatomy','REMESH');rem.mode='VOXEL';rem.voxel_size=.032
bpy.context.view_layer.objects.active=body;bpy.ops.object.modifier_apply(modifier=rem.name)
sm=body.modifiers.new('Soften transitions','SMOOTH');sm.factor=1.35;sm.iterations=5
bpy.ops.object.modifier_apply(modifier=sm.name)
for p in body.data.polygons:p.use_smooth=True

# Sculptural swept horn, tapered toward its tip, with a fine spiral ridge.
base=Vector((-1.02,0,2.71));tip=Vector((-1.22,0,3.37));vec=tip-base
bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=.105,radius2=.006,depth=vec.length,location=(base+tip)/2)
horn=bpy.context.object;horn.name='Spiral unicorn horn';horn.rotation_mode='QUATERNION';horn.rotation_quaternion=vec.to_track_quat('Z','Y');horn.data.materials.append(hornmat)
for p in horn.data.polygons:p.use_smooth=True
# Spiral groove as a fine raised gold thread wrapping the horn.
axis=vec.normalized();u=axis.cross(Vector((0,1,0))).normalized();v=axis.cross(u).normalized();pts=[]
for i in range(120):
    t=i/119;angle=t*math.pi*2*5;radius=.102*(1-t)+.004
    p=base+vec*t+u*math.cos(angle)*radius+v*math.sin(angle)*radius;pts.append(tuple(p))
lock('Horn spiral',pts,.009,hornmat)

# A sculpted dark foundation gives the hair one flowing mass rather than noodle-like locks.
mane_path=[(-1.04,0,2.72),(-.88,0,2.74),(-.68,0,2.51),(-.43,0,2.22),(-.24,0,2.04)]
tail_path=[(1.08,0,1.78),(1.34,0,1.71),(1.58,0,1.45),(1.82,0,1.16),(2.02,0,1.00)]
hair_ribbon('Mane foundation',mane_path,.32,dark_hair,depth=-.39)
hair_ribbon('Tail foundation',tail_path,.25,dark_hair,depth=-.08)
hair_ribbon('Swept forelock',[(-1.2,0,2.72),(-1.02,0,2.87),(-.9,0,2.73),(-.98,0,2.55)],.25,dark_hair,depth=-.39)
for i,mat in enumerate(rainbow):
    lane=(i-3)*.043
    mane_var=[(x+.012*math.sin(i+j*1.7),y,z+.009*math.cos(i*.8+j*1.45)) for j,(x,y,z) in enumerate(mane_path)]
    forelock_path=[(-1.2,0,2.72),(-1.02,0,2.87),(-.9,0,2.73),(-.98,0,2.55)]
    fore_var=[(x+.009*math.sin(i+j*1.9),y,z+.008*math.cos(i+j*1.25)) for j,(x,y,z) in enumerate(forelock_path)]
    tail_var=[(x+.016*math.sin(i+j*1.35),y,z+.014*math.cos(i*.9+j*1.2)) for j,(x,y,z) in enumerate(tail_path)]
    hair_ribbon('Mane color lock %02d'%i,mane_var,.026,mat,lane=lane,depth=-.405)
    hair_ribbon('Forelock color lock %02d'%i,fore_var,.022,mat,lane=lane*.8,depth=-.415)
    hair_ribbon('Tail color lock %02d'%i,tail_var,.024,mat,lane=lane*.8,depth=-.105)
    # Fine flyaways lift off the broad locks and keep the silhouette hair-like.
    lock('Mane flyaway %02d'%i,[(-.95,-.34,2.66),(-.7,-.35,2.49),(-.45,-.34,2.22),(-.25,-.32,2.02)],.006,mat)
    lock('Tail flyaway %02d'%i,[(1.2,-.14,1.76),(1.48,-.18,1.54),(1.73,-.2,1.25),(2.03,-.2,.96)],.006,mat)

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
bpy.data.objects['Continuous horse anatomy'].select_set(True);bpy.context.view_layer.objects.active=bpy.data.objects['Continuous horse anatomy']
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'unicorn_blockout.blend'))
bpy.ops.render.render(write_still=True)
