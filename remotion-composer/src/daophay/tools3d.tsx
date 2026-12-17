import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// ---------- materials ----------
export const M = {
  steel: new THREE.MeshStandardMaterial({ color: "#c9cdd3", metalness: 1, roughness: 0.27 }),
  steelDark: new THREE.MeshStandardMaterial({ color: "#8d929a", metalness: 1, roughness: 0.35 }),
  insert: new THREE.MeshStandardMaterial({ color: "#2a2b31", metalness: 0.75, roughness: 0.3 }),
  insertGold: new THREE.MeshStandardMaterial({ color: "#c7a35a", metalness: 1, roughness: 0.25 }),
  screw: new THREE.MeshStandardMaterial({ color: "#16171a", metalness: 0.8, roughness: 0.4 }),
  carbide: new THREE.MeshStandardMaterial({ color: "#a3a9b1", metalness: 1, roughness: 0.2 }),
  coating: new THREE.MeshStandardMaterial({ color: "#3f4f93", metalness: 0.95, roughness: 0.22 }),
  coatingViolet: new THREE.MeshStandardMaterial({ color: "#4a3c78", metalness: 0.95, roughness: 0.25 }),
  work: new THREE.MeshStandardMaterial({ color: "#aab0b8", metalness: 0.55, roughness: 0.55 }),
  workCut: new THREE.MeshStandardMaterial({ color: "#dfe3e8", metalness: 0.95, roughness: 0.14 }),
  stock: new THREE.MeshStandardMaterial({ color: "#9aa0a8", metalness: 0.45, roughness: 0.7 }),
  red: new THREE.MeshStandardMaterial({ color: "#d42027", metalness: 0.1, roughness: 0.5, emissive: "#5a0a0d" }),
  chip: new THREE.MeshStandardMaterial({ color: "#a8753a", metalness: 1, roughness: 0.3, side: THREE.DoubleSide }),
  chipBlue: new THREE.MeshStandardMaterial({ color: "#4c5d9a", metalness: 1, roughness: 0.3, side: THREE.DoubleSide }),
};

// ---------- scene helpers ----------
export const Env: React.FC = () => {
  const { gl, scene } = useThree();
  useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
  }, [gl, scene]);
  return null;
};

export const Cam: React.FC<{ pos: [number, number, number]; look: [number, number, number]; fov?: number }> = ({
  pos,
  look,
  fov,
}) => {
  const { camera } = useThree();
  camera.position.set(...pos);
  camera.lookAt(...look);
  if (fov && (camera as THREE.PerspectiveCamera).fov !== fov) {
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  }
  return null;
};

export const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.35} />
    <directionalLight position={[4, 8, 5]} intensity={2.2} />
    <directionalLight position={[-6, 3, -2]} intensity={0.8} color="#ffe9e4" />
  </>
);

// ---------- geometry builders ----------

/** Fluted solid tool body along +Y from y=0 (tip) to y=len. */
export const fluteGeometry = (o: {
  R: number;
  len: number;
  flutes: number;
  helixDeg: number;
  depth: number;
  zProfile?: (y: number) => number;
  segT?: number;
  segY?: number;
}) => {
  const segT = o.segT ?? 160;
  const segY = o.segY ?? 90;
  const tanH = Math.tan((o.helixDeg * Math.PI) / 180);
  const pos: number[] = [];
  const idx: number[] = [];
  const radius = (theta: number, y: number) => {
    const twist = (y * tanH) / o.R;
    let ph = (((theta - twist) * o.flutes) / (Math.PI * 2)) % 1;
    if (ph < 0) ph += 1;
    // asymmetric gullet: steep rake face, gentle heel
    let g = 0;
    if (ph < 0.42) g = Math.sin((ph / 0.42) * Math.PI) ** 0.8;
    const fade = Math.min(1, (o.len - y) / (o.R * 0.9)); // flutes run out near shank
    const base = o.R + (o.zProfile ? o.zProfile(y) : 0);
    return base * (1 - o.depth * g * Math.max(0, fade));
  };
  for (let j = 0; j <= segY; j++) {
    const y = (o.len * j) / segY;
    for (let i = 0; i <= segT; i++) {
      const t = (i / segT) * Math.PI * 2;
      const r = radius(t, y);
      pos.push(Math.cos(t) * r, y, Math.sin(t) * r);
    }
  }
  const row = segT + 1;
  for (let j = 0; j < segY; j++)
    for (let i = 0; i < segT; i++) {
      const a = j * row + i;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  // tip cap
  const c = pos.length / 3;
  pos.push(0, 0, 0);
  for (let i = 0; i < segT; i++) idx.push(c, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const toothedShape = (R: number, n: number, notch: number, bore: number, kind: "pocket" | "saw") => {
  const s = new THREE.Shape();
  const N = n * 24;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2;
    const ph = ((t * n) / (Math.PI * 2)) % 1;
    let r = R;
    if (kind === "pocket") {
      if (ph < 0.16) r = R - notch;
      else if (ph < 0.32) r = R - notch * (1 - (ph - 0.16) / 0.16);
    } else {
      // saw tooth: rises slowly, drops sharply
      r = R - notch * (1 - ph) ** 1.6;
    }
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  const h = new THREE.Path();
  h.absarc(0, 0, bore, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
};

// ---------- tools ----------

/** Indexable face mill (shell type), axis +Y, cutting face at y=0. */
export const FaceMill: React.FC<{
  R?: number;
  n?: number;
  spin?: number;
  insertT?: (i: number) => number; // 0..1 fly-in progress per insert
  gold?: boolean;
}> = ({ R = 1, n = 6, spin = 0, insertT, gold }) => {
  const body = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(toothedShape(R, n, R * 0.24, R * 0.3, "pocket"), {
      depth: R * 0.62,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 48,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.02, 0);
    return g;
  }, [R, n]);
  const insertGeo = useMemo(() => new THREE.BoxGeometry(R * 0.3, R * 0.3, R * 0.09), [R]);
  return (
    <group rotation={[0, spin, 0]}>
      <mesh geometry={body} material={M.steel} />
      {/* upper hub with chamfer */}
      <mesh position={[0, R * 0.62 + R * 0.17, 0]} material={M.steel}>
        <cylinderGeometry args={[R * 0.62, R * 0.74, R * 0.34, 64, 1, true]} />
      </mesh>
      <mesh position={[0, R * 0.96, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.steel}>
        <ringGeometry args={[R * 0.3, R * 0.62, 64]} />
      </mesh>
      <mesh position={[0, R * 0.97, 0]} material={M.screw}>
        <boxGeometry args={[R * 1.1, R * 0.04, R * 0.16]} />
      </mesh>
      <mesh position={[0, R * 0.5, 0]} material={M.steelDark}>
        <cylinderGeometry args={[R * 0.3, R * 0.3, R * 0.98, 48, 1, true]} />
      </mesh>
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2 + (0.16 / n) * Math.PI * 2;
        const p = insertT ? insertT(i) : 1;
        const fly = 1 - p;
        const r = R * 0.9 + fly * 2.2;
        return (
          <group
            key={i}
            position={[Math.cos(a) * r, R * 0.1 - fly * 1.6, -Math.sin(a) * r]}
            rotation={[0, a + Math.PI / 2 + fly * 3, fly * 2]}
            scale={p <= 0 ? 0.0001 : 1}
          >
            <mesh geometry={insertGeo} material={gold ? M.insertGold : M.insert} position={[0, 0, 0]} />
            <mesh position={[0, 0, R * 0.05]} rotation={[Math.PI / 2, 0, 0]} material={M.screw}>
              <cylinderGeometry args={[R * 0.055, R * 0.055, R * 0.02, 16]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/** Solid end mill, tip at y=0, axis +Y. */
export const EndMill: React.FC<{ R?: number; flute?: number; shank?: number; spin?: number; coat?: THREE.Material }> = ({
  R = 0.45,
  flute = 1.8,
  shank = 2.2,
  spin = 0,
  coat = M.coating,
}) => {
  const geo = useMemo(() => fluteGeometry({ R, len: flute, flutes: 4, helixDeg: 40, depth: 0.42 }), [R, flute]);
  return (
    <group rotation={[0, spin, 0]}>
      <mesh geometry={geo} material={coat} />
      <mesh position={[0, flute + shank / 2, 0]} material={M.carbide}>
        <cylinderGeometry args={[R, R, shank, 48]} />
      </mesh>
      <mesh position={[0, flute + shank + 0.03, 0]} material={M.carbide}>
        <cylinderGeometry args={[R * 0.9, R, 0.06, 48]} />
      </mesh>
    </group>
  );
};

/** Thread mill: fluted with thread-form rings. */
export const ThreadMill: React.FC<{ R?: number; flute?: number; shank?: number; spin?: number; pitch?: number }> = ({
  R = 0.42,
  flute = 1.3,
  shank = 2.4,
  spin = 0,
  pitch = 0.16,
}) => {
  const geo = useMemo(
    () =>
      fluteGeometry({
        R: R * 0.82,
        len: flute,
        flutes: 4,
        helixDeg: 12,
        depth: 0.3,
        segY: 220,
        zProfile: (y) => {
          if (y > flute - 0.15) return 0;
          const ph = (y % pitch) / pitch;
          return R * 0.2 * (1 - Math.abs(ph - 0.5) * 2);
        },
      }),
    [R, flute, pitch],
  );
  return (
    <group rotation={[0, spin, 0]}>
      <mesh geometry={geo} material={M.coatingViolet} />
      <mesh position={[0, flute + 0.25, 0]} material={M.carbide}>
        <cylinderGeometry args={[R * 0.82, R * 0.6, 0.5, 48]} />
      </mesh>
      <mesh position={[0, flute + 0.5 + shank / 2, 0]} material={M.carbide}>
        <cylinderGeometry args={[R * 0.95, R * 0.95, shank, 48]} />
      </mesh>
    </group>
  );
};

/** Three-side (staggered) side milling cutter, disc in XY plane, axis Z. */
export const SideCutter: React.FC<{ R?: number; T?: number; n?: number; spin?: number; staggered?: boolean; arbor?: number }> = ({
  R = 1.4,
  T = 0.32,
  n = 18,
  spin = 0,
  staggered = true,
  arbor = 4,
}) => {
  const body = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(toothedShape(R, n, R * 0.16, R * 0.22, "saw"), {
      depth: T * 0.8,
      bevelEnabled: false,
      curveSegments: 48,
    });
    g.translate(0, 0, -T * 0.4);
    return g;
  }, [R, T, n]);
  const tip = useMemo(() => new THREE.BoxGeometry(R * 0.12, R * 0.07, T * 0.62), [R, T]);
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={M.steel}>
        <cylinderGeometry args={[R * 0.22, R * 0.22, arbor, 48]} />
      </mesh>
      <group rotation={[0, 0, spin]}>
        <mesh geometry={body} material={M.steel} />
        <mesh material={M.steelDark}>
          <cylinderGeometry args={[R * 0.4, R * 0.4, T * 0.84, 48]} />
        </mesh>
        {Array.from({ length: n }).map((_, i) => {
          const a = (i / n) * Math.PI * 2 + 0.02;
          const z = staggered ? (i % 2 ? 1 : -1) * T * 0.2 : 0;
          return (
            <mesh
              key={i}
              geometry={tip}
              material={M.insertGold}
              position={[Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97, z]}
              rotation={[0, 0, a + Math.PI / 2 + 0.25]}
            />
          );
        })}
      </group>
    </group>
  );
};

// ---------- chips ----------
export const Chips: React.FC<{ frame: number; origin: [number, number, number]; dir?: [number, number, number]; count?: number; blue?: boolean }> = ({
  frame,
  origin,
  dir = [1, 1, 0.3],
  count = 18,
  blue,
}) => {
  const geo = useMemo(() => new THREE.TorusGeometry(0.07, 0.018, 6, 14, Math.PI * 1.4), []);
  return (
    <group>
      {Array.from({ length: count }).map((_, i) => {
        const life = 16;
        const age = (frame + i * 7) % life;
        const seed = Math.floor((frame + i * 7) / life) * 31 + i * 17;
        const r1 = ((seed * 9301 + 49297) % 233280) / 233280;
        const r2 = ((seed * 4271 + 1237) % 233280) / 233280;
        const r3 = ((seed * 7919 + 331) % 233280) / 233280;
        const t = age / FPS_CHIP;
        const vx = dir[0] * (1.5 + r1 * 2.5);
        const vy = dir[1] * (2 + r2 * 2.5);
        const vz = (r3 - 0.5) * 3 + dir[2];
        return (
          <mesh
            key={i}
            geometry={geo}
            material={blue ? (i % 2 ? M.chipBlue : M.chip) : M.chip}
            position={[origin[0] + vx * t, origin[1] + vy * t - 4.9 * t * t, origin[2] + vz * t]}
            rotation={[age * 0.5 + r1 * 6, age * 0.4 + r2 * 6, r3 * 6]}
            scale={age < 1 ? 0.3 : 1}
          />
        );
      })}
    </group>
  );
};
const FPS_CHIP = 30;
