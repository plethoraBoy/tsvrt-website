"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { cn } from "@/utils/utils";
import { gsap, registerGsap } from "@/lib/gsap";

/**
 * Interactive model of the SkyView rooftop, modelled in Blender from the
 * venue's own photographs and film (tools/blender/build_rooftop_environment.py).
 * It is an illustrative environment, not a measured survey of the premises.
 * Visitors can orbit freely, jump to viewpoints, tap gold hotspots for
 * details, and switch the time of day. The static film frame behind the
 * canvas is the fallback on devices without WebGL or while loading.
 */

const MODEL_URL = "/assets/3d/skyview-rooftop.glb";

type AtmosphereId = "day" | "sunset" | "evening" | "night";

const ATMOSPHERES: Record<
  AtmosphereId,
  {
    label: string;
    sky: string;
    fog: [string, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    sunColor: string;
    sunIntensity: number;
    sunPosition: [number, number, number];
    pendantIntensity: number;
    bulbEmissive: number;
    exposure: number;
  }
> = {
  day: {
    label: "Day",
    sky: "#a8bfeb",
    fog: ["#bacdf0", 45, 130],
    hemiSky: "#dce8fb",
    hemiGround: "#8a7a66",
    hemiIntensity: 0.95,
    sunColor: "#fff4e0",
    sunIntensity: 2.6,
    sunPosition: [14, 20, 8],
    pendantIntensity: 0,
    bulbEmissive: 0.12,
    exposure: 1.0,
  },
  sunset: {
    label: "Sunset",
    sky: "#e58a63",
    fog: ["#e59a70", 28, 95],
    hemiSky: "#f6c79b",
    hemiGround: "#5c4a3a",
    hemiIntensity: 0.55,
    sunColor: "#ff9448",
    sunIntensity: 2.4,
    sunPosition: [-17, 4.5, 9],
    pendantIntensity: 7,
    bulbEmissive: 2.4,
    exposure: 1.05,
  },
  evening: {
    label: "Evening",
    sky: "#2b3359",
    fog: ["#2b3359", 30, 100],
    hemiSky: "#9aa7d6",
    hemiGround: "#3a3128",
    hemiIntensity: 0.4,
    sunColor: "#8ba0cc",
    sunIntensity: 0.55,
    sunPosition: [-10, 13, -6],
    pendantIntensity: 11,
    bulbEmissive: 3.2,
    exposure: 1.12,
  },
  night: {
    label: "Night",
    sky: "#070b1f",
    fog: ["#070b1f", 24, 85],
    hemiSky: "#3a4670",
    hemiGround: "#14102B",
    hemiIntensity: 0.28,
    sunColor: "#93a7d4",
    sunIntensity: 0.35,
    sunPosition: [-8, 14, -10],
    pendantIntensity: 14,
    bulbEmissive: 3.8,
    exposure: 1.18,
  },
};

type ViewPreset = {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
};

const VIEW_PRESETS: ViewPreset[] = [
  { id: "overview", label: "Overview", position: [11, 6.5, 12.5], target: [0, 0.8, 0] },
  { id: "tables", label: "Rooftop tables", position: [5.4, 2.3, 6.2], target: [-1.2, 0.8, -0.6] },
  { id: "sign", label: "Sign wall", position: [-2.2, 1.9, 4.2], target: [-7.9, 1.7, 0] },
  { id: "wide", label: "From the edge", position: [0, 3.4, 12], target: [0, 1.1, 0] },
];

type Hotspot = {
  id: string;
  title: string;
  body: string;
  position: [number, number, number];
  presetId: string;
};

const HOTSPOTS: Hotspot[] = [
  {
    id: "dining",
    title: "Rooftop dining",
    body: "Square tables for two or twelve under the pergola, set for five cuisines from the kitchen below.",
    position: [0, 1.45, 0],
    presetId: "tables",
  },
  {
    id: "sign",
    title: "The sign wall",
    body: "Gold lettering on dark timber at the west end of the terrace — the backdrop for celebration photos.",
    position: [-7.3, 2.1, 0],
    presetId: "sign",
  },
  {
    id: "music",
    title: "Live music corner",
    body: "On music nights the band sets up by the stage corner, and the whole rooftop listens with dinner.",
    position: [-6.4, 1.6, -4.0],
    presetId: "overview",
  },
  {
    id: "banquet",
    title: "Banquet & counter",
    body: "The service counter serves the banquet floor beside the rooftop — birthdays, launches and private parties.",
    position: [6.9, 1.5, -4.3],
    presetId: "tables",
  },
  {
    id: "entrance",
    title: "City views",
    body: "The parapet looks out over Ambattur. Golden hour up here, then the city lights take over.",
    position: [0, 1.5, -5.2],
    presetId: "wide",
  },
];

/** Procedural stone-slab floor texture (Blender node patterns do not export to GLB). */
function makeStoneFloorTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#57504a";
  ctx.fillRect(0, 0, 1024, 1024);
  const tones = ["#6a625a", "#60584f", "#655d54", "#5a534c"];
  const slab = 512;
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col < 3; col++) {
      const offset = row % 2 ? slab / 2 : 0;
      ctx.fillStyle = tones[Math.abs(row * 3 + col) % tones.length];
      ctx.fillRect(col * slab + offset, row * slab, slab, slab);
    }
  }
  for (let i = 0; i < 9000; i++) {
    const alpha = Math.random() * 0.09;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,250,240,${alpha})` : `rgba(20,16,12,${alpha})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
  }
  ctx.strokeStyle = "#3b362f";
  ctx.lineWidth = 7;
  for (let i = 0; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(0, i * slab); ctx.lineTo(1024, i * slab); ctx.stroke();
  }
  for (let row = 0; row < 2; row++) {
    const offset = row % 2 ? slab / 2 : 0;
    for (let col = -1; col < 3; col++) {
      ctx.beginPath();
      ctx.moveTo(col * slab + offset, row * slab);
      ctx.lineTo(col * slab + offset, row * slab + slab);
      ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Procedural bamboo-blind texture. */
function makeBambooTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const stripes = ["#8a6a45", "#77593a", "#83653f", "#6f5436"];
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = stripes[(x / 16) % stripes.length];
    ctx.fillRect(x, 0, 16, 512);
  }
  ctx.fillStyle = "rgba(46,32,18,0.55)";
  for (let y = 42; y < 512; y += 86) {
    ctx.fillRect(0, y, 512, 5);
  }
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = `rgba(30,20,10,${Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(7, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function Model({
  atmosphere,
  onReady,
}: {
  atmosphere: (typeof ATMOSPHERES)[AtmosphereId];
  onReady: () => void;
}) {
  const { scene } = useGLTF(MODEL_URL);
  const bulbMaterials = useRef<THREE.MeshStandardMaterial[]>([]);

  useEffect(() => {
    const floorTexture = makeStoneFloorTexture();
    const bambooTexture = makeBambooTexture();
    const bulbs: THREE.MeshStandardMaterial[] = [];
    const cityMaterials = new Set<THREE.Material>();
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const mesh = object;
      const name = mesh.name;
      mesh.castShadow = !name.includes("Street plane");
      mesh.receiveShadow = true;
      if (name.includes("Street plane")) mesh.receiveShadow = false;
      // The surrounding blocks ship near-white; knock them back to a warm
      // silhouette so the rooftop stays the lit subject in every atmosphere.
      const meshMaterials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      meshMaterials.forEach((material) => {
        if (material?.name.includes("City massing")) cityMaterials.add(material);
      });
      if (name.includes("Stone floor slab")) {
        mesh.material = new THREE.MeshStandardMaterial({
          map: floorTexture,
          roughness: 0.72,
          metalness: 0.02,
        });
        mesh.castShadow = false;
      }
      if (name.includes("Blind") || name.includes("blind")) {
        mesh.material = new THREE.MeshStandardMaterial({
          map: bambooTexture,
          roughness: 0.9,
          metalness: 0,
        });
      }
      const material = mesh.material as THREE.MeshStandardMaterial;
      if (name.includes("PendantBulb") && material && "emissiveIntensity" in material) {
        if (!bulbs.includes(material)) bulbs.push(material);
      }
    });
    cityMaterials.forEach((material) => {
      const standard = material as THREE.MeshStandardMaterial;
      if (standard.color) standard.color.set("#14161c");
      if (standard.emissive) standard.emissive.set("#000000");
      if ("emissiveIntensity" in standard) standard.emissiveIntensity = 0;
      if ("roughness" in standard) standard.roughness = 1;
      if ("metalness" in standard) standard.metalness = 0;
      material.needsUpdate = true;
    });
    bulbMaterials.current = bulbs;
    onReady();
    // Run once scene-side; atmosphere changes only adjust light rig values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  useEffect(() => {
    for (const material of bulbMaterials.current) {
      // eslint-disable-next-line react-hooks/immutability -- GLB materials are set imperatively
      material.emissiveIntensity = atmosphere.bulbEmissive;
    }
  }, [atmosphere]);

  return <primitive object={scene} />;
}

function HotspotMarker({
  hotspot,
  selected,
  reducedMotion,
  onSelect,
}: {
  hotspot: Hotspot;
  selected: boolean;
  reducedMotion: boolean;
  onSelect: (hotspot: Hotspot) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || reducedMotion) return;
    const t = clock.elapsedTime;
    const scale = selected ? 1.35 + Math.sin(t * 3) * 0.12 : 1 + Math.sin(t * 2 + hotspot.position[0]) * 0.08;
    ref.current.scale.setScalar(scale);
  });
  return (
    <group ref={ref} position={hotspot.position}>
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onSelect(hotspot);
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <sphereGeometry args={[0.11, 20, 14]} />
        <meshStandardMaterial
          color="#C8A96E"
          emissive="#C8A96E"
          emissiveIntensity={selected ? 1.6 : 0.9}
          roughness={0.3}
          metalness={0.4}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2.6, 0, 0]}>
        <torusGeometry args={[0.2, 0.016, 10, 40]} />
        <meshBasicMaterial color="#EBDBB8" transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

function CameraRig({
  preset,
  presetNonce,
  reducedMotion,
  controlsRef,
  goalRef,
  pointerRef,
}: {
  preset: ViewPreset;
  presetNonce: number;
  reducedMotion: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  goalRef: React.RefObject<{ position: THREE.Vector3; target: THREE.Vector3 } | null>;
  pointerRef: React.RefObject<{ x: number; y: number }>;
}) {
  const camera = useThree((state) => state.camera);
  const restPosition = useRef(new THREE.Vector3(...preset.position));
  const restTarget = useRef(new THREE.Vector3(...preset.target));

  useEffect(() => {
    const position = new THREE.Vector3(...preset.position);
    const target = new THREE.Vector3(...preset.target);
    restPosition.current.copy(position);
    restTarget.current.copy(target);
    if (reducedMotion) {
      camera.position.copy(position);
      controlsRef.current?.target.copy(target);
      controlsRef.current?.update();
      goalRef.current = null;
      return;
    }
    goalRef.current = { position, target };
    // presetNonce re-runs this effect when the same preset is chosen again.
  }, [preset, presetNonce, reducedMotion, camera, goalRef]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const cancel = () => {
      goalRef.current = null;
    };
    controls.addEventListener("start", cancel);
    return () => controls.removeEventListener("start", cancel);
  }, [controlsRef]);

  /* eslint-disable react-hooks/immutability -- the camera rig drives three.js objects imperatively */
  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const lambda = 2.4;
    // Pointer-driven parallax: the camera drifts slightly toward where the
    // visitor is pointing, then drifts back. Subtle and bounded.
    const pointerStrengthX = 1.4;
    const pointerStrengthY = 1.0;
    const goalPosition = goalRef.current ? goalRef.current.position : restPosition.current;
    const goalTarget = goalRef.current ? goalRef.current.target : restTarget.current;
    const pointerX = pointerRef.current.x * pointerStrengthX;
    const pointerY = pointerRef.current.y * pointerStrengthY;
    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      goalPosition.x + pointerX,
      lambda,
      delta,
    );
    camera.position.y = THREE.MathUtils.damp(
      camera.position.y,
      goalPosition.y + pointerY,
      lambda,
      delta,
    );
    camera.position.z = THREE.MathUtils.damp(
      camera.position.z,
      goalPosition.z,
      lambda,
      delta,
    );
    controls.target.x = THREE.MathUtils.damp(
      controls.target.x,
      goalTarget.x,
      lambda,
      delta,
    );
    controls.target.y = THREE.MathUtils.damp(
      controls.target.y,
      goalTarget.y,
      lambda,
      delta,
    );
    controls.target.z = THREE.MathUtils.damp(
      controls.target.z,
      goalTarget.z,
      lambda,
      delta,
    );
    if (goalRef.current && camera.position.distanceTo(goalRef.current.position) < 0.05) {
      goalRef.current = null;
    }
  });
  /* eslint-enable react-hooks/immutability */
  return null;
}

function AtmosphereRig({ atmosphere }: { atmosphere: (typeof ATMOSPHERES)[AtmosphereId] }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- renderer exposure is set imperatively
    gl.toneMappingExposure = atmosphere.exposure;
  }, [gl, atmosphere]);
  const sun = atmosphere.sunPosition;
  return (
    <>
      <hemisphereLight
        args={[atmosphere.hemiSky, atmosphere.hemiGround, atmosphere.hemiIntensity]}
      />
      <directionalLight
        position={sun}
        color={atmosphere.sunColor}
        intensity={atmosphere.sunIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-far={70}
        shadow-bias={-0.0004}
      />
      {[
        [0, 2.2, 0],
        [-5, 2.2, 2.4],
        [5, 2.2, -2.4],
      ].map((position, index) => (
        <pointLight
          key={index}
          position={position as [number, number, number]}
          color="#ffb267"
          intensity={atmosphere.pendantIntensity}
          distance={10}
          decay={1.7}
        />
      ))}
    </>
  );
}

class ExplorerBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    // The static photographic fallback below replaces the canvas.
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function RooftopExplorer() {
  const [atmosphereId, setAtmosphereId] = useState<AtmosphereId>("evening");
  const [presetId, setPresetId] = useState("overview");
  const [presetNonce, setPresetNonce] = useState(0);
  const [selected, setSelected] = useState<Hotspot | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [smallScreen, setSmallScreen] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  // Shared camera goal: the scroll pin drives it while pinned, presets drive it otherwise.
  const goalRef = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const scrollProxyRef = useRef({ progress: 0 });
  // Normalized pointer position (-1..1) over the canvas, used for subtle
  // pointer-responsive camera parallax.
  const pointerRef = useRef({ x: 0, y: 0 });

  const atmosphere = ATMOSPHERES[atmosphereId];
  const preset = VIEW_PRESETS.find((item) => item.id === presetId) ?? VIEW_PRESETS[0];

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const widthQuery = window.matchMedia("(max-width: 767px)");
    const sync = () => {
      setReducedMotion(motionQuery.matches);
      setSmallScreen(widthQuery.matches);
    };
    sync();
    motionQuery.addEventListener("change", sync);
    widthQuery.addEventListener("change", sync);
    return () => {
      motionQuery.removeEventListener("change", sync);
      widthQuery.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "160px 0px", threshold: 0.02 },
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  /* ---------------------------------------------------------------- */
  /* Scroll-driven cinematic pin: Scene 4 / 5                         */
  /* While #explore is scrolled through the viewport, scrub the       */
  /* atmosphere Day → Sunset → Evening → Night and move the camera    */
  /* along a viewpoint path. The pin is scrolled, not hijacked:       */
  /* normal scrolling continues and the section unpins at its end.    */
  /* Desktop only and never under reduced motion.                     */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    registerGsap();
    if (reducedMotion) return;

    const media = gsap.matchMedia();
    let tornDown = false;

    media.add(
      "(min-width: 1024px)",
      () => {
        const explore = document.getElementById("explore");
        if (tornDown || !explore) return;

        const ids: AtmosphereId[] = ["day", "sunset", "evening", "night"];
        let tween: gsap.core.Tween | null = null;

        const ctx = gsap.context(() => {
          tween = gsap.to(scrollProxyRef.current, {
            progress: 1,
            duration: 1,
            ease: "none",
            paused: true,
            scrollTrigger: {
              id: "skyview-explore-pin",
              trigger: explore,
              start: "top top",
              end: "bottom top",
              pin: true,
              pinSpacing: true,
              scrub: 1,
              anticipatePin: 1,
              onEnter: () => {
                const controls = controlsRef.current;
                if (controls) controls.enabled = false;
                scrollProxyRef.current.progress = 0;
                tween?.play();
              },
              onLeave: () => {
                tween?.pause();
                const controls = controlsRef.current;
                if (controls) controls.enabled = true;
                goalRef.current = null;
              },
              onLeaveBack: () => {
                tween?.pause();
                const controls = controlsRef.current;
                if (controls) controls.enabled = true;
                goalRef.current = null;
                setAtmosphereId("day");
              },
              onUpdate: () => {
                const p = scrollProxyRef.current.progress;
                const idx = Math.min(3, Math.floor(p * 4));
                const id = ids[idx];
                if (id !== atmosphereId) setAtmosphereId(id);
                const preset = VIEW_PRESETS[idx];
                goalRef.current = {
                  position: new THREE.Vector3(...preset.position),
                  target: new THREE.Vector3(...preset.target),
                };
              },
            },
          });
        }, explore);

        return () => {
          ctx.revert();
          gsap.killTweensOf(scrollProxyRef.current);
          const controls = controlsRef.current;
          if (controls) controls.enabled = true;
          goalRef.current = null;
          tornDown = true;
        };
      },
    );

    return () => {
      media.revert();
      const controls = controlsRef.current;
      if (controls) controls.enabled = true;
      goalRef.current = null;
    };
  }, [reducedMotion]);

  const goToPreset = (id: string) => {
    setPresetId(id);
    setPresetNonce((value) => value + 1);
  };

  const selectHotspot = (hotspot: Hotspot) => {
    setSelected(hotspot);
    goToPreset(hotspot.presetId);
  };

  const fallback = (
    <div className="relative h-full w-full">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/img/gallerysection/frame-aisle.jpg"
        alt="The SkyView rooftop"
        className="photo-grade h-full w-full object-cover"
      />
      <p className="absolute bottom-4 left-4 bg-[#0B0A08]/85 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#EBDBB8]">
        The rooftop, in a photograph — 3D needs WebGL
      </p>
    </div>
  );

  return (
    <div ref={hostRef} className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B0A08] sm:aspect-[16/10] lg:aspect-auto lg:h-[620px]">
      {/* Photographic fallback shown until the model is ready. */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 transition-opacity duration-700",
          loaded ? "pointer-events-none opacity-0" : "opacity-100",
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/img/gallerysection/frame-aisle.jpg"
          alt=""
          className="photo-grade h-full w-full object-cover"
        />
        <p className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold uppercase tracking-[0.22em] text-white/85">
          Preparing the rooftop…
        </p>
      </div>

      <ExplorerBoundary fallback={fallback}>
        <Canvas
          shadows
          dpr={smallScreen ? [1, 1.3] : [1, 1.75]}
          frameloop={visible ? "always" : "demand"}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          camera={{ position: VIEW_PRESETS[0].position, fov: 42, near: 0.1, far: 260 }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
          }}
          style={{ position: "absolute", inset: 0 }}
          onPointerMove={(event) => {
            pointerRef.current.x = (event.clientX / window.innerWidth) * 2 - 1;
            pointerRef.current.y = (event.clientY / window.innerHeight) * 2 - 1;
          }}
        >
          <color attach="background" args={[atmosphere.sky]} />
          <fog attach="fog" args={[atmosphere.fog[0], atmosphere.fog[1], atmosphere.fog[2]]} />
          <AtmosphereRig atmosphere={atmosphere} />
          <Suspense fallback={null}>
            <Model atmosphere={atmosphere} onReady={() => setLoaded(true)} />
          </Suspense>
          {HOTSPOTS.map((hotspot) => (
            <HotspotMarker
              key={hotspot.id}
              hotspot={hotspot}
              selected={selected?.id === hotspot.id}
              reducedMotion={reducedMotion}
              onSelect={selectHotspot}
            />
          ))}
          <OrbitControls
            ref={controlsRef}
            makeDefault
            enableDamping={!reducedMotion}
            dampingFactor={0.08}
            minDistance={2.5}
            maxDistance={30}
            maxPolarAngle={Math.PI / 2 - 0.03}
            target={VIEW_PRESETS[0].target}
          />
          <CameraRig
            preset={preset}
            presetNonce={presetNonce}
            reducedMotion={reducedMotion}
            controlsRef={controlsRef}
            goalRef={goalRef}
            pointerRef={pointerRef}
          />
        </Canvas>
      </ExplorerBoundary>

      {/* Atmosphere + viewpoint controls */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div
          className="pointer-events-auto flex overflow-hidden  border border-white/20 bg-black/55 backdrop-blur-md"
          role="group"
          aria-label="Time of day"
        >
          {(Object.keys(ATMOSPHERES) as AtmosphereId[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={atmosphereId === id}
              onClick={() => setAtmosphereId(id)}
              className={cn(
                "min-h-[44px] px-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors sm:px-4",
                atmosphereId === id
                  ? "bg-[#C8A96E] text-[#171208]"
                  : "text-white/80 hover:bg-white/10 hover:text-white",
              )}
            >
              {ATMOSPHERES[id].label}
            </button>
          ))}
        </div>

        <div
          className="pointer-events-auto flex flex-wrap gap-1.5"
          role="group"
          aria-label="Viewpoints"
        >
          {VIEW_PRESETS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={presetId === item.id}
              onClick={() => {
                setSelected(null);
                goToPreset(item.id);
              }}
              className={cn(
                "min-h-[44px]  border px-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] backdrop-blur-md transition-colors",
                presetId === item.id
                  ? "border-[#C8A96E] bg-[#C8A96E] text-[#171208]"
                  : "border-white/20 bg-black/55 text-white/85 hover:border-white/40 hover:text-white",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hotspot detail panel */}
      {selected ? (
        <div className="pointer-events-auto absolute bottom-4 left-4 max-w-sm bg-[#0B0A08]/92 p-5 text-[#F2EDE3] shadow-2xl backdrop-blur-md sm:bottom-6 sm:left-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A96E]">
            On the rooftop
          </p>
          <h3 className="display mt-2 text-2xl leading-tight">{selected.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-white/80">{selected.body}</p>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="mt-4 min-h-[44px] text-[10px] font-semibold uppercase tracking-[0.16em] text-[#EBDBB8] transition-colors hover:text-white"
          >
            Close detail
          </button>
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-4 sm:p-6">
          <div
            className="pointer-events-auto hidden flex-wrap gap-1.5 sm:flex"
            role="group"
            aria-label="Rooftop details"
          >
            {HOTSPOTS.map((hotspot) => (
              <button
                key={hotspot.id}
                type="button"
                onClick={() => selectHotspot(hotspot)}
                className="min-h-[36px] whitespace-nowrap  border border-[#C8A96E]/40 bg-[#0B0A08]/80 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#EBDBB8] backdrop-blur-sm transition-colors hover:border-[#C8A96E] hover:bg-[#0B0A08]"
              >
                {hotspot.title}
              </button>
            ))}
          </div>
          <p className="pointer-events-none bg-black/50 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/75 backdrop-blur-md">
            Drag to look around · Scroll to zoom · Tap a gold marker
          </p>
        </div>
      )}
    </div>
  );
}

useGLTF.preload(MODEL_URL);
