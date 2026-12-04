import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { MathUtils, type Group, type Mesh } from 'three';
import type { ArtifactRenderProps, ProjectContent } from '../../content/types';
import { atriumPalette, projectMaterialColors } from '../../scene/materials';

type SkillKind = 'reading' | 'writing' | 'listening' | 'speaking';

const INK = '#33413f';
const PASSAGE = '#fffdf7';
const PALE_BLUE = '#dce8eb';
const DEEP_BLUE = '#315f78';
const SKILL_HUES = ['#3f6f8f', '#6f8587', '#4f7354', '#8b7957'] as const;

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

function PassagePanel({
  side,
  lineWidths,
}: {
  side: 'left' | 'right';
  lineWidths: number[];
}) {
  const sign = side === 'left' ? -1 : 1;
  return (
    <group position={[sign * 0.205, 0.72, 0.1]} rotation={[0.02, -sign * 0.34, sign * 0.018]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.43, 0.64, 0.022]} />
        <meshStandardMaterial color={PASSAGE} roughness={0.48} metalness={0.02} />
      </mesh>
      <mesh position={[sign * -0.18, 0.25, 0.017]}>
        <boxGeometry args={[0.08, 0.035, 0.008]} />
        <meshStandardMaterial color={PALE_BLUE} roughness={0.5} metalness={0.02} />
      </mesh>
      {lineWidths.map((width, index) => (
        <mesh key={`${side}-line-${index}`} position={[sign * 0.015, 0.18 - index * 0.075, 0.018]}>
          <boxGeometry args={[width, 0.012, 0.007]} />
          <meshStandardMaterial color={INK} transparent opacity={0.42} roughness={0.6} metalness={0.02} />
        </mesh>
      ))}
    </group>
  );
}

function SkillEmblem({ kind, color }: { kind: SkillKind; color: string }) {
  if (kind === 'reading') {
    return (
      <group>
        <mesh position={[-0.045, 0, 0]} rotation={[0, 0.25, 0]}>
          <boxGeometry args={[0.09, 0.11, 0.014]} />
          <meshStandardMaterial color={color} roughness={0.35} metalness={0.04} />
        </mesh>
        <mesh position={[0.045, 0, 0]} rotation={[0, -0.25, 0]}>
          <boxGeometry args={[0.09, 0.11, 0.014]} />
          <meshStandardMaterial color={color} roughness={0.35} metalness={0.04} />
        </mesh>
      </group>
    );
  }

  if (kind === 'writing') {
    return (
      <group rotation={[0, 0, -0.58]}>
        <mesh>
          <cylinderGeometry args={[0.018, 0.018, 0.17, 10]} />
          <meshStandardMaterial color={color} roughness={0.34} metalness={0.05} />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <coneGeometry args={[0.019, 0.05, 10]} />
          <meshStandardMaterial color={INK} roughness={0.42} metalness={0.04} />
        </mesh>
      </group>
    );
  }

  if (kind === 'listening') {
    return (
      <group>
        <mesh>
          <torusGeometry args={[0.068, 0.009, 8, 28]} />
          <meshStandardMaterial color={color} roughness={0.32} metalness={0.05} />
        </mesh>
        <mesh>
          <torusGeometry args={[0.032, 0.007, 8, 22]} />
          <meshStandardMaterial color={color} roughness={0.32} metalness={0.05} />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      {[-0.045, 0, 0.045].map((x, index) => (
        <mesh key={x} position={[x, index === 1 ? 0.012 : -0.006, 0]}>
          <boxGeometry args={[0.024, index === 1 ? 0.14 : 0.1, 0.026]} />
          <meshStandardMaterial color={color} roughness={0.34} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
}

export function IeltsTutorArtifact({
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
    () => (low ? [0.3, 0.25, 0.28] : [0.3, 0.24, 0.29, 0.2, 0.27]),
    [low],
  );
  const rhythmPoints = useMemo<Array<[number, number, number]>>(
    () => [
      [-0.56, 0.28, 0.4],
      [-0.28, 0.41, 0.43],
      [0, 0.47, 0.45],
      [0.28, 0.41, 0.43],
      [0.56, 0.28, 0.4],
    ],
    [],
  );
  const nodePositions = useMemo<Array<[number, number, number]>>(
    () => [
      [-0.56, 0.74, -0.08],
      [-0.21, 0.96, -0.16],
      [0.21, 0.96, -0.16],
      [0.56, 0.74, -0.08],
    ],
    [],
  );
  const chipAngles = useMemo(() => {
    const count = low ? 3 : 4;
    return Array.from({ length: count }, (_, index) => (Math.PI * 2 * index) / count + 0.35);
  }, [low]);

  const progress = useRef(machineOpen ? machineStep : 0.25);
  const cardRef = useRef<Group>(null);
  const beadRef = useRef<Mesh>(null);
  const loopRef = useRef<Mesh>(null);
  const nodeRefs = useRef<Array<Group | null>>([]);
  const chipRefs = useRef<Array<Group | null>>([]);

  useFrame(({ clock }, delta) => {
    const target = machineOpen ? machineStep : active ? 0.38 : 0.14;
    progress.current = reducedMotion ? target : MathUtils.damp(progress.current, target, 4.4, delta);
    const p = progress.current;
    const openI = stageWeight(p, 0);
    const guideI = stageWeight(p, 1);
    const memoryI = stageWeight(p, 2);
    const time = clock.elapsedTime;

    if (cardRef.current) {
      cardRef.current.position.set(
        0,
        0.36 + openI * 0.18 + guideI * 0.08,
        0.29 + openI * 0.08,
      );
      cardRef.current.rotation.x = -0.18 - openI * 0.22;
      const scale = 0.92 + openI * 0.14;
      cardRef.current.scale.setScalar(scale);
    }

    if (beadRef.current) {
      const rhythmOn = machineOpen && machineStep === 1;
      const u = reducedMotion
        ? 0.24 + machineStep * 0.24
        : rhythmOn
          ? (Math.sin(time * 1.55) + 1) / 2
          : 0.5 + Math.sin(time * 0.35) * 0.08;
      beadRef.current.position.set(
        -0.56 + u * 1.12,
        0.28 + Math.sin(u * Math.PI) * 0.19,
        0.43 + Math.sin(u * Math.PI) * 0.025,
      );
      const beadScale = 0.72 + guideI * 0.34;
      beadRef.current.scale.setScalar(beadScale);
    }

    nodeRefs.current.forEach((node, index) => {
      if (!node) return;
      const sequence = reducedMotion ? index === machineStep % 4 : Math.floor(time * 1.6) % 4 === index;
      const guidedPulse = guideI * (sequence && !reducedMotion ? 0.13 : sequence ? 0.07 : 0.025);
      const scale = 0.82 + openI * 0.05 + guideI * 0.18 + guidedPulse;
      node.scale.setScalar(scale);
      node.position.y = nodePositions[index][1] + guideI * 0.04 + memoryI * 0.02;
    });

    if (loopRef.current) {
      loopRef.current.rotation.z = reducedMotion ? 0 : time * (0.05 + memoryI * 0.16);
      const scale = 0.86 + memoryI * 0.16;
      loopRef.current.scale.set(scale, scale * 0.72, scale);
    }

    chipRefs.current.forEach((chip, index) => {
      if (!chip) return;
      const baseAngle = chipAngles[index];
      const angle = baseAngle + (reducedMotion ? 0 : time * (0.12 + memoryI * 0.36));
      const radiusX = 0.49 + memoryI * 0.035;
      const radiusY = 0.32 + memoryI * 0.025;
      chip.position.set(Math.cos(angle) * radiusX, 0.94 + Math.sin(angle) * radiusY, -0.02);
      chip.rotation.z = angle + Math.PI / 2;
      const chipScale = 0.54 + memoryI * 0.3 + openI * 0.04;
      chip.scale.setScalar(chipScale);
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

      <mesh ref={loopRef} position={[0, 0.94, -0.04]}>
        <torusGeometry args={[0.49, 0.011, 8, low ? 48 : 76]} />
        <meshStandardMaterial
          color={machineOpen && machineStep === 2 ? accent : '#82969a'}
          roughness={0.34}
          metalness={0.06}
          transparent
          opacity={machineOpen && machineStep === 2 ? 0.86 : 0.46}
        />
      </mesh>

      {chipAngles.map((angle, index) => (
        <group
          key={`memory-chip-${angle}`}
          ref={(node) => {
            chipRefs.current[index] = node;
          }}
          position={[Math.cos(angle) * 0.49, 0.94 + Math.sin(angle) * 0.32, -0.02]}
        >
          <mesh castShadow={active}>
            <boxGeometry args={[0.16, 0.075, 0.018]} />
            <meshStandardMaterial
              color={index % 2 === 0 ? PALE_BLUE : accent}
              roughness={0.38}
              metalness={0.04}
              transparent
              opacity={machineOpen && machineStep === 2 ? 0.94 : 0.66}
            />
          </mesh>
          <mesh position={[0, 0.012, 0.012]}>
            <boxGeometry args={[0.1, 0.009, 0.006]} />
            <meshStandardMaterial color={INK} transparent opacity={0.42} roughness={0.55} />
          </mesh>
        </group>
      ))}

      <group>
        <PassagePanel side="left" lineWidths={lineWidths} />
        <PassagePanel side="right" lineWidths={lineWidths} />
        <mesh position={[0, 0.72, 0.1]}>
          <boxGeometry args={[0.035, 0.66, 0.034]} />
          <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.34} metalness={0.08} />
        </mesh>
      </group>

      {[0, 1, 2].map((layer) => (
        <mesh
          key={`passage-layer-${layer}`}
          position={[(layer - 1) * 0.055, 1.03 + layer * 0.035, -0.04 - layer * 0.025]}
          rotation={[0.04, (layer - 1) * 0.08, 0]}
        >
          <boxGeometry args={[0.48 - layer * 0.045, 0.2, 0.012]} />
          <meshStandardMaterial
            color={layer === 0 ? PASSAGE : PALE_BLUE}
            transparent
            opacity={0.3 + (2 - layer) * 0.1}
            roughness={0.4}
            metalness={0.03}
          />
        </mesh>
      ))}

      <group ref={cardRef} position={[0, 0.48, 0.34]}>
        <mesh castShadow={active}>
          <boxGeometry args={[0.48, 0.23, 0.024]} />
          <meshStandardMaterial color={PASSAGE} roughness={0.42} metalness={0.03} />
        </mesh>
        <mesh position={[-0.14, 0.052, 0.017]}>
          <boxGeometry args={[0.16, 0.018, 0.007]} />
          <meshStandardMaterial color={accent} roughness={0.42} metalness={0.04} />
        </mesh>
        {[0, 1, 2].map((line) => (
          <mesh key={`practice-card-line-${line}`} position={[0.02, 0.018 - line * 0.045, 0.017]}>
            <boxGeometry args={[0.32 - line * 0.06, 0.011, 0.006]} />
            <meshStandardMaterial color={INK} transparent opacity={0.45} roughness={0.58} />
          </mesh>
        ))}
      </group>

      <Line points={rhythmPoints} color="#6e8588" lineWidth={1.4} transparent opacity={0.58} />
      {(low ? rhythmPoints.filter((_, index) => index % 2 === 0) : rhythmPoints).map((point, index) => (
        <mesh key={`rhythm-tick-${index}`} position={point}>
          <cylinderGeometry args={[0.015, 0.015, 0.028, 10]} />
          <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.38} metalness={0.06} />
        </mesh>
      ))}
      <mesh ref={beadRef} position={[0, 0.47, 0.45]}>
        <sphereGeometry args={[0.052, low ? 12 : 20, low ? 8 : 14]} />
        <meshStandardMaterial
          color={machineOpen && machineStep === 1 ? accent : DEEP_BLUE}
          roughness={0.26}
          metalness={0.06}
          emissive={machineOpen && machineStep === 1 ? accent : '#000000'}
          emissiveIntensity={machineOpen && machineStep === 1 ? 0.08 : 0}
        />
      </mesh>

      {(['reading', 'writing', 'listening', 'speaking'] as SkillKind[]).map((kind, index) => (
        <group
          key={kind}
          ref={(node) => {
            nodeRefs.current[index] = node;
          }}
          position={nodePositions[index]}
        >
          <mesh position={[0, -0.13, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.22, 8]} />
            <meshStandardMaterial color={atriumPalette.metal} roughness={0.36} metalness={0.08} />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <cylinderGeometry args={[0.09, 0.1, 0.035, low ? 18 : 28]} />
            <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.4} metalness={0.07} />
          </mesh>
          <group position={[0, 0.07, 0.02]}>
            <SkillEmblem kind={kind} color={SKILL_HUES[index]} />
          </group>
        </group>
      ))}

      <Line
        points={[
          [-0.56, 0.73, -0.08],
          [-0.22, 0.88, -0.15],
          [0, 0.94, -0.05],
          [0.22, 0.88, -0.15],
          [0.56, 0.73, -0.08],
        ]}
        color={accent}
        lineWidth={1}
        transparent
        opacity={machineOpen && machineStep === 1 ? 0.72 : 0.28}
      />
    </group>
  );
}
