import { useMemo, useRef } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { qualitySettings, type SceneState } from './scene-contract';
import { atriumPalette } from './materials';
import { stageFocus, stageRight } from './stage-layout';

interface AtriumArchitectureProps {
  sceneState: SceneState;
}

export function AtriumArchitecture({ sceneState }: AtriumArchitectureProps) {
  const detail = qualitySettings[sceneState.quality].architectureDetail;
  const scanRef = useRef<Group>(null);
  const gridExtent = 7;
  const gridLines = useMemo(() => {
    const count = Math.max(9, detail + 1);
    const step = (gridExtent * 2) / (count - 1);
    return Array.from({ length: count }, (_, index) => -gridExtent + index * step);
  }, [detail]);
  const railTicks = useMemo(() => Array.from({ length: 25 }, (_, index) => -4.8 + index * 0.4), []);
  const runwayRotation = Math.atan2(stageRight.x, stageRight.z);

  useFrame((_, delta) => {
    if (!scanRef.current || sceneState.reducedMotion) return;
    scanRef.current.position.z = ((scanRef.current.position.z + delta * 1.15 + 5.2) % 10.4) - 5.2;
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
          <meshBasicMaterial color={atriumPalette.accent} transparent opacity={index === Math.floor(gridLines.length / 2) ? 0.1 : 0.034} depthWrite={false} />
        </mesh>
      ))}
      {gridLines.map((z, index) => (
        <mesh key={`console-grid-z-${index}`} position={[0, 0.002, z]}>
          <boxGeometry args={[gridExtent * 2, 0.003, index === Math.floor(gridLines.length / 2) ? 0.012 : 0.005]} />
          <meshBasicMaterial color={atriumPalette.accent} transparent opacity={index === Math.floor(gridLines.length / 2) ? 0.1 : 0.034} depthWrite={false} />
        </mesh>
      ))}

      <group position={[stageFocus.x, 0.012, stageFocus.z]} rotation={[0, runwayRotation, 0]}>
        {[-0.78, 0.78].map((x) => (
          <mesh key={`runway-rail-${x}`} position={[x, 0, 0]}>
            <boxGeometry args={[0.012, 0.005, 10.4]} />
            <meshBasicMaterial color={atriumPalette.accent} transparent opacity={0.13} depthWrite={false} />
          </mesh>
        ))}
        {railTicks.map((z, index) => (
          <mesh key={`runway-tick-${index}`} position={[0, 0.001, z]}>
            <boxGeometry args={[index % 6 === 0 ? 1.72 : 1.1, 0.004, index % 6 === 0 ? 0.014 : 0.008]} />
            <meshBasicMaterial color={atriumPalette.accent} transparent opacity={index % 6 === 0 ? 0.18 : 0.075} depthWrite={false} />
          </mesh>
        ))}
        <group ref={scanRef} position={[0, 0.004, -5.2]}>
          <mesh>
            <boxGeometry args={[1.64, 0.004, 0.018]} />
            <meshBasicMaterial color={atriumPalette.accent} transparent opacity={sceneState.machineOpen ? 0.34 : 0.18} depthWrite={false} />
          </mesh>
        </group>
      </group>

      <group position={[stageFocus.x, 0.014, stageFocus.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.28, 1.3, 112]} />
          <meshBasicMaterial color={atriumPalette.accent} transparent opacity={0.46} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.52, 1.53, 112, 1, Math.PI * 0.12, Math.PI * 1.28]} />
          <meshBasicMaterial color={atriumPalette.accent} transparent opacity={0.2} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
