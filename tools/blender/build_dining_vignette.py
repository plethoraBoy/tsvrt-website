"""
Builds an original SkyView Rooftop place-setting still life in Blender and
renders it with Cycles (GPU OptiX/CUDA when available, AgX, OIDN denoise).

Run from the repository root:
  blender -b --python tools/blender/build_dining_vignette.py

Optional environment overrides:
  SKYVIEW_CYCLES_SAMPLES     samples (default 256)
  SKYVIEW_RENDER_PERCENTAGE  preview scale, e.g. 35 for a fast check

Outputs:
  tools/blender/skyview-dining-vignette.blend   editable native source (not web-served)
  renders/3d/skyview-dining-vignette.png        production render

The web asset is a JPG copy of the render (see docs/WEBSITE_3D_PRODUCTION.md).
It is an original CGI place-setting study -- walnut, porcelain, crystal,
brass, linen and candlelight, with no food modelled -- not a documentary
representation of the venue and not a photograph of a menu dish. Procedural
sculpted food reads as cartoon at website scale, so the plate is set empty,
as before service.
"""

from __future__ import annotations

import math
import os
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
BLEND_PATH = ROOT / "tools" / "blender" / "skyview-dining-vignette.blend"
RENDER_DIR = ROOT / "renders" / "3d"
RENDER_PATH = RENDER_DIR / "skyview-dining-vignette.png"


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (
        bpy.data.meshes,
        bpy.data.curves,
        bpy.data.materials,
        bpy.data.cameras,
        bpy.data.lights,
    ):
        for datablock in list(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)


def _set(shader, names, value):
    for name in names:
        if name in shader.inputs:
            shader.inputs[name].default_value = value
            return


def material(name, color, *, metallic=0.0, roughness=0.4, coat=0.0,
             transmission=0.0, ior=1.5, sss=0.0, emission=None,
             emission_strength=0.0):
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
    if sss > 0:
        _set(shader, ("Subsurface Weight",), sss)
        if "Subsurface Radius" in shader.inputs:
            shader.inputs["Subsurface Radius"].default_value = (0.35, 0.12, 0.05)
    if emission is not None:
        _set(shader, ("Emission Color", "Emission"), (*emission, 1.0))
        _set(shader, ("Emission Strength",), emission_strength)
    return mat


def _link(mat, from_node, from_socket, to_node, to_socket):
    mat.node_tree.links.new(
        from_node.outputs[from_socket], to_node.inputs[to_socket]
    )


def add_noise(mat, prefix, scale, mapping_scale=(1, 1, 1)):
    """Object-space noise texture with mapping; returns the Noise node."""
    nodes = mat.node_tree.nodes
    tex = nodes.new("ShaderNodeTexCoord")
    tex.location = (-900, 0)
    mapping = nodes.new("ShaderNodeMapping")
    mapping.location = (-720, 0)
    mapping.inputs["Scale"].default_value = mapping_scale
    noise = nodes.new("ShaderNodeTexNoise")
    noise.location = (-540, 0)
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Roughness"].default_value = 0.85
    _link(mat, tex, "Object", mapping, "Vector")
    _link(mat, mapping, "Vector", noise, "Vector")
    return noise


def add_bump(mat, noise, strength, distance=0.02):
    nodes = mat.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    bump = nodes.new("ShaderNodeBump")
    bump.location = (-300, -200)
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = distance
    _link(mat, noise, "Fac", bump, "Height")
    _link(mat, bump, "Normal", shader, "Normal")


def add_roughness_variation(mat, noise, low, high):
    nodes = mat.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.location = (-300, 200)
    elements = ramp.color_ramp.elements
    elements[0].position, elements[0].color = 0.0, (low, low, low, 1)
    elements[1].position, elements[1].color = 1.0, (high, high, high, 1)
    _link(mat, noise, "Fac", ramp, "Fac")
    _link(mat, ramp, "Color", shader, "Roughness")


def make_walnut():
    """Wave-grain walnut: distorted bands driving base colour and roughness."""
    mat = material("Dark oiled walnut", (0.035, 0.018, 0.009), roughness=0.48, coat=0.12)
    nodes = mat.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    # Mottled noise grain reads as oiled wood at website scale; regular wave
    # bands zebra-stripe under close inspection.
    grain = add_noise(mat, "walnut grain", 3.0, (1.0, 2.6, 1.0))
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.location = (-320, 300)
    elements = ramp.color_ramp.elements
    elements[0].position, elements[0].color = 0.0, (0.019, 0.010, 0.005, 1)
    elements[1].position, elements[1].color = 1.0, (0.05, 0.028, 0.013, 1)
    _link(mat, grain, "Fac", ramp, "Fac")
    _link(mat, ramp, "Color", shader, "Base Color")
    add_roughness_variation(mat, add_noise(mat, "grain", 7.0), 0.38, 0.58)
    return mat


def finish_object(obj, name, mat, bevel=0.0):
    obj.name = name
    if mat is not None:
        obj.data.materials.append(mat)
    if bevel > 0 and obj.type == "MESH":
        modifier = obj.modifiers.new("Soft manufactured edges", "BEVEL")
        modifier.width = bevel
        modifier.segments = 4
        normal = obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
        normal.keep_sharp = True
    if obj.type == "MESH":
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
    return obj


def cylinder(name, radius, depth, location, mat, bevel=0.02, vertices=96):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=location
    )
    return finish_object(bpy.context.object, name, mat, bevel)


def sphere(name, location, scale, mat, segments=32, rings=20):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments, ring_count=rings, radius=1, location=location
    )
    obj = bpy.context.object
    obj.scale = scale
    return finish_object(obj, name, mat)


def cube(name, location, scale, mat, bevel=0.025, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location, rotation=rotation)
    obj = bpy.context.object
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish_object(obj, name, mat, bevel)


def torus(name, major_radius, minor_radius, location, mat):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=128,
        minor_segments=16,
        major_radius=major_radius,
        minor_radius=minor_radius,
        location=location,
    )
    return finish_object(bpy.context.object, name, mat)


def lathe(name, profile, location, mat, segments=72, thickness=0.008):
    vertices, faces = [], []
    for radius, height in profile:
        for index in range(segments):
            angle = (2.0 * math.pi * index) / segments
            vertices.append(
                (math.cos(angle) * radius, math.sin(angle) * radius, height)
            )
    for ring in range(len(profile) - 1):
        for index in range(segments):
            cur = ring * segments + index
            nxt = ring * segments + ((index + 1) % segments)
            faces.append((cur, nxt, nxt + segments, cur + segments))
    mesh = bpy.data.meshes.new(name + "_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    if thickness > 0:
        solidify = obj.modifiers.new("Wall thickness", "SOLIDIFY")
        solidify.thickness = thickness
    bevel = obj.modifiers.new("Polished edges", "BEVEL")
    bevel.width = 0.003
    bevel.segments = 3
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    return obj


def aim_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def area_light(name, location, target, energy, color, size, shape="DISK", size_y=1.0):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.color = color
    data.shape = shape
    data.size = size
    if shape == "RECTANGLE":
        data.size_y = size_y
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    aim_at(obj, target)
    return obj


def point_light(name, location, energy, color, radius=0.03):
    data = bpy.data.lights.new(name, "POINT")
    data.energy = energy
    data.color = color
    data.shadow_soft_size = radius
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    return obj


def create_materials():
    walnut = make_walnut()

    brass = material("Brushed champagne brass", (0.52, 0.33, 0.13),
                     metallic=0.9, roughness=0.3)
    add_roughness_variation(
        brass, add_noise(brass, "brush", 4.0, (1.0, 18.0, 1.0)), 0.2, 0.38
    )

    linen = material("Charcoal woven linen", (0.085, 0.07, 0.055), roughness=0.96)
    add_bump(linen, add_noise(linen, "weave", 40.0), 0.5, 0.03)

    porcelain = material("Warm white porcelain", (0.64, 0.6, 0.51),
                         roughness=0.27, coat=0.35)
    add_bump(porcelain, add_noise(porcelain, "micro", 60.0), 0.05, 0.004)

    crystal = material("Clear crystal", (0.85, 0.9, 0.96), roughness=0.03,
                       transmission=1.0, ior=1.52, coat=0.3)
    water = material("Still water", (0.9, 0.94, 0.97), roughness=0.02,
                     transmission=1.0, ior=1.33)
    candle = material("Ivory beeswax", (0.7, 0.6, 0.45), roughness=0.65, sss=0.4)
    add_bump(candle, add_noise(candle, "wax", 28.0), 0.12, 0.008)
    flame = material("Candle flame", (0.25, 0.05, 0.005), roughness=0.4,
                     emission=(1.0, 0.22, 0.02), emission_strength=12.0)
    steel = material("Satin cutlery steel", (0.6, 0.64, 0.66),
                     metallic=0.95, roughness=0.24)
    add_roughness_variation(
        steel, add_noise(steel, "brush", 4.0, (1.0, 14.0, 1.0)), 0.16, 0.32
    )
    stone = material("Warm charcoal stone floor", (0.055, 0.045, 0.038),
                     roughness=0.85)
    add_bump(stone, add_noise(stone, "stone", 9.0), 0.3, 0.05)

    return {
        "walnut": walnut, "brass": brass, "linen": linen,
        "porcelain": porcelain, "crystal": crystal, "water": water,
        "candle": candle, "flame": flame, "steel": steel, "stone": stone,
    }


def build_table(m):
    cylinder("Walnut tabletop", 1.55, 0.15, (0, 0, 0), m["walnut"], 0.045)
    torus("Brass table reveal", 1.535, 0.018, (0, 0, 0.025), m["brass"])
    cylinder("Pedestal column", 0.24, 1.62, (0, 0, -0.87), m["walnut"], 0.05)
    cylinder("Weighted pedestal foot", 0.54, 0.12, (0, 0, -1.73), m["walnut"], 0.035)
    # Ground that catches contact shadow and grounds the composition.
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -1.79))
    finish_object(bpy.context.object, "Charcoal stone floor", m["stone"])

    cylinder("Woven linen placemat", 0.72, 0.022, (0, 0, 0.09), m["linen"], 0.012)
    # Lathe-turned plates: flat well, groove, rising rim, real wall thickness.
    plate_profile = [
        (0.0, 0.0), (0.28, 0.0), (0.33, 0.012), (0.36, 0.02),
        (0.42, 0.045), (0.49, 0.078), (0.52, 0.096), (0.515, 0.1),
    ]
    lathe("Porcelain dinner plate", plate_profile, (0, 0, 0.1),
          m["porcelain"], thickness=0.012)
    side_profile = [(r * 0.62, h * 0.8) for r, h in plate_profile]
    lathe("Porcelain side plate", side_profile, (-0.09, 0.07, 0.135),
          m["porcelain"], thickness=0.01)
    torus("Hand-finished plate rim", 0.495, 0.007, (0, 0, 0.188), m["brass"])


def build_glassware(m):
    # Open rims: no centre pole point (a pole fans smooth shading into a star).
    lathe(
        "Stemmed crystal glass",
        [(0.0, 0.0), (0.15, 0.0), (0.17, 0.025), (0.15, 0.055),
         (0.035, 0.085), (0.023, 0.39), (0.08, 0.45), (0.17, 0.54),
         (0.19, 0.69), (0.185, 0.78), (0.175, 0.8)],
        (0.82, 0.38, 0.08),
        m["crystal"],
        thickness=0.01,
    )
    lathe(
        "Water tumbler",
        [(0.0, 0.0), (0.105, 0.0), (0.11, 0.02), (0.128, 0.3),
         (0.133, 0.34)],
        (0.44, -0.56, 0.08),
        m["crystal"],
        thickness=0.006,
    )
    cylinder("Water in tumbler", 0.11, 0.12, (0.44, -0.56, 0.16),
             m["water"], 0.004, 64)


def build_candle_and_cutlery(m):
    cylinder("Brass candle cup", 0.125, 0.075, (-0.85, 0.28, 0.12), m["brass"], 0.016, 64)
    cylinder("Ivory candle", 0.058, 0.35, (-0.85, 0.28, 0.33), m["candle"], 0.012, 48)
    sphere("Candle flame", (-0.85, 0.28, 0.54), (0.018, 0.018, 0.056), m["flame"])
    cube("Candle wick", (-0.85, 0.28, 0.53), (0.007, 0.007, 0.035), m["steel"], 0.002)
    point_light("Candle glow", (-0.85, 0.28, 0.56), 5.0, (1.0, 0.62, 0.3), 0.05)

    # Fork (handle + four tines) left of the plate, aligned with its centre.
    cube("Fork handle", (-0.68, -0.06, 0.108), (0.04, 0.4, 0.011), m["steel"], 0.016)
    for tine in range(4):
        cube(f"Fork tine {tine + 1}", (-0.725 + tine * 0.03, 0.21, 0.108),
             (0.008, 0.14, 0.009), m["steel"], 0.003)

    # Knife right of the plate; spoon far right.
    cube("Knife handle", (0.62, -0.04, 0.112), (0.045, 0.3, 0.017), m["brass"], 0.018)
    cube("Knife blade", (0.62, 0.22, 0.108), (0.05, 0.2, 0.011), m["steel"], 0.011)
    cube("Spoon handle", (0.74, -0.06, 0.108), (0.035, 0.38, 0.01), m["steel"], 0.014)
    sphere("Spoon bowl", (0.74, 0.17, 0.11), (0.055, 0.085, 0.016), m["steel"])

    # Folded napkin in front-left of the plate, two soft layers.
    cube("Folded ivory napkin", (-0.42, -0.66, 0.088), (0.26, 0.36, 0.016),
         m["linen"], 0.02, rotation=(0, 0, math.radians(12)))
    cube("Napkin top fold", (-0.41, -0.65, 0.104), (0.22, 0.28, 0.014),
         m["linen"], 0.018, rotation=(0, 0, math.radians(8)))


def setup_scene():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    cycles = scene.cycles
    cycles.samples = max(1, int(os.environ.get("SKYVIEW_CYCLES_SAMPLES", "256")))
    cycles.use_denoising = True
    cycles.denoiser = "OPENIMAGEDENOISE"
    cycles.use_adaptive_sampling = True
    cycles.adaptive_threshold = 0.02
    cycles.max_bounces = 8
    cycles.transmission_bounces = 8
    cycles.transparent_max_bounces = 8
    scene.render.resolution_x = 2400
    scene.render.resolution_y = 1600
    scene.render.resolution_percentage = min(
        100, max(10, int(os.environ.get("SKYVIEW_RENDER_PERCENTAGE", "100")))
    )
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False

    view_transforms = {
        item.identifier
        for item in scene.view_settings.bl_rna.properties["view_transform"].enum_items
    }
    scene.view_settings.view_transform = (
        "AgX" if "AgX" in view_transforms else "Filmic"
    )
    looks = {
        item.identifier
        for item in scene.view_settings.bl_rna.properties["look"].enum_items
    }
    if "AgX - Medium High Contrast" in looks:
        scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = -0.55
    scene.view_settings.gamma = 1.0

    world = bpy.data.worlds.new("SkyView warm night") if not bpy.data.worlds else bpy.data.worlds[0]
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.012, 0.01, 0.008, 1)
    background.inputs["Strength"].default_value = 0.18

    area_light("Warm key softbox", (1.6, -2.6, 4.2), (0, 0, 0.1), 480, (1.0, 0.78, 0.52), 4.5)
    area_light("Cool skyline rim", (-3.2, 1.6, 2.6), (0, 0, 0.1), 180, (0.55, 0.68, 0.82), 3.0)
    area_light("Champagne strip", (2.8, 1.4, 2.2), (0, 0, 0.2), 260, (1.0, 0.84, 0.6), 2.5, "RECTANGLE", 0.7)
    area_light("Front fill", (-0.4, -3.8, 1.8), (0, 0, 0.1), 70, (0.9, 0.88, 0.84), 2.2)

    camera_data = bpy.data.cameras.new("SkyView place-setting camera")
    camera = bpy.data.objects.new("SkyView place-setting camera", camera_data)
    bpy.context.collection.objects.link(camera)
    camera.location = (1.85, -3.9, 2.1)
    aim_at(camera, (0, 0.02, 0.24))
    camera_data.lens = 85
    scene.camera = camera
    camera_data.dof.use_dof = True
    camera_data.dof.focus_object = bpy.data.objects.get("Porcelain dinner plate")
    camera_data.dof.aperture_fstop = 2.8

    # Use NVIDIA OptiX/CUDA when Blender exposes a compatible device.
    cycles.device = "CPU"
    try:
        preferences = bpy.context.preferences.addons["cycles"].preferences
        gpu_ready = False
        for device_type in ("OPTIX", "CUDA"):
            try:
                preferences.compute_device_type = device_type
                preferences.get_devices()
                devices = list(preferences.devices)
                for device in devices:
                    device.use = True
                if any(device.type in {"OPTIX", "CUDA"} for device in devices):
                    cycles.device = "GPU"
                    gpu_ready = True
                    print(f"[SkyView Blender] GPU rendering enabled: {device_type}")
                    break
            except Exception as error:
                print(f"[SkyView Blender] {device_type} unavailable: {error}")
        if not gpu_ready:
            print("[SkyView Blender] No supported NVIDIA device detected; using CPU.")
    except Exception as error:
        print(f"[SkyView Blender] Could not initialise GPU settings: {error}")

    return scene


def main():
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    BLEND_PATH.parent.mkdir(parents=True, exist_ok=True)
    clear_scene()

    materials = create_materials()
    build_table(materials)
    build_glassware(materials)
    build_candle_and_cutlery(materials)
    scene = setup_scene()

    scene.render.filepath = str(RENDER_PATH)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH))
    bpy.ops.render.render(write_still=True)
    print("[SkyView Blender] Wrote .blend and Cycles render.")


if __name__ == "__main__":
    main()
