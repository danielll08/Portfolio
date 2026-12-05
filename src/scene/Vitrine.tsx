import { useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group, Mesh, MeshBasicMaterial } from 'three';
import type { ProjectContent, QualityTier } from '../content/types';
import { atriumPalette, machineStepStatus, projectMaterialColors } from './materials';
import { qualitySettings } from './scene-contract';

interface VitrineProps {
  project: ProjectContent;
  active: boolean;
  machineOpen: boolean;
  machineStep: number;
  quality: QualityTier;
  reducedMotion: boolean;
  onSelect: () => void;
  children: ReactNode;
}

function StepSignals({ stepCount, currentStep, active }: { stepCount: number; currentStep: number; active: boolean }) {
  return (
    <group position={[0, 0.39, 0]}>
      {Array.from({ length: stepCount }, (_, index) => {
        const status = machineStepStatus(index, currentStep);
        const x = (index - (stepCount - 1) / 2) * 0.24;
        const color = status === 'waiting' ? atriumPalette.metal : atriumPalette.accent;
        return (
          <group key={`step-signal-${index}`} position={[x, 0, 1.08]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.042, 0.042, 0.018, 18]} />
              <meshStandardMaterial
                color={color}
                roughness={0.28}
                metalness={0.08}
                emissive={status === 'waiting' ? '#000000' : color}
                emissiveIntensity={active ? (status === 'current' ? 0.48 : 0.2) : 0.02}
                transparent
                opacity={status === 'waiting' ? 0.62 : 0.95}
              />
            </mesh>
            {status === 'current' && active && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]}>
                <ringGeometry args={[0.062, 0.068, 28]} />
                <meshBasicMaterial color={atriumPalette.accent} transparent opacity={0.56} depthWrite={false} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

export function Vitrine({
  project,
  active,
  machineOpen,
  machineStep,
  quality,
  reducedMotion,
  onSelect,
  children,
}: VitrineProps) {
  const detail = qualitySettings[quality].artifactDetail;
  const accent = projectMaterialColors[project.material];
  const stepCount = project.machine.length;
  const currentStep = Math.min(Math.max(machineStep, 0), stepCount - 1);
  const sweepRef = useRef<Group>(null);
  const activeRingRef = useRef<Mesh>(null);

  useFrame(({ clock }, delta) => {
    if (sweepRef.current && !reducedMotion) {
      sweepRef.current.rotation.y += delta * (machineOpen ? 0.78 : active ? 0.32 : 0.08);
    }
    if (activeRingRef.current) {
      const material = activeRingRef.current.material as MeshBasicMaterial;
      const pulse = reducedMotion ? 0.5 : 0.42 + Math.sin(clock.elapsedTime * (machineOpen ? 2.4 : 1.2)) * 0.12;
      material.opacity = active ? pulse : 0.12;
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect();
  };

  return (
    <group onClick={handleClick}>
      <mesh position={[0, 0.22, 0]} receiveShadow castShadow={active}>
        <cylinderGeometry args={[1.12, 1.18, 0.09, Math.max(40, detail * 2)]} />
        <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.48} metalness={0.32} transparent opacity={active ? 0.94 : 0.72} />
      </mesh>
      <mesh position={[0, 0.275, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.92, 0.94, Math.max(48, detail * 2)]} />
        <meshBasicMaterial color={atriumPalette.hairline} transparent opacity={active ? 0.72 : 0.28} depthWrite={false} />
      </mesh>
      <mesh ref={activeRingRef} position={[0, 0.282, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.13, 1.15, Math.max(56, detail * 2)]} />
        <meshBasicMaterial color={active ? accent : atriumPalette.hairline} transparent opacity={active ? 0.48 : 0.12} depthWrite={false} />
      </mesh>

      {Array.from({ length: 16 }, (_, index) => {
        const angle = (index / 16) * Math.PI * 2;
        return (
          <mesh key={`pad-tick-${index}`} position={[Math.cos(angle) * 1.04, 0.286, Math.sin(angle) * 1.04]} rotation={[0, -angle, 0]}>
            <boxGeometry args={[0.012, 0.008, index % 4 === 0 ? 0.14 : 0.065]} />
            <meshBasicMaterial color={active ? accent : atriumPalette.metal} transparent opacity={active ? (index % 4 === 0 ? 0.64 : 0.34) : 0.18} depthWrite={false} />
          </mesh>
        );
      })}

      <group ref={sweepRef} position={[0, 0.292, 0]}>
        <mesh position={[0.55, 0, 0]}>
          <boxGeometry args={[1.1, 0.006, 0.014]} />
          <meshBasicMaterial color={accent} transparent opacity={active ? 0.34 : 0.05} depthWrite={false} />
        </mesh>
      </group>

      <mesh position={[0, 1.14, -0.28]}>
        <planeGeometry args={[1.72, 1.62]} />
        <meshBasicMaterial color={accent} transparent opacity={active ? 0.045 : 0.008} depthWrite={false} />
      </mesh>
      <mesh position={[0, 1.14, -0.29]}>
        <planeGeometry args={[0.018, 1.62]} />
        <meshBasicMaterial color={accent} transparent opacity={active ? 0.22 : 0.035} depthWrite={false} />
      </mesh>

      <pointLight
        position={[0, 1.34, 0.22]}
        color={accent}
        intensity={active ? 1.15 : 0.04}
        distance={3.1}
        decay={1.8}
      />

      <group position={[0, 0.31, 0]}>{children}</group>

      {active && machineOpen && <StepSignals stepCount={stepCount} currentStep={currentStep} active={active} />}
    </group>
  );
}
