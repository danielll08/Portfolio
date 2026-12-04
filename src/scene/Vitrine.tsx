import type { ReactNode } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { DoubleSide } from 'three';
import type { ProjectContent, QualityTier } from '../content/types';
import { atriumPalette, brushedAluminium, machineStepStatus, projectMaterialColors } from './materials';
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

function StepMark({ status }: { status: ReturnType<typeof machineStepStatus> }) {
  const color = status === 'waiting' ? atriumPalette.secondaryText : atriumPalette.accent;

  return (
    <>
      <mesh>
        <circleGeometry args={[0.087, 24]} />
        <meshBasicMaterial color={atriumPalette.porcelain} toneMapped={false} />
      </mesh>
      {status === 'completed' ? (
        <group position={[0, 0, 0.006]}>
          <mesh position={[-0.026, -0.012, 0]} rotation={[0, 0, -Math.PI / 4]}>
            <planeGeometry args={[0.046, 0.019]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          <mesh position={[0.013, 0, 0]} rotation={[0, 0, Math.PI / 4]}>
            <planeGeometry args={[0.085, 0.019]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        </group>
      ) : (
        <mesh position={[0, 0, 0.006]}>
          {status === 'current' ? <circleGeometry args={[0.057, 24]} /> : <ringGeometry args={[0.036, 0.056, 24]} />}
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      )}
    </>
  );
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
  const currentStep = Math.min(Math.max(machineStep, 0), stepCount - 1);
  const stepRailWidth = 0.78;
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
          <meshPhysicalMaterial color={frameColor} {...brushedAluminium} anisotropyRotation={Math.PI / 2} />
        </mesh>
      ))}

      {[-0.9, 0.9].map((z) => (
        <mesh key={`rail-x-${z}`} position={[0, 2.18, z]}>
          <boxGeometry args={[1.86, 0.028, 0.028]} />
          <meshPhysicalMaterial color={frameColor} {...brushedAluminium} />
        </mesh>
      ))}
      {[-0.9, 0.9].map((x) => (
        <mesh key={`rail-z-${x}`} position={[x, 2.18, 0]}>
          <boxGeometry args={[0.028, 0.028, 1.86]} />
          <meshPhysicalMaterial color={frameColor} {...brushedAluminium} />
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

      {active && !machineOpen && (
        <group position={[0, 2.24, 0.96]}>
          <mesh position={[-0.73, 0, 0]}>
            <boxGeometry args={[0.072, 0.072, 0.04]} />
            <meshStandardMaterial color={accent} roughness={0.35} metalness={0.06} />
          </mesh>
          <mesh position={[0.73, 0, 0]}>
            <boxGeometry args={[0.072, 0.072, 0.04]} />
            <meshStandardMaterial color={atriumPalette.accent} roughness={0.35} metalness={0.06} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[1.36, 0.012, 0.016]} />
            <meshPhysicalMaterial color={frameColor} {...brushedAluminium} />
          </mesh>
          <mesh position={[-0.68, 0.038, 0]}>
            <sphereGeometry args={[0.038, Math.max(12, detail), Math.max(8, detail / 2)]} />
            <meshStandardMaterial color={accent} roughness={0.27} metalness={0.06} />
          </mesh>
        </group>
      )}

      {active && machineOpen && (
        <group position={[0, 0.65, 1.06]}>
          {stepCount > 1 && (
            <mesh>
              <boxGeometry args={[stepRailWidth, 0.014, 0.016]} />
              <meshPhysicalMaterial color={frameColor} {...brushedAluminium} />
            </mesh>
          )}
          {project.machine.map((step, index) => {
            const x = stepCount === 1 ? 0 : stepRailWidth * (index / (stepCount - 1) - 0.5);
            return (
              <group key={step.id} position={[x, 0, 0.013]} rotation={[-0.29, 0, 0]}>
                <StepMark status={machineStepStatus(index, currentStep)} />
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
}
