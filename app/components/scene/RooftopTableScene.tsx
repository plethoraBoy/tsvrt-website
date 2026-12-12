"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Group } from "three";

function Prawn({ turn = 0 }: { turn?: number }) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 0.025, -0.02),
      new THREE.Vector3(-0.17, 0.075, 0.08),
      new THREE.Vector3(-0.04, 0.09, 0.14),
      new THREE.Vector3(0.1, 0.07, 0.11),
      new THREE.Vector3(0.23, 0.025, 0.015),
    ]);
    return new THREE.TubeGeometry(curve, 36, 0.043, 10, false);
  }, []);

  return (
    <mesh
      geometry={geometry}
      rotation={[0, turn, 0]}
      castShadow
      receiveShadow
    >
      <meshPhysicalMaterial
        color="#c96738"
        roughness={0.32}
        metalness={0.02}
        clearcoat={0.7}
        clearcoatRoughness={0.24}
      />
    </mesh>
  );
}

function DiningSetting({ reducedMotion }: { reducedMotion: boolean }) {
  const rig = useRef<Group>(null);

  useFrame(({ clock, pointer }, delta) => {
    if (!rig.current || reducedMotion) return;

    const targetX = -0.12 - pointer.y * 0.055;
    const targetY =
      pointer.x * 0.1 + Math.sin(clock.elapsedTime * 0.22) * 0.018;

    rig.current.rotation.x = THREE.MathUtils.damp(
      rig.current.rotation.x,
      targetX,
      3.5,
      delta,
    );
    rig.current.rotation.y = THREE.MathUtils.damp(
      rig.current.rotation.y,
      targetY,
      3.5,
      delta,
    );
    rig.current.position.y = THREE.MathUtils.damp(
      rig.current.position.y,
      -0.08 + Math.sin(clock.elapsedTime * 0.32) * 0.018,
      2.4,
      delta,
    );
  });

  return (
    <group ref={rig} position={[0, -0.08, 0]} scale={0.92}>
      {/* Walnut tabletop and its fine brass reveal */}
      <mesh position={[0, -0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.48, 1.48, 0.15, 96]} />
        <meshStandardMaterial
          color="#392318"
          roughness={0.34}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[0, 0.018, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.465, 0.018, 8, 120]} />
        <meshStandardMaterial color="#b28a4d" metalness={0.78} roughness={0.25} />
      </mesh>
      <mesh position={[0, -0.88, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.34, 1.5, 40]} />
        <meshStandardMaterial color="#25170f" roughness={0.38} />
      </mesh>
      <mesh position={[0, -1.64, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.58, 0.12, 64]} />
        <meshStandardMaterial color="#2d1b12" roughness={0.34} metalness={0.08} />
      </mesh>

      {/* Linen placemat, porcelain plate and champagne rim */}
      <mesh position={[0, 0.028, 0.03]} receiveShadow>
        <cylinderGeometry args={[0.66, 0.66, 0.018, 64]} />
        <meshStandardMaterial color="#8a7862" roughness={0.93} />
      </mesh>
      <mesh position={[0, 0.055, 0.03]} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.47, 0.045, 72]} />
        <meshPhysicalMaterial
          color="#eee8dc"
          roughness={0.19}
          metalness={0.03}
          clearcoat={0.45}
        />
      </mesh>
      <mesh
        position={[0, 0.079, 0.03]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.455, 0.009, 8, 96]} />
        <meshStandardMaterial color="#bd985c" metalness={0.82} roughness={0.24} />
      </mesh>

      {/* A deliberately illustrative 3D food study; menu photography remains factual. */}
      <group position={[0, 0.105, 0.04]}>
        <Prawn turn={0.1} />
        <Prawn turn={2.04} />
        <Prawn turn={4.12} />
        <mesh position={[0, 0.015, 0]} scale={[0.2, 0.025, 0.14]}>
          <sphereGeometry args={[1, 32, 18]} />
          <meshStandardMaterial color="#dcae60" roughness={0.65} />
        </mesh>
        {[
          [-0.22, 0.045, -0.16],
          [0.23, 0.045, -0.12],
          [-0.12, 0.045, 0.2],
          [0.18, 0.045, 0.18],
        ].map(([x, y, z], index) => (
          <mesh key={index} position={[x, y, z]} castShadow>
            <sphereGeometry args={[0.035, 12, 10]} />
            <meshStandardMaterial color={index % 2 ? "#5c7748" : "#c77b45"} roughness={0.72} />
          </mesh>
        ))}
      </group>

      {/* Crystal glass with a restrained amber drink */}
      <group position={[0.88, 0.04, -0.28]}>
        <mesh position={[0, 0.025, 0]}>
          <cylinderGeometry args={[0.13, 0.15, 0.022, 32]} />
          <meshPhysicalMaterial color="#d4c3a3" metalness={0.72} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.014, 0.02, 0.38, 16]} />
          <meshPhysicalMaterial color="#e8e2d5" transparent opacity={0.55} roughness={0.08} />
        </mesh>
        <mesh position={[0, 0.45, 0]}>
          <sphereGeometry args={[0.17, 32, 28]} />
          <meshPhysicalMaterial
            color="#e9e4d9"
            transparent
            opacity={0.28}
            roughness={0.06}
            metalness={0.02}
            transmission={0.55}
            thickness={0.18}
          />
        </mesh>
        <mesh position={[0, 0.39, 0]} scale={[0.125, 0.065, 0.125]}>
          <sphereGeometry args={[1, 24, 18]} />
          <meshStandardMaterial color="#a66b32" roughness={0.18} />
        </mesh>
      </group>

      {/* Candle and brushed brass holder */}
      <group position={[-0.92, 0.035, -0.24]}>
        <mesh position={[0, 0.05, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.13, 0.08, 32]} />
          <meshStandardMaterial color="#9f7942" metalness={0.82} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.06, 0.34, 32]} />
          <meshStandardMaterial color="#e8ddc9" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.46, 0]} scale={[0.032, 0.075, 0.032]}>
          <sphereGeometry args={[1, 18, 18]} />
          <meshBasicMaterial color="#ffd18a" />
        </mesh>
        <pointLight position={[0, 0.48, 0]} color="#ffc276" intensity={2.2} distance={1.4} />
      </group>

      {/* Minimal cutlery and a folded napkin */}
      <group position={[-0.72, 0.075, 0.36]} rotation={[0, 0.05, -0.08]}>
        <mesh position={[0, 0.17, 0]}>
          <boxGeometry args={[0.035, 0.38, 0.012]} />
          <meshStandardMaterial color="#b99a64" metalness={0.86} roughness={0.22} />
        </mesh>
        {[-0.045, -0.015, 0.015, 0.045].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]}>
            <boxGeometry args={[0.009, 0.11, 0.01]} />
            <meshStandardMaterial color="#b99a64" metalness={0.86} roughness={0.22} />
          </mesh>
        ))}
      </group>
      <group position={[0.68, 0.075, 0.42]} rotation={[0, 0.05, 0.08]}>
        <mesh position={[0, 0.18, 0]}>
          <boxGeometry args={[0.045, 0.42, 0.012]} />
          <meshStandardMaterial color="#b99a64" metalness={0.86} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.39, 0]}>
          <boxGeometry args={[0.06, 0.17, 0.012]} />
          <meshStandardMaterial color="#d6c9b4" roughness={0.86} />
        </mesh>
      </group>
      <mesh position={[0.25, 0.08, 0.61]} rotation={[-Math.PI / 2, 0, -0.35]}>
        <planeGeometry args={[0.26, 0.36]} />
        <meshStandardMaterial color="#d8cbb6" roughness={0.96} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function RooftopTableScene() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => setReducedMotion(motionQuery.matches);
    updateMotionPreference();
    motionQuery.addEventListener("change", updateMotionPreference);

    if (typeof IntersectionObserver === "undefined") {
      return () => motionQuery.removeEventListener("change", updateMotionPreference);
    }

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "120px 0px", threshold: 0.01 },
    );
    observer.observe(host);

    return () => {
      observer.disconnect();
      motionQuery.removeEventListener("change", updateMotionPreference);
    };
  }, []);

  return (
    <div ref={hostRef} className="h-full w-full" aria-hidden="true">
      <Canvas
        camera={{ position: [3.2, 2.2, 4.7], fov: 39 }}
        dpr={[1, 1.3]}
        frameloop={visible && !reducedMotion ? "always" : "demand"}
        shadows
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
          stencil: false,
        }}
        onCreated={({ gl }) => gl.setClearColor("#000000", 0)}
        fallback={<div className="h-full w-full" />}
      >
        <ambientLight intensity={0.75} />
        <directionalLight
          position={[2.8, 5.5, 3.5]}
          intensity={2.2}
          color="#fff0d5"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-2, 1.8, 1.6]} intensity={1.35} color="#d79b54" />
        <pointLight position={[1.8, 1.2, -1.4]} intensity={0.7} color="#d8e1e8" />
        <DiningSetting reducedMotion={reducedMotion} />
        <ContactShadows
          position={[0, -1.72, 0]}
          opacity={0.36}
          scale={3.8}
          blur={2.4}
          far={2.7}
          resolution={256}
        />
      </Canvas>
    </div>
  );
}
