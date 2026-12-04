import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Vector3 } from 'three';
import type { Group, Mesh } from 'three';
import type { ArtifactRenderProps } from '../../content/types';
import { atriumPalette, projectMaterialColors } from '../../scene/materials';

const detailByQuality = {
  low: { threadSegments: 32, radialSegments: 8, panelLines: 2, sphereSegments: 12 },
  medium: { threadSegments: 56, radialSegments: 10, panelLines: 3, sphereSegments: 16 },
  high: { threadSegments: 76, radialSegments: 12, panelLines: 4, sphereSegments: 20 },
} as const;

function dampedAlpha(delta: number, speed: number) {
  return 1 - Math.exp(-speed * delta);
}

export function DuoSyncArtifact({ project, active, machineOpen, machineStep, quality, reducedMotion }: ArtifactRenderProps) {
  const detail = detailByQuality[quality];
  const accent = projectMaterialColors[project.material];
  const captureActive = machineOpen && machineStep === 0;
  const delegateActive = machineOpen && machineStep === 1;
  const handoffActive = machineOpen && machineStep === 2;

  const facingRotation = Math.atan2(project.room.x, project.room.z) - project.room.rotationY;

  const packetRef = useRef<Mesh>(null);
  const relayRef = useRef<Mesh>(null);
  const relayRingRef = useRef<Mesh>(null);
  const captureCardRef = useRef<Group>(null);
  const handoffSealRef = useRef<Group>(null);

  const contextCurve = useMemo(
    () =>
      new CatmullRomCurve3(
        [
          new Vector3(-0.34, 0.56, 0.06),
          new Vector3(-0.2, 0.78, -0.08),
          new Vector3(0, 0.9, -0.13),
          new Vector3(0.2, 0.78, -0.08),
          new Vector3(0.34, 0.56, 0.06),
        ],
        false,
        'catmullrom',
        0.35,
      ),
    [],
  );

  const packetPoint = useMemo(() => new Vector3(), []);

  const milestones = useMemo(() => {
    const stops = [0.13, 0.38, 0.63, 0.88];
    return stops.map((t, index) => {
      const point = contextCurve.getPointAt(t);
      return {
        key: `milestone-${index}`,
        index,
        position: point.toArray() as [number, number, number],
        rotation: [0.06, index % 2 === 0 ? 0.22 : -0.22, index % 2 === 0 ? -0.05 : 0.05] as [number, number, number],
      };
    });
  }, [contextCurve]);

  const panelLineRows = useMemo(
    () => Array.from({ length: detail.panelLines }, (_, index) => -0.11 + index * 0.09),
    [detail.panelLines],
  );

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    const alpha = reducedMotion ? 1 : dampedAlpha(delta, 8);
    const stepStop = machineStep === 0 ? 0.13 : machineStep === 1 ? 0.5 : 0.88;
    let packetStop = machineOpen ? stepStop : 0.5;

    if (!reducedMotion && machineOpen) {
      packetStop = (time * 0.115 + machineStep * 0.19) % 1;
    } else if (!reducedMotion && active) {
      packetStop = 0.5 + Math.sin(time * 0.45) * 0.07;
    }

    if (packetRef.current) {
      contextCurve.getPointAt(packetStop, packetPoint);
      packetRef.current.position.copy(packetPoint);
      packetRef.current.rotation.y += delta * (machineOpen && !reducedMotion ? 1.2 : 0.3);
    }

    if (relayRef.current) {
      relayRef.current.rotation.y += delta * (delegateActive && !reducedMotion ? 1.05 : active && !reducedMotion ? 0.28 : 0);
      const targetScale = delegateActive ? 1.1 : 1;
      relayRef.current.scale.setScalar(relayRef.current.scale.x + (targetScale - relayRef.current.scale.x) * alpha);
    }

    if (relayRingRef.current) {
      relayRingRef.current.rotation.z += delta * (delegateActive && !reducedMotion ? 0.58 : 0.08);
    }

    if (captureCardRef.current) {
      const targetY = captureActive && !reducedMotion ? 0.69 + Math.sin(time * 2.4) * 0.018 : captureActive ? 0.7 : 0.66;
      captureCardRef.current.position.y += (targetY - captureCardRef.current.position.y) * alpha;
      captureCardRef.current.rotation.z += ((captureActive ? 0.08 : 0.02) - captureCardRef.current.rotation.z) * alpha;
    }

    if (handoffSealRef.current) {
      handoffSealRef.current.rotation.y += delta * (handoffActive && !reducedMotion ? 0.9 : 0.12);
      const targetScale = handoffActive ? 1.12 : 1;
      handoffSealRef.current.scale.setScalar(handoffSealRef.current.scale.x + (targetScale - handoffSealRef.current.scale.x) * alpha);
    }
  });

  return (
    <group scale={active ? 1.02 : 0.95} rotation={[0, facingRotation, 0]}>
      {[-0.5, 0.5].map((x, workspaceIndex) => {
        const side = x < 0 ? -1 : 1;
        const lit = workspaceIndex === 0 ? captureActive : handoffActive;
        return (
          <group key={`workspace-${x}`} position={[x, 0, 0]}>
            <mesh position={[0, 0.07, 0.06]} castShadow receiveShadow>
              <boxGeometry args={[0.48, 0.14, 0.64]} />
              <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.52} metalness={0.08} />
            </mesh>
            <mesh position={[0, 0.19, 0.08]} castShadow>
              <boxGeometry args={[0.4, 0.055, 0.44]} />
              <meshStandardMaterial color={atriumPalette.mutedSurface} roughness={0.42} metalness={0.08} />
            </mesh>

            <group position={[0, 0.45, -0.11]} rotation={[0, side * 0.18, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.34, 0.46, 0.035]} />
                <meshStandardMaterial
                  color={lit ? accent : atriumPalette.darkMetal}
                  roughness={0.33}
                  metalness={0.1}
                  emissive={lit ? accent : '#000000'}
                  emissiveIntensity={lit ? 0.08 : 0}
                />
              </mesh>
              {panelLineRows.map((lineY, lineIndex) => (
                <mesh key={`panel-line-${workspaceIndex}-${lineIndex}`} position={[0, lineY, 0.023]}>
                  <boxGeometry args={[0.22 - lineIndex * 0.018, 0.012, 0.01]} />
                  <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.36} metalness={0.05} />
                </mesh>
              ))}
            </group>

            <mesh position={[0, 0.39, 0.2]} castShadow>
              <cylinderGeometry args={[0.052, 0.068, 0.2, detail.sphereSegments, 1]} />
              <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.36} metalness={0.08} />
            </mesh>
            <mesh position={[0, 0.54, 0.2]} castShadow>
              <sphereGeometry args={[0.071, detail.sphereSegments, Math.max(8, detail.sphereSegments / 2)]} />
              <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.42} metalness={0.04} />
            </mesh>
            <mesh position={[0, 0.475, 0.204]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.058, 0.008, 6, detail.threadSegments / 2]} />
              <meshStandardMaterial color={accent} roughness={0.32} metalness={0.08} />
            </mesh>

            <mesh position={[-side * 0.17, 0.56, 0.04]}>
              <sphereGeometry args={[0.036, detail.sphereSegments, Math.max(8, detail.sphereSegments / 2)]} />
              <meshStandardMaterial
                color={lit ? accent : atriumPalette.metal}
                roughness={0.28}
                metalness={0.1}
                emissive={lit ? accent : '#000000'}
                emissiveIntensity={lit ? 0.1 : 0}
              />
            </mesh>
          </group>
        );
      })}

      <mesh>
        <tubeGeometry args={[contextCurve, detail.threadSegments, 0.014, detail.radialSegments, false]} />
        <meshStandardMaterial color={atriumPalette.darkMetal} transparent opacity={0.38} depthWrite={false} roughness={0.32} metalness={0.12} />
      </mesh>
      <mesh>
        <tubeGeometry args={[contextCurve, detail.threadSegments, 0.0085, detail.radialSegments, false]} />
        <meshStandardMaterial
          color={accent}
          roughness={0.28}
          metalness={0.08}
          emissive={machineOpen ? accent : '#000000'}
          emissiveIntensity={machineOpen ? 0.055 : 0}
        />
      </mesh>

      <mesh position={[-0.34, 0.56, 0.06]}>
        <sphereGeometry args={[0.035, detail.sphereSegments, Math.max(8, detail.sphereSegments / 2)]} />
        <meshStandardMaterial color={captureActive ? accent : atriumPalette.metal} roughness={0.3} metalness={0.1} />
      </mesh>
      <mesh position={[0.34, 0.56, 0.06]}>
        <sphereGeometry args={[0.035, detail.sphereSegments, Math.max(8, detail.sphereSegments / 2)]} />
        <meshStandardMaterial color={handoffActive ? accent : atriumPalette.metal} roughness={0.3} metalness={0.1} />
      </mesh>

      {milestones.map((milestone) => {
        const lit =
          (captureActive && milestone.index === 0) ||
          (delegateActive && (milestone.index === 1 || milestone.index === 2)) ||
          (handoffActive && milestone.index === 3);
        return (
          <group
            key={milestone.key}
            position={milestone.position}
            rotation={milestone.rotation}
            scale={lit ? 1.18 : 1}
          >
            {milestone.index === 0 && (
              <>
                <mesh castShadow={quality !== 'low'}>
                  <boxGeometry args={[0.13, 0.085, 0.018]} />
                  <meshStandardMaterial
                    color={lit ? accent : atriumPalette.porcelain}
                    roughness={0.36}
                    metalness={0.05}
                    emissive={lit ? accent : '#000000'}
                    emissiveIntensity={lit ? 0.1 : 0}
                  />
                </mesh>
                <mesh position={[0, 0.018, 0.014]}>
                  <boxGeometry args={[0.075, 0.008, 0.006]} />
                  <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.34} metalness={0.06} />
                </mesh>
                <mesh position={[-0.012, -0.012, 0.014]}>
                  <boxGeometry args={[0.052, 0.007, 0.006]} />
                  <meshStandardMaterial color={atriumPalette.metal} roughness={0.34} metalness={0.06} />
                </mesh>
              </>
            )}

            {milestone.index === 1 && (
              <>
                {[0, 1, 2].map((sheet) => (
                  <mesh key={`prd-sheet-${sheet}`} position={[sheet * 0.008 - 0.008, sheet * 0.008 - 0.008, sheet * 0.006]} castShadow={sheet === 2 && quality !== 'low'}>
                    <boxGeometry args={[0.115, 0.082, 0.012]} />
                    <meshStandardMaterial
                      color={lit && sheet === 2 ? accent : atriumPalette.porcelain}
                      roughness={0.37}
                      metalness={0.05}
                      emissive={lit && sheet === 2 ? accent : '#000000'}
                      emissiveIntensity={lit && sheet === 2 ? 0.1 : 0}
                    />
                  </mesh>
                ))}
                <mesh position={[0, 0.013, 0.024]}>
                  <boxGeometry args={[0.072, 0.007, 0.006]} />
                  <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.34} metalness={0.06} />
                </mesh>
              </>
            )}

            {milestone.index === 2 && (
              <>
                <mesh castShadow={quality !== 'low'} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.068, 0.068, 0.018, detail.radialSegments * 2, 1]} />
                  <meshStandardMaterial
                    color={lit ? accent : atriumPalette.darkMetal}
                    roughness={0.32}
                    metalness={0.1}
                    emissive={lit ? accent : '#000000'}
                    emissiveIntensity={lit ? 0.1 : 0}
                  />
                </mesh>
                <mesh position={[0.008, 0, 0.018]} rotation={[Math.PI / 2, 0, -Math.PI / 2]}>
                  <coneGeometry args={[0.038, 0.018, 3, 1]} />
                  <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.34} metalness={0.04} />
                </mesh>
              </>
            )}

            {milestone.index === 3 && (
              <>
                <mesh castShadow={quality !== 'low'}>
                  <boxGeometry args={[0.11, 0.09, 0.05]} />
                  <meshStandardMaterial
                    color={lit ? accent : atriumPalette.porcelain}
                    roughness={0.34}
                    metalness={0.06}
                    emissive={lit ? accent : '#000000'}
                    emissiveIntensity={lit ? 0.11 : 0}
                  />
                </mesh>
                <mesh position={[0, 0, 0.029]}>
                  <boxGeometry args={[0.018, 0.096, 0.008]} />
                  <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.34} metalness={0.08} />
                </mesh>
                <mesh position={[0, 0, 0.03]}>
                  <boxGeometry args={[0.112, 0.014, 0.008]} />
                  <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.34} metalness={0.08} />
                </mesh>
              </>
            )}
          </group>
        );
      })}

      <mesh ref={relayRef} position={[0, 0.9, -0.13]} castShadow>
        <octahedronGeometry args={[0.115, 0]} />
        <meshStandardMaterial
          color={accent}
          transparent
          opacity={0.86}
          roughness={0.24}
          metalness={0.12}
          emissive={delegateActive ? accent : '#000000'}
          emissiveIntensity={delegateActive ? 0.11 : 0.025}
        />
      </mesh>
      <mesh ref={relayRingRef} position={[0, 0.9, -0.13]}>
        <torusGeometry args={[0.18, 0.0075, 8, detail.threadSegments]} />
        <meshStandardMaterial color={delegateActive ? accent : atriumPalette.metal} roughness={0.3} metalness={0.12} />
      </mesh>

      <mesh ref={packetRef} position={[0, 0.9, -0.13]}>
        <octahedronGeometry args={[0.035, 0]} />
        <meshStandardMaterial
          color={atriumPalette.accent}
          roughness={0.24}
          metalness={0.1}
          emissive={atriumPalette.accent}
          emissiveIntensity={machineOpen ? 0.1 : 0.035}
        />
      </mesh>

      <group ref={captureCardRef} position={[-0.66, 0.66, 0.16]} rotation={[0, 0.28, 0.02]}>
        <mesh castShadow={quality !== 'low'}>
          <boxGeometry args={[0.15, 0.1, 0.02]} />
          <meshStandardMaterial
            color={captureActive ? accent : atriumPalette.porcelain}
            roughness={0.34}
            metalness={0.06}
            emissive={captureActive ? accent : '#000000'}
            emissiveIntensity={captureActive ? 0.1 : 0}
          />
        </mesh>
        <mesh position={[0, 0.018, 0.015]}>
          <boxGeometry args={[0.09, 0.008, 0.006]} />
          <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.34} metalness={0.06} />
        </mesh>
        <mesh position={[-0.012, -0.014, 0.015]}>
          <boxGeometry args={[0.064, 0.007, 0.006]} />
          <meshStandardMaterial color={atriumPalette.metal} roughness={0.34} metalness={0.06} />
        </mesh>
      </group>

      <group ref={handoffSealRef} position={[0.66, 0.67, 0.16]} rotation={[0, -0.28, 0]}>
        <mesh castShadow={quality !== 'low'}>
          <boxGeometry args={[0.14, 0.11, 0.055]} />
          <meshStandardMaterial
            color={handoffActive ? accent : atriumPalette.porcelain}
            roughness={0.34}
            metalness={0.06}
            emissive={handoffActive ? accent : '#000000'}
            emissiveIntensity={handoffActive ? 0.11 : 0}
          />
        </mesh>
        <mesh position={[0, 0, 0.033]}>
          <torusGeometry args={[0.042, 0.006, 6, detail.threadSegments / 2]} />
          <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.32} metalness={0.1} />
        </mesh>
      </group>
    </group>
  );
}
