import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { MathUtils, type Group, type Mesh } from 'three';
import type { ArtifactRenderProps, ProjectContent } from '../../content/types';
import { atriumPalette, brushedAluminium, projectMaterialColors } from '../../scene/materials';

const PAPER = '#fffdf7';
const INK = '#3d3830';
const PALE_AMBER = '#eadfca';
const SOFT_AMBER = '#c8a76a';
const DICTIONARY_GLASS = '#e7ece7';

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

function NotebookPage({
  side,
  lineWidths,
  low,
}: {
  side: 'left' | 'right';
  lineWidths: number[];
  low: boolean;
}) {
  const sign = side === 'left' ? -1 : 1;
  const highlightLines = side === 'right' ? [1, 3] : [2];

  return (
    <group position={[sign * 0.22, 0.57, 0.08]} rotation={[0.03, -sign * 0.25, sign * 0.012]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.56, 0.022]} />
        <meshStandardMaterial color={PAPER} roughness={0.52} metalness={0.02} />
      </mesh>
      <mesh position={[sign * -0.15, 0.205, 0.017]}>
        <boxGeometry args={[0.13, 0.035, 0.007]} />
        <meshStandardMaterial color={PALE_AMBER} roughness={0.5} metalness={0.02} />
      </mesh>
      {lineWidths.map((width, index) => {
        const highlighted = highlightLines.includes(index);
        return (
          <group key={`${side}-note-line-${index}`}>
            {(!low || index % 2 === 0) && (
              <mesh position={[sign * 0.025, 0.14 - index * 0.067, 0.018]}>
                <boxGeometry args={[width, 0.011, 0.006]} />
                <meshStandardMaterial
                  color={highlighted ? SOFT_AMBER : INK}
                  transparent
                  opacity={highlighted ? 0.76 : 0.42}
                  roughness={0.56}
                  metalness={0.02}
                />
              </mesh>
            )}
            {side === 'left' && index < 4 && (
              <mesh position={[sign * -0.17, 0.14 - index * 0.067, 0.018]}>
                <boxGeometry args={[0.018, 0.018, 0.006]} />
                <meshStandardMaterial color={INK} transparent opacity={0.5} roughness={0.58} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

function WordCard({ accent, detailed }: { accent: string; detailed: boolean }) {
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[0.27, 0.15, 0.024]} />
        <meshStandardMaterial color={PAPER} roughness={0.4} metalness={0.03} />
      </mesh>
      <mesh position={[-0.065, 0.045, 0.017]}>
        <boxGeometry args={[0.11, 0.02, 0.007]} />
        <meshStandardMaterial color={accent} roughness={0.38} metalness={0.04} />
      </mesh>
      <mesh position={[0.02, 0.008, 0.017]}>
        <boxGeometry args={[0.16, 0.01, 0.006]} />
        <meshStandardMaterial color={INK} transparent opacity={0.46} roughness={0.58} />
      </mesh>
      {detailed && (
        <>
          <mesh position={[0.025, -0.026, 0.017]}>
            <boxGeometry args={[0.17, 0.009, 0.006]} />
            <meshStandardMaterial color={INK} transparent opacity={0.34} roughness={0.58} />
          </mesh>
          <mesh position={[0.008, -0.055, 0.017]}>
            <boxGeometry args={[0.13, 0.009, 0.006]} />
            <meshStandardMaterial color={INK} transparent opacity={0.28} roughness={0.58} />
          </mesh>
        </>
      )}
    </group>
  );
}

function DictionaryLayer({ index, accent, low }: { index: number; accent: string; low: boolean }) {
  const width = 0.3 - index * 0.025;
  return (
    <group>
      <mesh castShadow={index === 0}>
        <boxGeometry args={[width, 0.22, 0.014]} />
        <meshStandardMaterial
          color={index === 0 ? PAPER : DICTIONARY_GLASS}
          transparent={index !== 0}
          opacity={index === 0 ? 1 : 0.64}
          roughness={0.38}
          metalness={0.03}
        />
      </mesh>
      <mesh position={[-width * 0.22, 0.072, 0.012]}>
        <boxGeometry args={[width * 0.34, 0.018, 0.006]} />
        <meshStandardMaterial color={accent} roughness={0.4} metalness={0.04} />
      </mesh>
      {(low ? [0, 1] : [0, 1, 2]).map((line) => (
        <mesh key={`dictionary-line-${index}-${line}`} position={[0.008, 0.034 - line * 0.045, 0.012]}>
          <boxGeometry args={[width * (0.64 - line * 0.09), 0.009, 0.005]} />
          <meshStandardMaterial color={INK} transparent opacity={0.4 - line * 0.05} roughness={0.58} />
        </mesh>
      ))}
      {index === 1 && (
        <group position={[-0.09, -0.064, 0.013]}>
          <mesh>
            <torusGeometry args={[0.018, 0.004, 6, 16]} />
            <meshStandardMaterial color={accent} roughness={0.38} metalness={0.04} />
          </mesh>
          <mesh position={[0.034, 0, 0]}>
            <boxGeometry args={[0.032, 0.006, 0.005]} />
            <meshStandardMaterial color={accent} roughness={0.38} metalness={0.04} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function LexiNoteArtifact({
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
  const lineWidths = useMemo(
    () => (low ? [0.3, 0.24, 0.28, 0.2] : [0.3, 0.25, 0.28, 0.21, 0.26]),
    [low],
  );
  const cardBases = useMemo<Array<[number, number, number]>>(
    () => [
      [-0.28, 0.92, 0.21],
      [0.02, 1.08, 0.16],
      [0.31, 0.94, 0.18],
    ],
    [],
  );
  const tickCount = low ? 8 : 12;
  const tickAngles = useMemo(
    () => Array.from({ length: tickCount }, (_, index) => (Math.PI * 2 * index) / tickCount),
    [tickCount],
  );
  const reviewAngles = useMemo(() => [0.4, 2.35, 4.35], []);

  const progress = useRef(machineOpen ? machineStep : 0.2);
  const captureRefs = useRef<Array<Group | null>>([]);
  const layerRefs = useRef<Array<Group | null>>([]);
  const ringGroupRef = useRef<Group>(null);
  const reviewRefs = useRef<Array<Mesh | null>>([]);

  useFrame(({ clock }, delta) => {
    const target = machineOpen ? machineStep : active ? 0.34 : 0.12;
    progress.current = reducedMotion ? target : MathUtils.damp(progress.current, target, 4.3, delta);
    const p = progress.current;
    const captureI = stageWeight(p, 0);
    const enrichI = stageWeight(p, 1);
    const srsI = stageWeight(p, 2);
    const time = clock.elapsedTime;

    captureRefs.current.forEach((card, index) => {
      if (!card) return;
      const base = cardBases[index];
      const drift = reducedMotion ? 0 : Math.sin(time * 0.72 + index * 1.7) * 0.012 * (0.3 + captureI);
      card.position.set(
        base[0] + enrichI * (index - 1) * 0.025,
        base[1] + captureI * (index === 0 ? 0.14 : 0.07) + drift,
        base[2] + captureI * 0.045,
      );
      card.rotation.z = (index - 1) * 0.07 + (reducedMotion ? 0 : Math.sin(time * 0.48 + index) * 0.018);
      card.scale.setScalar(0.68 + captureI * 0.23 + enrichI * 0.08);
    });

    layerRefs.current.forEach((layer, index) => {
      if (!layer) return;
      const spread = enrichI * (index - 1) * 0.13;
      layer.position.set(0.1 + spread, 1.06 + enrichI * index * 0.018, 0.03 - index * 0.035);
      layer.rotation.y = -0.16 + enrichI * (index - 1) * 0.18;
      layer.rotation.z = enrichI * (index - 1) * 0.045;
      layer.scale.setScalar(0.72 + captureI * 0.08 + enrichI * 0.19);
    });

    if (ringGroupRef.current) {
      ringGroupRef.current.rotation.z = reducedMotion ? 0 : time * (0.025 + srsI * 0.11);
      const scale = 0.88 + srsI * 0.1;
      ringGroupRef.current.scale.set(scale, scale, scale);
    }

    reviewRefs.current.forEach((bead, index) => {
      if (!bead) return;
      const angle = reviewAngles[index] + (reducedMotion ? 0 : time * (0.1 + srsI * 0.34));
      bead.position.set(Math.cos(angle) * 0.47, 0.96 + Math.sin(angle) * 0.35, -0.05);
      bead.scale.setScalar(0.72 + srsI * 0.38 + (index === machineStep ? 0.06 : 0));
    });
  });

  return (
    <group rotation={[0, orientation, 0]} scale={active ? 1.03 : 0.97}>
      <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.68, 0.72, 0.07, low ? 32 : 56]} />
        <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.42} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.54, 0.565, low ? 40 : 72]} />
        <meshStandardMaterial color={accent} roughness={0.36} metalness={0.07} transparent opacity={active ? 0.7 : 0.42} />
      </mesh>

      <group>
        <NotebookPage side="left" lineWidths={lineWidths} low={low} />
        <NotebookPage side="right" lineWidths={lineWidths} low={low} />
        {[0, 1, 2, 3, 4].map((index) => (
          <mesh key={`notebook-ring-${index}`} position={[0, 0.35 + index * 0.105, 0.12]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.026, 0.006, 6, 18]} />
            <meshPhysicalMaterial color={atriumPalette.darkMetal} {...brushedAluminium} />
          </mesh>
        ))}
      </group>

      <group ref={ringGroupRef} position={[0, 0, 0]}>
        <mesh position={[0, 0.96, -0.055]} scale={[1, 0.74, 1]}>
          <torusGeometry args={[0.47, 0.01, 8, low ? 48 : 76]} />
          <meshStandardMaterial
            color={machineOpen && machineStep === 2 ? accent : '#a89d87'}
            roughness={0.36}
            metalness={0.06}
            transparent
            opacity={machineOpen && machineStep === 2 ? 0.84 : 0.42}
          />
        </mesh>
        {tickAngles.map((angle, index) => (
          <mesh
            key={`srs-tick-${index}`}
            position={[Math.cos(angle) * 0.47, 0.96 + Math.sin(angle) * 0.35, -0.047]}
            rotation={[0, 0, angle]}
          >
            <boxGeometry args={[index % 3 === 0 ? 0.052 : 0.032, 0.009, 0.009]} />
            <meshStandardMaterial
              color={machineOpen && machineStep === 2 ? accent : atriumPalette.darkMetal}
              roughness={0.4}
              metalness={0.06}
              transparent
              opacity={machineOpen && machineStep === 2 ? 0.86 : 0.45}
            />
          </mesh>
        ))}
      </group>

      {reviewAngles.map((angle, index) => (
        <mesh
          key={`review-dot-${index}`}
          ref={(node) => {
            reviewRefs.current[index] = node;
          }}
          position={[Math.cos(angle) * 0.47, 0.96 + Math.sin(angle) * 0.35, -0.05]}
        >
          <sphereGeometry args={[0.038, low ? 10 : 16, low ? 8 : 12]} />
          <meshStandardMaterial
            color={index === 1 ? PALE_AMBER : accent}
            roughness={0.3}
            metalness={0.05}
            transparent
            opacity={machineOpen && machineStep === 2 ? 0.95 : 0.58}
          />
        </mesh>
      ))}

      {cardBases.map((base, index) => (
        <group
          key={`captured-card-${index}`}
          ref={(node) => {
            captureRefs.current[index] = node;
          }}
          position={base}
        >
          <WordCard accent={accent} detailed={index !== 2 || !low} />
        </group>
      ))}

      {[0, 1, 2].map((index) => (
        <group
          key={`dictionary-layer-${index}`}
          ref={(node) => {
            layerRefs.current[index] = node;
          }}
          position={[0.1, 1.06, 0.03 - index * 0.035]}
        >
          <DictionaryLayer index={index} accent={accent} low={low} />
        </group>
      ))}

      <Line
        points={[
          [0.25, 0.66, 0.16],
          [0.19, 0.78, 0.2],
          [0.02, 1.0, 0.18],
        ]}
        color={accent}
        lineWidth={1.2}
        transparent
        opacity={machineOpen && machineStep === 0 ? 0.74 : 0.3}
      />
      <Line
        points={[
          [-0.21, 0.65, 0.16],
          [-0.27, 0.78, 0.2],
          [-0.28, 0.9, 0.22],
        ]}
        color="#9b8d73"
        lineWidth={1}
        transparent
        opacity={machineOpen && machineStep === 0 ? 0.58 : 0.24}
      />
    </group>
  );
}
