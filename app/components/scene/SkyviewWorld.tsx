"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { cn } from "@/utils/utils";
import { gsap, registerGsap, ScrollTrigger } from "@/lib/gsap";
import {
  ATMOSPHERES,
  HOTSPOTS,
  VIEW_PRESETS,
  type AtmosphereId,
  type Hotspot,
} from "./RooftopExplorer";

const MODEL_URL = "/assets/3d/skyview-rooftop.glb";

type CameraGoal = { position: THREE.Vector3; target: THREE.Vector3 };
type DragState = {
  active: boolean;
  pointer: THREE.Vector2;
  target: THREE.Vector3;
  angles: { yaw: number; pitch: number };
};

/* ------------------------------------------------------------------ */
/* Procedural textures (Blender node patterns do not survive GLB)     */
/* ------------------------------------------------------------------ */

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
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,250,240,${Math.random() * 0.09})` : `rgba(20,16,12,${Math.random() * 0.09})`;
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

/* ------------------------------------------------------------------ */
/* The 3D model                                                       */
/* ------------------------------------------------------------------ */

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
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const mesh = object;
      const name = mesh.name;
      mesh.castShadow = !name.includes("City block") && !name.includes("Street plane");
      mesh.receiveShadow = true;
      if (name.includes("Street plane")) mesh.receiveShadow = false;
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
    bulbMaterials.current = bulbs;
    onReady();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  useEffect(() => {
    for (const material of bulbMaterials.current) {
      // eslint-disable-next-line react-hooks/immutability -- GLB materials set imperatively
      material.emissiveIntensity = atmosphere.bulbEmissive;
    }
  }, [atmosphere]);

  return <primitive object={scene} />;
}

/* ------------------------------------------------------------------ */
/* Genuine 3D hotspots — raycastable meshes, not HTML overlays        */
/* ------------------------------------------------------------------ */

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
    const scale = selected
      ? 1.35 + Math.sin(t * 3) * 0.12
      : 1 + Math.sin(t * 2 + hotspot.position[0]) * 0.08;
    ref.current.scale.setScalar(scale);
  });
  return (
    <group ref={ref} position={hotspot.position}>
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onSelect(hotspot);
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onPointerOver={(event) => event.stopPropagation()}
        onPointerOut={(event) => event.stopPropagation()}
      >
        <sphereGeometry args={[0.11, 20, 14]} />
        <meshStandardMaterial
          color="#c59135"
          emissive="#c59135"
          emissiveIntensity={selected ? 1.6 : 0.9}
          roughness={0.3}
          metalness={0.4}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2.6, 0, 0]}>
        <torusGeometry args={[0.2, 0.016, 10, 40]} />
        <meshBasicMaterial color="#e8c88a" transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Lighting rig                                                       */
/* ------------------------------------------------------------------ */

function AtmosphereRig({ atmosphere }: { atmosphere: (typeof ATMOSPHERES)[AtmosphereId] }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- renderer exposure set imperatively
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

/* ------------------------------------------------------------------ */
/* Camera store: exposes the real three.js camera to the parent.      */
/* ------------------------------------------------------------------ */

function CameraStore({ cameraRef }: { cameraRef: React.MutableRefObject<THREE.Camera | null> }) {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    cameraRef.current = camera;
    return () => {
      cameraRef.current = null;
    };
  }, [camera, cameraRef]);
  return null;
}

/* ------------------------------------------------------------------ */
/* Opening cinematic — runs inside the Canvas so useThree is valid.   */
/* ------------------------------------------------------------------ */

function OpeningCinematic({
  opening,
  reducedMotion,
  onComplete,
  goalRef,
  targetRef,
}: {
  opening: boolean;
  reducedMotion: boolean;
  onComplete: () => void;
  goalRef: React.MutableRefObject<CameraGoal | null>;
  targetRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const camera = useThree((state) => state.camera);

  useEffect(() => {
    if (!opening) return;
    const goal = VIEW_PRESETS.find((item) => item.id === "overview") ?? VIEW_PRESETS[0];
    const goalPos = new THREE.Vector3(...goal.position);
    const goalTarget = new THREE.Vector3(...goal.target);

    if (reducedMotion) {
      camera.position.copy(goalPos);
      targetRef.current.copy(goalTarget);
      camera.lookAt(goalTarget);
      onComplete();
      goalRef.current = { position: goalPos, target: goalTarget };
      return;
    }

    registerGsap();
    // Cinematic start: distant, angled down at the rooftop.
    camera.position.set(-26, 16, -30);
    targetRef.current.set(0, 2, 0);
    camera.lookAt(targetRef.current);

    const tl = gsap.timeline({
      onComplete: () => {
        onComplete();
        goalRef.current = { position: goalPos, target: goalTarget };
      },
    });
    tl.to(camera.position, {
      x: goalPos.x,
      y: goalPos.y,
      z: goalPos.z,
      duration: 2.2,
      ease: "power2.inOut",
    }, 0);
    tl.to(targetRef.current, {
      x: goalTarget.x,
      y: goalTarget.y,
      z: goalTarget.z,
      duration: 2.2,
      ease: "power2.inOut",
    }, 0);

    return () => {
      tl.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opening, reducedMotion]);

  return null;
}

/* ------------------------------------------------------------------ */
/* Camera rig: drag rotates around the look-at target, goals damp the */
/* camera toward viewpoints, wheel/scroll paths are driven from the   */
/* parent through goalRef. All R3F hooks stay inside the Canvas.      */
/* ------------------------------------------------------------------ */

function CameraRig({
  goalRef,
  targetRef,
  dragRef,
  anglesRef,
  distanceRef,
  pointerRef,
}: {
  goalRef: React.MutableRefObject<CameraGoal | null>;
  targetRef: React.MutableRefObject<THREE.Vector3>;
  dragRef: React.MutableRefObject<DragState>;
  anglesRef: React.MutableRefObject<{ yaw: number; pitch: number }>;
  distanceRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const camera = useThree((state) => state.camera);

  useFrame((_, delta) => {
    const lambda = 2.4;
    let goalPos: THREE.Vector3 | null = null;
    let goalTarget: THREE.Vector3 | null = null;

    if (dragRef.current.active) {
      const dx = (pointerRef.current.x - dragRef.current.pointer.x) / window.innerWidth;
      const dy = (pointerRef.current.y - dragRef.current.pointer.y) / window.innerHeight;
      const yaw = dragRef.current.angles.yaw + dx * 3;
      const pitch = THREE.MathUtils.clamp(
        dragRef.current.angles.pitch - dy * 2,
        -Math.PI / 3,
        Math.PI / 3,
      );
      anglesRef.current = { yaw, pitch };
      const quaternion = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(pitch, yaw, 0, "YXZ"),
      );
      const offset = new THREE.Vector3(0, 0, distanceRef.current).applyQuaternion(quaternion);
      goalPos = dragRef.current.target.clone().add(offset);
      goalTarget = dragRef.current.target.clone();
    } else if (goalRef.current) {
      goalPos = goalRef.current.position;
      goalTarget = goalRef.current.target;
    }

    if (goalPos) {
      camera.position.lerp(goalPos, 1 - Math.exp(-lambda * delta));
      targetRef.current.lerp(goalTarget ?? targetRef.current, 1 - Math.exp(-lambda * delta));
      camera.lookAt(targetRef.current);
    }
  });

  return null;
}

/* ------------------------------------------------------------------ */
/* Main world                                                         */
/* ------------------------------------------------------------------ */

export function SkyviewWorld() {
  const [atmosphereId, setAtmosphereId] = useState<AtmosphereId>("day");
  const [viewpoint, setViewpoint] = useState("overview");
  const [opening, setOpening] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [smallScreen, setSmallScreen] = useState(false);

  const cameraRef = useRef<THREE.Camera | null>(null);
  const targetRef = useRef(new THREE.Vector3(0, 0.8, 0));
  const goalRef = useRef<CameraGoal | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const anglesRef = useRef({ yaw: 0, pitch: 0 });
  const distanceRef = useRef(10);
  const dragRef = useRef<DragState>({
    active: false,
    pointer: new THREE.Vector2(),
    target: new THREE.Vector3(),
    angles: { yaw: 0, pitch: 0 },
  });

  const atmosphere = ATMOSPHERES[atmosphereId];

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

  /* Scroll drives the real 3D camera + atmosphere across the first    */
  /* viewport: Day → Sunset → Evening → Night along the viewpoint path. */
  /* Never hijacks scrolling: it only reads scroll progress.            */
  useEffect(() => {
    registerGsap();
    if (reducedMotion || opening) return;
    const spacer = document.getElementById("home");
    if (!spacer) return;

    const ids: AtmosphereId[] = ["day", "sunset", "evening", "night"];
    let lastIndex = 0;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        id: "skyview-world-scroll",
        trigger: spacer,
        start: "top top",
        end: "bottom top",
        onUpdate: (self) => {
          if (dragRef.current.active) return;
          const p = self.progress;
          const idx = Math.min(3, Math.floor(p * 4));
          const local = Math.min(1, Math.max(0, p * 4 - idx));
          const from = VIEW_PRESETS[idx];
          const to = VIEW_PRESETS[Math.min(idx + 1, 3)];
          goalRef.current = {
            position: new THREE.Vector3(...from.position).lerp(
              new THREE.Vector3(...to.position),
              local,
            ),
            target: new THREE.Vector3(...from.target).lerp(
              new THREE.Vector3(...to.target),
              local,
            ),
          };
          if (idx !== lastIndex) {
            lastIndex = idx;
            setAtmosphereId(ids[idx]);
          }
        },
      });
    });
    return () => ctx.revert();
  }, [reducedMotion, opening]);

  const flyTo = (id: string) => {
    setViewpoint(id);
    const preset = VIEW_PRESETS.find((item) => item.id === id) ?? VIEW_PRESETS[0];
    goalRef.current = {
      position: new THREE.Vector3(...preset.position),
      target: new THREE.Vector3(...preset.target),
    };
  };

  const selectHotspot = (hotspot: Hotspot) => {
    flyTo(hotspot.presetId);
  };

  const skipOpening = () => {
    setOpening(false);
    const found = VIEW_PRESETS.find((item) => item.id === "overview") ?? VIEW_PRESETS[0];
    goalRef.current = {
      position: new THREE.Vector3(...found.position),
      target: new THREE.Vector3(...found.target),
    };
  };

  const beginDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !cameraRef.current) return;
    // Overlay controls keep their normal click behaviour.
    if ((event.target as Element).closest("button, a, input, select, textarea")) return;
    dragRef.current.active = true;
    dragRef.current.pointer.set(event.clientX, event.clientY);
    dragRef.current.target.copy(targetRef.current);
    dragRef.current.angles = { ...anglesRef.current };
    distanceRef.current = Math.max(
      2.5,
      cameraRef.current.position.distanceTo(targetRef.current),
    );
    goalRef.current = null;
  };

  useEffect(() => {
    const endDrag = () => {
      dragRef.current.active = false;
    };
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    return () => {
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
    };
  }, []);

  const fallback = (
    <div className="fixed inset-0 bg-[#0c0b09]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/img/gallerysection/frame-aisle.jpg"
        alt="The SkyView rooftop"
        className="h-full w-full object-cover"
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#C59135]">
          The rooftop, in a photograph — 3D needs WebGL
        </p>
        <button
          onClick={skipOpening}
          className="min-h-[44px] border border-white/20 bg-white/5 px-4 text-white transition-colors hover:border-white/40"
        >
          Enter the rooftop
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden bg-[#0c0b09]"
      role="region"
      aria-label="Interactive rooftop 3D"
      onPointerDown={beginDrag}
      onPointerMove={(event) => {
        pointerRef.current.x = (event.clientX / window.innerWidth) * 2 - 1;
        pointerRef.current.y = (event.clientY / window.innerHeight) * 2 - 1;
      }}
    >
      <ExplorerBoundary fallback={fallback}>
        <Canvas
          shadows
          dpr={smallScreen ? [1, 1.3] : [1, 1.75]}
          frameloop="always"
          gl={{ antialias: true, powerPreference: "high-performance" }}
          camera={{ position: [-26, 16, -30], fov: 42, near: 0.1, far: 320 }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
          }}
          aria-hidden="true"
          style={{ position: "absolute", inset: 0, touchAction: "none" }}
        >
          <color attach="background" args={[atmosphere.sky]} />
          <fog attach="fog" args={[atmosphere.fog[0], atmosphere.fog[1], atmosphere.fog[2]]} />
          <AtmosphereRig atmosphere={atmosphere} />
          <CameraStore cameraRef={cameraRef} />
          <Suspense fallback={null}>
            <Model atmosphere={atmosphere} onReady={() => setLoaded(true)} />
          </Suspense>
          {HOTSPOTS.map((hotspot) => (
            <HotspotMarker
              key={hotspot.id}
              hotspot={hotspot}
              selected={viewpoint === hotspot.presetId}
              reducedMotion={reducedMotion}
              onSelect={selectHotspot}
            />
          ))}
          <OpeningCinematic
            opening={opening}
            reducedMotion={reducedMotion}
            onComplete={() => setOpening(false)}
            goalRef={goalRef}
            targetRef={targetRef}
          />
          <CameraRig
            goalRef={goalRef}
            targetRef={targetRef}
            dragRef={dragRef}
            anglesRef={anglesRef}
            distanceRef={distanceRef}
            pointerRef={pointerRef}
          />
        </Canvas>
      </ExplorerBoundary>

      {/* Loading veil: elegant, non-blocking, fades once the model is ready. */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#0c0b09] transition-opacity duration-700",
          loaded ? "opacity-0" : "opacity-100",
        )}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#C59135]">
          Entering the rooftop…
        </p>
      </div>

      {/* UI integrated into the 3D world */}
      <div className="pointer-events-none absolute inset-0 z-20 p-6">
        <div className="pointer-events-auto absolute left-6 top-[84px] flex flex-col gap-2">
          <button
            type="button"
            onClick={skipOpening}
            className={cn(
              "min-h-[44px] w-fit px-4 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors",
              opening
                ? "border border-[#C59135]/50 bg-[#14120e]/80 text-[#C59135] hover:bg-[#C59135] hover:text-[#171208]"
                : "hidden",
            )}
          >
            Skip introduction
          </button>
          <div
            className="flex overflow-hidden rounded-full border border-white/20 bg-[#14120e]/80 p-1 backdrop-blur-md"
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
                  "min-h-[40px] px-3 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors sm:px-3.5",
                  atmosphereId === id
                    ? "bg-[#C59135] text-[#171208]"
                    : "text-white/80 hover:bg-white/10 hover:text-white",
                )}
              >
                {ATMOSPHERES[id].label}
              </button>
            ))}
          </div>
          <div className="mt-1 hidden flex-col items-start gap-1.5 sm:flex" role="group" aria-label="Viewpoints">
            {VIEW_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => flyTo(item.id)}
                aria-pressed={viewpoint === item.id}
                className={cn(
                  "min-h-[32px] border-l-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors",
                  viewpoint === item.id
                    ? "border-[#C59135] bg-[#14120e]/70 text-[#C59135]"
                    : "border-white/20 bg-[#14120e]/50 text-white/70 hover:border-white/50 hover:text-white",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="hidden flex-col items-start gap-1.5 sm:flex" role="group" aria-label="Rooftop details">
            {HOTSPOTS.map((hotspot) => (
              <button
                key={hotspot.id}
                type="button"
                onClick={() => selectHotspot(hotspot)}
                className="min-h-[32px] rounded-full border border-[#c59135]/40 bg-[#14120e]/70 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e8c88a] transition-colors hover:border-[#c59135] hover:bg-[#14120e]"
              >
                {hotspot.title}
              </button>
            ))}
          </div>
        </div>

        <div className="pointer-events-auto absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">
            The SkyView Rooftop &middot; Ambattur, Chennai
          </p>
          <button
            type="button"
            className="min-h-[48px] rounded-full bg-[#C59135] px-8 font-semibold uppercase tracking-[0.16em] text-[#171208] transition-colors hover:bg-[#d9a46a]"
            onClick={() => {
              setOpening(false);
              const book = document.getElementById("book");
              if (book) book.scrollIntoView({ behavior: "smooth" });
              else window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            Reserve a table
          </button>
        </div>

        <div className="pointer-events-none absolute bottom-8 right-6 hidden text-right text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50 sm:block">
          Drag to look around &middot; Scroll to move through the evening
          <br />
          Gold markers open the details
        </div>
      </div>
    </div>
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
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

useGLTF.preload(MODEL_URL);
