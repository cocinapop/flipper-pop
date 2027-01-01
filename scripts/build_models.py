import bpy
import bmesh
import math
import os
from mathutils import Vector

OUT_DIR = "/workspace/assets/models"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, base_color, metallic=0.0, roughness=0.4, emission=None, emission_strength=0.0, clearcoat=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = clearcoat
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_uv_box_project(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=66.0, island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.select_set(False)


def export_glb(filepath):
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        export_lights=False,
        export_cameras=False,
        export_materials='EXPORT',
        export_texcoords=True,
        export_normals=True,
        export_image_format='WEBP',
        export_image_quality=85,
    )


def build_flipper():
    """
    Pro tournament arcade pinball flipper centered at its pivot (0, 0, 0),
    extending along +X by length 1.05, grounded at min_z = 0.
    Features:
      - Sculpted crimson-red arcade rubber band wrapping the full tapered perimeter
      - High-contrast glossy pearl-white enamel upper shell with crisp bevels
      - Recessed dark gunmetal spine channel for sharp visual contrast on colorful art
      - Polished chrome speed-ribs, tip accent, and layered pivot bushing + hex bolt
      - Thin emissive neon accent inlay (driven at runtime for snappy press feedback)
    """
    clear_scene()
    mat_rubber = make_pbr_mat("FlipperRedRubber", (0.86, 0.06, 0.10), metallic=0.0, roughness=0.46, clearcoat=0.18)
    mat_enamel = make_pbr_mat("FlipperEnamel", (0.95, 0.96, 0.99), metallic=0.08, roughness=0.14, clearcoat=1.0)
    mat_gunmetal = make_pbr_mat("FlipperGunmetal", (0.10, 0.11, 0.15), metallic=0.72, roughness=0.26, clearcoat=0.35)
    mat_chrome = make_pbr_mat("FlipperChrome", (0.95, 0.97, 1.0), metallic=0.98, roughness=0.08, clearcoat=0.4)
    mat_accent = make_pbr_mat(
        "FlipperAccent",
        (0.10, 0.92, 1.0),
        metallic=0.15,
        roughness=0.18,
        emission=(0.08, 0.88, 1.0),
        emission_strength=0.9,
        clearcoat=0.8,
    )

    length = 1.05
    r_big = 0.185
    r_small = 0.098
    h_total = 0.27

    def stadium_points(r1, r2, L, segs=28, x_start=0.0):
        pts = []
        # Exact tangent angle for tapered stadium so rubber & body curves are tangent-smooth
        sin_a = max(-0.95, min(0.95, (r1 - r2) / max(L, 1e-4)))
        alpha = math.asin(sin_a)
        # Big arc around (x_start, 0) from (pi/2 - alpha) to (3*pi/2 + alpha)
        a0 = math.pi * 0.5 - alpha
        a1 = math.pi * 1.5 + alpha
        for i in range(segs + 1):
            a = a0 + (a1 - a0) * (i / segs)
            pts.append((x_start + r1 * math.cos(a), r1 * math.sin(a)))
        # Small arc around (x_start + L, 0) from (-pi/2 + alpha) to (pi/2 - alpha)
        b0 = -math.pi * 0.5 + alpha
        b1 = math.pi * 0.5 - alpha
        for i in range(segs + 1):
            a = b0 + (b1 - b0) * (i / segs)
            pts.append((x_start + L + r2 * math.cos(a), r2 * math.sin(a)))
        return pts

    def make_stadium_mesh(name, r1, r2, L, height, z0, mat, bevel_amt=0.016, x_start=0.0, segs=28):
        bm = bmesh.new()
        pts = stadium_points(r1, r2, L, segs=segs, x_start=x_start)
        bottom_verts = [bm.verts.new((x, y, z0)) for (x, y) in pts]
        top_verts = [bm.verts.new((x, y, z0 + height)) for (x, y) in pts]
        bm.faces.new(list(reversed(bottom_verts)))
        bm.faces.new(top_verts)
        n = len(pts)
        for i in range(n):
            ni = (i + 1) % n
            bm.faces.new([bottom_verts[i], bottom_verts[ni], top_verts[ni], top_verts[i]])

        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
        bm.edges.ensure_lookup_table()
        if bevel_amt > 0:
            cap_edges = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-4]
            bmesh.ops.bevel(bm, geom=cap_edges, offset=bevel_amt, segments=2, affect='EDGES', clamp_overlap=True)
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(mat)
        for p in obj.data.polygons:
            p.use_smooth = True
        add_uv_box_project(obj)
        return obj

    def make_rubber_ring(name, r1, r2, L, z_center, tube_r_xy, tube_r_z, mat, segs=28, ring_segs=12):
        """Builds a true rounded rubber ring wrapping the tapered flipper perimeter."""
        bm = bmesh.new()
        outline = stadium_points(r1, r2, L, segs=segs)
        n = len(outline)
        rings = []
        for i in range(n):
            px, py = outline[i]
            nx_pt, ny_pt = outline[(i + 1) % n]
            pr_pt_x, pr_pt_y = outline[(i - 1) % n]
            tx = nx_pt - pr_pt_x
            ty = ny_pt - pr_pt_y
            tlen = math.hypot(tx, ty) or 1.0
            tx /= tlen
            ty /= tlen
            # Outward normal in XY plane (outline is CCW, so outward is (ty, -tx))
            ox, oy = ty, -tx
            ring = []
            for j in range(ring_segs):
                phi = (j / ring_segs) * 2.0 * math.pi
                radial = math.cos(phi) * tube_r_xy
                dz = math.sin(phi) * tube_r_z
                ring.append(bm.verts.new((px + ox * radial, py + oy * radial, z_center + dz)))
            rings.append(ring)

        for i in range(n):
            ni = (i + 1) % n
            for j in range(ring_segs):
                nj = (j + 1) % ring_segs
                bm.faces.new([rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj]])

        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(mat)
        for p in obj.data.polygons:
            p.use_smooth = True
        add_uv_box_project(obj)
        return obj

    # 1. Lower dark gunmetal mechanical base plate (grounded at z = 0)
    make_stadium_mesh("FlipperBase", r_big * 0.86, r_small * 0.84, length, 0.09, 0.0, mat_gunmetal, bevel_amt=0.012)

    # 2. Thick rounded crimson-red arcade rubber band wrapping perimeter (clearly visible from top!)
    make_rubber_ring("FlipperRubberBand", r_big * 0.90, r_small * 0.86, length, 0.135, 0.036, 0.088, mat_rubber)

    # 3. Glossy pearl-white sculpted top bat shell (inset inside rubber band so red rubber forms a bold outline)
    make_stadium_mesh("FlipperEnamelBody", r_big * 0.78, r_small * 0.72, length * 0.99, 0.125, 0.135, mat_enamel, bevel_amt=0.022)

    # 4. Recessed dark gunmetal inner spine plate (creates strong pro tournament contrast)
    make_stadium_mesh("FlipperInnerChannel", r_big * 0.50, r_small * 0.44, length * 0.86, 0.036, 0.242, mat_gunmetal, bevel_amt=0.008, x_start=0.05)

    # 5. Thin glowing cyan neon accent stripe running along the center spine
    make_stadium_mesh("FlipperNeonStripe", 0.026, 0.016, length * 0.74, 0.022, 0.264, mat_accent, bevel_amt=0.004, x_start=0.14)

    # 6. Chrome speed ribs across the spine (machined racing grip detail)
    for idx, rx in enumerate([0.34, 0.52, 0.70, 0.86]):
        t = rx / length
        rib_w = (r_big * (1 - t) + r_small * t) * 0.74
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(rx, 0.0, 0.278))
        rib = bpy.context.active_object
        rib.name = f"FlipperRib_{idx}"
        rib.scale = (0.026, rib_w, 0.018)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        bm = bmesh.new()
        bm.from_mesh(rib.data)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.004, segments=2, affect='EDGES', clamp_overlap=True)
        bm.to_mesh(rib.data)
        bm.free()
        rib.data.materials.append(mat_chrome)
        for p in rib.data.polygons:
            p.use_smooth = True
        add_uv_box_project(rib)

    # 7. Layered machined chrome pivot collar + dark anodized washer + hex bolt at (0, 0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.105, depth=0.034, location=(0, 0, h_total + 0.004))
    collar = bpy.context.active_object
    collar.name = "FlipperPivotCollar"
    collar.data.materials.append(mat_chrome)
    for p in collar.data.polygons:
        p.use_smooth = True
    add_uv_box_project(collar)

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.072, depth=0.022, location=(0, 0, h_total + 0.020))
    washer = bpy.context.active_object
    washer.name = "FlipperPivotWasher"
    washer.data.materials.append(mat_gunmetal)
    for p in washer.data.polygons:
        p.use_smooth = True
    add_uv_box_project(washer)

    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.044, depth=0.026, location=(0, 0, h_total + 0.032))
    bolt = bpy.context.active_object
    bolt.name = "FlipperPivotBolt"
    bolt.data.materials.append(mat_chrome)
    add_uv_box_project(bolt)

    # 8. Secondary chrome tip rivet for authentic hardware detail
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.034, depth=0.026, location=(length * 0.96, 0, h_total - 0.004))
    tip_rivet = bpy.context.active_object
    tip_rivet.name = "FlipperTipRivet"
    tip_rivet.data.materials.append(mat_chrome)
    for p in tip_rivet.data.polygons:
        p.use_smooth = True
    add_uv_box_project(tip_rivet)

    export_glb(os.path.join(OUT_DIR, "flipper.glb"))


def build_pop_bumper():
    """
    Realistic glowing arcade pop bumper grounded at min_z = 0, centered on X=0, Y=0.
    Radius ~0.46, height ~0.58.
    """
    clear_scene()
    mat_chrome = make_pbr_mat("BumperChrome", (0.94, 0.96, 1.0), metallic=0.96, roughness=0.12)
    mat_skirt = make_pbr_mat("BumperSkirt", (0.95, 0.92, 0.85), metallic=0.1, roughness=0.25, clearcoat=0.6)
    mat_dome = make_pbr_mat("BumperDome", (1.0, 0.95, 0.9), metallic=0.05, roughness=0.18, emission=(1.0, 0.9, 0.7), emission_strength=0.6, clearcoat=1.0)
    mat_dark = make_pbr_mat("BumperCore", (0.14, 0.14, 0.18), metallic=0.6, roughness=0.35)

    # Base skirt ring (white/ivory saucer at playfield level)
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.48, radius2=0.32, depth=0.08, location=(0, 0, 0.04))
    skirt = bpy.context.active_object
    skirt.name = "BumperSkirt"
    skirt.data.materials.append(mat_skirt)
    for p in skirt.data.polygons:
        p.use_smooth = True
    add_uv_box_project(skirt)

    # Chrome actuator ring (the metal ring that strikes the ball)
    bpy.ops.mesh.primitive_torus_add(major_segments=32, minor_segments=12, major_radius=0.38, minor_radius=0.045, location=(0, 0, 0.17))
    ring = bpy.context.active_object
    ring.name = "BumperRing"
    ring.data.materials.append(mat_chrome)
    for p in ring.data.polygons:
        p.use_smooth = True
    add_uv_box_project(ring)

    # Central glowing translucent pillar
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.27, depth=0.30, location=(0, 0, 0.22))
    core = bpy.context.active_object
    core.name = "BumperBody"
    core.data.materials.append(mat_dome)
    for p in core.data.polygons:
        p.use_smooth = True
    add_uv_box_project(core)

    # Fluted glowing dome cap
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.44, depth=0.14, location=(0, 0, 0.43))
    cap = bpy.context.active_object
    cap.name = "BumperCap"
    cap.data.materials.append(mat_dome)
    # Taper top face slightly for arcade mushroom look
    bm = bmesh.new()
    bm.from_mesh(cap.data)
    for v in bm.verts:
        if v.co.z > 0.0:
            v.co.x *= 0.86
            v.co.y *= 0.86
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.03, segments=3, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(cap.data)
    bm.free()
    for p in cap.data.polygons:
        p.use_smooth = True
    add_uv_box_project(cap)

    # Top chrome star emblem button
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.16, depth=0.05, location=(0, 0, 0.52))
    top_btn = bpy.context.active_object
    top_btn.name = "BumperTopEmblem"
    top_btn.data.materials.append(mat_chrome)
    for p in top_btn.data.polygons:
        p.use_smooth = True
    add_uv_box_project(top_btn)

    # 3 vertical chrome rods connecting ring to cap
    for i in range(3):
        ang = i * (2 * math.pi / 3)
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=10, radius=0.022, depth=0.22,
            location=(0.33 * math.cos(ang), 0.33 * math.sin(ang), 0.27)
        )
        rod = bpy.context.active_object
        rod.name = f"BumperRod_{i}"
        rod.data.materials.append(mat_dark)
        add_uv_box_project(rod)

    export_glb(os.path.join(OUT_DIR, "pop_bumper.glb"))


def build_food_cart():
    """
    Miniature 3D pink pop-art food truck / mobile cart obstacle matching reference art.
    Centered on X=0, Y=0, grounded at min_z = 0.
    Length ~0.92 (along X), Width ~0.52 (along Y), Height ~0.68 (along Z).
    """
    clear_scene()
    mat_pink = make_pbr_mat("TruckPink", (0.96, 0.35, 0.62), metallic=0.1, roughness=0.28, clearcoat=0.7)
    mat_cream = make_pbr_mat("TruckCream", (0.98, 0.94, 0.84), metallic=0.05, roughness=0.32, clearcoat=0.4)
    mat_cyan = make_pbr_mat("TruckWindow", (0.15, 0.82, 0.96), metallic=0.2, roughness=0.12, emission=(0.15, 0.85, 1.0), emission_strength=0.45)
    mat_chrome = make_pbr_mat("TruckChrome", (0.92, 0.94, 0.98), metallic=0.95, roughness=0.15)
    mat_tire = make_pbr_mat("TruckTire", (0.1, 0.1, 0.12), metallic=0.0, roughness=0.8)
    mat_yellow = make_pbr_mat("TruckYellow", (1.0, 0.82, 0.12), metallic=0.05, roughness=0.35, emission=(1.0, 0.78, 0.1), emission_strength=0.5)
    mat_red = make_pbr_mat("TruckStripe", (0.95, 0.18, 0.25), metallic=0.05, roughness=0.3)

    def add_beveled_box(name, sx, sy, sz, loc, mat, bevel=0.03):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
        obj = bpy.context.active_object
        obj.name = name
        obj.scale = (sx, sy, sz)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
        bm.to_mesh(obj.data)
        bm.free()
        obj.data.materials.append(mat)
        for p in obj.data.polygons:
            p.use_smooth = True
        add_uv_box_project(obj)
        return obj

    # Lower chassis & pink body
    add_beveled_box("TruckBodyLower", 0.88, 0.48, 0.22, (0, 0, 0.20), mat_pink, bevel=0.035)
    # Upper cream cabin
    add_beveled_box("TruckBodyUpper", 0.84, 0.45, 0.22, (-0.02, 0, 0.40), mat_cream, bevel=0.035)
    # Serving window (glowing cyan counter)
    add_beveled_box("ServingWindow", 0.46, 0.47, 0.15, (-0.08, 0, 0.39), mat_cyan, bevel=0.01)
    # Front windshield
    add_beveled_box("Windshield", 0.08, 0.36, 0.14, (0.39, 0, 0.40), mat_cyan, bevel=0.01)
    # Awning over serving counter (front +Y and back -Y)
    for side in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.08, side * 0.27, 0.49))
        awn = bpy.context.active_object
        awn.name = f"Awning_{side}"
        awn.scale = (0.50, 0.14, 0.04)
        awn.rotation_euler = (side * 0.42, 0, 0)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        awn.data.materials.append(mat_red)
        add_uv_box_project(awn)

    # Chrome front & rear bumpers (strong visual cue that it bounces the ball!)
    add_beveled_box("FrontBumper", 0.09, 0.54, 0.07, (0.45, 0, 0.14), mat_chrome, bevel=0.015)
    add_beveled_box("RearBumper", 0.08, 0.54, 0.07, (-0.45, 0, 0.14), mat_chrome, bevel=0.015)

    # Roof taco / glowing burger topper sign
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.16, depth=0.12, location=(-0.02, 0, 0.58))
    sign = bpy.context.active_object
    sign.name = "RoofBurgerSign"
    sign.data.materials.append(mat_yellow)
    for p in sign.data.polygons:
        p.use_smooth = True
    add_uv_box_project(sign)

    # Headlights
    for sy in (-0.15, 0.15):
        bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.045, depth=0.04, location=(0.44, sy, 0.22), rotation=(0, math.pi / 2, 0))
        hl = bpy.context.active_object
        hl.name = f"Headlight_{sy}"
        hl.data.materials.append(mat_yellow)
        add_uv_box_project(hl)

    # 4 wheels grounded at z = 0 (wheel radius 0.10 -> center z = 0.10)
    for wx in (-0.26, 0.26):
        for wy in (-0.23, 0.23):
            bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.10, depth=0.07, location=(wx, wy, 0.10), rotation=(math.pi / 2, 0, 0))
            w = bpy.context.active_object
            w.name = f"Wheel_{wx}_{wy}"
            w.data.materials.append(mat_tire)
            for p in w.data.polygons:
                p.use_smooth = True
            add_uv_box_project(w)

            bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.055, depth=0.08, location=(wx, wy, 0.10), rotation=(math.pi / 2, 0, 0))
            hub = bpy.context.active_object
            hub.name = f"Hub_{wx}_{wy}"
            hub.data.materials.append(mat_chrome)
            add_uv_box_project(hub)

    export_glb(os.path.join(OUT_DIR, "food_cart.glb"))


def build_coin_door():
    """
    Arcade pinball front coin door with dual glowing yellow coin slots and return buttons.
    Centered on X=0, Y=0, grounded at min_z=0.
    """
    clear_scene()
    mat_black = make_pbr_mat("DoorBlack", (0.07, 0.07, 0.09), metallic=0.65, roughness=0.42)
    mat_chrome = make_pbr_mat("DoorChrome", (0.88, 0.9, 0.94), metallic=0.92, roughness=0.2)
    mat_amber = make_pbr_mat("CoinGlow", (1.0, 0.68, 0.08), metallic=0.0, roughness=0.25, emission=(1.0, 0.62, 0.05), emission_strength=1.4)

    def add_box(name, sx, sy, sz, loc, mat, bevel=0.02):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
        obj = bpy.context.active_object
        obj.name = name
        obj.scale = (sx, sy, sz)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
        bm.to_mesh(obj.data)
        bm.free()
        obj.data.materials.append(mat)
        add_uv_box_project(obj)
        return obj

    # Outer frame
    add_box("DoorFrame", 1.8, 0.14, 1.5, (0, 0, 0.75), mat_black, bevel=0.03)
    # Recessed inner door
    add_box("DoorPanel", 1.56, 0.18, 1.26, (0, 0.02, 0.75), mat_black, bevel=0.02)
    # Two glowing coin reject buttons
    for sx in (-0.32, 0.32):
        add_box(f"CoinSlot_{sx}", 0.22, 0.08, 0.26, (sx, 0.12, 1.05), mat_amber, bevel=0.01)
        add_box(f"ReturnBox_{sx}", 0.24, 0.06, 0.20, (sx, 0.11, 0.42), mat_chrome, bevel=0.01)
    # Key lock
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.07, depth=0.06, location=(0.62, 0.12, 0.78), rotation=(math.pi / 2, 0, 0))
    lock = bpy.context.active_object
    lock.name = "DoorLock"
    lock.data.materials.append(mat_chrome)
    add_uv_box_project(lock)

    export_glb(os.path.join(OUT_DIR, "coin_door.glb"))


if __name__ == "__main__":
    build_flipper()
    build_pop_bumper()
    build_food_cart()
    build_coin_door()
    print("Exported all 4 GLB models to", OUT_DIR)
