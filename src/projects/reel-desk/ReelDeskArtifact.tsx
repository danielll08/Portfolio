import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh, MeshStandardMaterial } from 'three';
import type { ArtifactRenderProps } from '../../content/types';
import { atriumPalette, projectMaterialColors } from '../../scene/materials';

const detailByQuality = {
  low: { scriptSheets: 2, lineRows: 2, timelineClips: 4, qaTicks: 3, radialSegments: 32, sphereSegments: 12 },
  medium: { scriptSheets: 3, lineRows: 2, timelineClips: 5, qaTicks: 4, radialSegments: 48, sphereSegments: 16 },
  high: { scriptSheets: 3, lineRows: 3, timelineClips: 6, qaTicks: 5, radialSegments: 64, sphereSegments: 20 },
} as const;

const timelineStart = -0.34;
const timelineLength = 0.68;

function dampedAlpha(delta: number, speed: number) {
  return 1 - Math.exp(-speed * delta);
}

export function ReelDeskArtifact({ project, active, machineOpen, machineStep, quality, reducedMotion }: ArtifactRenderProps) {
  const detail = detailByQuality[quality];
  const accent = projectMaterialColors[project.material];
  const scriptActive = machineOpen && machineStep === 0;
  const renderActive = machineOpen && machineStep === 1;
  const publishActive = machineOpen && machineStep === 2;

  const facingRotation = Math.atan2(project.room.x, project.room.z) - project.room.rotationY;

  const scanBarRef = useRef<Mesh>(null);
  const scriptCursorRef = useRef<Mesh>(null);
  const timelineShuttleRef = useRef<Group>(null);
  const approvalSealRef = useRef<Group>(null);
  const publishPacketRef = useRef<Mesh>(null);
  const channelRefs = useRef<Array<Mesh | null>>([]);

  const scriptSheets = useMemo(
    () =>
      Array.from({ length: detail.scriptSheets }, (_, index) => ({
        key: `script-sheet-${index}`,
        x: -0.43 + index * 0.018,
        y: 0.52 + index * 0.17,
        z: 0.09 - index * 0.018,
        rotationZ: -0.09 + index * 0.075,
      })),
    [detail.scriptSheets],
  );

  const lineRows = useMemo(() => Array.from({ length: detail.lineRows }, (_, index) => 0.026 - index * 0.026), [detail.lineRows]);

  const timelineClips = useMemo(
    () =>
      Array.from({ length: detail.timelineClips }, (_, index) => ({
        key: `timeline-clip-${index}`,
        x: timelineStart + (index / Math.max(detail.timelineClips - 1, 1)) * timelineLength,
      })),
    [detail.timelineClips],
  );

  const qaTicks = useMemo(
    () =>
      Array.from({ length: detail.qaTicks }, (_, index) => 0.41 + (index / Math.max(detail.qaTicks - 1, 1)) * 0.7),
    [detail.qaTicks],
  );

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    const alpha = reducedMotion ? 1 : dampedAlpha(delta, 8);

    if (scanBarRef.current) {
      let targetY = -0.28 + machineStep * 0.18;
      if (renderActive && !reducedMotion) {
        targetY = -0.32 + ((time * 0.34) % 1) * 0.64;
      } else if (renderActive) {
        targetY = 0.02;
      }
      scanBarRef.current.position.y += (targetY - scanBarRef.current.position.y) * alpha;
      const material = scanBarRef.current.material as MeshStandardMaterial;
      material.opacity = renderActive ? 0.52 : machineOpen ? 0.25 : 0.14;
    }

    if (scriptCursorRef.current) {
      const progress = scriptActive && !reducedMotion ? (time * 0.3) % 1 : scriptActive ? 0.62 : 0;
      scriptCursorRef.current.position.y = 0.48 + progress * 0.42;
      const material = scriptCursorRef.current.material as MeshStandardMaterial;
      material.opacity = scriptActive ? 0.5 : 0;
    }

    if (timelineShuttleRef.current) {
      let targetX = timelineStart + (machineStep / 2) * timelineLength;
      if (renderActive && !reducedMotion) {
        targetX = timelineStart + ((time * 0.22) % 1) * timelineLength;
      } else if (scriptActive) {
        targetX = timelineStart;
      } else if (publishActive) {
        targetX = timelineStart + timelineLength;
      }
      timelineShuttleRef.current.position.x += (targetX - timelineShuttleRef.current.position.x) * alpha;
    }

    if (approvalSealRef.current) {
      approvalSealRef.current.rotation.z += delta * (publishActive && !reducedMotion ? 0.9 : active && !reducedMotion ? 0.12 : 0);
      const targetScale = publishActive ? 1.1 : 1;
      approvalSealRef.current.scale.setScalar(approvalSealRef.current.scale.x + (targetScale - approvalSealRef.current.scale.x) * alpha);
    }

    if (publishPacketRef.current) {
      const progress = publishActive && !reducedMotion ? (time * 0.32) % 1 : publishActive ? 0.78 : machineStep === 1 ? 0.15 : 0;
      publishPacketRef.current.position.x = 0.47 + progress * 0.16;
      publishPacketRef.current.position.y = 0.98 + progress * 0.27;
      const material = publishPacketRef.current.material as MeshStandardMaterial;
      material.opacity = publishActive ? 0.9 : machineOpen ? 0.36 : 0.18;
    }

    channelRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const material = mesh.material as MeshStandardMaterial;
      const pulse = publishActive && !reducedMotion ? Math.max(0, Math.sin(time * 2.4 - index * 0.9)) : publishActive ? 0.7 : 0;
      material.emissiveIntensity = publishActive ? 0.05 + pulse * 0.1 : 0;
    });
  });

  return (
    <group scale={active ? 1.02 : 0.95} rotation={[0, facingRotation, 0]}>
      <mesh position={[0, 0.07, 0.05]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.14, 0.9]} />
        <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.52} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.17, -0.03]}>
        <boxGeometry args={[1.12, 0.07, 0.56]} />
        <meshStandardMaterial color={atriumPalette.mutedSurface} roughness={0.44} metalness={0.08} />
      </mesh>
      <group position={[-0.28, 0, 0]}>
      <mesh position={[0, 0.61, -0.09]} castShadow>
        <boxGeometry args={[0.08, 0.92, 0.08]} />
        <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.32} metalness={0.12} />
      </mesh>

      <group position={[0, 0.76, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.5, 0.88, 0.06]} />
          <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.31} metalness={0.13} />
        </mesh>
        <mesh position={[0, 0, 0.034]}>
          <planeGeometry args={[0.4, 0.74]} />
          <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.44} metalness={0.04} />
        </mesh>
        <mesh position={[0, 0.15, 0.04]}>
          <boxGeometry args={[0.28, 0.25, 0.01]} />
          <meshStandardMaterial
            color={renderActive ? accent : atriumPalette.mutedSurface}
            roughness={0.4}
            metalness={0.05}
            emissive={renderActive ? accent : '#000000'}
            emissiveIntensity={renderActive ? 0.07 : 0}
          />
        </mesh>
        <mesh position={[0.005, 0.15, 0.049]} rotation={[Math.PI / 2, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.047, 0.018, 3, 1]} />
          <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.34} metalness={0.06} />
        </mesh>
        {[-0.15, -0.2, -0.25].map((lineY, index) => (
          <mesh key={`subtitle-line-${index}`} position={[-0.015 + index * 0.012, lineY, 0.041]}>
            <boxGeometry args={[0.28 - index * 0.045, 0.018, 0.009]} />
            <meshStandardMaterial color={index === 0 ? accent : atriumPalette.metal} roughness={0.38} metalness={0.05} />
          </mesh>
        ))}
        <mesh ref={scanBarRef} position={[0, -0.28, 0.052]}>
          <boxGeometry args={[0.37, 0.018, 0.012]} />
          <meshStandardMaterial color={accent} transparent opacity={0.14} depthWrite={false} roughness={0.3} metalness={0.04} />
        </mesh>
      </group>

      <mesh position={[-0.285, 0.76, 0.018]}>
        <boxGeometry args={[0.018, 0.98, 0.018]} />
        <meshStandardMaterial
          color={renderActive ? accent : atriumPalette.metal}
          roughness={0.32}
          metalness={0.1}
          emissive={renderActive ? accent : '#000000'}
          emissiveIntensity={renderActive ? 0.07 : 0}
        />
      </mesh>
      <mesh position={[0.285, 0.76, 0.018]}>
        <boxGeometry args={[0.018, 0.98, 0.018]} />
        <meshStandardMaterial color={renderActive ? accent : atriumPalette.metal} roughness={0.32} metalness={0.1} />
      </mesh>
      <mesh position={[0, 1.25, 0.018]}>
        <boxGeometry args={[0.59, 0.018, 0.018]} />
        <meshStandardMaterial color={renderActive ? accent : atriumPalette.metal} roughness={0.32} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.27, 0.018]}>
        <boxGeometry args={[0.59, 0.018, 0.018]} />
        <meshStandardMaterial color={renderActive ? accent : atriumPalette.metal} roughness={0.32} metalness={0.1} />
      </mesh>

      {qaTicks.map((tickY) => (
        <group key={`qa-tick-${tickY}`}>
          <mesh position={[-0.327, tickY, 0.02]}>
            <boxGeometry args={[0.052, 0.008, 0.012]} />
            <meshStandardMaterial color={renderActive ? accent : atriumPalette.darkMetal} roughness={0.34} metalness={0.08} />
          </mesh>
          <mesh position={[0.327, tickY, 0.02]}>
            <boxGeometry args={[0.052, 0.008, 0.012]} />
            <meshStandardMaterial color={renderActive ? accent : atriumPalette.darkMetal} roughness={0.34} metalness={0.08} />
          </mesh>
        </group>
      ))}

      <mesh ref={scriptCursorRef} position={[-0.41, 0.48, 0.135]} rotation={[0.04, 0.12, -0.02]}>
        <boxGeometry args={[0.31, 0.012, 0.01]} />
        <meshStandardMaterial color={accent} transparent opacity={0} depthWrite={false} roughness={0.3} metalness={0.04} />
      </mesh>

      {scriptSheets.map((sheet, sheetIndex) => (
        <group key={sheet.key} position={[sheet.x, sheet.y, sheet.z]} rotation={[0.04, 0.12, sheet.rotationZ]}>
          <mesh castShadow={quality !== 'low'}>
            <boxGeometry args={[0.28, 0.16, 0.018]} />
            <meshStandardMaterial
              color={scriptActive && sheetIndex === detail.scriptSheets - 1 ? accent : atriumPalette.porcelain}
              roughness={0.38}
              metalness={0.04}
              emissive={scriptActive && sheetIndex === detail.scriptSheets - 1 ? accent : '#000000'}
              emissiveIntensity={scriptActive && sheetIndex === detail.scriptSheets - 1 ? 0.1 : 0}
            />
          </mesh>
          {lineRows.map((lineY, lineIndex) => (
            <mesh key={`script-line-${sheetIndex}-${lineIndex}`} position={[-0.025 + lineIndex * 0.012, lineY, 0.014]}>
              <boxGeometry args={[0.18 - lineIndex * 0.035, 0.009, 0.006]} />
              <meshStandardMaterial color={lineIndex === 0 ? atriumPalette.darkMetal : atriumPalette.metal} roughness={0.36} metalness={0.05} />
            </mesh>
          ))}
        </group>
      ))}

      <mesh position={[0, 0.235, 0.39]}>
        <boxGeometry args={[0.84, 0.026, 0.022]} />
        <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.32} metalness={0.1} />
      </mesh>
      {timelineClips.map((clip, index) => (
        <mesh key={clip.key} position={[clip.x, 0.275, 0.39]}>
          <boxGeometry args={[0.085, 0.065, 0.038]} />
          <meshStandardMaterial
            color={renderActive && index % 2 === 0 ? accent : atriumPalette.porcelain}
            roughness={0.36}
            metalness={0.05}
            emissive={renderActive && index % 2 === 0 ? accent : '#000000'}
            emissiveIntensity={renderActive && index % 2 === 0 ? 0.06 : 0}
          />
        </mesh>
      ))}
      <group ref={timelineShuttleRef} position={[timelineStart, 0.278, 0.39]}>
        <mesh position={[0, 0.052, 0]}>
          <boxGeometry args={[0.11, 0.012, 0.046]} />
          <meshStandardMaterial color={accent} roughness={0.3} metalness={0.08} />
        </mesh>
        <mesh position={[-0.052, 0, 0]}>
          <boxGeometry args={[0.012, 0.1, 0.046]} />
          <meshStandardMaterial color={accent} roughness={0.3} metalness={0.08} />
        </mesh>
        <mesh position={[0.052, 0, 0]}>
          <boxGeometry args={[0.012, 0.1, 0.046]} />
          <meshStandardMaterial color={accent} roughness={0.3} metalness={0.08} />
        </mesh>
      </group>

      <group ref={approvalSealRef} position={[0.47, 0.98, 0.09]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.032, detail.radialSegments, 1]} />
          <meshStandardMaterial
            color={publishActive ? accent : projectMaterialColors.clay}
            roughness={0.3}
            metalness={0.12}
            emissive={publishActive ? accent : '#000000'}
            emissiveIntensity={publishActive ? 0.1 : 0}
          />
        </mesh>
        <mesh position={[0, 0, 0.021]}>
          <torusGeometry args={[0.078, 0.006, 6, detail.radialSegments]} />
          <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.32} metalness={0.06} />
        </mesh>
        <mesh position={[-0.018, -0.006, 0.035]} rotation={[0, 0, -0.72]}>
          <boxGeometry args={[0.018, 0.052, 0.01]} />
          <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.32} metalness={0.04} />
        </mesh>
        <mesh position={[0.023, 0.005, 0.035]} rotation={[0, 0, 0.72]}>
          <boxGeometry args={[0.018, 0.074, 0.01]} />
          <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.32} metalness={0.04} />
        </mesh>
      </group>

      <mesh position={[0.52, 1.09, 0.08]} rotation={[0, 0, -0.46]}>
        <boxGeometry args={[0.018, 0.27, 0.018]} />
        <meshStandardMaterial color={publishActive ? accent : atriumPalette.metal} roughness={0.32} metalness={0.1} />
      </mesh>
      <mesh position={[0.59, 1.19, 0.08]} rotation={[0, 0, 0.58]}>
        <boxGeometry args={[0.016, 0.18, 0.016]} />
        <meshStandardMaterial color={publishActive ? accent : atriumPalette.metal} roughness={0.32} metalness={0.1} />
      </mesh>
      <mesh position={[0.63, 1.12, 0.08]} rotation={[0, 0, -0.64]}>
        <boxGeometry args={[0.016, 0.17, 0.016]} />
        <meshStandardMaterial color={publishActive ? accent : atriumPalette.metal} roughness={0.32} metalness={0.1} />
      </mesh>

      <mesh ref={publishPacketRef} position={[0.47, 0.98, 0.105]}>
        <sphereGeometry args={[0.032, detail.sphereSegments, Math.max(8, detail.sphereSegments / 2)]} />
        <meshStandardMaterial
          color={atriumPalette.accent}
          transparent
          opacity={0.18}
          roughness={0.26}
          metalness={0.08}
          emissive={atriumPalette.accent}
          emissiveIntensity={publishActive ? 0.1 : 0.02}
        />
      </mesh>

      <mesh
        ref={(node) => {
          channelRefs.current[0] = node;
        }}
        position={[0.58, 1.28, 0.065]}
        castShadow
      >
        <boxGeometry args={[0.09, 0.13, 0.035]} />
        <meshStandardMaterial
          color={publishActive ? accent : atriumPalette.darkMetal}
          roughness={0.32}
          metalness={0.1}
          emissive={publishActive ? accent : '#000000'}
        />
      </mesh>
      <mesh
        ref={(node) => {
          channelRefs.current[1] = node;
        }}
        position={[0.69, 1.16, 0.065]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.052, 0.052, 0.035, detail.radialSegments, 1]} />
        <meshStandardMaterial
          color={publishActive ? accent : projectMaterialColors.clay}
          roughness={0.32}
          metalness={0.1}
          emissive={publishActive ? accent : '#000000'}
        />
      </mesh>
      </group>
    </group>
  );
}
