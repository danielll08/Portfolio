import { useMemo } from 'react';
import type { ArtifactRenderProps } from '../content/types';

const materialColors = {
  teal: '#28706b',
  moss: '#4f7354',
  clay: '#ad6048',
  blue: '#3f6f8f',
  amber: '#a96f2f',
  graphite: '#4e5250',
} as const;

export function StubArtifact({ project, active }: ArtifactRenderProps) {
  const color = useMemo(() => materialColors[project.material], [project.material]);

  return (
    <group scale={active ? 1.04 : 1}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.82, 0.82, 0.82]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.18} />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <torusGeometry args={[0.62, 0.018, 8, 64]} />
        <meshStandardMaterial color="#d5d0c5" roughness={0.4} metalness={0.45} />
      </mesh>
    </group>
  );
}
