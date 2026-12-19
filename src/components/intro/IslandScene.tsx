"use client";

import { Component, useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/* deterministic pseudo random so geometry is stable between renders */
function hash(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function jitter(geo: THREE.BufferGeometry, amt: number, yAmt = amt * 0.5) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = Math.round(pos.getX(i) * 100) / 100;
    const y = Math.round(pos.getY(i) * 100) / 100;
    const z = Math.round(pos.getZ(i) * 100) / 100;
    pos.setX(i, pos.getX(i) + (hash(x, y, z) - 0.5) * amt);
    pos.setY(i, pos.getY(i) + (hash(z, x, y) - 0.5) * yAmt);
    pos.setZ(i, pos.getZ(i) + (hash(y, z, x) - 0.5) * amt);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ------------------------------- Ocean ------------------------------- */
function Ocean() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(90, 90, 54, 54);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3];
      const z = base[i * 3 + 2];
      p.setY(
        i,
        Math.sin(x * 0.45 + t * 0.9) * 0.11 +
          Math.cos(z * 0.5 + t * 0.7) * 0.09 +
          Math.sin((x + z) * 0.2 + t * 0.4) * 0.14,
      );
    }
    p.needsUpdate = true;
  });

  return (
    <mesh geometry={geo} position={[0, -0.05, 0]}>
      <meshStandardMaterial color="#3f9fda" flatShading roughness={0.35} metalness={0.08} transparent opacity={0.94} />
    </mesh>
  );
}

function Foam() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const s = 1 + Math.sin(clock.elapsedTime * 0.9) * 0.035;
    ref.current.scale.set(s, s, s);
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
      <ringGeometry args={[5.1, 6.4, 18, 1]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.3} />
    </mesh>
  );
}

/* ------------------------------- Island ------------------------------ */
function Island() {
  const base = useMemo(() => jitter(new THREE.CylinderGeometry(4.6, 6, 1.5, 10, 3), 0.55, 0.25), []);
  const grass = useMemo(() => jitter(new THREE.CylinderGeometry(3.9, 4.5, 0.7, 10, 2), 0.4, 0.15), []);
  const hill = useMemo(() => jitter(new THREE.IcosahedronGeometry(1, 1), 0.18, 0.14), []);
  const rock = useMemo(() => new THREE.DodecahedronGeometry(0.3, 0), []);

  const trees = useMemo(
    () => [
      [-3.0, 1.25, 1.6, 1.0],
      [-3.4, 1.2, -0.4, 0.8],
      [-2.4, 1.22, -2.3, 1.1],
      [2.9, 1.25, -1.6, 0.9],
      [3.2, 1.2, 0.4, 1.15],
      [2.2, 1.22, 2.4, 0.85],
      [0.6, 1.25, 3.4, 1.0],
      [-0.9, 1.22, 3.2, 0.75],
      [-1.2, 1.25, -3.3, 0.95],
      [1.4, 1.22, -3.0, 0.8],
      [-1.9, 2.0, 0.9, 0.6],
      [1.8, 1.85, 0.3, 0.55],
    ],
    [],
  );

  return (
    <group>
      <mesh geometry={base} position={[0, 0, 0]}>
        <meshStandardMaterial color="#d9c28f" flatShading roughness={0.9} />
      </mesh>
      <mesh geometry={grass} position={[0, 0.85, 0]}>
        <meshStandardMaterial color="#6cae5e" flatShading roughness={0.85} />
      </mesh>
      {/* hills */}
      <mesh geometry={hill} position={[0.2, 0.9, 0]} scale={[2.5, 1.35, 2.5]}>
        <meshStandardMaterial color="#5c9f54" flatShading roughness={0.85} />
      </mesh>
      <mesh geometry={hill} position={[-2.1, 0.95, 1.0]} scale={[1.5, 0.9, 1.5]}>
        <meshStandardMaterial color="#7bb868" flatShading roughness={0.85} />
      </mesh>
      <mesh geometry={hill} position={[2.2, 0.95, 1.1]} scale={[1.4, 0.75, 1.4]}>
        <meshStandardMaterial color="#4f9150" flatShading roughness={0.85} />
      </mesh>
      {trees.map(([x, y, z, s], i) => (
        <Tree key={i} position={[x, y, z]} scale={s} tone={i % 3} />
      ))}
      {[
        [3.8, 0.55, 2.0],
        [-4.1, 0.5, -1.2],
        [1.4, 0.45, 4.2],
      ].map(([x, y, z], i) => (
        <mesh key={i} geometry={rock} position={[x, y, z]} scale={1.2 + i * 0.3}>
          <meshStandardMaterial color="#8d97a0" flatShading />
        </mesh>
      ))}
      <Lighthouse />
    </group>
  );
}

function Tree({ position, scale, tone }: { position: [number, number, number]; scale: number; tone: number }) {
  const colors = ["#2f7a4a", "#3b8a52", "#2a6e45"];
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 0.4, 5]} />
        <meshStandardMaterial color="#7a5233" flatShading />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.55 + i * 0.4, 0]}>
          <coneGeometry args={[0.5 - i * 0.12, 0.62, 6]} />
          <meshStandardMaterial color={colors[(tone + i) % 3]} flatShading roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function Lighthouse() {
  const beam = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const lantern = useRef<THREE.MeshStandardMaterial>(null);
  const beamGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(1.0, 9, 20, 1, true);
    g.rotateZ(Math.PI / 2);
    g.translate(4.5, 0, 0);
    return g;
  }, []);

  useFrame(({ clock }, dt) => {
    if (beam.current) beam.current.rotation.y += dt * 0.7;
    const pulse = 0.75 + Math.sin(clock.elapsedTime * 2.2) * 0.25;
    if (light.current) light.current.intensity = 6 * pulse;
    if (lantern.current) lantern.current.emissiveIntensity = 1.2 + pulse;
  });

  const stripes = ["#ffffff", "#d9534f", "#ffffff", "#d9534f"];
  return (
    <group position={[0.2, 2.1, 0]}>
      {stripes.map((c, i) => {
        const r0 = 0.62 - i * 0.07;
        const r1 = 0.62 - (i + 1) * 0.07;
        return (
          <mesh key={i} position={[0, 0.45 + i * 0.9, 0]}>
            <cylinderGeometry args={[r1, r0, 0.9, 10]} />
            <meshStandardMaterial color={c} flatShading roughness={0.7} />
          </mesh>
        );
      })}
      {/* gallery */}
      <mesh position={[0, 4.05, 0]}>
        <cylinderGeometry args={[0.62, 0.5, 0.14, 10]} />
        <meshStandardMaterial color="#2c4258" flatShading />
      </mesh>
      {/* lantern */}
      <mesh position={[0, 4.4, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.55, 8]} />
        <meshStandardMaterial ref={lantern} color="#fff2b0" emissive="#ffd86b" emissiveIntensity={1.8} flatShading />
      </mesh>
      {/* roof */}
      <mesh position={[0, 4.98, 0]}>
        <coneGeometry args={[0.5, 0.65, 8]} />
        <meshStandardMaterial color="#d9534f" flatShading />
      </mesh>
      <mesh position={[0, 5.4, 0]}>
        <sphereGeometry args={[0.07, 6, 6]} />
        <meshStandardMaterial color="#2c4258" />
      </mesh>
      <pointLight ref={light} position={[0, 4.4, 0]} color="#ffe29a" distance={9} intensity={6} />
      <group ref={beam} position={[0, 4.4, 0]}>
        <mesh geometry={beamGeo}>
          <meshBasicMaterial color="#fff3b8" transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={beamGeo} rotation={[0, Math.PI, 0]}>
          <meshBasicMaterial color="#fff3b8" transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------- Clouds ------------------------------ */
function Cloud({ position, scale, speed }: { position: [number, number, number]; scale: number; speed: number }) {
  const ref = useRef<THREE.Group>(null);
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 1],
    [1.0, -0.1, 0.2, 0.8],
    [-1.0, -0.12, 0, 0.72],
    [0.4, 0.38, 0, 0.7],
  ];
  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.position.x += dt * speed;
    if (ref.current.position.x > 34) ref.current.position.x = -34;
  });
  return (
    <group ref={ref} position={position} scale={scale}>
      {puffs.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={[s * 1.25, s * 0.8, s]}>
          <icosahedronGeometry args={[0.8, 1]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.35} flatShading transparent opacity={0.95} />
        </mesh>
      ))}
    </group>
  );
}

function Boat() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime * 0.12;
    ref.current.position.set(Math.cos(t) * 9.5, 0.05 + Math.sin(clock.elapsedTime * 1.3) * 0.06, Math.sin(t) * 9.5);
    ref.current.rotation.y = -t + Math.PI;
    ref.current.rotation.z = Math.sin(clock.elapsedTime * 1.1) * 0.05;
  });
  return (
    <group ref={ref}>
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[1.1, 0.24, 0.42]} />
        <meshStandardMaterial color="#c9684a" flatShading />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 1.3, 4]} />
        <meshStandardMaterial color="#6b4a2f" />
      </mesh>
      <mesh position={[0.2, 0.85, 0]} rotation={[0, 0, -0.06]}>
        <coneGeometry args={[0.5, 1.1, 3]} />
        <meshStandardMaterial color="#fffaf0" flatShading side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ------------------------------ Camera rig --------------------------- */
function Rig({ progress }: { progress: MutableRefObject<number> }) {
  const smooth = useRef(0);
  const { camera, size } = useThree();

  useEffect(() => {
    // push the whole scene a little lower so headline text sits in the sky
    const shift = size.width > 760 ? 0.16 : 0.2;
    camera.setViewOffset(size.width, size.height, 0, -size.height * shift, size.width, size.height);
    camera.updateProjectionMatrix();
  }, [camera, size]);

  useFrame(({ pointer, clock, size: s }, dt) => {
    smooth.current += (progress.current - smooth.current) * Math.min(1, dt * 3);
    const p = smooth.current;
    const t = clock.elapsedTime;
    const aspect = s.width / s.height;
    const k = aspect < 0.8 ? 1.75 : aspect < 1.2 ? 1.3 : 1;
    const ang = 0.5 + Math.sin(t * 0.12) * 0.2 + pointer.x * 0.22 - p * 0.45;
    const radius = (19 - p * 9) * k;
    const height = 8.2 - p * 3.2 + pointer.y * 0.8;
    camera.position.set(Math.sin(ang) * radius, height, Math.cos(ang) * radius);
    camera.lookAt(0, 2.6 + p * 1.6, 0);
  });
  return null;
}

/* ------------------------------- Boundary ---------------------------- */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function IslandScene({ progress }: { progress: MutableRefObject<number> }) {
  return (
    <SceneBoundary>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [10, 8, 16], fov: 42, near: 0.1, far: 140 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        style={{ position: "absolute", inset: 0 }}
      >
        <color attach="background" args={["#cfe8f6"]} />
        <fog attach="fog" args={["#cfe8f6", 28, 70]} />
        <ambientLight intensity={1.0} color="#ffffff" />
        <hemisphereLight args={["#e6f4ff", "#7fb4d6", 0.8]} />
        <directionalLight position={[10, 14, 7]} intensity={2.3} color="#fff0cf" />
        <Rig progress={progress} />
        <Ocean />
        <Foam />
        <Island />
        <Boat />
        <Cloud position={[-18, 11, -8]} scale={1.6} speed={0.5} />
        <Cloud position={[6, 13, -14]} scale={2.1} speed={0.35} />
        <Cloud position={[20, 9, 2]} scale={1.3} speed={0.6} />
        <Cloud position={[-6, 15, -20]} scale={2.6} speed={0.28} />
        <Cloud position={[-26, 8, 8]} scale={1.2} speed={0.45} />
      </Canvas>
    </SceneBoundary>
  );
}
