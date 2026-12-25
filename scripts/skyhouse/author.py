"""Original Skyhouse set dressing. Blender 4.3, metres in Three's Y-up frame."""
from math import sin, cos, pi
from pathlib import Path
import sys
import tempfile

import bpy
from mathutils import Vector
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
room, target = sys.argv[sys.argv.index("--")+1:]
assert room in ("bedroom", "entry", "studio", "kitchen", "lounge", "bath")
work = tempfile.TemporaryDirectory()
# Two rows of four 64px swatches with padding. Bake fibre/grain relief
# and microsurface response once, instead of six live normal samplers.
v, u = np.mgrid[0:64, 0:64]
warp = np.sin(1.73*u+.27*np.sin(v)) * np.cos(2.17*v)
grain = u*1.85 + np.sin(u*.21+v*.09) + .37*np.sin(v*.28)
vein = np.exp(-abs(np.sin((u+.64*v)*.16+.4*np.sin(v*.27)))*9)
fields = {
    "plain": (.62, 0*u), "wood": (.5, .05*np.sin(grain)+.06*np.sin(grain*.45)),
    "stone": (.36, -.17*vein+.02*warp), "fabric": (.93, .08*warp+.035*np.cos(v*3)),
    "ceramic": (.22, .01*warp), "brass": (.29, .038*np.sin(v*2)), "glow": (1, 0*u)
}
pixels = np.ones((128, 256, 4), dtype=np.float32)
for i, (roughness, height) in enumerate(fields.values()):
    dy, dx = np.gradient(height)
    sheen = (1-roughness)**2 * np.exp(-((dx+.04)**2+dy**2)*90)
    x0, y0 = i%4*64, i//4*64
    pixels[y0:y0+64, x0:x0+64, :3] = (.89+height+.23*dy+.15*sheen)[..., None]
img = bpy.data.images.new(room, 256, 128, alpha=False, is_data=True)
img.pixels.foreach_set(np.minimum(pixels, 1).ravel())
img.filepath_raw = str(Path(work.name)/"weave.png")
img.file_format = 'PNG'
img.save()
mat = bpy.data.materials.new("Afterlight | " + room)
mat.use_nodes = True
nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
nodes.clear()
tex = nodes.new("ShaderNodeTexImage")
tex.image = bpy.data.images.load(img.filepath_raw)
shader = nodes.new("ShaderNodeBackground")
link(tex.outputs[0], shader.inputs[0])
link(shader.outputs[0], nodes.new("ShaderNodeOutputMaterial").inputs[0])


def finish(m):
    obj = bpy.context.object
    mesh = obj.data
    mesh.materials.append(mat)
    kind, _, pigment = m.rpartition(':')
    kind = kind or "plain"
    tint = [n/255 for n in bytes.fromhex(pigment.lstrip('#'))]
    tile = list(fields).index(kind)
    light = mesh.color_attributes.new(name="Bounce", type='BYTE_COLOR', domain='CORNER')
    uv = mesh.uv_layers.active or mesh.uv_layers.new()
    light = mesh.color_attributes["Bounce"]
    rot = obj.rotation_euler.to_matrix()
    bounds = np.array([v.co[:] for v in mesh.vertices])
    center = (bounds.min(0)+bounds.max(0))*.5
    span = np.maximum(bounds.max(0)-bounds.min(0), .001)
    coords = (bounds-center)/span
    for face in mesh.polygons:
        axis = max(range(3), key=lambda i: abs(face.normal[i]))
        for idx in face.loop_indices:
            x, y, z = coords[mesh.loops[idx].vertex_index]
            s, t = (y if axis == 0 else x), (y if axis == 2 else z)
            uv.data[idx].uv = ((tile%4+.5+.84*s)/4, (tile//4+.5+.84*t)/2)
            nx, ny, nz = rot @ mesh.corner_normals[idx].vector
            key = max(0, -.42*nx-.47*ny+.77*nz)
            rim = max(0, .8*nx+.6*nz)
            gloss = (1-fields[kind][0])**2 * (key**12+.55*rim**6)
            fill = .61+.42*key+.15*rim+.12*z
            rgb = [c*fill+gloss*.54 for c in tint]
            if kind == "glow":
                rgb = [c*1.11 for c in tint]
            light.data[idx].color_srgb = (*rgb, 1)
    return obj


def box(mat, x, y, z, w, h, d, radius=0, yaw=0, tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, y))
    obj = bpy.context.object
    obj.scale = w, d, h
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if radius:
        mod = obj.modifiers.new("Edge break", "BEVEL")
        mod.width, mod.segments, mod.harden_normals = min(radius, .49*min(w,h,d)), 2, True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.rotation_euler = tilt, 0, yaw
    return finish(mat)


def pot(mat, x, base_y, z, r, h, top=1, lean=0, sides=16):
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r, radius2=r*top, depth=h,
                                    location=(x, -z, base_y+h/2), rotation=(lean, 0, 0))
    for face in bpy.context.object.data.polygons:
        face.use_smooth = len(face.vertices) <= 4
    return finish(mat)


def oval(mat, x, y, z, w, h, d, yaw=0, tilt=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=7, radius=.5, location=(x, -z, y))
    obj = bpy.context.object
    obj.scale = w, d, h
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler = tilt, 0, yaw
    bpy.ops.object.shade_smooth()
    return finish(mat)


def surface(mat, verts, faces, smooth=True):
    mesh = bpy.data.meshes.new("Fold")
    mesh.from_pydata([(x, -z, y) for x,y,z in verts], [], faces)
    obj = bpy.data.objects.new("Fold", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    for face in mesh.polygons:
        face.use_smooth = smooth
    return finish(mat)


def rod(mat, a, b, r, sides=10):
    start, end = [Vector((x, -z, y)) for x,y,z in (a,b)]
    axis = end-start
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=r, depth=axis.length,
                                        location=(start+end)*.5, rotation=axis.to_track_quat('Z','Y').to_euler())
    return finish(mat)


source = Path(__file__).with_name(room+".py")
exec(compile(source.read_text(), str(source), "exec"), globals())
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.join()
bpy.context.object.name = "Kanda | " + room
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
Path(target).parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(export_normals=False, export_vertex_color='ACTIVE', filepath=str(Path(target).resolve()),
                          export_format='GLB', export_copyright="2026 Shycodelix and Avante contributors (MIT)")
