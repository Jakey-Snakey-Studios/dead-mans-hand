"""Export each outlaw GLB as a bare mesh (rest pose, no rig) FBX with embedded textures, for Mixamo's auto-rigger.
args: -- <models dir> <out dir> name [name ...]"""
import bpy, sys, os
a = sys.argv[sys.argv.index("--") + 1:]
SRC, OUT, NAMES = a[0], a[1], a[2:]
os.makedirs(OUT, exist_ok=True)
for n in NAMES:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, n + ".glb"))
    sc = bpy.context.scene
    arm = next((o for o in sc.objects if o.type == "ARMATURE"), None)
    for o in [o for o in sc.objects if o.type == "MESH" and o.name.startswith("Icosphere")]: bpy.data.objects.remove(o, do_unlink=True)
    meshes = [o for o in sc.objects if o.type == "MESH"]
    print("MESHES", n, [m.name for m in meshes])
    if arm:
        if arm.animation_data: arm.animation_data.action = None
        for pb in arm.pose.bones:
            pb.rotation_mode = "QUATERNION"; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
        bpy.context.view_layer.update()
    for m in meshes:
        # bake the rest-pose deform and world transform, then drop the rig
        bpy.context.view_layer.objects.active = m
        for md in list(m.modifiers):
            if md.type == "ARMATURE": m.modifiers.remove(md)
        mw = m.matrix_world.copy(); m.parent = None; m.matrix_world = mw
        m.select_set(True)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        m.vertex_groups.clear()
        m.shape_key_clear() if m.data.shape_keys else None
    for o in [o for o in sc.objects if o.type != "MESH"]: bpy.data.objects.remove(o, do_unlink=True)
    for img in bpy.data.images:
        if img.source == "FILE" or img.packed_file:
            try: img.filepath_raw = os.path.join(OUT, f"{n}_{img.name}.png"); img.file_format = "PNG"; img.save()
            except Exception as e: print("IMG", img.name, e)
    zs = [v.co.z for m in meshes for v in m.data.vertices]
    print("MODEL", n, "meshes", len(meshes), "verts", sum(len(m.data.vertices) for m in meshes), "height", round(max(zs) - min(zs), 3))
    bpy.ops.export_scene.fbx(filepath=os.path.join(OUT, n + ".fbx"), use_selection=False, object_types={"MESH"},
                             path_mode="COPY", embed_textures=True, add_leaf_bones=False, bake_anim=False)
print("DONE")
