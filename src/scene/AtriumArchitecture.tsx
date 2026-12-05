import { useMemo, useRef } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { Group, MeshStandardMaterial } from 'three';
import { projects } from '../content/projects';
import { qualitySettings, type SceneState } from './scene-contract';
import { atriumPalette } from './materials';

interface AtriumArchitectureProps {
  sceneState: SceneState;
}

export function AtriumArchitecture({ sceneState }: AtriumArchitectureProps) {
  const detail = qualitySettings[sceneState.quality].architectureDetail;
  const activeProject = projects.find((project) => project.id === sceneState.activeProjectId) ?? projects[0];
  const scanRef = useRef<Group>(null);

  const gridExtent = 7;
  const gridLines = useMemo(() => {
    const count = Math.max(9, detail + 1);
    const step = (gridExtent * 2) / (count - 1);
    return Array.from({ length: count }, (_, index) => -gridExtent + index * step);
  }, [detail]);

  const activeTicks = useMemo(() => Array.from({ length: 24 }, (_, index) => (index / 24) * Math.PI * 2), []);

  useFrame((_, delta) => {
    if (!scanRef.current || sceneState.reducedMotion) return;
    scanRef.current.rotation.y += delta * (sceneState.machineOpen ? 0.5 : 0.22);
  });

  return (
    <group>
      <Environment resolution={64} environmentIntensity={0.22}>
        <Lightformer form="rect" color="#51ff9a" position={[0, 4, 1]} rotation={[Math.PI / 2, 0, 0]} scale={[4.8, 1.1]} intensity={0.7} />
        <Lightformer form="rect" color="#153822" position={[-4, 1.4, 2]} target={[0, 0, 0]} scale={[1.2, 5]} intensity={1.2} />
        <Lightformer form="rect" color="#e9f0e6" position={[3, 2.2, -4]} target={[0, 0, 0]} scale={[2.4, 0.55]} intensity={0.32} />
      </Environment>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial color={atriumPalette.floor} roughness={0.9} metalness={0.02} />
      </mesh>

      {gridLines.map((x, index) => (
        <mesh key={`console-grid-x-${index}`} position={[x, 0.001, 0]}>
          <boxGeometry args={[index === Math.floor(gridLines.length / 2) ? 0.012 : 0.005, 0.003, gridExtent * 2]} />
          <meshBasicMaterial color={atriumPalette.accent} transparent opacity={index === Math.floor(gridLines.length / 2) ? 0.13 : 0.045} depthWrite={false} />
        </mesh>
      ))}
      {gridLines.map((z, index) => (
        <mesh key={`console-grid-z-${index}`} position={[0, 0.002, z]}>
          <boxGeometry args={[gridExtent * 2, 0.003, index === Math.floor(gridLines.length / 2) ? 0.012 : 0.005]} />
          <meshBasicMaterial color={atriumPalette.accent} transparent opacity={index === Math.floor(gridLines.length / 2) ? 0.13 : 0.045} depthWrite={false} />
        </mesh>
      ))}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[2.03, 2.045, 112]} />
        <meshBasicMaterial color={atriumPalette.accent} transparent opacity={0.11} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[4.78, 4.795, 144]} />
        <meshBasicMaterial color={atriumPalette.hairline} transparent opacity={0.55} depthWrite={false} />
      </mesh>

      {projects.map((project) => {
        const length = Math.hypot(project.room.x, project.room.z);
        if (length < 0.1) return null;
        return (
          <mesh
            key={project.id}
            position={[project.room.x / 2, 0.007, project.room.z / 2]}
            rotation={[0, Math.atan2(project.room.x, project.room.z), 0]}
          >
            <boxGeometry args={[0.012, 0.005, length]} />
            <meshBasicMaterial color={atriumPalette.accent} transparent opacity={project.id === sceneState.activeProjectId ? 0.22 : 0.055} depthWrite={false} />
          </mesh>
        );
      })}

      <group position={[activeProject.room.x, 0.012, activeProject.room.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.28, 1.3, 112]} />
          <meshBasicMaterial color={atriumPalette.accent} transparent opacity={0.52} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.48, 1.49, 112, 1, Math.PI * 0.12, Math.PI * 1.28]} />
          <meshBasicMaterial color={atriumPalette.accent} transparent opacity={0.24} depthWrite={false} />
        </mesh>
        {activeTicks.map((angle, index) => (
          <mesh
            key={`active-tick-${index}`}
            position={[Math.cos(angle) * 1.48, 0, Math.sin(angle) * 1.48]}
            rotation={[0, -angle, 0]}
          >
            <boxGeometry args={[0.01, 0.006, index % 4 === 0 ? 0.14 : 0.065]} />
            <meshBasicMaterial color={atriumPalette.accent} transparent opacity={index % 4 === 0 ? 0.52 : 0.22} depthWrite={false} />
          </mesh>
        ))}
        <group ref={scanRef}>
          <mesh position={[0.78, 0.002, 0]}>
            <boxGeometry args={[1.56, 0.004, 0.018]} />
            <meshBasicMaterial color={atriumPalette.accent} transparent opacity={0.32} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
