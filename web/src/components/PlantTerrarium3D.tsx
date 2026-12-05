import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float, Html, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { CROP_METADATA } from '../data/cropMetadata';
import { SoilInput } from '../types';
import {
  CloudRain,
  Compass,
  Droplets,
  Eye,
  Maximize2,
  Minimize2,
  RotateCw,
  Sun,
  Tag,
} from 'lucide-react';

interface TerrariumProps {
  cropId: string;
  soil: SoilInput;
  heightClass?: string;
  compact?: boolean;
  showControls?: boolean;
  title?: string;
  heroScale?: boolean;
}

/* ---------- Animated Weather Particles ---------- */
function RainEffect({ intensity }: { intensity: number }) {
  const count = Math.min(180, Math.max(0, Math.floor((intensity - 70) * 0.85)));
  const groupRef = useRef<THREE.Group>(null);

  const drops = useMemo(() => {
    const arr: { x: number; y: number; z: number; speed: number }[] = [];
    for (let i = 0; i < 180; i++) {
      const angle = (i * 137.5 * Math.PI) / 180;
      const r = Math.sqrt((i % 180) / 180) * 2.4;
      arr.push({
        x: Math.cos(angle) * r,
        y: 1.0 + ((i * 0.37) % 3.4),
        z: Math.sin(angle) * r,
        speed: 3.4 + (i % 5) * 0.45,
      });
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const children = groupRef.current.children;
    for (let i = 0; i < children.length; i++) {
      const mesh = children[i];
      const d = drops[i];
      mesh.position.y -= d.speed * delta;
      if (mesh.position.y < 0.05) {
        mesh.position.y = 4.1;
      }
    }
  });

  if (count <= 0) return null;

  return (
    <group ref={groupRef}>
      {drops.slice(0, count).map((d, idx) => (
        <mesh key={idx} position={[d.x, d.y, d.z]}>
          <cylinderGeometry args={[0.008, 0.008, 0.24, 4]} />
          <meshBasicMaterial color="#93C5FD" transparent opacity={0.62} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- Glowing Sun Indicator ---------- */
function SunOrb({ temperature }: { temperature: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const heatRatio = Math.max(0, Math.min(1, (temperature - 10) / 30));
  const color = useMemo(() => {
    const c = new THREE.Color('#FDE68A');
    c.lerp(new THREE.Color('#F97316'), heatRatio);
    return c;
  }, [heatRatio]);

  useFrame((state) => {
    if (meshRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 1.8) * 0.05;
      meshRef.current.scale.setScalar(s);
    }
  });

  return (
    <group position={[2.45, 2.75, -1.85]}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.26 + heatRatio * 0.12, 24, 24]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.4 + heatRatio * 0.8}
          roughness={0.2}
        />
      </mesh>
      <pointLight color={color} intensity={1.5 + heatRatio * 1.8} distance={10} />
    </group>
  );
}

/* ---------- Layered Soil Island + IoT Probe ---------- */
function SoilIsland({
  soil,
  isRicePaddy,
  showLabels,
}: {
  soil: SoilInput;
  isRicePaddy: boolean;
  showLabels: boolean;
}) {
  const probeLightRef = useRef<THREE.Mesh>(null);

  const topsoilColor = useMemo(() => {
    const fertility = Math.min(1, (soil.N + soil.P * 0.7 + soil.K * 0.4) / 230);
    const wet = Math.min(1, soil.rainfall / 260);
    const base = new THREE.Color('#7C5A3C');
    const rich = new THREE.Color('#3B291B');
    base.lerp(rich, fertility * 0.65 + wet * 0.35);
    return base;
  }, [soil.N, soil.P, soil.K, soil.rainfall]);

  const waterHeight = Math.max(0.06, Math.min(0.28, (soil.rainfall / 300) * 0.28));

  useFrame((state) => {
    if (probeLightRef.current) {
      const mat = probeLightRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.2 + Math.sin(state.clock.elapsedTime * 4) * 0.8;
    }
  });

  return (
    <group position={[0, -0.35, 0]}>
      {/* Topsoil layer */}
      <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.92, 1.98, 0.26, 36]} />
        <meshStandardMaterial
          color={topsoilColor}
          roughness={soil.rainfall > 150 ? 0.55 : 0.92}
          metalness={soil.rainfall > 180 ? 0.08 : 0.02}
        />
      </mesh>

      {/* Grass / Moss rim ring */}
      <mesh position={[0, 0.355, 0]} receiveShadow>
        <cylinderGeometry args={[1.88, 1.91, 0.05, 36]} />
        <meshStandardMaterial
          color={isRicePaddy ? '#3B6E4C' : '#4C8B4F'}
          roughness={0.85}
        />
      </mesh>

      {/* Shallow Paddy Water Shimmer for Rice */}
      {isRicePaddy && (
        <mesh position={[0, 0.388, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.72, 36]} />
          <meshStandardMaterial
            color="#38BDF8"
            transparent
            opacity={0.45}
            roughness={0.12}
            metalness={0.3}
          />
        </mesh>
      )}

      {/* Subsoil layer (Clay/Loam) */}
      <mesh position={[0, -0.06, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.98, 1.84, 0.32, 36]} />
        <meshStandardMaterial color="#8B5A3C" roughness={0.9} />
      </mesh>

      {/* Groundwater band */}
      <mesh position={[0, -0.3, 0]}>
        <cylinderGeometry args={[1.83, 1.72, waterHeight, 36]} />
        <meshStandardMaterial
          color="#0EA5E9"
          transparent
          opacity={0.72}
          roughness={0.2}
          metalness={0.15}
        />
      </mesh>

      {/* Bedrock base */}
      <mesh position={[0, -0.52, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.71, 1.42, 0.36, 36]} />
        <meshStandardMaterial color="#334155" roughness={0.95} />
      </mesh>

      {/* Smart IoT Soil Sensor Probe */}
      <group position={[1.38, 0.42, 0.65]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.028, 0.022, 0.65, 12]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.6} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.62, 0]} castShadow>
          <boxGeometry args={[0.24, 0.16, 0.12]} />
          <meshStandardMaterial color="#1E293B" metalness={0.3} roughness={0.4} />
        </mesh>
        {/* Solar mini panel */}
        <mesh position={[0, 0.72, 0]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.28, 0.02, 0.18]} />
          <meshStandardMaterial color="#1D4ED8" metalness={0.7} roughness={0.2} />
        </mesh>
        {/* Pulsing status LED */}
        <mesh ref={probeLightRef} position={[0.07, 0.63, 0.065]}>
          <sphereGeometry args={[0.024, 12, 12]} />
          <meshStandardMaterial
            color="#34D399"
            emissive="#10B981"
            emissiveIntensity={1.5}
          />
        </mesh>
      </group>

      {/* Decorative Field Stones */}
      {[
        [-1.35, 0.39, 0.75, 0.12],
        [-1.18, 0.38, 0.94, 0.08],
        [1.15, 0.38, -1.05, 0.1],
      ].map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <dodecahedronGeometry args={[s, 0]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.9} />
        </mesh>
      ))}

      {/* Optional 3D Sensor Pins */}
      {showLabels && (
        <>
          <Html position={[-1.65, 0.75, 0.5]} center distanceFactor={6.5}>
            <div className="pointer-events-none rounded-lg border border-emerald-400/40 bg-[#0B1F17]/88 px-2.5 py-1 text-[10px] font-medium text-emerald-100 shadow-lg backdrop-blur-md whitespace-nowrap">
              <span className="text-emerald-400 font-bold">NPK</span> {Math.round(soil.N)} · {Math.round(soil.P)} · {Math.round(soil.K)}
            </div>
          </Html>
          <Html position={[1.55, 1.35, 0.65]} center distanceFactor={6.5}>
            <div className="pointer-events-none rounded-lg border border-sky-400/40 bg-[#0B1F17]/88 px-2.5 py-1 text-[10px] font-medium text-sky-100 shadow-lg backdrop-blur-md whitespace-nowrap">
              <span className="text-sky-400 font-bold">Iklim</span> {soil.temperature.toFixed(1)}°C · {Math.round(soil.humidity)}%
            </div>
          </Html>
          <Html position={[0, -0.32, 1.9]} center distanceFactor={6.5}>
            <div className="pointer-events-none rounded-lg border border-violet-400/40 bg-[#0B1F17]/88 px-2.5 py-1 text-[10px] font-medium text-violet-100 shadow-lg backdrop-blur-md whitespace-nowrap">
              <span className="text-violet-300 font-bold">pH</span> {soil.ph.toFixed(1)} ·{' '}
              <span className="text-blue-300 font-bold">Hujan</span> {Math.round(soil.rainfall)}mm
            </div>
          </Html>
        </>
      )}
    </group>
  );
}

/* ---------- 7 Procedural 3D Plant Archetypes ---------- */
function PaddyCluster({ leafColor, grainColor }: { leafColor: string; grainColor: string }) {
  const stalks = useMemo(() => {
    const list: { x: number; z: number; h: number; leanX: number; leanZ: number }[] = [];
    for (let ring = 0; ring < 3; ring++) {
      const n = ring === 0 ? 5 : ring === 1 ? 11 : 16;
      const radius = ring === 0 ? 0.25 : ring === 1 ? 0.68 : 1.15;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.45;
        list.push({
          x: Math.cos(a) * radius,
          z: Math.sin(a) * radius,
          h: 1.05 + ((i * 19 + ring * 7) % 10) * 0.045,
          leanX: Math.cos(a) * 0.14,
          leanZ: Math.sin(a) * 0.14,
        });
      }
    }
    return list;
  }, []);

  return (
    <group position={[0, 0.02, 0]}>
      {stalks.map((s, idx) => (
        <group
          key={idx}
          position={[s.x, 0, s.z]}
          rotation={[s.leanZ, (idx * 0.9) % 6.28, -s.leanX]}
        >
          {/* Stalk */}
          <mesh position={[0, s.h / 2, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.026, s.h, 6]} />
            <meshStandardMaterial color={leafColor} roughness={0.75} />
          </mesh>
          {/* Side Leaf */}
          <mesh position={[0.08, s.h * 0.45, 0]} rotation={[0, 0, -0.55]} castShadow>
            <coneGeometry args={[0.04, 0.42, 4]} />
            <meshStandardMaterial color={leafColor} roughness={0.7} />
          </mesh>
          {/* Golden drooping rice panicle */}
          <mesh position={[0.06, s.h + 0.12, 0]} rotation={[0, 0, -0.45]} castShadow>
            <capsuleGeometry args={[0.042, 0.24, 5, 8]} />
            <meshStandardMaterial color={grainColor} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CornPlot({ leafColor, fruitColor }: { leafColor: string; fruitColor: string }) {
  const plants = [
    [-0.65, -0.45, 1.85],
    [0.55, -0.55, 1.98],
    [0, 0, 2.15],
    [-0.55, 0.65, 1.82],
    [0.68, 0.52, 1.92],
  ];

  return (
    <group position={[0, 0.02, 0]}>
      {plants.map(([x, z, h], idx) => (
        <group key={idx} position={[x, 0, z]} rotation={[0, idx * 1.2, 0]}>
          {/* Segmented Stalk */}
          <mesh position={[0, h / 2, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.065, h, 8]} />
            <meshStandardMaterial color="#3E824B" roughness={0.75} />
          </mesh>
          {/* Broad Corn Leaves */}
          {[0.3, 0.52, 0.72].map((lvl, li) => (
            <group key={li} position={[0, h * lvl, 0]} rotation={[0, li * 2.1, 0]}>
              <mesh position={[0.26, 0, 0]} rotation={[0, 0, -0.95]} castShadow>
                <coneGeometry args={[0.09, 0.62, 5]} />
                <meshStandardMaterial color={leafColor} roughness={0.68} />
              </mesh>
              <mesh position={[-0.24, 0.05, 0]} rotation={[0, 0, 0.95]} castShadow>
                <coneGeometry args={[0.08, 0.56, 5]} />
                <meshStandardMaterial color={leafColor} roughness={0.68} />
              </mesh>
            </group>
          ))}
          {/* Golden Corn Cobs */}
          <mesh position={[0.11, h * 0.52, 0.06]} rotation={[0.3, 0, -0.45]} castShadow>
            <capsuleGeometry args={[0.068, 0.24, 6, 10]} />
            <meshStandardMaterial color={fruitColor} roughness={0.45} />
          </mesh>
          <mesh position={[-0.1, h * 0.44, -0.05]} rotation={[-0.25, 0, 0.5]} castShadow>
            <capsuleGeometry args={[0.06, 0.21, 6, 10]} />
            <meshStandardMaterial color={fruitColor} roughness={0.45} />
          </mesh>
          {/* Top Tassel */}
          <mesh position={[0, h + 0.14, 0]} castShadow>
            <coneGeometry args={[0.09, 0.3, 6]} />
            <meshStandardMaterial color="#D6B56A" roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function OrchardTree({
  leafColor,
  fruitColor,
}: {
  leafColor: string;
  fruitColor: string;
}) {
  const canopyClusters: [number, number, number, number][] = [
    [0, 1.95, 0, 0.68],
    [0.52, 1.72, 0.28, 0.52],
    [-0.5, 1.75, 0.26, 0.54],
    [0.12, 1.72, -0.52, 0.52],
    [-0.32, 1.68, -0.38, 0.48],
    [0.36, 2.25, -0.1, 0.45],
    [-0.28, 2.22, 0.15, 0.44],
  ];

  const fruits: [number, number, number][] = [
    [0.48, 1.48, 0.42],
    [-0.45, 1.52, 0.38],
    [0.18, 1.58, 0.62],
    [0.64, 1.85, 0.05],
    [-0.62, 1.86, -0.12],
    [0.12, 1.65, -0.62],
    [-0.25, 2.08, 0.45],
    [0.35, 2.05, -0.32],
    [0, 2.38, 0.25],
  ];

  return (
    <group position={[0, 0.02, 0]}>
      {/* Main Trunk */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.22, 1.45, 12]} />
        <meshStandardMaterial color="#5C3D2E" roughness={0.92} />
      </mesh>
      {/* Branches */}
      <mesh position={[0.26, 1.32, 0.12]} rotation={[0.18, 0, -0.58]} castShadow>
        <cylinderGeometry args={[0.06, 0.09, 0.72, 8]} />
        <meshStandardMaterial color="#5C3D2E" roughness={0.9} />
      </mesh>
      <mesh position={[-0.24, 1.35, -0.1]} rotation={[-0.18, 0, 0.55]} castShadow>
        <cylinderGeometry args={[0.06, 0.09, 0.72, 8]} />
        <meshStandardMaterial color="#5C3D2E" roughness={0.9} />
      </mesh>

      {/* Lush Multi-Sphere Canopy */}
      {canopyClusters.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow receiveShadow>
          <icosahedronGeometry args={[r, 2]} />
          <meshStandardMaterial color={leafColor} roughness={0.78} />
        </mesh>
      ))}

      {/* Glossy Fruits */}
      {fruits.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <sphereGeometry args={[0.095, 16, 16]} />
          <meshStandardMaterial
            color={fruitColor}
            roughness={0.28}
            metalness={0.08}
          />
        </mesh>
      ))}
    </group>
  );
}

function TropicalPalm({
  cropId,
  leafColor,
  fruitColor,
}: {
  cropId: string;
  leafColor: string;
  fruitColor: string;
}) {
  const isBanana = cropId === 'banana';
  const fronds = 8;

  return (
    <group position={[0, 0.02, 0]}>
      {/* Curved Segmented Trunk */}
      {[0, 1, 2, 3, 4, 5].map((seg) => (
        <mesh
          key={seg}
          position={[Math.sin(seg * 0.22) * 0.14, 0.18 + seg * 0.31, 0]}
          rotation={[0, 0, -Math.cos(seg * 0.22) * 0.08]}
          castShadow
        >
          <cylinderGeometry
            args={[
              isBanana ? 0.16 - seg * 0.01 : 0.13 - seg * 0.008,
              isBanana ? 0.19 - seg * 0.01 : 0.16 - seg * 0.008,
              0.34,
              10,
            ]}
          />
          <meshStandardMaterial
            color={isBanana ? '#4D7C46' : '#7C5A40'}
            roughness={0.86}
          />
        </mesh>
      ))}

      {/* Crown Fronds */}
      <group position={[0.13, 1.98, 0]}>
        {Array.from({ length: fronds }).map((_, i) => {
          const angle = (i / fronds) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, angle, 0]}>
              <mesh position={[0.55, 0.1, 0]} rotation={[0, 0, -1.25]} castShadow>
                <coneGeometry args={[isBanana ? 0.26 : 0.18, 1.35, 5]} />
                <meshStandardMaterial color={leafColor} roughness={0.65} />
              </mesh>
              <mesh position={[1.05, -0.18, 0]} rotation={[0, 0, -2.05]} castShadow>
                <coneGeometry args={[isBanana ? 0.22 : 0.14, 0.72, 5]} />
                <meshStandardMaterial color={leafColor} roughness={0.68} />
              </mesh>
            </group>
          );
        })}

        {/* Hanging Fruit Clusters beneath crown */}
        {[0, 1, 2, 3, 4, 5].map((fi) => {
          const a = (fi / 6) * Math.PI * 2;
          return (
            <mesh
              key={fi}
              position={[Math.cos(a) * 0.22, -0.22 - (fi % 2) * 0.1, Math.sin(a) * 0.22]}
              rotation={[0.2, a, 0.2]}
              castShadow
            >
              {isBanana ? (
                <capsuleGeometry args={[0.045, 0.2, 6, 8]} />
              ) : (
                <sphereGeometry args={[0.11, 14, 14]} />
              )}
              <meshStandardMaterial color={fruitColor} roughness={0.4} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function VineMelonPatch({
  cropId,
  leafColor,
  fruitColor,
}: {
  cropId: string;
  leafColor: string;
  fruitColor: string;
}) {
  if (cropId === 'grapes') {
    // Elegant wooden vineyard trellis with hanging grape clusters
    return (
      <group position={[0, 0.02, 0]}>
        {/* Wooden Posts */}
        {[-0.95, 0.95].map((x, i) => (
          <mesh key={i} position={[x, 0.85, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.065, 1.7, 8]} />
            <meshStandardMaterial color="#6D4C3D" roughness={0.9} />
          </mesh>
        ))}
        {/* Horizontal Crossbars */}
        {[0.85, 1.45].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.035, 0.035, 2.1, 8]} />
            <meshStandardMaterial color="#7C5A46" roughness={0.85} />
          </mesh>
        ))}
        {/* Vine Canopy */}
        {[-0.65, -0.2, 0.25, 0.65].map((x, i) => (
          <mesh key={i} position={[x, 1.48 + (i % 2) * 0.08, (i % 2 ? 0.1 : -0.1)]} castShadow>
            <icosahedronGeometry args={[0.36, 1]} />
            <meshStandardMaterial color={leafColor} roughness={0.75} />
          </mesh>
        ))}
        {/* Hanging Grape Bunches */}
        {[-0.58, -0.12, 0.32, 0.68].map((x, i) => (
          <group key={i} position={[x, 1.15, i % 2 === 0 ? 0.14 : -0.12]}>
            {[
              [0, 0, 0],
              [0.06, -0.05, 0.04],
              [-0.06, -0.05, 0.04],
              [0, -0.12, -0.03],
              [0.04, -0.14, 0.04],
              [-0.04, -0.14, 0.04],
              [0, -0.22, 0],
            ].map(([bx, by, bz], bi) => (
              <mesh key={bi} position={[bx, by, bz]} castShadow>
                <sphereGeometry args={[0.055, 12, 12]} />
                <meshStandardMaterial color={fruitColor} roughness={0.25} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    );
  }

  // Watermelon / Muskmelon creeping vine patch
  const isWatermelon = cropId === 'watermelon';
  const melons: [number, number, number, number][] = [
    [-0.55, 0.24, 0.35, 0.34],
    [0.52, 0.22, -0.28, 0.3],
    [0.05, 0.2, -0.78, 0.26],
    [0.45, 0.2, 0.68, 0.27],
  ];

  return (
    <group position={[0, 0.02, 0]}>
      {/* Creeping Vine Stems */}
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0.4]}>
        <torusGeometry args={[0.72, 0.03, 8, 28]} />
        <meshStandardMaterial color="#3F7A4A" roughness={0.8} />
      </mesh>
      {/* Broad Melon Leaves */}
      {[
        [-0.9, 0.16, -0.1],
        [-0.15, 0.18, 0.78],
        [0.85, 0.16, 0.2],
        [0.1, 0.18, 0.08],
        [-0.4, 0.16, -0.65],
        [0.72, 0.15, -0.75],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0.15, i * 1.1, 0.1]} castShadow>
          <cylinderGeometry args={[0.24, 0.22, 0.04, 7]} />
          <meshStandardMaterial color={leafColor} roughness={0.75} />
        </mesh>
      ))}
      {/* Melons */}
      {melons.map(([x, y, z, r], i) => (
        <group key={i} position={[x, y, z]} scale={isWatermelon ? [1.22, 0.92, 0.95] : [1, 0.95, 1]}>
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[r, 20, 20]} />
            <meshStandardMaterial
              color={isWatermelon ? '#1B5E20' : '#D9A05B'}
              roughness={isWatermelon ? 0.35 : 0.72}
            />
          </mesh>
          {/* Accent Stripe / Slice cue */}
          <mesh rotation={[0, Math.PI / 4, 0]}>
            <torusGeometry args={[r * 0.98, 0.018, 6, 20]} />
            <meshStandardMaterial color={isWatermelon ? '#86EFAC' : fruitColor} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function LegumeRows({
  leafColor,
  fruitColor,
}: {
  leafColor: string;
  fruitColor: string;
}) {
  const bushes: [number, number, number][] = [
    [-0.78, 0, -0.55],
    [0, 0, -0.62],
    [0.78, 0, -0.52],
    [-0.68, 0, 0.15],
    [0.05, 0, 0.1],
    [0.72, 0, 0.18],
    [-0.45, 0, 0.75],
    [0.42, 0, 0.74],
  ];

  return (
    <group position={[0, 0.02, 0]}>
      {bushes.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh position={[0, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.045, 0.36, 6]} />
            <meshStandardMaterial color="#4D6B4A" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <dodecahedronGeometry args={[0.28 + (i % 3) * 0.03, 1]} />
            <meshStandardMaterial color={leafColor} roughness={0.78} />
          </mesh>
          {/* Pods & Blossoms */}
          {[0, 1, 2].map((pi) => {
            const a = (pi / 3) * Math.PI * 2 + i;
            return (
              <mesh
                key={pi}
                position={[Math.cos(a) * 0.22, 0.35 + (pi % 2) * 0.12, Math.sin(a) * 0.22]}
                rotation={[0.4, a, 0.3]}
                castShadow
              >
                <capsuleGeometry args={[0.032, 0.11, 4, 8]} />
                <meshStandardMaterial color={fruitColor} roughness={0.5} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}

function BushCrop({
  cropId,
  leafColor,
  fruitColor,
}: {
  cropId: string;
  leafColor: string;
  fruitColor: string;
}) {
  const isCotton = cropId === 'cotton';
  const nodes: [number, number, number, number][] = [
    [0, 0.85, 0, 0.56],
    [0.48, 0.65, 0.25, 0.42],
    [-0.46, 0.68, 0.22, 0.44],
    [0.1, 0.72, -0.46, 0.42],
    [-0.28, 0.62, -0.35, 0.38],
    [0.05, 1.25, 0.05, 0.42],
  ];

  const berries: [number, number, number][] = [
    [0.42, 0.78, 0.38],
    [-0.42, 0.82, 0.35],
    [0.12, 1.15, 0.38],
    [-0.18, 1.28, 0.28],
    [0.52, 0.68, -0.1],
    [-0.5, 0.72, -0.12],
    [0.2, 0.88, -0.48],
    [-0.25, 0.92, -0.38],
    [0.25, 1.38, -0.08],
    [0.0, 0.68, 0.55],
  ];

  return (
    <group position={[0, 0.02, 0]}>
      {/* Multi-stem Woody Shrub Base */}
      {[
        [0, 0, 0, 0],
        [0.16, 0, 0.08, -0.3],
        [-0.16, 0, -0.08, 0.3],
      ].map(([x, y, z, rz], i) => (
        <mesh key={i} position={[x, y + 0.38, z]} rotation={[0, 0, rz]} castShadow>
          <cylinderGeometry args={[0.045, 0.065, 0.78, 8]} />
          <meshStandardMaterial color="#5C4033" roughness={0.9} />
        </mesh>
      ))}

      {nodes.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow receiveShadow>
          <icosahedronGeometry args={[r, 2]} />
          <meshStandardMaterial color={leafColor} roughness={0.72} />
        </mesh>
      ))}

      {/* Coffee Cherries / Fluffy Cotton Bolls / Pigeonpea Pods */}
      {berries.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <dodecahedronGeometry args={[isCotton ? 0.11 : 0.072, isCotton ? 1 : 0]} />
          <meshStandardMaterial
            color={fruitColor}
            roughness={isCotton ? 0.92 : 0.3}
            emissive={isCotton ? '#FFFFFF' : '#000000'}
            emissiveIntensity={isCotton ? 0.08 : 0}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- Animated Plant Wrapper ---------- */
function PlantScene({
  cropId,
  soil,
  showWeather,
  showLabels,
  autoRotate,
}: {
  cropId: string;
  soil: SoilInput;
  showWeather: boolean;
  showLabels: boolean;
  autoRotate: boolean;
}) {
  const plantGroupRef = useRef<THREE.Group>(null);
  const meta = CROP_METADATA[cropId] || CROP_METADATA.rice;

  useFrame((state) => {
    if (plantGroupRef.current) {
      const t = state.clock.elapsedTime;
      plantGroupRef.current.rotation.z = Math.sin(t * 1.15) * 0.025;
      plantGroupRef.current.rotation.x = Math.cos(t * 0.85) * 0.015;
    }
  });

  const mistCount = Math.max(8, Math.floor((soil.humidity / 100) * 55));

  return (
    <>
      <hemisphereLight args={['#E0F2FE', '#1E3A2F', 1.1]} />
      <directionalLight
        position={[4, 6, 4]}
        intensity={1.9}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        color="#FFFBEB"
      />
      <pointLight position={[-3.5, 2.5, -3]} intensity={0.85} color="#34D399" />

      {showWeather && <SunOrb temperature={soil.temperature} />}
      {showWeather && <RainEffect intensity={soil.rainfall} />}

      {showWeather && soil.humidity > 40 && (
        <Sparkles
          count={mistCount}
          scale={[4.2, 2.8, 4.2]}
          position={[0, 1.35, 0]}
          size={2.2}
          speed={0.35}
          opacity={0.45}
          color={soil.humidity > 78 ? '#BAE6FD' : '#D9F99D'}
        />
      )}

      <Float speed={1.15} rotationIntensity={0.05} floatIntensity={0.12}>
        <group position={[0, -0.32, 0]} scale={1.18}>
          <SoilIsland
            soil={soil}
            isRicePaddy={cropId === 'rice'}
            showLabels={showLabels}
          />

          <group ref={plantGroupRef} scale={1.12}>
            {meta.archetype === 'paddy' && (
              <PaddyCluster
                leafColor={meta.leafColor}
                grainColor={meta.fruitColor}
              />
            )}
            {meta.archetype === 'corn' && (
              <CornPlot leafColor={meta.leafColor} fruitColor={meta.fruitColor} />
            )}
            {meta.archetype === 'orchard_tree' && (
              <OrchardTree
                leafColor={meta.leafColor}
                fruitColor={meta.fruitColor}
              />
            )}
            {meta.archetype === 'tropical_palm' && (
              <TropicalPalm
                cropId={cropId}
                leafColor={meta.leafColor}
                fruitColor={meta.fruitColor}
              />
            )}
            {meta.archetype === 'vine_melon' && (
              <VineMelonPatch
                cropId={cropId}
                leafColor={meta.leafColor}
                fruitColor={meta.fruitColor}
              />
            )}
            {meta.archetype === 'legume' && (
              <LegumeRows
                leafColor={meta.leafColor}
                fruitColor={meta.fruitColor}
              />
            )}
            {meta.archetype === 'bush_crop' && (
              <BushCrop
                cropId={cropId}
                leafColor={meta.leafColor}
                fruitColor={meta.fruitColor}
              />
            )}
          </group>
        </group>
      </Float>

      <ContactShadows
        position={[0, -1.6, 0]}
        opacity={0.45}
        scale={8.5}
        blur={2.4}
        far={4.5}
        color="#051710"
      />

      <OrbitControls
        enablePan={false}
        minDistance={2.8}
        maxDistance={7.8}
        maxPolarAngle={Math.PI / 2 + 0.08}
        minPolarAngle={0.24}
        autoRotate={autoRotate}
        autoRotateSpeed={1.15}
      />
    </>
  );
}

export const PlantTerrarium3D: React.FC<TerrariumProps> = ({
  cropId,
  soil,
  heightClass = 'h-[460px]',
  compact = false,
  showControls = true,
  title,
  heroScale = false,
}) => {
  const [autoRotate, setAutoRotate] = useState(true);
  const [showWeather, setShowWeather] = useState(true);
  const [showLabels, setShowLabels] = useState(!compact);
  const [expanded, setExpanded] = useState(false);
  const meta = CROP_METADATA[cropId] || CROP_METADATA.rice;

  const isRainy = soil.rainfall > 120;
  const isHot = soil.temperature > 30;

  const cameraPos: [number, number, number] = expanded
    ? [3.35, 2.0, 3.85]
    : heroScale
    ? [3.3, 1.95, 3.8]
    : compact
    ? [3.55, 2.05, 4.1]
    : [3.45, 2.05, 3.95];

  const viewerContent = (isModal: boolean) => (
    <div
      className={`relative w-full ${
        isModal ? 'h-full' : heightClass
      } overflow-hidden ${
        isModal ? 'rounded-3xl' : 'rounded-2xl'
      } border border-emerald-950/15 bg-gradient-to-b from-[#0C261D] via-[#13382A] to-[#091A14] shadow-inner`}
    >
      {/* Subtle atmospheric top glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background: isHot
            ? 'radial-gradient(circle at 80% 15%, rgba(251, 146, 60, 0.35), transparent 55%)'
            : isRainy
            ? 'radial-gradient(circle at 50% 10%, rgba(56, 189, 248, 0.3), transparent 55%)'
            : 'radial-gradient(circle at 75% 15%, rgba(52, 211, 153, 0.28), transparent 55%)',
        }}
      />

      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: cameraPos, fov: 38 }}
      >
        <PlantScene
          cropId={cropId}
          soil={soil}
          showWeather={showWeather}
          showLabels={showLabels}
          autoRotate={autoRotate}
        />
      </Canvas>

      {/* Top Left Live Plant Pill */}
      <div className="pointer-events-none absolute left-3.5 top-3.5 flex flex-col gap-1.5">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
          <span
            className="h-2.5 w-2.5 rounded-full shadow-sm"
            style={{ backgroundColor: meta.accentColor }}
          />
          <span>{title || `3D Simulasi: ${meta.nameId}`}</span>
          <span className="text-emerald-300/85 font-normal italic hidden sm:inline">
            ({meta.scientificName})
          </span>
        </div>
        {(!compact || isModal) && (
          <div className="flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] text-amber-200 backdrop-blur-md">
              <Sun className="h-3 w-3" /> {soil.temperature.toFixed(1)}°C
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] text-sky-200 backdrop-blur-md">
              <CloudRain className="h-3 w-3" /> {Math.round(soil.rainfall)} mm
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] text-emerald-200 backdrop-blur-md">
              <Droplets className="h-3 w-3" /> {Math.round(soil.humidity)}% RH
            </span>
          </div>
        )}
      </div>

      {/* Interactive Toolbar */}
      {showControls && (
        <div className="absolute right-3.5 top-3.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            title="Putar Otomatis 360°"
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium backdrop-blur-md transition cursor-pointer ${
              autoRotate
                ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-100'
                : 'border-white/15 bg-black/35 text-white/75 hover:bg-black/50'
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Putar</span>
          </button>
          <button
            type="button"
            onClick={() => setShowWeather((v) => !v)}
            title="Efek Cuaca 3D (Hujan, Matahari, Embun)"
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium backdrop-blur-md transition cursor-pointer ${
              showWeather
                ? 'border-sky-400/50 bg-sky-500/25 text-sky-100'
                : 'border-white/15 bg-black/35 text-white/75 hover:bg-black/50'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Cuaca</span>
          </button>
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            title="Tampilkan Pin Sensor Tanah"
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium backdrop-blur-md transition cursor-pointer ${
              showLabels
                ? 'border-amber-400/50 bg-amber-500/25 text-amber-100'
                : 'border-white/15 bg-black/35 text-white/75 hover:bg-black/50'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sensor</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            title={isModal ? 'Tutup Layar Penuh' : 'Perbesar 3D (Layar Penuh)'}
            className="flex items-center gap-1 rounded-lg border border-white/20 bg-black/45 hover:bg-emerald-500/35 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition cursor-pointer"
          >
            {isModal ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Tutup</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Perbesar</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Bottom Interactive Hint */}
      <div className="pointer-events-none absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-[11px] text-emerald-100/80">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 backdrop-blur-md">
          <Compass className="h-3.5 w-3.5 text-emerald-400" />
          Geser untuk rotasi 360° · Scroll untuk zoom
        </span>
        {(!compact || isModal) && (
          <span className="hidden sm:inline rounded-full bg-black/35 px-3 py-1 backdrop-blur-md">
            Lapisan Tanah: Topsoil · Subsoil · Air Tanah · Batuan
          </span>
        )}
      </div>
    </div>
  );

  return (
    <>
      {!expanded && viewerContent(false)}

      {/* Fullscreen Theater Modal */}
      {expanded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-md">
          <div className="relative h-[88vh] w-full max-w-6xl shadow-2xl">
            {viewerContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
