"""Print bone names, counts and mesh info of a Mixamo FBX. args: -- <fbx>"""
import bpy, sys
f = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=f, automatic_bone_orientation=False, ignore_leaf_bones=True)
for o in bpy.context.scene.objects:
    if o.type == "ARMATURE": print("BONES", len(o.data.bones), [b.name.split(":")[-1] for b in o.data.bones if "Hand" in b.name and "Left" in b.name])
    if o.type == "MESH": print("MESH", o.name, len(o.data.vertices), [m.name for m in o.data.materials], len(o.vertex_groups))
