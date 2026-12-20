"""Turn a Mixamo auto-rigged outlaw FBX into the game GLB: game bone names (Meshy spine names kept so the game code
still finds Spine02/Spine01/Spine/neck), the original GLB's material and textures back on, finger bones kept.
args: -- <rigged fbx> <original glb> <out glb>"""
import bpy, sys
a = sys.argv[sys.argv.index("--") + 1:]
FBX, ORIG, OUT = a
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
# original material first
bpy.ops.import_scene.gltf(filepath=ORIG)
old = [o for o in sc.objects if o.type == "MESH" and not o.name.startswith("Icosphere")][0]
mats = [m for m in old.data.materials]
for o in list(sc.objects): bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.import_scene.fbx(filepath=FBX, automatic_bone_orientation=False, ignore_leaf_bones=True)
arm = next(o for o in sc.objects if o.type == "ARMATURE")
body = next(o for o in sc.objects if o.type == "MESH")
if arm.animation_data: arm.animation_data.action = None
for act in list(bpy.data.actions): bpy.data.actions.remove(act)
REN = {"Spine": "Spine02", "Spine1": "Spine01", "Spine2": "Spine", "Neck": "neck"}
for b in arm.data.bones:
    n = b.name.split(":")[-1]
    b.name = REN.get(n, n)
arm.name = "Armature"; body.name = "char1"
# same mesh and UVs as the upload: put the original look back
body.data.materials.clear()
for m in mats: body.data.materials.append(m)
# --- matched-quality pass (Jacob: every outlaw the same quality on screen) ---
TRI_TARGET, TEX = 13500, 2048
bpy.context.view_layer.objects.active = body; body.select_set(True)
def tris(): return sum(len(p.vertices) - 2 for p in body.data.polygons)
t0 = tris()
if t0 < TRI_TARGET * 0.8:
    # rough model: one smooth subdivision (rounds off the lumps, carries weights and UVs), then back down to the set's budget
    sd = body.modifiers.new("sub", "SUBSURF"); sd.levels = 1; sd.render_levels = 1; sd.uv_smooth = "PRESERVE_BOUNDARIES"
    bpy.ops.object.modifier_move_to_index(modifier="sub", index=0); bpy.ops.object.modifier_apply(modifier="sub")
if tris() > TRI_TARGET * 1.1:
    dc = body.modifiers.new("dec", "DECIMATE"); dc.ratio = TRI_TARGET / tris(); dc.use_collapse_triangulate = True
    bpy.ops.object.modifier_move_to_index(modifier="dec", index=0); bpy.ops.object.modifier_apply(modifier="dec")
# smooth shading everywhere, hard edges only on real creases
try: bpy.ops.object.shade_smooth_by_angle(angle=1.05)
except Exception: bpy.ops.object.shade_smooth()
# skin weights: at most 4 bones a vertex, normalised (what three.js skins with)
bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
print("TRIS", t0, "->", tris())
# one texture size for the whole cast
for m in mats:
    for n in (m.node_tree.nodes if m.use_nodes else []):
        if n.type == "TEX_IMAGE" and n.image:
            im = n.image; w, h = im.size[:]
            if w > TEX or h > TEX: im.scale(TEX, TEX); im.pack()
            print("TEX", n.label or n.name, (w, h), "->", tuple(im.size[:]))
print("BONES", len(arm.data.bones), "VERTS", len(body.data.vertices), "MATS", [m.name for m in mats])
print("NAMES", [b.name for b in arm.data.bones][:12])
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_animations=False, export_skins=True,
                          export_yup=True, export_apply=False, export_image_format="AUTO")
print("WROTE", OUT)
