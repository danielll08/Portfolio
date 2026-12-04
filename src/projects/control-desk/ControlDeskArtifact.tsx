import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh, MeshStandardMaterial } from 'three';
import type { ArtifactRenderProps } from '../../content/types';
import { atriumPalette, projectMaterialColors } from '../../scene/materials';

const detailByQuality = {
  low: { orbitNodes: 4, queueCards: 3, consoleKeys: 5, pulseCount: 2, radialSegments: 32, sphereSegments: 12 },
  medium: { orbitNodes: 6, queueCards: 4, consoleKeys: 8, pulseCount: 3, radialSegments: 48, sphereSegments: 16 },
  high: { orbitNodes: 7, queueCards: 5, consoleKeys: 11, pulseCount: 3, radialSegments: 64, sphereSegments: 20 },
} as const;

const queueLaneStart = -0.56;
const queueLaneLength = 0.9;

function dampedAlpha(delta: number, speed: number) {
  return 1 - Math.exp(-speed * delta);
}

export function ControlDeskArtifact({ project, active, machineOpen, machineStep, quality, reducedMotion }: ArtifactRenderProps) {
  const detail = detailByQuality[quality];
  const accent = projectMaterialColors[project.material];
  const scanActive = machineOpen && machineStep === 0;
  const queueActive = machineOpen && machineStep === 1;
  const gateActive = machineOpen && machineStep === 2;

  const orbitGroupRef = useRef<Group>(null);
  const sweepRef = useRef<Group>(null);
  const scanRingRefs = useRef<Array<Mesh | null>>([]);
  const queueCardRefs = useRef<Array<Group | null>>([]);
  const gateLeftRef = useRef<Mesh>(null);
  const gateRightRef = useRef<Mesh>(null);
  const reviewPacketRef = useRef<Mesh>(null);
  const decisionRef = useRef<Mesh>(null);

  const orbitNodes = useMemo(
    () =>
      Array.from({ length: detail.orbitNodes }, (_, index) => {
        const angle = (index / detail.orbitNodes) * Math.PI * 2;
        return {
          key: `orbit-node-${index}`,
          x: Math.cos(angle) * 0.5,
          z: Math.sin(angle) * 0.5,
          tone: index % 3,
        };
      }),
    [detail.orbitNodes],
  );

  const consoleKeys = useMemo(
    () =>
      Array.from({ length: detail.consoleKeys }, (_, index) => {
        const row = index % 3;
        const column = Math.floor(index / 3);
        return {
          key: `console-key-${index}`,
          x: -0.42 + column * 0.22 + row * 0.025,
          z: -0.13 + row * 0.12,
          tone: index % 4,
        };
      }),
    [detail.consoleKeys],
  );

  const queueCards = useMemo(
    () =>
      Array.from({ length: detail.queueCards }, (_, index) => ({
        key: `queue-card-${index}`,
        initialX: queueLaneStart + ((index + 0.5) / detail.queueCards) * queueLaneLength,
      })),
    [detail.queueCards],
  );

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    const alpha = reducedMotion ? 1 : dampedAlpha(delta, 8);

    if (orbitGroupRef.current) {
      const speed = reducedMotion ? 0 : scanActive ? 0.46 : active ? 0.18 : 0.055;
      orbitGroupRef.current.rotation.y += delta * speed;
    }

    if (sweepRef.current) {
      sweepRef.current.rotation.y = reducedMotion ? -0.72 : time * (scanActive ? 1.45 : 0.42);
    }

    scanRingRefs.current.slice(0, detail.pulseCount).forEach((mesh, index) => {
      if (!mesh) return;
      const material = mesh.material as MeshStandardMaterial;
      if (reducedMotion) {
        mesh.scale.setScalar(1 + index * 0.12);
        material.opacity = scanActive ? 0.16 : 0.06;
        return;
      }
      const phase = (time * (scanActive ? 0.34 : 0.12) + index / detail.pulseCount) % 1;
      mesh.scale.setScalar(0.72 + phase * 0.55);
      material.opacity = (scanActive ? 0.25 : active ? 0.11 : 0.055) * (1 - phase);
    });

    queueCardRefs.current.slice(0, detail.queueCards).forEach((group, index) => {
      if (!group) return;
      let targetX = queueLaneStart + ((index + 0.5) / detail.queueCards) * queueLaneLength;
      if (queueActive && !reducedMotion) {
        const progress = (time * 0.18 + index / detail.queueCards) % 1;
        targetX = queueLaneStart + progress * queueLaneLength;
      } else if (queueActive) {
        targetX += 0.08;
      }
      group.position.x += (targetX - group.position.x) * alpha;
      group.position.y = 0.325 + (queueActive && !reducedMotion ? Math.sin((time + index) * 4) * 0.005 : 0);
    });

    const gateOpening = gateActive ? 0.125 : machineOpen ? 0.074 : 0.045;
    if (gateLeftRef.current) {
      gateLeftRef.current.position.z += (-gateOpening - gateLeftRef.current.position.z) * alpha;
    }
    if (gateRightRef.current) {
      gateRightRef.current.position.z += (gateOpening - gateRightRef.current.position.z) * alpha;
    }

    if (reviewPacketRef.current) {
      let targetX = machineOpen ? 0.14 : 0.02;
      if (gateActive && !reducedMotion) {
        const progress = (time * 0.28) % 1;
        targetX = 0.12 + progress * 0.62;
      } else if (gateActive) {
        targetX = 0.57;
      } else if (queueActive) {
        targetX = 0.31;
      }
      reviewPacketRef.current.position.x += (targetX - reviewPacketRef.current.position.x) * alpha;
      reviewPacketRef.current.rotation.y += delta * (gateActive && !reducedMotion ? 1.3 : 0.2);
    }

    if (decisionRef.current) {
      decisionRef.current.rotation.y += delta * (gateActive && !reducedMotion ? 0.85 : active && !reducedMotion ? 0.18 : 0);
      const targetScale = gateActive ? 1.12 : 1;
      const currentScale = decisionRef.current.scale.x;
      decisionRef.current.scale.setScalar(currentScale + (targetScale - currentScale) * alpha);
    }
  });

  return (
    <group scale={active ? 1.03 : 0.96}>
      <mesh position={[0, 0.07, 0.05]} castShadow receiveShadow>
        <boxGeometry args={[1.44, 0.14, 0.9]} />
        <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.52} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.155, 0.05]}>
        <boxGeometry args={[1.28, 0.035, 0.74]} />
        <meshStandardMaterial color={atriumPalette.mutedSurface} roughness={0.46} metalness={0.06} />
      </mesh>

      <group position={[0, 0.31, -0.07]} rotation={[-0.22, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.18, 0.045, 0.5]} />
          <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.34} metalness={0.12} />
        </mesh>
        {consoleKeys.map((key) => (
          <mesh key={key.key} position={[key.x, 0.037, key.z]}>
            <boxGeometry args={[0.095, 0.018, 0.052]} />
            <meshStandardMaterial
              color={key.tone === 0 ? accent : key.tone === 1 ? atriumPalette.porcelain : atriumPalette.metal}
              roughness={0.35}
              metalness={0.08}
              emissive={scanActive && key.tone === 0 ? accent : '#000000'}
              emissiveIntensity={scanActive && key.tone === 0 ? 0.12 : 0}
            />
          </mesh>
        ))}
      </group>

      <mesh position={[0, 0.67, -0.1]} castShadow>
        <cylinderGeometry args={[0.17, 0.22, 0.68, 6, 1]} />
        <meshStandardMaterial
          color={accent}
          transparent
          opacity={0.82}
          roughness={0.24}
          metalness={0.12}
          emissive={scanActive ? accent : '#000000'}
          emissiveIntensity={scanActive ? 0.1 : 0.025}
        />
      </mesh>
      <mesh position={[0, 0.71, -0.1]}>
        <cylinderGeometry args={[0.055, 0.055, 0.82, 12, 1]} />
        <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.28} metalness={0.16} />
      </mesh>
      <mesh position={[0, 1.04, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.17, 0.012, 8, detail.radialSegments]} />
        <meshStandardMaterial color={atriumPalette.metal} roughness={0.3} metalness={0.14} />
      </mesh>

      <mesh position={[0, 0.78, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, 0.008, 8, detail.radialSegments]} />
        <meshStandardMaterial color={atriumPalette.metal} roughness={0.34} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.78, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.36, 0.004, 6, detail.radialSegments]} />
        <meshStandardMaterial color={atriumPalette.hairline} roughness={0.4} metalness={0.08} />
      </mesh>

      {Array.from({ length: detail.pulseCount }, (_, index) => (
        <mesh
          key={`scan-pulse-${index}`}
          ref={(node) => {
            scanRingRefs.current[index] = node;
          }}
          position={[0, 0.785, -0.1]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[0.34, 0.0045, 6, detail.radialSegments]} />
          <meshStandardMaterial color={accent} transparent opacity={0.07} depthWrite={false} roughness={0.28} metalness={0.04} />
        </mesh>
      ))}

      <group ref={sweepRef} position={[0, 0.79, -0.1]}>
        <mesh position={[0.27, 0, 0]}>
          <boxGeometry args={[0.54, 0.009, 0.022]} />
          <meshStandardMaterial
            color={accent}
            transparent
            opacity={scanActive ? 0.34 : 0.14}
            depthWrite={false}
            roughness={0.3}
            metalness={0.04}
          />
        </mesh>
      </group>

      <group ref={orbitGroupRef} position={[0, 0.8, -0.1]}>
        {orbitNodes.map((node) => (
          <group key={node.key} position={[node.x, 0, node.z]}>
            <mesh castShadow={quality !== 'low'}>
              <sphereGeometry args={[0.045, detail.sphereSegments, Math.max(8, detail.sphereSegments / 2)]} />
              <meshStandardMaterial
                color={node.tone === 0 ? accent : node.tone === 1 ? atriumPalette.darkMetal : atriumPalette.porcelain}
                roughness={0.3}
                metalness={0.1}
                emissive={scanActive && node.tone === 0 ? accent : '#000000'}
                emissiveIntensity={scanActive && node.tone === 0 ? 0.12 : 0}
              />
            </mesh>
            {quality !== 'low' && (
              <mesh position={[0, 0.07, 0]}>
                <boxGeometry args={[0.01, 0.065, 0.01]} />
                <meshStandardMaterial color={atriumPalette.metal} roughness={0.34} metalness={0.1} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      <mesh position={[-0.04, 0.275, 0.375]}>
        <boxGeometry args={[1.18, 0.022, 0.018]} />
        <meshStandardMaterial
          color={queueActive ? accent : atriumPalette.darkMetal}
          roughness={0.32}
          metalness={0.1}
          emissive={queueActive ? accent : '#000000'}
          emissiveIntensity={queueActive ? 0.08 : 0}
        />
      </mesh>
      <mesh position={[-0.04, 0.275, 0.465]}>
        <boxGeometry args={[1.18, 0.022, 0.018]} />
        <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.32} metalness={0.1} />
      </mesh>

      {queueCards.map((card, index) => (
        <group
          key={card.key}
          ref={(node) => {
            queueCardRefs.current[index] = node;
          }}
          position={[card.initialX, 0.325, 0.42]}
        >
          <mesh castShadow={quality !== 'low'}>
            <boxGeometry args={[0.11, 0.055, 0.095]} />
            <meshStandardMaterial
              color={queueActive ? accent : atriumPalette.porcelain}
              roughness={0.34}
              metalness={0.07}
              emissive={queueActive ? accent : '#000000'}
              emissiveIntensity={queueActive ? 0.08 : 0}
            />
          </mesh>
          <mesh position={[0, 0.037, 0]}>
            <boxGeometry args={[0.07, 0.012, 0.055]} />
            <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.36} metalness={0.08} />
          </mesh>
        </group>
      ))}

      <group position={[0.43, 0.54, 0.42]}>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[0.21, 0.014, 8, detail.radialSegments]} />
          <meshStandardMaterial
            color={gateActive ? accent : atriumPalette.darkMetal}
            roughness={0.3}
            metalness={0.14}
            emissive={gateActive ? accent : '#000000'}
            emissiveIntensity={gateActive ? 0.1 : 0}
          />
        </mesh>
        <mesh ref={gateLeftRef} position={[0, 0, -0.045]}>
          <boxGeometry args={[0.028, 0.25, 0.024]} />
          <meshStandardMaterial color={atriumPalette.metal} roughness={0.32} metalness={0.12} />
        </mesh>
        <mesh ref={gateRightRef} position={[0, 0, 0.045]}>
          <boxGeometry args={[0.028, 0.25, 0.024]} />
          <meshStandardMaterial color={atriumPalette.metal} roughness={0.32} metalness={0.12} />
        </mesh>
      </group>

      <mesh ref={reviewPacketRef} position={[0.02, 0.54, 0.42]}>
        <octahedronGeometry args={[0.052, 0]} />
        <meshStandardMaterial
          color={gateActive ? accent : atriumPalette.porcelain}
          roughness={0.24}
          metalness={0.1}
          emissive={gateActive ? accent : '#000000'}
          emissiveIntensity={gateActive ? 0.12 : 0}
        />
      </mesh>
      <mesh ref={decisionRef} position={[0.7, 0.54, 0.42]} castShadow>
        <octahedronGeometry args={[0.064, 0]} />
        <meshStandardMaterial
          color={gateActive ? accent : atriumPalette.darkMetal}
          roughness={0.27}
          metalness={0.12}
          emissive={gateActive ? accent : '#000000'}
          emissiveIntensity={gateActive ? 0.1 : 0}
        />
      </mesh>
    </group>
  );
}
