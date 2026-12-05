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

  const floorGridX = useMemo(() => Array.from({ length: 13 }, (_, index) => -6 + index), []);
  const floorGridZ = useMemo(() => Array.from({ length: 13 }, (_, index) => -6 + index), []);
  const amberTicks = useMemo(() => Array.from({ length: 24 }, (_, index) => (index / 24) * Math.PI * 2), []);

  return (
    <group>
      <Environment resolution={64} environmentIntensity={0.38}>
        <Lightformer form="rect" color="#b9d4cf" position={[0, 4, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[5.5, 2.4]} intensity={1.15} />
        <Lightformer form="rect" color="#79bdb0" position={[-4, 1.5, 2]} target={[0, 0, 0]} scale={[1.1, 6]} intensity={1.7} />
        <Lightformer form="rect" color="#c8955f" position={[3, 2, -4]} target={[0, 0, 0]} scale={[3.2, 1.2]} intensity={0.7} />
      </Environment>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.035, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial color={atriumPalette.floor} roughness={0.86} metalness={0.04} />
      </mesh>

      {floorGridX.map((x) => (
        <mesh key={`floor-grid-x-${x}`} position={[x, 0.002, 0]}>
          <boxGeometry args={[0.008, 0.004, 13.6]} />
          <meshBasicMaterial color={atriumPalette.hairline} transparent opacity={x === 0 ? 0.42 : 0.18} depthWrite={false} />
        </mesh>
      ))}
      {floorGridZ.map((z) => (
        <mesh key={`floor-grid-z-${z}`} position={[0, 0.003, z]}>
          <boxGeometry args={[13.6, 0.004, 0.008]} />
          <meshBasicMaterial color={atriumPalette.hairline} transparent opacity={z === 0 ? 0.42 : 0.18} depthWrite={false} />
        </mesh>
      ))}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[2.06, 2.085, 112]} />
        <meshStandardMaterial color={atriumPalette.accent} roughness={0.42} metalness={0.18} emissive={atriumPalette.accent} emissiveIntensity={0.04} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[4.72, 4.735, 144]} />
        <meshStandardMaterial color={atriumPalette.hairline} roughness={0.52} metalness={0.12} />
      </mesh>

      {amberTicks.map((angle, index) => {
        const radius = index % 2 === 0 ? 4.78 : 4.66;
        return (
          <mesh
            key={`amber-tick-${index}`}
            position={[Math.cos(angle) * radius, 0.009, Math.sin(angle) * radius]}
            rotation={[0, -angle, 0]}
          >
            <boxGeometry args={[0.018, 0.01, index % 2 === 0 ? 0.19 : 0.1]} />
            <meshStandardMaterial color={atriumPalette.amber} roughness={0.42} metalness={0.16} emissive={atriumPalette.amber} emissiveIntensity={0.025} />
          </mesh>
        );
      })}

      {projects.map((project) => {
        const length = Math.hypot(project.room.x, project.room.z);
        if (length < 0.1) return null;
        return (
          <mesh
            key={project.id}
            position={[project.room.x / 2, 0.008, project.room.z / 2]}
            rotation={[0, Math.atan2(project.room.x, project.room.z), 0]}
          >
            <boxGeometry args={[0.024, 0.01, length]} />
            <meshStandardMaterial color={atriumPalette.metal} roughness={0.48} metalness={0.22} transparent opacity={0.55} />
          </mesh>
        );
      })}

      <mesh position={[0, 5.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14.2, 12.2]} />
        <meshStandardMaterial
          color={atriumPalette.glass}
          transparent
          opacity={0.075}
          roughness={0.12}
          metalness={0.08}
          depthWrite={false}
        />
      </mesh>

      {roofZBeams.map((z) => (
        <mesh key={`roof-z-${z}`} position={[0, 5.16, z]}>
          <boxGeometry args={[14.4, 0.038, 0.034]} />
          <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.38} metalness={0.32} />
        </mesh>
      ))}
      {roofXBeams.map((x) => (
        <mesh key={`roof-x-${x}`} position={[x, 5.15, 0]}>
          <boxGeometry args={[0.034, 0.038, 12.4]} />
          <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.38} metalness={0.32} />
        </mesh>
      ))}

      {[-6.8, 6.8].map((x) =>
        [-4.6, 0, 4.6].map((z) => (
          <mesh key={`column-${x}-${z}`} position={[x, 2.36, z]} castShadow>
            <boxGeometry args={[0.11, 4.72, 0.11]} />
            <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.34} metalness={0.42} />
          </mesh>
        )),
      )}

      {fins.map((x) => (
        <mesh key={`rear-fin-${x}`} position={[x, 2.28, -6.65]}>
          <boxGeometry args={[0.042, 4.35, 0.05]} />
          <meshStandardMaterial color={atriumPalette.glass} transparent opacity={0.2} roughness={0.18} metalness={0.1} />
        </mesh>
      ))}

      <mesh position={[0, 0.62, -6.72]}>
        <boxGeometry args={[13.8, 0.046, 0.046]} />
        <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.35} metalness={0.38} />
      </mesh>
      <mesh position={[0, 4.48, -6.72]}>
        <boxGeometry args={[13.8, 0.046, 0.046]} />
        <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.35} metalness={0.38} />
      </mesh>
    </group>
  );
}
