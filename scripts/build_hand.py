import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix

OUT_PATH = "/workspace/assets/models/intro_hand.glb"
os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color, metallic=0.0, roughness=0.45, clearcoat=0.0, emission=None, emission_strength=0.0, use_vcol=False):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = clearcoat
    if "Subsurface Weight" in bsdf.inputs and not metallic and roughness > 0.3:
        bsdf.inputs["Subsurface Weight"].default_value = 0.18
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    if use_vcol:
        vcol = nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Col"
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs["Factor"].default_value = 0.85
        mix.inputs[6].default_value = (*base_color, 1.0)
        nt.links.new(vcol.outputs["Color"], mix.inputs[7])
        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    return mat


def add_uv_smart(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=66.0, island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.select_set(False)


def bake_simple_ao_vcol(obj, dark=(0.68, 0.50, 0.44), light=(1.0, 0.96, 0.92)):
    """Bake smooth directional + crease-like vertex color shading for organic realism."""
    mesh = obj.data
    if "Col" not in mesh.color_attributes:
        mesh.color_attributes.new(name="Col", type='BYTE_COLOR', domain='CORNER')
    col_attr = mesh.color_attributes["Col"]
    verts = mesh.vertices
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v = verts[mesh.loops[loop_idx].vertex_index]
            # Top-facing & outer surfaces lighter, underside & inner creases warmer/darker
            up_factor = max(0.0, min(1.0, 0.55 + v.normal.z * 0.35 + v.normal.y * 0.15))
            # Slightly warmer/rosier fingertips (smaller y = closer to coin)
            tip_warm = max(0.0, min(1.0, (-v.co.y + 0.1) * 1.4))
            r = dark[0] + (light[0] - dark[0]) * up_factor
            g = (dark[1] + (light[1] - dark[1]) * up_factor) * (1.0 - tip_warm * 0.06)
            b = (dark[2] + (light[2] - dark[2]) * up_factor) * (1.0 - tip_warm * 0.09)
            col_attr.data[loop_idx].color = (r, g, b, 1.0)


def create_tube_chain(name, points_radii, mat, segs=16, cap_ends=True):
    """
    Create a smooth organic lofted tube along a 3D spine of (Vector, rx, rz) tuples,
    with natural joint bulges and rounded hemisphere tips.
    """
    bm = bmesh.new()
    rings = []
    n = len(points_radii)
    for i, (pt, rx, rz) in enumerate(points_radii):
        if i == 0:
            tang = (points_radii[1][0] - pt).normalized()
        elif i == n - 1:
            tang = (pt - points_radii[i - 1][0]).normalized()
        else:
            tang = (points_radii[i + 1][0] - points_radii[i - 1][0]).normalized()

        ref_up = Vector((0, 0, 1))
        if abs(tang.dot(ref_up)) > 0.92:
            ref_up = Vector((1, 0, 0))
        side = tang.cross(ref_up).normalized()
        up = side.cross(tang).normalized()

        ring = []
        for s in range(segs):
            ang = (s / segs) * 2.0 * math.pi
            offset = side * (math.cos(ang) * rx) + up * (math.sin(ang) * rz)
            ring.append(bm.verts.new(pt + offset))
        rings.append(ring)

    for i in range(n - 1):
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new([rings[i][s], rings[i][ns], rings[i + 1][ns], rings[i + 1][s]])

    if cap_ends:
        # Rounded dome cap at start
        p0, rx0, rz0 = points_radii[0]
        t0 = (points_radii[1][0] - p0).normalized()
        v_start = bm.verts.new(p0 - t0 * (min(rx0, rz0) * 0.72))
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new([v_start, rings[0][ns], rings[0][s]])

        # Rounded dome cap at end
        pe, rxe, rze = points_radii[-1]
        te = (pe - points_radii[-2][0]).normalized()
        v_end = bm.verts.new(pe + te * (min(rxe, rze) * 0.85))
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new([rings[-1][s], rings[-1][ns], v_end])

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def add_fingernail(name, tip_pos, direction, up_vec, width, length, mat):
    """Adds a curved, realistic fingernail plate on the dorsal side of a fingertip."""
    bm = bmesh.new()
    tang = direction.normalized()
    up = up_vec.normalized()
    side = tang.cross(up).normalized()
    up = side.cross(tang).normalized()

    rows = 4
    cols = 6
    grid = []
    for r in range(rows):
        u = r / (rows - 1)  # 0 at cuticle, 1 at tip
        w_scale = math.sin(u * math.pi * 0.82 + 0.18)
        row = []
        for c in range(cols):
            v = (c / (cols - 1)) * 2.0 - 1.0  # -1..1
            arch = (1.0 - v * v) * 0.011
            pt = (
                tip_pos
                + tang * ((u - 0.35) * length)
                + side * (v * width * 0.5 * w_scale)
                + up * (arch + 0.004)
            )
            row.append(bm.verts.new(pt))
        grid.append(row)

    for r in range(rows - 1):
        for c in range(cols - 1):
            bm.faces.new([grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]])

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def build_realistic_hand():
    """
    Builds a realistic, anatomically proportioned 3D right hand + forearm + arcade jacket cuff
    poised to pinch a vertical arcade token at origin (0, 0, 0) in Three.js coordinates!
    Note: Blender Z-up -> glTF exports Y-up (Blender +Y becomes glTF -Z, Blender +Z becomes glTF +Y).
    So in Blender:
      - Coin pinch center is near (0, 0, 0)
      - Hand extends back toward -Y (which becomes +Z in Three.js, toward the player/camera!)
      - Dorsal side (back of hand) faces +Z (up) and slightly +X (natural wrist pronation).
    """
    clear_scene()

    mat_skin = make_mat("HandSkin", (0.88, 0.65, 0.50), metallic=0.0, roughness=0.46, clearcoat=0.08, use_vcol=True)
    mat_nail = make_mat("FingerNail", (0.95, 0.80, 0.74), metallic=0.0, roughness=0.18, clearcoat=0.75)
    mat_jacket = make_mat("JacketSleeve", (0.11, 0.09, 0.20), metallic=0.05, roughness=0.62)
    mat_cuff = make_mat("JacketCuff", (0.07, 0.06, 0.13), metallic=0.0, roughness=0.78)
    mat_stripe = make_mat("JacketNeonTrim", (0.98, 0.18, 0.52), metallic=0.1, roughness=0.25, emission=(0.98, 0.18, 0.52), emission_strength=0.65)
    mat_watch_band = make_mat("WatchBand", (0.08, 0.08, 0.10), metallic=0.2, roughness=0.42)
    mat_watch_case = make_mat("WatchChrome", (0.92, 0.94, 0.98), metallic=0.95, roughness=0.12)

    skin_objs = []

    # 1. Sculpted anatomical palm (lofted cross-sections from wrist to knuckle ridge)
    palm_sections = [
        # (center, half_width_X, half_thick_Z, arch_z)
        (Vector((0.12, -0.52, -0.10)), 0.135, 0.095, 0.00),  # Wrist
        (Vector((0.11, -0.40, -0.07)), 0.165, 0.105, 0.01),  # Heel of hand
        (Vector((0.10, -0.26, -0.04)), 0.195, 0.108, 0.02),  # Mid palm
        (Vector((0.11, -0.13, -0.02)), 0.205, 0.092, 0.025), # Metacarpal heads / knuckles
        (Vector((0.11, -0.06, -0.02)), 0.175, 0.065, 0.015), # Webbing base
    ]
    bm_palm = bmesh.new()
    segs = 20
    rings = []
    for (c, hw, ht, arch) in palm_sections:
        ring = []
        for s in range(segs):
            ang = (s / segs) * 2.0 * math.pi
            cx = math.cos(ang)
            sz = math.sin(ang)
            # Flatten palm underside slightly, arch dorsal back
            z_mod = sz * ht + (1.0 - cx * cx) * arch
            if sz < 0:
                z_mod *= 0.85
            pt = Vector((c.x + cx * hw, c.y, c.z + z_mod))
            ring.append(bm_palm.verts.new(pt))
        rings.append(ring)

    for i in range(len(rings) - 1):
        for s in range(segs):
            ns = (s + 1) % segs
            bm_palm.faces.new([rings[i][s], rings[i][ns], rings[i + 1][ns], rings[i + 1][s]])

    # Cap wrist & knuckle ends
    bm_palm.faces.new(list(reversed(rings[0])))
    bm_palm.faces.new(rings[-1])

    mesh_palm = bpy.data.meshes.new("Palm")
    bm_palm.to_mesh(mesh_palm)
    bm_palm.free()
    palm_obj = bpy.data.objects.new("Palm", mesh_palm)
    bpy.context.collection.objects.link(palm_obj)
    palm_obj.data.materials.append(mat_skin)
    for p in palm_obj.data.polygons:
        p.use_smooth = True
    skin_objs.append(palm_obj)

    # 2. Thenar eminence (fleshy thumb muscle pad connecting wrist to thumb base)
    thenar = create_tube_chain(
        "ThenarPad",
        [
            (Vector((0.02, -0.40, -0.10)), 0.085, 0.075),
            (Vector((-0.04, -0.26, -0.07)), 0.092, 0.082),
            (Vector((-0.07, -0.14, -0.05)), 0.072, 0.068),
        ],
        mat_skin,
        segs=16,
    )
    skin_objs.append(thenar)

    # 3. Articulated THUMB (pinching left side of coin at x ~ -0.025, y ~ 0.06, z ~ -0.01)
    thumb_pts = [
        (Vector((-0.05, -0.22, -0.06)), 0.066, 0.062),  # CMC joint
        (Vector((-0.095, -0.10, -0.04)), 0.058, 0.054), # MCP knuckle
        (Vector((-0.085, 0.01, -0.02)), 0.052, 0.048),  # IP joint
        (Vector((-0.032, 0.09, -0.005)), 0.046, 0.040), # Distal pad touching coin
    ]
    thumb_obj = create_tube_chain("Thumb", thumb_pts, mat_skin, segs=16)
    skin_objs.append(thumb_obj)
    add_fingernail(
        "ThumbNail",
        Vector((-0.052, 0.075, 0.022)),
        Vector((0.55, 0.80, 0.12)),
        Vector((-0.45, 0.15, 0.88)),
        0.058,
        0.068,
        mat_nail,
    )

    # 4. Articulated INDEX FINGER (curving over & pinching right side of coin at x ~ +0.03, y ~ 0.09, z ~ +0.02)
    index_pts = [
        (Vector((0.02, -0.12, 0.00)), 0.054, 0.052),    # Knuckle (MCP)
        (Vector((0.035, 0.02, 0.042)), 0.048, 0.046),   # PIP joint (slightly arched)
        (Vector((0.042, 0.11, 0.036)), 0.043, 0.040),   # DIP joint
        (Vector((0.024, 0.155, 0.008)), 0.038, 0.034),  # Fingertip pinching coin
    ]
    index_obj = create_tube_chain("IndexFinger", index_pts, mat_skin, segs=16)
    skin_objs.append(index_obj)
    add_fingernail(
        "IndexNail",
        Vector((0.030, 0.145, 0.040)),
        Vector((-0.22, 0.90, -0.35)),
        Vector((0.20, 0.35, 0.92)),
        0.046,
        0.060,
        mat_nail,
    )

    # 5. Articulated MIDDLE FINGER (naturally curled back behind coin, supporting)
    middle_pts = [
        (Vector((0.105, -0.11, 0.005)), 0.054, 0.052),  # MCP
        (Vector((0.125, 0.02, 0.012)), 0.048, 0.046),   # PIP
        (Vector((0.115, 0.085, -0.055)), 0.043, 0.041), # DIP curled
        (Vector((0.085, 0.055, -0.125)), 0.038, 0.035), # Tip tucked
    ]
    middle_obj = create_tube_chain("MiddleFinger", middle_pts, mat_skin, segs=14)
    skin_objs.append(middle_obj)
    add_fingernail(
        "MiddleNail",
        Vector((0.102, 0.075, -0.115)),
        Vector((-0.3, -0.4, -0.85)),
        Vector((0.2, 0.9, -0.35)),
        0.044,
        0.055,
        mat_nail,
    )

    # 6. Articulated RING FINGER (curled deeper into palm)
    ring_pts = [
        (Vector((0.19, -0.13, -0.008)), 0.050, 0.048),
        (Vector((0.205, -0.01, -0.022)), 0.044, 0.042),
        (Vector((0.190, 0.040, -0.092)), 0.040, 0.038),
        (Vector((0.158, 0.005, -0.145)), 0.035, 0.032),
    ]
    ring_obj = create_tube_chain("RingFinger", ring_pts, mat_skin, segs=14)
    skin_objs.append(ring_obj)

    # 7. Articulated PINKY FINGER (curled neatly)
    pinky_pts = [
        (Vector((0.265, -0.16, -0.028)), 0.044, 0.042),
        (Vector((0.278, -0.06, -0.048)), 0.038, 0.036),
        (Vector((0.260, -0.02, -0.108)), 0.034, 0.032),
        (Vector((0.228, -0.048, -0.148)), 0.030, 0.028),
    ]
    pinky_obj = create_tube_chain("PinkyFinger", pinky_pts, mat_skin, segs=14)
    skin_objs.append(pinky_obj)

    # 8. Subtle knuckle bumps across dorsal ridge for realistic silhouette
    for kx, ky, kz, kr in [
        (0.02, -0.115, 0.046, 0.036),
        (0.105, -0.105, 0.050, 0.038),
        (0.19, -0.125, 0.038, 0.035),
        (0.265, -0.155, 0.018, 0.030),
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=kr, location=(kx, ky, kz))
        kn = bpy.context.active_object
        kn.name = f"Knuckle_{kx:.2f}"
        kn.scale = (1.0, 1.15, 0.65)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        kn.data.materials.append(mat_skin)
        for p in kn.data.polygons:
            p.use_smooth = True
        skin_objs.append(kn)

    # 9. Wrist & visible skin before jacket cuff
    wrist_obj = create_tube_chain(
        "WristSkin",
        [
            (Vector((0.125, -0.66, -0.135)), 0.138, 0.106),
            (Vector((0.122, -0.58, -0.118)), 0.136, 0.102),
            (Vector((0.120, -0.50, -0.100)), 0.136, 0.098),
        ],
        mat_skin,
        segs=18,
    )
    skin_objs.append(wrist_obj)

    # 10. Retro arcade wristwatch on wrist for extra realistic detail!
    bpy.ops.mesh.primitive_torus_add(
        major_segments=24, minor_segments=10,
        major_radius=0.135, minor_radius=0.022,
        location=(0.122, -0.57, -0.115),
        rotation=(math.pi * 0.46, 0, 0)
    )
    band = bpy.context.active_object
    band.name = "WristWatchBand"
    band.scale = (1.08, 1.0, 0.86)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    band.data.materials.append(mat_watch_band)
    for p in band.data.polygons:
        p.use_smooth = True

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.12, -0.57, -0.008))
    wcase = bpy.context.active_object
    wcase.name = "WristWatchCase"
    wcase.scale = (0.11, 0.12, 0.036)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bm = bmesh.new()
    bm.from_mesh(wcase.data)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.01, segments=2, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(wcase.data)
    bm.free()
    wcase.data.materials.append(mat_watch_case)
    for p in wcase.data.polygons:
        p.use_smooth = True

    # 11. Ribbed jacket cuff + neon arcade trim + detailed forearm sleeve
    cuff_obj = create_tube_chain(
        "JacketCuff",
        [
            (Vector((0.145, -0.84, -0.18)), 0.175, 0.148),
            (Vector((0.138, -0.74, -0.155)), 0.168, 0.142),
            (Vector((0.130, -0.65, -0.135)), 0.162, 0.136),
        ],
        mat_cuff,
        segs=20,
    )

    stripe_obj = create_tube_chain(
        "JacketNeonStripe",
        [
            (Vector((0.140, -0.77, -0.162)), 0.178, 0.152),
            (Vector((0.134, -0.70, -0.146)), 0.175, 0.149),
        ],
        mat_stripe,
        segs=20,
        cap_ends=False,
    )

    sleeve_obj = create_tube_chain(
        "JacketSleeve",
        [
            (Vector((0.20, -1.55, -0.34)), 0.255, 0.235),
            (Vector((0.18, -1.22, -0.265)), 0.235, 0.215),
            (Vector((0.16, -0.96, -0.205)), 0.215, 0.190),
            (Vector((0.145, -0.82, -0.175)), 0.188, 0.160),
        ],
        mat_jacket,
        segs=20,
    )

    # Apply subtle subdivision smooth on palm & skin meshes, bake AO vertex colors, and unwrap UVs
    for obj in skin_objs:
        sub = obj.modifiers.new(name="Subsurf", type='SUBSURF')
        sub.levels = 1
        sub.render_levels = 1
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier="Subsurf")
        bake_simple_ao_vcol(obj)

    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH':
            add_uv_smart(obj)

    # Join all meshes into a single multi-material IntroHand mesh (1 draw call, clean pivot at coin pinch)
    bpy.ops.object.select_all(action='DESELECT')
    mesh_objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in mesh_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = palm_obj
    bpy.ops.object.join()
    palm_obj.name = "IntroHand"
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    # Export GLB
    bpy.ops.export_scene.gltf(
        filepath=OUT_PATH,
        export_format='GLB',
        export_lights=False,
        export_cameras=False,
        export_materials='EXPORT',
        export_texcoords=True,
        export_normals=True,
        export_vertex_color='ACTIVE',
        export_image_format='WEBP',
        export_image_quality=85,
    )
    print("Exported realistic 3D hand to", OUT_PATH)


if __name__ == "__main__":
    build_realistic_hand()
