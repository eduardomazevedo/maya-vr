"""Export the studio unicorn as a compact, self-contained browser asset.

Run: blender --background --python unicorn_studio/export_game.py
The studio scene is only read; all simplification happens in memory.
"""
from pathlib import Path
import bpy
import json

ROOT = Path(__file__).resolve().parent.parent
bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'unicorn_studio/unicorn_blockout.blend'))
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
bpy.context.preferences.filepaths.save_version = 0
body = bpy.data.objects['Continuous horse anatomy']
bpy.ops.object.select_all(action='DESELECT')
body.select_set(True)
bpy.context.view_layer.objects.active = body
# Bake coat pigment into a texture; procedural Blender nodes cannot run in glTF.
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(island_margin=.015)
bpy.ops.object.mode_set(mode='OBJECT')
image = bpy.data.images.new('Chestnut coat pigment', width=1024, height=1024)
for mat in body.data.materials:
    target = mat.node_tree.nodes.new('ShaderNodeTexImage')
    target.image = image
    mat.node_tree.nodes.active = target
scene.render.bake.use_pass_direct = False
scene.render.bake.use_pass_indirect = False
scene.render.bake.use_pass_color = True
scene.render.bake.margin = 12
bpy.ops.object.bake(type='DIFFUSE')

def pbr(name, color, roughness=.5, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = color
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metallic
    return mat

coat = pbr('Baked chestnut coat', (1,1,1,1), .51)
texture = coat.node_tree.nodes.new('ShaderNodeTexImage')
texture.image = image
coat.node_tree.links.new(texture.outputs['Color'], coat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
body.data.materials.clear()
body.data.materials.append(coat)
decimate = body.modifiers.new('Realtime body detail', 'DECIMATE')
decimate.ratio = .42
bpy.ops.object.modifier_apply(modifier=decimate.name)

models = [o for o in scene.objects if o.type in {'MESH','CURVE'} and o.name != 'Ground']
# Keep one in four groom fibers; preserve the full color range and flowing shape.
for obj in list(models):
    if ' fiber ' in obj.name and int(obj.name.rsplit(' ', 1)[1]) % 4:
        models.remove(obj)
        bpy.data.objects.remove(obj, do_unlink=True)
replacements = {}
for obj in models:
    if obj == body:
        continue
    if obj.type == 'CURVE':
        obj.data.resolution_u = 3 if 'fiber' in obj.name else 4
        for spline in obj.data.splines:
            spline.resolution_u = obj.data.resolution_u
        obj.data.bevel_resolution = 0 if 'fiber' in obj.name else 1
    else:
        simplify = obj.modifiers.new('Realtime secondary detail', 'DECIMATE')
        simplify.ratio = .3
    for slot in obj.material_slots:
        source = slot.material
        if source.name not in replacements:
            color = tuple(source.diffuse_color)
            roughness, metallic = .5, 0
            if source.name.startswith('Mane '): roughness = .4
            if 'horn' in source.name.lower(): roughness, metallic = .32, .15
            if source.name == 'Deep horn hooves': color = (.065,.045,.03,1); roughness = .48
            if source.name == 'Eyes': roughness = .15
            replacements[source.name] = pbr('Game ' + source.name, color, roughness, metallic)
        slot.material = replacements[source.name]

# Convert curves and modifiers, then merge by material: few draw calls per horse.
bpy.ops.object.select_all(action='DESELECT')
for obj in models: obj.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.convert(target='MESH')
models = list(bpy.context.selected_objects)
groups = {}
for obj in models:
    material = obj.data.materials[0].name
    groups.setdefault(material, []).append(obj)
merged = []
for name, objects in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects: obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    merged.append(obj)
bpy.ops.object.select_all(action='DESELECT')
for obj in merged: obj.select_set(True)
out = ROOT / 'public/models'
out.mkdir(exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out / 'unicorn.glb'), export_format='GLB', use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False, export_yup=True)
triangles = sum(len(p.vertices)-2 for o in merged for p in o.data.polygons)
report = {'triangles': triangles, 'meshes': len(merged), 'bytes': (out/'unicorn.glb').stat().st_size,
          'coatTexture': '1024 x 1024 baked pigment', 'source': 'unicorn_studio/unicorn_blockout.blend'}
(out/'unicorn-export.json').write_text(json.dumps(report, indent=2)+'\n')
print(report)
