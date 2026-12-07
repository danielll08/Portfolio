import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { MathUtils, type Group, type Mesh } from 'three';
import type { ArtifactRenderProps, ProjectContent } from '../../content/types';
import { atriumPalette, brushedAluminium, projectMaterialColors } from '../../scene/materials';

const PAPER = '#fffdf7';
const INK = '#272622';
const SIGNAL_RED = '#c8102e';
const UK_BLUE = '#20355f';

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

function Plate() {
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[0.58, 0.18, 0.026]} />
        <meshStandardMaterial color={PAPER} roughness={0.36} metalness={0.02} />
      </mesh>
      <mesh position={[-0.225, 0, 0.017]}>
        <boxGeometry args={[0.095, 0.145, 0.008]} />
        <meshStandardMaterial color={UK_BLUE} roughness={0.4} metalness={0.02} />
      </mesh>
      {[0, 1, 2].map((line) => (
        <mesh key={`plate-line-${line}`} position={[0.075, 0.04 - line * 0.04, 0.018]}>
          <boxGeometry args={[0.31 - line * 0.04, 0.018, 0.006]} />
          <meshStandardMaterial color={INK} transparent opacity={0.34} roughness={0.52} />
        </mesh>
      ))}
    </group>
  );
}

function PaintSwatch({ index, color }: { index: number; color: string }) {
  return (
    <group rotation={[0, 0, (index - 1) * 0.16]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.075, 0.075, 0.022, 28]} />
        <meshStandardMaterial color={color} roughness={0.28} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0, 0.015]}>
        <torusGeometry args={[0.052, 0.004, 6, 24]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.36} roughness={0.25} />
      </mesh>
    </group>
  );
}

export function PaintCodeFinderArtifact({
  project,
  active,
  machineOpen,
  machineStep,
  quality,
  reducedMotion,
}: ArtifactRenderProps) {
  const accent = projectMaterialColors[project.material];
  const orientation = useMemo(() => radialCorrection(project.room), [project.room]);
  const low = quality === 'low';
  const progress = useRef(machineOpen ? machineStep : 0.2);
  const plateRef = useRef<Group>(null);
  const verifyRef = useRef<Mesh>(null);
  const swatchRefs = useRef<Array<Group | null>>([]);
  const chainPoints = useMemo<Array<[number, number, number]>>(
    () => [[-0.45, 0.42, 0.35], [-0.14, 0.68, 0.31], [0.16, 0.68, 0.31], [0.47, 0.43, 0.35]],
    [],
  );
  const swatchColors = ['#17202a', '#c8102e', '#315f9e'];

  useFrame(({ clock }, delta) => {
    const target = machineOpen ? machineStep : active ? 0.38 : 0.14;
    progress.current = reducedMotion ? target : MathUtils.damp(progress.current, target, 4.4, delta);
    const p = progress.current;
    const inputI = stageWeight(p, 0);
    const verifyI = stageWeight(p, 1);
    const outputI = stageWeight(p, 2);
    const time = clock.elapsedTime;

    if (plateRef.current) {
      plateRef.current.position.set(-0.36 + inputI * 0.07, 0.42 + inputI * 0.18, 0.31 + inputI * 0.05);
      plateRef.current.rotation.y = -0.18 + inputI * 0.12;
      plateRef.current.scale.setScalar(0.82 + inputI * 0.18);
    }
    if (verifyRef.current) {
      verifyRef.current.rotation.z = reducedMotion ? -0.35 : time * (0.2 + verifyI * 0.7);
      const scale = 0.8 + verifyI * 0.24;
      verifyRef.current.scale.setScalar(scale);
    }
    swatchRefs.current.forEach((swatch, index) => {
      if (!swatch) return;
      const lift = outputI * (0.13 + index * 0.035);
      const drift = reducedMotion ? 0 : Math.sin(time * 0.8 + index) * 0.012;
      swatch.position.set(0.28 + (index - 1) * 0.18, 0.42 + lift + drift, 0.35 - index * 0.015);
      swatch.scale.setScalar(0.72 + verifyI * 0.08 + outputI * 0.26);
    });
  });

  return (
    <group rotation={[0, orientation, 0]} scale={active ? 1.03 : 0.97}>
      <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.68, 0.72, 0.07, low ? 32 : 56]} />
        <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.42} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.53, 0.56, low ? 40 : 72]} />
        <meshStandardMaterial color={accent} roughness={0.34} metalness={0.08} transparent opacity={active ? 0.72 : 0.42} />
      </mesh>

      <group ref={plateRef} position={[-0.36, 0.42, 0.31]}>
        <Plate />
      </group>

      <group position={[0, 0.72, 0.18]}>
        <mesh ref={verifyRef}>
          <torusGeometry args={[0.18, 0.014, 8, low ? 36 : 64]} />
          <meshStandardMaterial color={machineOpen && machineStep === 1 ? accent : '#8ab8ff'} roughness={0.3} metalness={0.08} transparent opacity={0.72} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.055, low ? 12 : 20, low ? 8 : 14]} />
          <meshStandardMaterial color={SIGNAL_RED} roughness={0.27} metalness={0.04} emissive={machineOpen && machineStep === 1 ? SIGNAL_RED : '#000000'} emissiveIntensity={machineOpen && machineStep === 1 ? 0.16 : 0} />
        </mesh>
        {[0, 1, 2].map((tick) => (
          <mesh key={`credit-tick-${tick}`} position={[Math.cos(tick * 2.1) * 0.18, Math.sin(tick * 2.1) * 0.18, 0.02]}>
            <boxGeometry args={[0.035, 0.012, 0.008]} />
            <meshPhysicalMaterial color={atriumPalette.darkMetal} {...brushedAluminium} />
          </mesh>
        ))}
      </group>

      {[0, 1, 2].map((index) => (
        <group key={`paint-swatch-${index}`} ref={(node) => { swatchRefs.current[index] = node; }} position={[0.28 + (index - 1) * 0.18, 0.42, 0.35 - index * 0.015]}>
          <PaintSwatch index={index} color={swatchColors[index]} />
        </group>
      ))}

      <Line points={chainPoints} color={accent} lineWidth={1.35} transparent opacity={machineOpen ? 0.78 : 0.42} />
      {chainPoints.map((point, index) => (
        <mesh key={`paint-chain-node-${index}`} position={point}>
          <cylinderGeometry args={[0.018, 0.018, 0.024, 10]} />
          <meshPhysicalMaterial color={atriumPalette.darkMetal} {...brushedAluminium} />
        </mesh>
      ))}
    </group>
  );
}
