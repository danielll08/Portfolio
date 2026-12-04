import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, RoundedBox } from '@react-three/drei';
import { MathUtils, type Group, type Mesh } from 'three';
import type { ArtifactRenderProps, ProjectContent } from '../../content/types';
import { atriumPalette, projectMaterialColors } from '../../scene/materials';

const GRAPHITE = '#4e5250';
const DARK_GRAPHITE = '#343a38';
const SOFT_GRAPHITE = '#747d78';
const METER_PAPER = '#e4e7e1';
const COOL_GLASS = '#dce7e3';

function clamp01(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

function stageWeight(progress: number, index: number) {
  return clamp01(1 - Math.abs(progress - index) / 0.86);
}

function radialCorrection(room: ProjectContent['room']) {
  const radius = Math.hypot(room.x, room.z);
  if (radius < 0.01) return -room.rotationY;
  const desired = Math.atan2(room.x / radius, room.z / radius);
  return desired - room.rotationY;
}

function StateGlyph({ index, accent }: { index: number; accent: string }) {
  if (index === 0) {
    return (
      <group>
        {[-0.028, 0, 0.028].map((x, barIndex) => (
          <mesh key={x} position={[x, barIndex === 1 ? 0.008 : -0.004, 0.012]}>
            <boxGeometry args={[0.016, barIndex === 1 ? 0.064 : 0.044, 0.007]} />
            <meshStandardMaterial color={accent} roughness={0.34} metalness={0.05} />
          </mesh>
        ))}
      </group>
    );
  }

  if (index === 1) {
    return (
      <group>
        <mesh position={[0, 0, 0.012]}>
          <torusGeometry args={[0.037, 0.007, 8, 24]} />
          <meshStandardMaterial color={accent} roughness={0.34} metalness={0.05} />
        </mesh>
        <mesh position={[0.015, 0.016, 0.012]} rotation={[0, 0, -0.72]}>
          <boxGeometry args={[0.008, 0.04, 0.007]} />
          <meshStandardMaterial color={accent} roughness={0.34} metalness={0.05} />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      <mesh position={[0, 0, 0.012]}>
        <boxGeometry args={[0.066, 0.042, 0.007]} />
        <meshStandardMaterial color={accent} roughness={0.34} metalness={0.05} />
      </mesh>
      <mesh position={[0.043, 0, 0.012]}>
        <boxGeometry args={[0.012, 0.022, 0.007]} />
        <meshStandardMaterial color={accent} roughness={0.34} metalness={0.05} />
      </mesh>
    </group>
  );
}

export function DynamicTaskbarArtifact({
  project,
  active,
  machineOpen,
  machineStep,
  quality,
  reducedMotion,
}: ArtifactRenderProps) {
  const projectColor = projectMaterialColors[project.material];
  const accent = atriumPalette.accent;
  const orientation = useMemo(() => radialCorrection(project.room), [project.room]);
  const low = quality === 'low';
  const meterCenters = useMemo(() => [-0.65, -0.49, -0.33, -0.17], []);
  const meterSeeds = useMemo(
    () => [
      [0.52, 0.72, 0.44],
      [0.36, 0.58, 0.78],
      [0.74, 0.48, 0.62],
      [0.46, 0.64, 0.4],
    ],
    [],
  );
  const railPoints = useMemo<Array<[number, number, number]>>(
    () => [
      [-0.72, 0.91, 0.02],
      [-0.36, 0.95, 0.02],
      [0, 0.965, 0.02],
      [0.36, 0.95, 0.02],
      [0.72, 0.91, 0.02],
    ],
    [],
  );
  const lowerRailPoints = useMemo<Array<[number, number, number]>>(
    () => railPoints.map(([x, y, z]) => [x, 1.48 - y, z] as [number, number, number]),
    [railPoints],
  );
  const railNodeCount = low ? 4 : 6;
  const railNodeIndexes = useMemo(() => Array.from({ length: railNodeCount }, (_, index) => index), [railNodeCount]);

  const progress = useRef(machineOpen ? machineStep : 0.18);
  const meterRefs = useRef<Array<Mesh | null>>([]);
  const scanRef = useRef<Mesh>(null);
  const islandRef = useRef<Group>(null);
  const moduleRefs = useRef<Array<Group | null>>([]);
  const railNodeRefs = useRef<Array<Group | null>>([]);

  useFrame(({ clock }, delta) => {
    const target = machineOpen ? machineStep : active ? 0.32 : 0.1;
    progress.current = reducedMotion ? target : MathUtils.damp(progress.current, target, 4.5, delta);
    const p = progress.current;
    const senseI = stageWeight(p, 0);
    const contextI = stageWeight(p, 1);
    const themeI = stageWeight(p, 2);
    const time = clock.elapsedTime;

    meterRefs.current.forEach((bar, index) => {
      if (!bar) return;
      const meterIndex = Math.floor(index / 3);
      const barIndex = index % 3;
      const seed = meterSeeds[meterIndex][barIndex];
      const wave = reducedMotion ? 0 : Math.sin(time * (1.1 + meterIndex * 0.14) + barIndex * 1.9) * 0.08 * senseI;
      const height = 0.038 + clamp01(seed + wave) * 0.072;
      bar.scale.y = height;
      bar.position.y = -0.055 + height / 2;
    });

    if (scanRef.current) {
      const scanning = machineOpen && machineStep === 0;
      const u = reducedMotion
        ? 0.24 + machineStep * 0.18
        : scanning
          ? (time * 0.58) % 1
          : 0.5 + Math.sin(time * 0.28) * 0.06;
      scanRef.current.position.x = -0.69 + u * 0.54;
      scanRef.current.scale.setScalar(0.78 + senseI * 0.3);
    }

    if (islandRef.current) {
      const islandScale = 0.94 + contextI * 0.09 + senseI * 0.025;
      islandRef.current.scale.set(islandScale, islandScale, islandScale);
      islandRef.current.position.y = 0.735 + contextI * 0.018;
    }

    moduleRefs.current.forEach((module, index) => {
      if (!module) return;
      const centered = (index - 1) * 0.125;
      const switchShift = contextI * (index === 0 ? 0.045 : index === 2 ? -0.045 : 0);
      module.position.x = centered + switchShift;
      module.position.y = index === 1 ? contextI * 0.035 : 0;
      module.rotation.z = contextI * (index - 1) * -0.05;
      module.scale.setScalar(0.78 + contextI * 0.18 + (index === machineStep ? 0.04 : 0));
    });

    railNodeRefs.current.forEach((node, index) => {
      if (!node) return;
      const unevenX = -0.58 + index * (1.16 / Math.max(railNodeCount - 1, 1)) + (index % 2 === 0 ? -0.025 : 0.025);
      const alignedX = -0.55 + index * (1.1 / Math.max(railNodeCount - 1, 1));
      node.position.x = MathUtils.lerp(unevenX, alignedX, themeI);
      node.position.y = 0.94 + Math.sin((index / Math.max(railNodeCount - 1, 1)) * Math.PI) * 0.045;
      node.rotation.z = MathUtils.lerp((index % 2 === 0 ? -0.12 : 0.12), 0, themeI);
      node.scale.setScalar(0.72 + themeI * 0.2);
    });
  });

  return (
    <group rotation={[0, orientation, 0]} scale={active ? 1.03 : 0.97}>
      <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.66, 0.7, 0.07, low ? 32 : 56]} />
        <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.42} metalness={0.08} />
      </mesh>
      <mesh position={[-0.48, 0.37, -0.02]}>
        <boxGeometry args={[0.035, 0.62, 0.035]} />
        <meshStandardMaterial color={atriumPalette.metal} roughness={0.34} metalness={0.08} />
      </mesh>
      <mesh position={[0.48, 0.37, -0.02]}>
        <boxGeometry args={[0.035, 0.62, 0.035]} />
        <meshStandardMaterial color={atriumPalette.metal} roughness={0.34} metalness={0.08} />
      </mesh>

      <Line points={railPoints} color={machineOpen && machineStep === 2 ? accent : SOFT_GRAPHITE} lineWidth={1.5} transparent opacity={0.72} />
      <Line points={lowerRailPoints} color={machineOpen && machineStep === 2 ? accent : SOFT_GRAPHITE} lineWidth={1.2} transparent opacity={0.5} />

      {railNodeIndexes.map((index) => (
        <group
          key={`rail-node-${index}`}
          ref={(node) => {
            railNodeRefs.current[index] = node;
          }}
          position={[-0.58 + index * (1.16 / Math.max(railNodeCount - 1, 1)), 0.94, 0.025]}
        >
          <mesh castShadow={active}>
            <boxGeometry args={[0.07, 0.045, 0.035]} />
            <meshStandardMaterial
              color={index % 2 === 0 ? COOL_GLASS : projectColor}
              roughness={0.36}
              metalness={0.06}
              transparent
              opacity={machineOpen && machineStep === 2 ? 0.96 : 0.72}
            />
          </mesh>
        </group>
      ))}

      <RoundedBox args={[1.48, 0.22, 0.18]} radius={0.085} smoothness={low ? 3 : 6} position={[0, 0.72, 0.06]} castShadow receiveShadow>
        <meshStandardMaterial color={GRAPHITE} roughness={0.32} metalness={0.12} />
      </RoundedBox>
      <RoundedBox args={[1.36, 0.12, 0.026]} radius={0.045} smoothness={low ? 3 : 5} position={[0, 0.72, 0.158]}>
        <meshStandardMaterial color={DARK_GRAPHITE} roughness={0.38} metalness={0.08} />
      </RoundedBox>

      {meterCenters.map((x, meterIndex) => (
        <group key={`meter-${meterIndex}`} position={[x, 0.72, 0.178]}>
          <mesh>
            <boxGeometry args={[0.125, 0.14, 0.012]} />
            <meshStandardMaterial color={METER_PAPER} roughness={0.42} metalness={0.03} transparent opacity={0.88} />
          </mesh>
          {[0, 1, 2].map((barIndex) => {
            const refIndex = meterIndex * 3 + barIndex;
            return (
              <mesh
                key={`meter-bar-${meterIndex}-${barIndex}`}
                ref={(node) => {
                  meterRefs.current[refIndex] = node;
                }}
                position={[-0.034 + barIndex * 0.034, -0.02, 0.012]}
              >
                <boxGeometry args={[0.019, 1, 0.009]} />
                <meshStandardMaterial
                  color={meterIndex === 0 ? accent : meterIndex === 1 ? '#607f79' : meterIndex === 2 ? '#87908a' : '#a09068'}
                  roughness={0.34}
                  metalness={0.05}
                />
              </mesh>
            );
          })}
          <mesh position={[0, -0.083, 0.012]}>
            <boxGeometry args={[0.078, 0.008, 0.007]} />
            <meshStandardMaterial color={DARK_GRAPHITE} roughness={0.4} metalness={0.05} transparent opacity={0.6} />
          </mesh>
        </group>
      ))}

      <mesh ref={scanRef} position={[-0.34, 0.72, 0.202]}>
        <boxGeometry args={[0.018, 0.17, 0.012]} />
        <meshStandardMaterial
          color={accent}
          roughness={0.28}
          metalness={0.06}
          emissive={machineOpen && machineStep === 0 ? accent : '#000000'}
          emissiveIntensity={machineOpen && machineStep === 0 ? 0.06 : 0}
          transparent
          opacity={machineOpen && machineStep === 0 ? 0.9 : 0.5}
        />
      </mesh>

      <group ref={islandRef} position={[0.17, 0.735, 0.19]}>
        <RoundedBox args={[0.49, 0.25, 0.1]} radius={0.1} smoothness={low ? 3 : 7} castShadow>
          <meshStandardMaterial color={DARK_GRAPHITE} roughness={0.3} metalness={0.14} />
        </RoundedBox>
        <mesh position={[0, 0.096, 0.052]}>
          <boxGeometry args={[0.33, 0.012, 0.01]} />
          <meshStandardMaterial color={accent} roughness={0.32} metalness={0.06} transparent opacity={machineOpen ? 0.72 : 0.38} />
        </mesh>
        {[0, 1, 2].map((index) => (
          <group
            key={`context-module-${index}`}
            ref={(node) => {
              moduleRefs.current[index] = node;
            }}
            position={[(index - 1) * 0.125, 0, 0.055]}
          >
            <RoundedBox args={[0.1, 0.1, 0.026]} radius={0.026} smoothness={low ? 2 : 4}>
              <meshStandardMaterial color={index === 1 ? '#e7e9e2' : '#68716c'} roughness={0.34} metalness={0.07} />
            </RoundedBox>
            <StateGlyph index={index} accent={index === 1 ? accent : '#dce7e3'} />
          </group>
        ))}
      </group>

      <group position={[0.56, 0.72, 0.184]}>
        {[0, 1, 2].map((index) => (
          <mesh key={`theme-widget-${index}`} position={[index * 0.085 - 0.085, 0, 0]}>
            <boxGeometry args={[0.055, 0.082, 0.018]} />
            <meshStandardMaterial
              color={machineOpen && machineStep === 2 && index === 1 ? accent : '#6f7974'}
              roughness={0.34}
              metalness={0.07}
              transparent
              opacity={machineOpen && machineStep === 2 ? 0.95 : 0.74}
            />
          </mesh>
        ))}
      </group>

      {[-0.72, 0.72].map((x) => (
        <mesh key={`end-cap-${x}`} position={[x, 0.72, 0.06]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.11, 0.11, 0.035, low ? 18 : 28]} />
          <meshStandardMaterial color={SOFT_GRAPHITE} roughness={0.3} metalness={0.14} />
        </mesh>
      ))}
    </group>
  );
}
