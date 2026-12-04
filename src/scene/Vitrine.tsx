import type { ReactNode } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { DoubleSide } from 'three';
import type { ProjectContent, QualityTier } from '../content/types';
import { atriumPalette, projectMaterialColors } from './materials';
import { qualitySettings } from './scene-contract';

interface VitrineProps {
  project: ProjectContent;
  active: boolean;
  machineOpen: boolean;
  machineStep: number;
  quality: QualityTier;
  onSelect: () => void;
  children: ReactNode;
}

const postPositions: Array<[number, number]> = [
  [-0.9, -0.9],
  [0.9, -0.9],
  [-0.9, 0.9],
  [0.9, 0.9],
];

function vitrineFacingCorrection(room: ProjectContent['room']) {
  const radius = Math.hypot(room.x, room.z);
  if (radius < 0.01) return -room.rotationY;
  return Math.atan2(room.x / radius, room.z / radius) - room.rotationY;
}

export function Vitrine({
  project,
  active,
  machineOpen,
  machineStep,
  quality,
  onSelect,
  children,
}: VitrineProps) {
  const detail = qualitySettings[quality].artifactDetail;
  const accent = projectMaterialColors[project.material];
  const stepCount = project.machine.length;
  const progress = stepCount <= 1 ? 0 : Math.min(Math.max(machineStep, 0), stepCount - 1) / (stepCount - 1);
  const flowX = -0.68 + progress * 1.36;
  const frameColor = atriumPalette.metal;
  const facingCorrection = vitrineFacingCorrection(project.room);

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect();
  };

  return (
    <group rotation={[0, facingCorrection, 0]} onClick={handleClick}>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.04, 0.28, 2.04]} />
        <meshStandardMaterial color={atriumPalette.surface} roughness={0.58} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.315, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.09, 1.9]} />
        <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.46} metalness={0.08} />
      </mesh>

      <mesh position={[0, 1.26, 0]}>
        <boxGeometry args={[1.82, 1.78, 1.82]} />
        <meshStandardMaterial
          color={atriumPalette.glass}
          transparent
          opacity={active ? 0.16 : 0.08}
          roughness={0.06}
          metalness={0.02}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>

      <mesh position={[-0.28, 1.32, 0.916]} rotation={[0, 0, -0.22]}>
        <planeGeometry args={[0.042, 1.42]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={active ? 0.18 : 0.09} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[0.45, 1.28, 0.917]} rotation={[0, 0, -0.22]}>
        <planeGeometry args={[0.024, 1.08]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={active ? 0.13 : 0.06} depthWrite={false} side={DoubleSide} />
      </mesh>

      {postPositions.map(([x, z]) => (
        <mesh key={`post-${x}-${z}`} position={[x, 1.27, z]} castShadow={active}>
          <boxGeometry args={[0.024, 1.86, 0.024]} />
          <meshStandardMaterial color={frameColor} roughness={0.3} metalness={0.08} />
        </mesh>
      ))}

      {[-0.9, 0.9].map((z) => (
        <mesh key={`rail-x-${z}`} position={[0, 2.18, z]}>
          <boxGeometry args={[1.86, 0.028, 0.028]} />
          <meshStandardMaterial color={frameColor} roughness={0.3} metalness={0.08} />
        </mesh>
      ))}
      {[-0.9, 0.9].map((x) => (
        <mesh key={`rail-z-${x}`} position={[x, 2.18, 0]}>
          <boxGeometry args={[0.028, 0.028, 1.86]} />
          <meshStandardMaterial color={frameColor} roughness={0.3} metalness={0.08} />
        </mesh>
      ))}

      <mesh position={[0, 0.37, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.02, 1.055, Math.max(48, detail * 2)]} />
        <meshStandardMaterial
          color={active ? atriumPalette.accent : atriumPalette.hairline}
          roughness={0.38}
          metalness={0.08}
          emissive={active ? atriumPalette.accent : '#000000'}
          emissiveIntensity={active ? 0.05 : 0}
        />
      </mesh>

      <group position={[0, 0.39, 0]} rotation={[0, -facingCorrection, 0]}>
        {children}
      </group>

      {active && (
        <group position={[0, 1.88, 0.96]}>
          <mesh position={[-0.73, 0, 0]}>
            <boxGeometry args={[0.1, 0.12, 0.055]} />
            <meshStandardMaterial color={accent} roughness={0.35} metalness={0.06} />
          </mesh>
          <mesh position={[0.73, 0, 0]}>
            <boxGeometry args={[0.1, 0.12, 0.055]} />
            <meshStandardMaterial color={atriumPalette.accent} roughness={0.35} metalness={0.06} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[1.36, 0.018, 0.024]} />
            <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.32} metalness={0.08} />
          </mesh>
          <mesh position={[machineOpen ? flowX : -0.68, 0.055, 0]}>
            <sphereGeometry args={[machineOpen ? 0.055 : 0.038, Math.max(12, detail), Math.max(8, detail / 2)]} />
            <meshStandardMaterial
              color={machineOpen ? atriumPalette.accent : accent}
              roughness={0.27}
              metalness={0.06}
              emissive={machineOpen ? atriumPalette.accent : '#000000'}
              emissiveIntensity={machineOpen ? 0.08 : 0}
            />
          </mesh>
        </group>
      )}

      {active && (
        <group position={[0, 0.49, 0.98]}>
          {project.machine.map((step, index) => {
            const x = stepCount === 1 ? 0 : -0.54 + (1.08 / (stepCount - 1)) * index;
            const reached = machineOpen && index <= machineStep;
            return (
              <mesh key={step.id} position={[x, 0, 0]}>
                <boxGeometry args={[0.12, 0.026, 0.035]} />
                <meshStandardMaterial
                  color={reached ? atriumPalette.accent : atriumPalette.darkMetal}
                  roughness={0.38}
                  metalness={0.06}
                />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
}
