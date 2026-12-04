import { useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { projects } from '../content/projects';
import { qualitySettings, type SceneState } from './scene-contract';
import { atriumPalette } from './materials';

interface AtriumArchitectureProps {
  sceneState: SceneState;
}

export function AtriumArchitecture({ sceneState }: AtriumArchitectureProps) {
  const detail = qualitySettings[sceneState.quality].architectureDetail;

  const roofZBeams = useMemo(() => {
    const count = Math.max(4, Math.round(detail / 3));
    return Array.from({ length: count }, (_, index) => -6 + (12 / (count - 1)) * index);
  }, [detail]);

  const roofXBeams = useMemo(() => {
    const count = Math.max(3, Math.round(detail / 4));
    return Array.from({ length: count }, (_, index) => -5 + (10 / (count - 1)) * index);
  }, [detail]);

  const fins = useMemo(() => {
    const count = Math.max(5, Math.round(detail / 2));
    return Array.from({ length: count }, (_, index) => -6.3 + (12.6 / (count - 1)) * index);
  }, [detail]);

  return (
    <group>
      <Environment resolution={64} environmentIntensity={0.4}>
        <Lightformer form="rect" position={[0, 4, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[6, 3]} intensity={2} />
        <Lightformer form="rect" position={[-4, 1, 2]} target={[0, 0, 0]} scale={[1.3, 7]} intensity={2.2} />
        <Lightformer form="rect" position={[3, 2, -4]} target={[0, 0, 0]} scale={[4, 2]} intensity={1.5} />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.035, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial color={atriumPalette.floor} roughness={0.82} metalness={0.02} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <ringGeometry args={[2.06, 2.09, 112]} />
        <meshStandardMaterial color={atriumPalette.hairline} roughness={0.55} metalness={0.08} />
      </mesh>

      {projects.map((project) => {
        const length = Math.hypot(project.room.x, project.room.z);
        if (length < 0.1) return null;
        return (
          <mesh
            key={project.id}
            position={[project.room.x / 2, 0.006, project.room.z / 2]}
            rotation={[0, Math.atan2(project.room.x, project.room.z), 0]}
          >
            <boxGeometry args={[0.032, 0.012, length]} />
            <meshStandardMaterial color={atriumPalette.hairline} roughness={0.5} metalness={0.08} />
          </mesh>
        );
      })}

      <mesh position={[0, 5.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14.2, 12.2]} />
        <meshStandardMaterial
          color={atriumPalette.glass}
          transparent
          opacity={0.13}
          roughness={0.08}
          metalness={0.05}
          depthWrite={false}
        />
      </mesh>

      {roofZBeams.map((z) => (
        <mesh key={`roof-z-${z}`} position={[0, 5.16, z]}>
          <boxGeometry args={[14.4, 0.042, 0.038]} />
          <meshStandardMaterial color={atriumPalette.metal} roughness={0.34} metalness={0.08} />
        </mesh>
      ))}
      {roofXBeams.map((x) => (
        <mesh key={`roof-x-${x}`} position={[x, 5.15, 0]}>
          <boxGeometry args={[0.038, 0.042, 12.4]} />
          <meshStandardMaterial color={atriumPalette.metal} roughness={0.34} metalness={0.08} />
        </mesh>
      ))}

      {[-6.8, 6.8].map((x) =>
        [-4.6, 0, 4.6].map((z) => (
          <mesh key={`column-${x}-${z}`} position={[x, 2.36, z]} castShadow>
            <boxGeometry args={[0.105, 4.72, 0.105]} />
            <meshStandardMaterial color={atriumPalette.metal} roughness={0.31} metalness={0.06} />
          </mesh>
        )),
      )}

      {fins.map((x) => (
        <mesh key={`rear-fin-${x}`} position={[x, 2.28, -6.65]}>
          <boxGeometry args={[0.045, 4.35, 0.055]} />
          <meshStandardMaterial color="#cbd5cf" transparent opacity={0.48} roughness={0.24} metalness={0.08} />
        </mesh>
      ))}

      <mesh position={[0, 0.62, -6.72]}>
        <boxGeometry args={[13.8, 0.048, 0.048]} />
        <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.35} metalness={0.06} />
      </mesh>
      <mesh position={[0, 4.48, -6.72]}>
        <boxGeometry args={[13.8, 0.048, 0.048]} />
        <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.35} metalness={0.06} />
      </mesh>
    </group>
  );
}
