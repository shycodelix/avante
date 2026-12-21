"""West kitchen | original Blender 4.3 asset. See docs/SKYHOUSE-KITCHEN.md."""
import sys
import tempfile
from pathlib import Path
from math import sin, cos, pi
import bpy
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
output = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
output.parent.mkdir(parents=True, exist_ok=True)
work = tempfile.TemporaryDirectory()
# One UV set, in pixels from the bottom left, with gutters between materials.
regions = {"tile": (8, 8, 1008, 224), "stone": (8, 248, 752, 208),
           "wood": (776, 248, 240, 98), "board": (776, 358, 240, 98)}
color, glow, normal, finish = [np.zeros((512, 1024, 3)) for _ in range(4)]
normal[:] = (128, 128, 255)
finish[:, :, 1] = 160


def coat(region, pigment, rough, lamp=0, relief=None, metal=0):
    x, y, w, h = regions[region]
    rect = np.s_[y-4:y+h+4, x-4:x+w+4]
    color[rect] = pigment
    glow[rect] = lamp
    finish[rect][..., 1] = rough
    finish[rect][..., 2] = metal
    if relief is not None:
        dy, dx = np.gradient(relief)
        normal[rect][..., 0] -= dx
        normal[rect][..., 1] -= dy


def grid(key):
    _, _, w, h = regions[key]
    v, u = np.mgrid[-4:h+4, -4:w+4]
    return u/w, v/h


# Kiln variation, glazed edges, recessed joints. Light falls away from the
# underside of the wall units. No live point light or shadow pass.
u, v = grid("tile")
a, b = u*36, v*4
edge = np.minimum(np.abs(a-np.round(a)), 2*np.abs(b-np.round(b)))
joint = np.clip(edge*22-.42, 0, 1)
kiln = np.sin(np.floor(a)*53+np.floor(b)*11)
ripple = np.sin(a*5+np.cos(b*9)) * np.cos(b*8+a)
pool = (0.28+0.72*v**4)*np.clip(np.minimum(u, 1-u)*10+.42, 0, 1)
shade = (.86+.1*kiln+.028*ripple)*(.68+.32*joint)*np.clip(.52+v*6, .4, 1)
coat("tile", shade[..., None]*[93, 139, 134], 167-joint*(95+kiln*16),
     (pool*shade)[..., None]*[255, 209, 137], 68*joint+7*ripple+14*np.minimum(edge*6, 1))

# Counter atlas in metres. Signed distances give a narrow contact and a
# diffuse penumbra under each footprint. Keep the front lip in shade.
u, v = grid("stone")
z, x = 3.25-u*2.9, -7.81-v*.96
ao = np.clip(1.07-.6*v**6, .25, 1)
for cx, cz, w, d in [(-8.12, 1.67, .31, .49), (-8.2, .76, .54, .61),
                     (-8.12, 2.66, .63, .82), (-8.52, 1.27, .14, .14),
                     (-8.51, 1.91, .086, .086), (-8.55, 2.09, .089, .089),
                     (-8.41, 1.55, .15, .17), (-8.55, .76, .06, .06)]:
    dist = np.hypot(np.maximum(abs(x-cx)-w/2, 0), np.maximum(abs(z-cz)-d/2, 0))
    ao *= 1-.36*np.exp(-dist*62)-.26*np.exp(-dist*15)
vein = np.sin(13*u+6*v+.45*np.sin(24*u+14*v)+.08*np.sin(v*55))
stone = ao*(.94-.14*np.exp(-abs(vein)*16)+.025*vein)
coat("stone", stone[..., None]*[213, 198, 178], 131+vein*10,
     (ao*np.clip(1-3*(v-.52)**2, 0, 1))[..., None]*[145, 110, 73])
u, v = grid("wood")
grain = 120*u+2*np.sin(3*v+9*u)+1.4*np.sin(22*u+3*v)
wood = .80+.04*np.cos(grain)+.055*np.sin(grain*2.3)+.03*np.sin(grain*4)
coat("wood", wood[..., None]*[175, 105, 59], 152+12*np.cos(grain))
# A separate UV island for the board keeps small contact shadows local.
x, z = -7.965-.31*v, 1.915-.49*u
fruit = np.exp(-((x+8.20)**2+(z-1.586)**2)/.0017)
slice_edge = np.hypot(x+8.155, z-1.736)-.041
blade = np.hypot(x+8.037, np.maximum(abs(z-1.67)-.13, 0))
contact = 1.14-.68*fruit-.5*np.exp(-np.maximum(slice_edge, 0)*80)-.48*np.exp(-blade*50)
coat("board", (wood*contact)[..., None]*[204, 134, 82], 166)
for i, (name, rgb, rough, metallic) in enumerate([
    ("ivory", "ede1c3", 76, 0), ("ink", "162c31", 95, 0), ("oil", "404621", 56, 0),
    ("sesame", "682e17", 85, 0), ("brass", "d89e58", 88, 180), ("steel", "a8b4af", 77, 169),
    ("honey", "d89146", 138, 0), ("yuzu", "ffa511", 136, 0), ("leaf", "55813d", 151, 0),
    ("pith", "fff4ad", 127, 0), ("juice", "ffcc47", 67, 0), ("rust", "a13421", 140, 0),
    ("edge", "5a3522", 140, 0), ("sage", "306660", 106, 0), ("cream", "cfb084", 166, 0)
]):
    regions[name] = (8+64*i, 472, 48, 32)
    coat(name, list(bytes.fromhex(rgb)), rough, metal=metallic)

mat = bpy.data.materials.new("Arita | glaze, walnut and honed stone")
mat.use_nodes = True
mat.use_backface_culling = True
nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
# Evaluate fixed strip highlights from the tangent normal and roughness
# fields offline. Keep source maps next to the GLB on request. Only a
# single lit colour texture and per-corner shading travel to the browser.
def write_map(name, array, path):
    img = bpy.data.images.new(name, 1024, 512, alpha=False, is_data=True)
    rgba = np.ones((512, 1024, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(np.rint(array), 0, 255)/255
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = str(path)
    img.file_format = 'PNG'
    img.save()


if "--maps" in sys.argv:
    write_map("relief", normal, output.with_suffix(".normal.png"))
    write_map("finish", finish, output.with_suffix(".finish.png"))
nx, ny = (normal[..., 0]-128)/127, (normal[..., 1]-128)/127
roughness = finish[..., 1]/255
highlight = (1-roughness)**2 * np.exp(-((ny-.19)**2+nx**2)*30)
lit = color*(1+.38*ny[..., None]) + highlight[..., None]*[71, 59, 45]
lit = np.hypot(lit, glow*[.95, .87, .78])
path = Path(work.name)/"porcelain.png"
write_map("porcelain", lit, path)
nodes.clear()
tex = nodes.new("ShaderNodeTexImage")
tex.image = bpy.data.images.load(str(path))
unlit = nodes.new("ShaderNodeBackground")
link(tex.outputs[0], unlit.inputs[0])
link(unlit.outputs[0], nodes.new("ShaderNodeOutputMaterial").inputs[0])

# Authored in room metres (x, height, z). Blender Z-up, glTF Y-up.
def part(surface, x, y, z, w, h, d, radius=0, lean=0):
    obj = bpy.context.object
    obj.location = x, -z, y
    obj.dimensions = w, d, h
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if radius:
        mod = obj.modifiers.new("Edge break", "BEVEL")
        mod.width, mod.segments, mod.harden_normals = radius, 2, True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.rotation_euler.x = lean
    mesh = obj.data
    mesh.materials.append(mat)
    uv = mesh.uv_layers.active or mesh.uv_layers.new()
    left, lower, width, height = regions[surface]
    for face in mesh.polygons:
        for idx in face.loop_indices:
            vx, vy, vz = mesh.vertices[mesh.loops[idx].vertex_index].co
            s, t = .5+vy/d, .5+vz/h
            if surface == "stone" or (surface == "board" and abs(face.normal.z) > .7):
                t = .5-vx/w
            if surface in ("wood", "tile", "stone", "board"):
                if surface == "wood" and abs(face.normal.y) > .7:
                    s = .5+vx/w
            else:
                s, t = .5+vx/w, .5+vz/h
            uv.data[idx].uv = ((left+s*width)/1024, (lower+t*height)/512)


def box(*args):
    bpy.ops.mesh.primitive_cube_add()
    part(*args)


def pot(m, x, base, z, r, h, top=1, lean=0, sides=16):
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=1, radius2=top)
    part(m, x, base+h/2, z, 2*r, h, 2*r, 0, lean)
    for face in bpy.context.object.data.polygons:
        face.use_smooth = len(face.vertices) == 4


def oval(*args):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8)
    part(*args)
    bpy.ops.object.shade_smooth()


box("tile", -8.71, 1.308, 1.8, .048, .696, 2.90, .004)
box("stone", -8.29, .958, 1.8, .96, .012, 2.90, .005)
box("brass", -8.68, .973, 1.80, .014, .018, 2.89, .003)
for z in [.36, 3.24]:
    box("wood", -8.69, 1.305, z, .099, .70, .024, .004)
for z in [.72, 1.44, 2.16, 2.88]:
    box("wood", -8.153, 1.91, z, .014, .488, .697, .005)
for start, end in [(.36, 1.23), (2.13, 3.24)]:
    for i in range(2):
        z = start+(i+.5)*(end-start)/2
        box("wood", -7.847, .483, z, .03, .82, (end-start)/2-.009, .006)
        box("brass", -7.825, .835, z, .014, .017, .162, .004)

# Oil cruets with paper seals, utensil jar and spoon rests.
for x, z, m, h in [(-8.51, 1.91, "oil", .22), (-8.55, 2.09, "sesame", .155)]:
    pot(m, x, .964, z, .043, h)
    pot(m, x, .964+h, z, .043, .032, .38)
    pot(m, x, .996+h, z, .016, .048)
    pot("brass", x, 1.044+h, z, .018, .027)
    pot("ivory", x, .997, z, .045, .089)
    box("rust", x+.046, 1.04, z, .002, .054, .015)
pot("ivory", -8.52, .964, 1.27, .067, .176)
pot("sage", -8.52, 1.104, 1.27, .068, .018)
pot("ink", -8.52, 1.14, 1.27, .061, .001)
for i, a in enumerate([-.36, .02, .41]):
    x = -8.55+i*.03
    pot("honey", x, 1.074, 1.27, .009, .26, 1, a, 9)
    z = 1.27+.151*sin(a)
    if i == 2:
        box("ink", x, 1.35, z, .018, .102, .062, .008, a)
    else:
        oval("honey", x, 1.35, z, .032, .095, .058, 0, a)
        oval("edge", x+.012, 1.355, z, .011, .067, .043, 0, a)

# Folded cotton and end-grain board. Citrus cut and a paring knife.
for i in range(3):
    box("ivory", -8.41, .971+i*.014, 1.55+.006*i, .15, .014, .17, .006)
for z in (1.60, 1.613):
    box("rust", -8.41, 1.006, z, .145, .002, .006)
box("board", -8.12, .982, 1.67, .31, .036, .49, .013)
for z in (1.452, 1.888):
    box("edge", -8.12, 1.0, z, .27, .001, .004)
oval("yuzu", -8.20, 1.045, 1.586, .097, .091, .101)
oval("leaf", -8.203, 1.089, 1.62, .038, .011, .078, 0, -.22)
pot("yuzu", -8.155, 1, 1.736, .044, .029)
pot("pith", -8.155, 1.029, 1.736, .042, .002)
pot("juice", -8.155, 1.031, 1.736, .036, .001)
for i in range(4):
    box("pith", -8.155, 1.032, 1.736, .002, .001, .074)
    bpy.context.object.rotation_euler.z = i*pi/4
box("ink", -8.034, 1.01, 1.776, .026, .02, .124, .007)
box("steel", -8.039, 1.006, 1.64, .032, .005, .152, .002)
for z in (1.74, 1.81):
    pot("brass", -8.034, 1.02, z, .003, .001, sides=8)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.join()
obj = bpy.context.object
obj.name = "Kanda | west prep run"
bpy.context.scene.cursor.location = (0, 0, 0)
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
# Leave the texture at native resolution. Bake the fixed key and bounce
# into vertex colour, retaining the curved silhouettes of the tools.
mesh = obj.data
light = mesh.color_attributes.new(name="Bounce", type='BYTE_COLOR', domain='CORNER')
for idx, corner in enumerate(mesh.corner_normals):
    x, y, z = corner.vector
    fill = .36+.64*max(0, x*.58-y*.34+z*.75)
    light.data[idx].color = (fill, fill*.96, fill*.91, 1)
bpy.ops.export_scene.gltf(export_normals=False, export_vertex_color='ACTIVE', filepath=str(output), export_format='GLB', export_image_format='AUTO',
                          export_copyright="2026 Shycodelix and Avante contributors (MIT)")
