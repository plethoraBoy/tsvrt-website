"""
Builds an original SkyView Rooftop dining-table vignette in Blender.

Run from the repository root:
  blender -b --python tools/blender/build_dining_vignette.py

Outputs:
  public/assets/3d/skyview-dining-vignette.blend
  public/assets/3d/skyview-dining-vignette.glb
  renders/3d/skyview-dining-vignette.png

The generated asset is an art-directed 3D dining vignette, not a documentary
representation of the venue or a photograph of a menu dish.
"""

from __future__ import annotations

import json
import math
import os
from pathlib import Path

import bpy
from mathutils import Euler, Vector


ROOT = Path(__file__).resolve().parents[2]
ASSET_DIR = ROOT / "public" / "assets" / "3d"
RENDER_DIR = ROOT / "renders" / "3d"
BLEND_PATH = ASSET_DIR / "skyview-dining-vignette.blend"
GLB_PATH = ASSET_DIR / "skyview-dining-vignette.glb"
RENDER_PATH = RENDER_DIR / "skyview-dining-vignette.png"

ASSET_PREFIX = "SKYVIEW_ASSET_"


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


def material(
    name: str,
    color: tuple[float, float, float],
    *,
    metallic: float = 0.0,
    roughness: float = 0.4,
    coat: float = 0.0,
    transmission: float = 0.0,
    emission: tuple[float, float, float] | None = None,
    emission_strength: float = 0.0,
):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1.0)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1.0)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness

    coat_socket = "Coat Weight" if "Coat Weight" in shader.inputs else "Clearcoat"
    transmission_socket = (
        "Transmission Weight"
        if "Transmission Weight" in shader.inputs
        else "Transmission"
    )
    if coat_socket in shader.inputs:
        shader.inputs[coat_socket].default_value = coat
    if transmission_socket in shader.inputs:
        shader.inputs[transmission_socket].default_value = transmission
    if emission is not None:
        emission_socket = (
            "Emission Color" if "Emission Color" in shader.inputs else "Emission"
        )
        if emission_socket in shader.inputs:
            shader.inputs[emission_socket].default_value = (*emission, 1.0)
        if "Emission Strength" in shader.inputs:
            shader.inputs["Emission Strength"].default_value = emission_strength
    return mat


def finish_object(obj, name: str, mat, bevel: float = 0.0):
    obj.name = ASSET_PREFIX + name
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
        vertices=vertices,
        radius=radius,
        depth=depth,
        location=location,
    )
    return finish_object(bpy.context.object, name, mat, bevel)


def sphere(name, location, scale, mat, segments=32, rings=20):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments,
        ring_count=rings,
        radius=1,
        location=location,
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


def lathe(name, profile, location, mat, segments=64, thickness=0.008):
    vertices = []
    faces = []
    for radius, height in profile:
        for index in range(segments):
            angle = (2.0 * math.pi * index) / segments
            vertices.append(
                (
                    math.cos(angle) * radius,
                    math.sin(angle) * radius,
                    height,
                )
            )

    for ring in range(len(profile) - 1):
        for index in range(segments):
            current = ring * segments + index
            next_index = ring * segments + ((index + 1) % segments)
            faces.append(
                (
                    current,
                    next_index,
                    next_index + segments,
                    current + segments,
                )
            )

    mesh = bpy.data.meshes.new(ASSET_PREFIX + name + "_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    mesh.update()
    obj = bpy.data.objects.new(ASSET_PREFIX + name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = location

    if thickness > 0:
        solidify = obj.modifiers.new("Glass wall thickness", "SOLIDIFY")
        solidify.thickness = thickness
    bevel = obj.modifiers.new("Polished glass edges", "BEVEL")
    bevel.width = 0.004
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


def build_table(materials):
    walnut = materials["walnut"]
    brass = materials["brass"]
    linen = materials["linen"]
    porcelain = materials["porcelain"]

    cylinder("Walnut tabletop", 1.55, 0.15, (0, 0, 0), walnut, 0.045)
    torus("Brass table reveal", 1.535, 0.018, (0, 0, 0.025), brass)
    cylinder("Pedestal column", 0.24, 1.62, (0, 0, -0.87), walnut, 0.05)
    cylinder("Weighted pedestal foot", 0.54, 0.12, (0, 0, -1.73), walnut, 0.035)

    cylinder("Woven linen placemat", 0.72, 0.022, (0, 0, 0.09), linen, 0.012)
    cylinder("Porcelain dinner plate", 0.52, 0.055, (0, 0, 0.135), porcelain, 0.025)
    torus("Hand-finished plate rim", 0.49, 0.009, (0, 0, 0.166), brass)


def build_food(materials):
    prawn = materials["prawn"]
    prawn_highlight = materials["prawn_highlight"]
    herb = materials["herb"]
    garnish = materials["garnish"]

    # Segmented curved bodies create an original illustrative seafood study.
    for prawn_index in range(3):
        angle = (2 * math.pi * prawn_index) / 3
        for segment in range(6):
            t = segment / 5
            x = -0.25 + t * 0.5
            z = math.sin(t * math.pi) * 0.11
            local = Vector((x, z, 0.0))
            local.rotate(Euler((0.0, 0.0, angle), "XYZ"))
            scale = (0.075, 0.052, 0.065) if segment in (0, 5) else (0.09, 0.06, 0.074)
            sphere(
                f"Prawn_{prawn_index + 1}_segment_{segment + 1}",
                (local.x, local.y + 0.22, 0.19),
                scale,
                prawn_highlight if segment in (1, 4) else prawn,
            )

    # Small herb leaves and warm citrus/garnish accents; intentionally not
    # represented as a specific menu photograph or exact plated recipe.
    for index in range(7):
        angle = index * (math.pi * 2 / 7)
        x = math.cos(angle) * 0.27
        y = math.sin(angle) * 0.27 + 0.22
        leaf = sphere(
            f"Fresh herb leaf {index + 1}",
            (x, y, 0.19),
            (0.075, 0.035, 0.018),
            herb,
        )
        leaf.rotation_euler.z = angle + 0.4

    sphere("Citrus garnish", (0.22, 0.18, 0.19), (0.065, 0.065, 0.025), garnish)
    sphere("Pepper garnish", (-0.24, 0.18, 0.19), (0.04, 0.04, 0.018), materials["pepper"])


def build_glassware(materials):
    glass = materials["crystal"]
    liquid = materials["amber"]

    lathe(
        "Stemmed crystal glass",
        [
            (0.00, 0.00),
            (0.15, 0.00),
            (0.17, 0.025),
            (0.15, 0.055),
            (0.035, 0.085),
            (0.023, 0.39),
            (0.08, 0.45),
            (0.17, 0.54),
            (0.19, 0.69),
            (0.18, 0.78),
            (0.17, 0.80),
            (0.00, 0.80),
        ],
        (0.93, -0.28, 0.16),
        glass,
        thickness=0.012,
    )
    cylinder("Amber drink surface", 0.15, 0.012, (0.93, -0.28, 0.54), liquid, 0.004, 64)


def build_candle_and_cutlery(materials):
    brass = materials["brass"]
    candle = materials["candle"]
    flame = materials["flame"]
    steel = materials["steel"]
    linen = materials["linen"]

    cylinder("Brass candle cup", 0.125, 0.075, (-0.94, -0.27, 0.16), brass, 0.016, 64)
    cylinder("Ivory candle", 0.058, 0.35, (-0.94, -0.27, 0.365), candle, 0.012, 48)
    sphere("Warm candle flame", (-0.94, -0.27, 0.56), (0.028, 0.028, 0.075), flame)
    cube("Candle wick", (-0.94, -0.27, 0.56), (0.008, 0.008, 0.04), steel, 0.002)

    # Fork handle and tines.
    cube("Fork handle", (-0.78, 0.32, 0.18), (0.045, 0.42, 0.012), steel, 0.018)
    for tine in range(4):
        cube(
            f"Fork tine {tine + 1}",
            (-0.83 + tine * 0.034, 0.55, 0.18),
            (0.009, 0.15, 0.01),
            steel,
            0.004,
        )

    # Knife handle and blade.
    cube("Knife handle", (0.77, 0.33, 0.18), (0.05, 0.32, 0.018), brass, 0.02)
    cube("Knife blade", (0.77, 0.59, 0.18), (0.055, 0.22, 0.012), steel, 0.012)

    napkin = cube(
        "Folded ivory napkin",
        (0.34, 0.55, 0.175),
        (0.28, 0.4, 0.018),
        linen,
        0.025,
        rotation=(0, 0, math.radians(-16)),
    )
    napkin.location.z += 0.015


def setup_scene():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = max(1, int(os.environ.get("SKYVIEW_CYCLES_SAMPLES", "96")))
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 1200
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
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0

    world = bpy.data.worlds.new("SkyView midnight studio") if not bpy.data.worlds else bpy.data.worlds[0]
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.018, 0.022, 0.028, 1)
    background.inputs["Strength"].default_value = 0.22

    area_light("Warm key softbox", (1.5, -2.8, 4.5), (0, 0, 0), 720, (1.0, 0.76, 0.5), 4.0)
    area_light("Cool skyline rim", (-3.2, 1.8, 2.7), (0, 0, 0.1), 520, (0.53, 0.68, 0.83), 3.0)
    area_light("Champagne strip", (2.8, 1.6, 2.2), (0, 0, 0.2), 360, (1.0, 0.82, 0.58), 2.5, "RECTANGLE", 0.7)
    area_light("Front fill", (-0.4, -4.0, 1.8), (0, 0, 0.1), 180, (0.88, 0.87, 0.82), 2.0)

    camera_data = bpy.data.cameras.new("SkyView dining vignette camera")
    camera = bpy.data.objects.new("SkyView dining vignette camera", camera_data)
    bpy.context.collection.objects.link(camera)
    camera.location = (3.35, -4.9, 3.25)
    aim_at(camera, (0, 0, -0.08))
    camera_data.lens = 55
    scene.camera = camera
    camera_data.dof.use_dof = True
    camera_data.dof.focus_object = bpy.data.objects.get(ASSET_PREFIX + "Porcelain dinner plate")
    camera_data.dof.aperture_fstop = 5.6

    # Use NVIDIA OptiX/CUDA when Blender exposes a compatible device.
    scene.cycles.device = "CPU"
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
                    scene.cycles.device = "GPU"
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


def create_materials():
    return {
        "walnut": material("Dark oiled walnut", (0.095, 0.043, 0.022), roughness=0.31, coat=0.28),
        "brass": material("Brushed champagne brass", (0.54, 0.34, 0.13), metallic=0.82, roughness=0.24),
        "linen": material("Natural ivory linen", (0.58, 0.51, 0.4), roughness=0.92),
        "porcelain": material("Warm white porcelain", (0.82, 0.78, 0.68), roughness=0.17, coat=0.48),
        "prawn": material("Roasted prawn shell", (0.48, 0.13, 0.055), roughness=0.31, coat=0.42),
        "prawn_highlight": material("Prawn shell highlights", (0.79, 0.31, 0.11), roughness=0.3, coat=0.5),
        "herb": material("Fresh herb green", (0.08, 0.17, 0.055), roughness=0.7),
        "garnish": material("Citrus gold", (0.82, 0.48, 0.08), roughness=0.48),
        "pepper": material("Pepper accent", (0.16, 0.07, 0.035), roughness=0.8),
        "crystal": material("Clear optical crystal", (0.72, 0.82, 0.9), roughness=0.045, transmission=0.92, coat=0.45),
        "amber": material("Amber beverage", (0.36, 0.12, 0.025), roughness=0.12, transmission=0.22),
        "candle": material("Ivory candle wax", (0.86, 0.77, 0.62), roughness=0.8),
        "flame": material("Candle flame emission", (1.0, 0.48, 0.12), roughness=0.3, emission=(1.0, 0.28, 0.045), emission_strength=4.0),
        "steel": material("Satin cutlery steel", (0.62, 0.66, 0.68), metallic=0.94, roughness=0.19),
    }


def main():
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    clear_scene()

    materials = create_materials()
    build_table(materials)
    build_food(materials)
    build_glassware(materials)
    build_candle_and_cutlery(materials)
    scene = setup_scene()

    # Keep the camera, world and lights in the native .blend. Export only the
    # named production asset meshes to GLB for the web runtime.
    bpy.ops.object.select_all(action="DESELECT")
    export_objects = [
        obj for obj in scene.objects
        if obj.name.startswith(ASSET_PREFIX) and obj.type in {"MESH", "CURVE"}
    ]
    for obj in export_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = export_objects[0] if export_objects else None

    scene.render.filepath = str(RENDER_PATH)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH))
    bpy.ops.export_scene.gltf(
        filepath=str(GLB_PATH),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_materials="EXPORT",
    )

    bpy.ops.render.render(write_still=True)

    manifest = {
        "asset": "skyview-dining-vignette",
        "source": str(BLEND_PATH.relative_to(ROOT)),
        "webModel": str(GLB_PATH.relative_to(ROOT)),
        "preview": str(RENDER_PATH.relative_to(ROOT)),
        "objectCount": len(export_objects),
        "renderEngine": "Cycles",
        "samples": scene.cycles.samples,
        "gpuRequested": scene.cycles.device == "GPU",
        "externalAssets": [],
        "representation": "Original art-directed 3D dining vignette; not documentary venue photography or a menu photograph.",
    }
    (ASSET_DIR / "manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n",
        encoding="utf-8",
    )
    print("[SkyView Blender] Wrote .blend, .glb, render and manifest.")


if __name__ == "__main__":
    main()
