"""
Builds the SkyView rooftop dining environment in Blender from the venue's
own photographs and film frames (pergola truss ceiling, bamboo blinds,
stone floor, square tables with frame chairs, parapet, gold-on-dark sign
wall, service counter, live-music corner).

Run from the repository root:
  blender -b --python tools/blender/build_rooftop_environment.py

Outputs:
  tools/blender/skyview-rooftop-environment.blend  editable native source
  public/assets/3d/skyview-rooftop.glb             web model (meshes only)
  renders/3d/rooftop-environment.png               Cycles QC preview

This is an illustrative environment modelled from reference photos. It is
not a measured survey of the premises and must not be presented as one.
Lighting/atmosphere states (day, sunset, evening, night) are applied in the
web renderer, so no lights or cameras are exported.
"""

from __future__ import annotations

import math
import os
import random
from pathlib import Path

import bpy
from mathutils import Euler, Quaternion, Vector


ROOT = Path(__file__).resolve().parents[2]
BLEND_PATH = ROOT / "tools" / "blender" / "skyview-rooftop-environment.blend"
GLB_PATH = ROOT / "public" / "assets" / "3d" / "skyview-rooftop.glb"
RENDER_DIR = ROOT / "renders" / "3d"
RENDER_PATH = RENDER_DIR / "rooftop-environment.png"

W = 16.0   # terrace X extent (m)
D = 11.0   # terrace Y extent (m)
CEIL = 3.1


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for blocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials,
                   bpy.data.cameras, bpy.data.lights, bpy.data.texts):
        for block in list(blocks):
            if block.users == 0:
                blocks.remove(block)


def _set(shader, names, value):
    for name in names:
        if name in shader.inputs:
            shader.inputs[name].default_value = value
            return


def material(name, color, *, metallic=0.0, roughness=0.6, coat=0.0,
             transmission=0.0, ior=1.52, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1.0)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1.0)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    _set(shader, ("Coat Weight", "Clearcoat"), coat)
    _set(shader, ("Transmission Weight", "Transmission"), transmission)
    _set(shader, ("IOR",), ior)
    if emission is not None:
        _set(shader, ("Emission Color", "Emission"), (*emission, 1.0))
        _set(shader, ("Emission Strength",), emission_strength)
    return mat


def _link(mat, a, sa, b, sb):
    mat.node_tree.links.new(a.outputs[sa], b.inputs[sb])


def tex_noise(mat, scale, mapping_scale=(1, 1, 1)):
    nodes = mat.node_tree.nodes
    tex = nodes.new("ShaderNodeTexCoord"); tex.location = (-900, 0)
    mapping = nodes.new("ShaderNodeMapping"); mapping.location = (-720, 0)
    mapping.inputs["Scale"].default_value = mapping_scale
    noise = nodes.new("ShaderNodeTexNoise"); noise.location = (-540, 0)
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Roughness"].default_value = 0.85
    _link(mat, tex, "Object", mapping, "Vector")
    _link(mat, mapping, "Vector", noise, "Vector")
    return noise


def add_bump(mat, noise, strength, distance=0.02):
    nodes = mat.node_tree.nodes
    bump = nodes.new("ShaderNodeBump"); bump.location = (-300, -220)
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = distance
    _link(mat, noise, "Fac", bump, "Height")
    _link(mat, bump, "Normal", nodes.get("Principled BSDF"), "Normal")


def add_roughness_variation(mat, noise, low, high):
    nodes = mat.node_tree.nodes
    ramp = nodes.new("ShaderNodeValToRGB"); ramp.location = (-300, 220)
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (low, low, low, 1)
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = (high, high, high, 1)
    _link(mat, noise, "Fac", ramp, "Fac")
    _link(mat, ramp, "Color", nodes.get("Principled BSDF"), "Roughness")


def create_materials():
    m = {}

    # Stone floor: brick-course pattern as ashlar slabs, warm grey variation.
    floor = material("Stone slab floor", (0.12, 0.11, 0.1), roughness=0.72)
    nodes = floor.node_tree.nodes
    tex = nodes.new("ShaderNodeTexCoord"); tex.location = (-1000, 200)
    mapping = nodes.new("ShaderNodeMapping"); mapping.location = (-820, 200)
    mapping.inputs["Scale"].default_value = (0.22, 0.22, 0.22)
    brick = nodes.new("ShaderNodeTexBrick"); brick.location = (-620, 200)
    brick.inputs["Scale"].default_value = 3.0
    brick.inputs["Mortar Size"].default_value = 0.01
    brick.inputs["Mortar Smooth"].default_value = 0.1
    brick.inputs["Row Height"].default_value = 0.85
    brick.inputs["Brick Width"].default_value = 1.3
    brick.inputs["Color1"].default_value = (0.14, 0.125, 0.11, 1)
    brick.inputs["Color2"].default_value = (0.105, 0.095, 0.085, 1)
    brick.inputs["Mortar"].default_value = (0.05, 0.045, 0.04, 1)
    _link(floor, tex, "Object", mapping, "Vector")
    _link(floor, mapping, "Vector", brick, "Vector")
    _link(floor, brick, "Color", nodes.get("Principled BSDF"), "Base Color")
    bump = nodes.new("ShaderNodeBump"); bump.location = (-300, -100)
    bump.inputs["Strength"].default_value = 0.3
    bump.inputs["Distance"].default_value = 0.02
    _link(floor, brick, "Fac", bump, "Height")
    _link(floor, bump, "Normal", nodes.get("Principled BSDF"), "Normal")
    m["floor"] = floor

    plaster = material("Warm plaster parapet", (0.42, 0.37, 0.3), roughness=0.85)
    add_bump(plaster, tex_noise(plaster, 6.0), 0.18, 0.03)
    m["plaster"] = plaster

    steel = material("Blackened steel", (0.045, 0.045, 0.05), metallic=0.85, roughness=0.42)
    add_roughness_variation(steel, tex_noise(steel, 8.0), 0.32, 0.55)
    m["steel"] = steel

    # Grey weathered table timber (matches the venue's grey tabletops).
    wood = material("Grey oiled timber", (0.09, 0.08, 0.075), roughness=0.5, coat=0.15)
    grain = tex_noise(wood, 3.0, (1.0, 2.8, 1.0))
    ramp = wood.node_tree.nodes.new("ShaderNodeValToRGB"); ramp.location = (-300, 260)
    ramp.color_ramp.elements[0].color = (0.055, 0.05, 0.046, 1)
    ramp.color_ramp.elements[1].color = (0.13, 0.115, 0.1, 1)
    _link(wood, grain, "Fac", ramp, "Fac")
    _link(wood, ramp, "Color", wood.node_tree.nodes.get("Principled BSDF"), "Base Color")
    m["wood"] = wood

    chair = material("Charcoal woven chair", (0.035, 0.035, 0.04), roughness=0.9)
    add_bump(chair, tex_noise(chair, 55.0), 0.4, 0.015)
    m["chair"] = chair

    # Bamboo blind: fine warm stripes.
    bamboo = material("Bamboo blind", (0.3, 0.22, 0.12), roughness=0.8)
    nodes = bamboo.node_tree.nodes
    tex = nodes.new("ShaderNodeTexCoord"); tex.location = (-900, 0)
    mapping = nodes.new("ShaderNodeMapping"); mapping.location = (-720, 0)
    mapping.inputs["Scale"].default_value = (6, 6, 6)
    wave = nodes.new("ShaderNodeTexWave"); wave.location = (-540, 0)
    wave.wave_type = "BANDS"; wave.bands_direction = "X"
    wave.inputs["Scale"].default_value = 8.0
    wave.inputs["Distortion"].default_value = 1.5
    ramp = nodes.new("ShaderNodeValToRGB"); ramp.location = (-320, 0)
    ramp.color_ramp.elements[0].color = (0.2, 0.14, 0.07, 1)
    ramp.color_ramp.elements[1].color = (0.38, 0.29, 0.16, 1)
    _link(bamboo, tex, "Object", mapping, "Vector")
    _link(bamboo, mapping, "Vector", wave, "Vector")
    _link(bamboo, wave, "Fac", ramp, "Fac")
    _link(bamboo, ramp, "Color", nodes.get("Principled BSDF"), "Base Color")
    m["bamboo"] = bamboo

    gold = material("Brushed gold sign", (0.55, 0.36, 0.14), metallic=0.92, roughness=0.3)
    m["gold"] = gold
    darkslat = material("Dark timber slats", (0.05, 0.035, 0.025), roughness=0.7)
    m["darkslat"] = darkslat
    porcelain = material("Place porcelain", (0.75, 0.72, 0.64), roughness=0.25, coat=0.4)
    m["porcelain"] = porcelain
    glass = material("Clear glazing", (0.8, 0.88, 0.92), roughness=0.05,
                     transmission=1.0, ior=1.52)
    m["glass"] = glass
    shade = material("Black pendant shade", (0.03, 0.03, 0.033), metallic=0.7, roughness=0.35)
    m["shade"] = shade
    bulb = material("PendantBulb warm LED", (0.2, 0.12, 0.05), roughness=0.4,
                    emission=(1.0, 0.62, 0.3), emission_strength=3.0)
    m["bulb"] = bulb
    speaker = material("Speaker cabinet", (0.025, 0.025, 0.028), roughness=0.6)
    m["speaker"] = speaker
    leaf = material("Planter foliage", (0.018, 0.042, 0.016), roughness=0.95)
    add_bump(leaf, tex_noise(leaf, 22.0), 0.5, 0.05)
    m["leaf"] = leaf
    pot = material("Stone planter", (0.12, 0.11, 0.1), roughness=0.8)
    m["pot"] = pot

    # Distant city: dark massing with a lit-window brick pattern for night.
    city = material("City massing night", (0.03, 0.035, 0.045), roughness=0.9)
    nodes = city.node_tree.nodes
    tex = nodes.new("ShaderNodeTexCoord"); tex.location = (-1000, 200)
    mapping = nodes.new("ShaderNodeMapping"); mapping.location = (-820, 200)
    mapping.inputs["Scale"].default_value = (0.8, 0.8, 0.8)
    brick = nodes.new("ShaderNodeTexBrick"); brick.location = (-620, 200)
    brick.inputs["Scale"].default_value = 14.0
    brick.inputs["Mortar Size"].default_value = 0.06
    brick.inputs["Row Height"].default_value = 0.45
    brick.inputs["Brick Width"].default_value = 0.5
    brick.inputs["Color1"].default_value = (0, 0, 0, 1)
    brick.inputs["Color2"].default_value = (0, 0, 0, 1)
    brick.inputs["Mortar"].default_value = (0.9, 0.62, 0.3, 1)
    _link(city, tex, "Object", mapping, "Vector")
    _link(city, mapping, "Vector", brick, "Vector")
    _link(city, brick, "Color", nodes.get("Principled BSDF"), "Emission Color")
    _set(nodes.get("Principled BSDF"), ("Emission Strength",), 0.7)
    m["city"] = city

    ground = material("Street level far below", (0.02, 0.02, 0.022), roughness=1.0)
    m["ground"] = ground
    white = material("Service cooler white", (0.62, 0.62, 0.6), roughness=0.45)
    m["white"] = white
    return m


def finish(obj, name, mat, bevel=0.0):
    obj.name = "ENV_" + name
    if mat is not None:
        obj.data.materials.append(mat)
    if bevel > 0 and obj.type == "MESH":
        mod = obj.modifiers.new("Soft edges", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        norm = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
        norm.keep_sharp = True
    if obj.type == "MESH":
        for poly in obj.data.polygons:
            poly.use_smooth = True
    return obj


def box(name, loc, dims, mat, bevel=0.015, rot_z=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, rot_z))
    obj = bpy.context.object
    obj.scale = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, mat, bevel)


def cylinder(name, radius, depth, loc, mat, bevel=0.01, vertices=32,
             radius_top=None, rot=(0, 0, 0)):
    if radius_top is None:
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(
            vertices=vertices, radius1=radius, radius2=radius_top,
            depth=depth, location=loc, rotation=rot)
    return finish(bpy.context.object, name, mat, bevel)


def rod_between(name, p1, p2, radius, mat, vertices=12):
    a, b = Vector(p1), Vector(p2)
    mid = (a + b) / 2
    direction = b - a
    length = direction.length
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=length, location=mid)
    obj = bpy.context.object
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(direction.normalized())
    return finish(obj, name, mat, 0.004)


def build_floor_and_parapet(m):
    box("Stone floor slab", (0, 0, -0.09), (W + 0.6, D + 0.6, 0.18), m["floor"], 0.02)
    # Parapet with a capped rail; entrance gap on +X.
    h = 1.05
    box("Parapet north", (0, D / 2, h / 2), (W, 0.25, h), m["plaster"], 0.02)
    box("Parapet south", (0, -D / 2, h / 2), (W, 0.25, h), m["plaster"], 0.02)
    box("Parapet west", (-W / 2, 0, h / 2), (0.25, D, h), m["plaster"], 0.02)
    box("Parapet east left", (W / 2, -3.3, h / 2), (0.25, D / 2 - 0.8, h), m["plaster"], 0.02)
    box("Parapet east right", (W / 2, 3.3, h / 2), (0.25, D / 2 - 0.8, h), m["plaster"], 0.02)
    for name, loc, dims in [
        ("Cap north", (0, D / 2, h + 0.03), (W + 0.1, 0.34, 0.06)),
        ("Cap south", (0, -D / 2, h + 0.03), (W + 0.1, 0.34, 0.06)),
        ("Cap west", (-W / 2, 0, h + 0.03), (0.34, D + 0.1, 0.06)),
    ]:
        box(name, loc, dims, m["pot"], 0.02)
    # Street plane far below (terrace sits elevated over Ambattur).
    bpy.ops.mesh.primitive_plane_add(size=220, location=(0, 0, -7.5))
    finish(bpy.context.object, "Street plane", m["ground"])


def build_pergola(m):
    xs = [-7.4, -2.5, 2.5, 7.4]
    ys = [-4.9, 0, 4.9]
    for x in xs:
        for y in ys:
            box(f"Steel post {x} {y}", (x, y, CEIL / 2), (0.14, 0.14, CEIL), m["steel"], 0.015)
    for y in ys:
        box(f"Main beam y{y}", (0, y, CEIL), (W - 0.4, 0.16, 0.24), m["steel"], 0.015)
    for x in xs:
        box(f"Cross beam x{x}", (x, 0, CEIL + 0.16), (0.14, D - 0.4, 0.18), m["steel"], 0.015)
    for i in range(7):
        y = -4.9 + i * (9.8 / 6)
        box(f"Purlin {i}", (0, y, CEIL + 0.3), (W - 0.4, 0.09, 0.1), m["steel"], 0.01)
    # Rolled bamboo blinds along the north and west edges (partly down).
    cylinder("Rolled blind north", 0.09, W - 1.4, (0, D / 2 - 0.22, 2.55), m["bamboo"],
             0.01, 24)
    box("Blind drop north", (0, D / 2 - 0.22, 2.15), (W - 1.4, 0.03, 0.7), m["bamboo"], 0.005)
    cylinder("Rolled blind west", 0.09, D - 1.4, (-W / 2 + 0.22, 0, 2.55), m["bamboo"],
             0.01, 24, rot=(math.radians(90), 0, 0))
    # Pendant lights in two rows.
    shade_positions = []
    for x in (-5.0, 0.0, 5.0):
        for y in (-2.4, 2.4):
            shade_positions.append((x, y))
            rod_between(f"Pendant cord {x} {y}", (x, y, CEIL + 0.25), (x, y, 2.42), 0.012, m["steel"])
            cylinder(f"Pendant shade {x} {y}", 0.17, 0.15, (x, y, 2.36), m["shade"],
                     0.008, 32, radius_top=0.035)
            bpy.ops.mesh.primitive_uv_sphere_add(
                segments=16, ring_count=10, radius=0.035, location=(x, y, 2.27))
            finish(bpy.context.object, f"PendantBulb {x} {y}", m["bulb"])
    return shade_positions


def build_table_setting(m, cx, cy, index):
    box(f"Table {index} top", (cx, cy, 0.74), (0.98, 0.98, 0.05), m["wood"], 0.018)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(f"Table {index} leg {sx} {sy}", (cx + sx * 0.42, cy + sy * 0.42, 0.36),
                (0.055, 0.055, 0.72), m["steel"], 0.01)
    # Two place settings: porcelain plate + folded napkin.
    for k, (ox, oy) in enumerate(((-0.24, 0.0), (0.24, 0.0))):
        cylinder(f"Plate {index}-{k}", 0.115, 0.02, (cx + ox, cy + oy, 0.775),
                 m["porcelain"], 0.006, 36)
        box(f"Napkin {index}-{k}", (cx + ox, cy + oy - 0.19, 0.775), (0.13, 0.09, 0.012),
            m["pot"], 0.008, rot_z=0.2 * (1 if k else -1))


def build_chair(m, cx, cy, angle):
    direction = Vector((math.cos(angle), math.sin(angle), 0))
    perp = Vector((-math.sin(angle), math.cos(angle), 0))
    center = Vector((cx, cy, 0)) + direction * 0.78
    q = Quaternion((0, 0, 1), angle)

    def place(name, local_loc, dims, mat, bevel=0.012, tilt=0.0):
        bpy.ops.mesh.primitive_cube_add(size=1)
        obj = bpy.context.object
        obj.scale = dims
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        world = center + q @ Vector(local_loc)
        obj.location = world
        obj.rotation_mode = "QUATERNION"
        obj.rotation_quaternion = q @ Quaternion((0, 1, 0), tilt)
        return finish(obj, name, mat, bevel)

    place("Chair seat", (0, 0, 0.45), (0.44, 0.42, 0.035), m["chair"])
    # Local +X points away from the table (sitter faces the table), so the
    # backrest sits at +X and tilts outward about local Y. Badge-style frame
    # chair like the venue's: steel posts, woven inset panel, top rail.
    for side in (-1, 1):
        place("Chair back post", (0.24, side * 0.19, 0.74), (0.035, 0.035, 0.58),
              m["steel"], bevel=0.008, tilt=0.15)
    place("Chair back panel", (0.24, 0, 0.8), (0.025, 0.36, 0.44), m["chair"], tilt=0.15)
    place("Chair top rail", (0.28, 0, 1.0), (0.045, 0.42, 0.045), m["steel"],
          bevel=0.01, tilt=0.15)
    for lx in (-0.19, 0.19):
        for ly in (-0.18, 0.18):
            world = center + q @ Vector((lx, ly, 0.225))
            cylinder("Chair leg", 0.016, 0.45, tuple(world), m["steel"], 0.004, 10)


def build_sign_wall(m):
    # Dark slat wall at the west end with gold lettering (from venue photos).
    box("Sign wall panel", (-W / 2 + 0.15, 0, 1.55), (0.18, D - 1.2, CEIL), m["speaker"], 0.02)
    slat_count = 16
    for i in range(slat_count):
        y = -4.4 + i * (8.8 / (slat_count - 1))
        box(f"Timber slat {i}", (-W / 2 + 0.28, y, 1.55), (0.06, 0.3, CEIL - 0.3),
            m["darkslat"], 0.012)
    bpy.ops.object.text_add(location=(-W / 2 + 0.36, 0, 1.95), rotation=(math.radians(90), 0, math.radians(90)))
    text = bpy.context.object
    text.data.body = "THE SKYVIEW ROOFTOP"
    text.data.align_x = "CENTER"
    text.data.align_y = "CENTER"
    text.data.size = 0.62
    text.data.extrude = 0.02
    bpy.ops.object.convert(target="MESH")
    finish(bpy.context.object, "Gold sign lettering", m["gold"], 0.004)


def build_counter_and_stage(m):
    # Timber service counter, back-east corner (from venue photos).
    box("Counter front", (6.9, 4.3, 0.52), (2.6, 0.7, 1.04), m["wood"], 0.03)
    box("Counter top", (6.9, 4.3, 1.07), (2.8, 0.9, 0.06), m["darkslat"], 0.02)
    box("Till on counter", (6.2, 4.35, 1.2), (0.42, 0.36, 0.2), m["speaker"], 0.02)
    box("Cooler unit", (5.35, 4.5, 0.45), (0.7, 0.65, 0.9), m["white"], 0.03)
    # Low stage with PA speakers, back-west corner (live-music photos).
    box("Stage platform", (-6.4, 4.0, 0.09), (2.6, 1.7, 0.18), m["darkslat"], 0.02)
    for i, (x, y) in enumerate(((-7.3, 4.6), (-5.5, 4.6))):
        box(f"Speaker stack {i}", (x, y, 0.55), (0.5, 0.45, 0.75), m["speaker"], 0.02)
        cylinder(f"Speaker cone {i}", 0.16, 0.03, (x, y - 0.24, 0.62), m["steel"],
                 0.004, 24, rot=(math.radians(90), 0, 0))
    rod_between("Mic stand pole", (-6.4, 3.6, 0.18), (-6.4, 3.6, 1.5), 0.012, m["steel"])
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=12, ring_count=8, radius=0.045, location=(-6.36, 3.58, 1.54))
    finish(bpy.context.object, "Mic head", m["speaker"])


def build_entrance(m):
    # Glazed entrance doors in the north parapet line, centre.
    box("Entrance frame left", (-1.05, D / 2, 1.2), (0.12, 0.3, 2.4), m["steel"], 0.015)
    box("Entrance frame right", (1.05, D / 2, 1.2), (0.12, 0.3, 2.4), m["steel"], 0.015)
    box("Entrance header", (0, D / 2, 2.42), (2.2, 0.3, 0.14), m["steel"], 0.015)
    box("Entrance glazing", (0, D / 2, 1.2), (1.95, 0.04, 2.3), m["glass"], 0.002)
    rod_between("Door pull left", (-0.12, D / 2 - 0.12, 0.7), (-0.12, D / 2 - 0.12, 1.5), 0.018, m["gold"])
    rod_between("Door pull right", (0.12, D / 2 - 0.12, 0.7), (0.12, D / 2 - 0.12, 1.5), 0.018, m["gold"])


def jitter_foliage(obj, seed):
    rng = random.Random(seed)
    for vertex in obj.data.vertices:
        offset = 1.0 + rng.uniform(-0.38, 0.38)
        vertex.co = Vector((vertex.co.x * offset, vertex.co.y * offset, vertex.co.z * offset))


def build_planters(m):
    spots = [(-7.0, -4.6), (7.0, -4.6), (-7.0, 1.8), (7.0, 1.8), (0, -4.7)]
    for i, (x, y) in enumerate(spots):
        along_y = abs(x) > 6.5
        box(f"Planter {i}", (x, y, 0.26), (1.5, 0.5, 0.52), m["pot"], 0.03,
            rot_z=math.radians(90) if along_y else 0.0)
        for j in range(3):
            step = -0.45 + j * 0.45
            loc = (x, y + step, 0.85) if along_y else (x + step, y, 0.85)
            bpy.ops.mesh.primitive_ico_sphere_add(
                subdivisions=3, radius=0.4, location=loc)
            obj = bpy.context.object
            obj.scale = (0.85, 1.0, 0.75) if along_y else (1.0, 0.8, 0.75)
            jitter_foliage(obj, seed=i * 10 + j)
            finish(obj, f"Foliage {i}-{j}", m["leaf"], 0.0)


def build_city(m):
    rng = random.Random(42)
    buildings = [
        (-26, 10, 10, 8, 14), (-22, -14, 9, 9, 11), (-30, -2, 12, 10, 17),
        (24, 14, 10, 9, 12), (27, -10, 9, 8, 9), (20, -24, 11, 10, 15),
        (2, 26, 12, 9, 13), (-8, 24, 9, 8, 10), (10, 28, 10, 10, 18),
        (0, -28, 13, 10, 12), (-14, -26, 10, 9, 8), (14, -27, 9, 9, 16),
        (-38, 18, 12, 10, 20), (38, 6, 12, 11, 14), (-36, -20, 11, 10, 13),
        (36, 22, 10, 9, 19),
    ]
    for i, (x, y, w, d, h) in enumerate(buildings):
        top = rng.uniform(-1.5, 4.5)
        box(f"City block {i}", (x, y, top - h / 2), (w, d, h), m["city"], 0.05)


def aim_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def setup_preview_scene(pendant_positions):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = max(1, int(os.environ.get("SKYVIEW_CYCLES_SAMPLES", "128")))
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.device = "CPU"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        for device_type in ("OPTIX", "CUDA"):
            try:
                prefs.compute_device_type = device_type
                prefs.get_devices()
                for device in prefs.devices:
                    device.use = True
                if any(d.type in {"OPTIX", "CUDA"} for d in prefs.devices):
                    scene.cycles.device = "GPU"
                    print(f"[SkyView] GPU preview: {device_type}")
                    break
            except Exception as error:
                print(f"[SkyView] {device_type} unavailable: {error}")
    except Exception as error:
        print(f"[SkyView] GPU setup failed: {error}")

    scene.render.resolution_x = 1600
    scene.render.resolution_y = 1000
    scene.render.image_settings.file_format = "PNG"
    view_transforms = {i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items}
    scene.view_settings.view_transform = "AgX" if "AgX" in view_transforms else "Filmic"
    scene.view_settings.exposure = -0.3

    world = bpy.data.worlds.new("SkyView dusk") if not bpy.data.worlds else bpy.data.worlds[0]
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.05, 0.055, 0.075, 1)
    bg.inputs["Strength"].default_value = 0.5

    def light(name, kind, loc, target, energy, color, size=None):
        data = bpy.data.lights.new(name, kind)
        data.energy = energy
        data.color = color
        if kind == "AREA" and size:
            data.shape = "DISK"
            data.size = size
        obj = bpy.data.objects.new(name, data)
        bpy.context.collection.objects.link(obj)
        obj.location = loc
        if target:
            aim_at(obj, target)
        return obj

    sun = light("Dusk sun", "SUN", (18, -14, 10), (-4, 2, 0), 1.6, (1.0, 0.62, 0.38))
    sun.data.angle = 0.06
    light("Pergola warm wash", "AREA", (0, 0, 4.4), (0, 0, 0), 550, (1.0, 0.74, 0.48), 9.0)
    for i, (x, y) in enumerate(pendant_positions[::2]):
        light(f"Pendant point {i}", "POINT", (x, y, 2.2), None, 14, (1.0, 0.66, 0.36))

    camera_data = bpy.data.cameras.new("SkyView rooftop preview camera")
    camera = bpy.data.objects.new("SkyView rooftop preview camera", camera_data)
    bpy.context.collection.objects.link(camera)
    camera.location = (7.6, -6.4, 2.1)
    aim_at(camera, (-2.0, 1.0, 1.15))
    camera_data.lens = 42
    scene.camera = camera
    return scene


def main():
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    GLB_PATH.parent.mkdir(parents=True, exist_ok=True)
    clear_scene()
    rng = random.Random(7)
    m = create_materials()

    build_floor_and_parapet(m)
    pendant_positions = build_pergola(m)
    build_sign_wall(m)
    build_entrance(m)
    build_counter_and_stage(m)
    build_planters(m)
    build_city(m)

    table_positions = [
        (x, y) for x in (-4.8, 0.0, 4.8) for y in (-3.0, 0.0, 3.0)
        if not (x == 4.8 and y == 3.0)  # counter corner stays clear
    ]
    for index, (tx, ty) in enumerate(table_positions):
        build_table_setting(m, tx, ty, index)
        for k, angle in enumerate((0.35, math.radians(115), math.radians(200), math.radians(295))):
            jitter = rng.uniform(-0.08, 0.08)
            build_chair(m, tx, ty, angle + jitter)

    scene = setup_preview_scene(pendant_positions)

    bpy.ops.object.select_all(action="DESELECT")
    export_objects = [
        obj for obj in scene.objects
        if obj.name.startswith("ENV_") and obj.type == "MESH"
    ]
    for obj in export_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = export_objects[0]
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH))
    bpy.ops.export_scene.gltf(
        filepath=str(GLB_PATH),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    scene.render.filepath = str(RENDER_PATH)
    bpy.ops.render.render(write_still=True)
    vertices = sum(len(obj.data.vertices) for obj in export_objects)
    print(f"[SkyView] Exported {len(export_objects)} meshes, {vertices} vertices.")
    print(f"[SkyView] GLB: {GLB_PATH}  preview: {RENDER_PATH}")


if __name__ == "__main__":
    main()
