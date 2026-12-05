import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Billboard } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { CanvasTexture, DoubleSide, Group, SRGBColorSpace, Vector3 } from 'three';
import type { ProjectContent, QualityTier } from '../content/types';
import { atriumPalette, brushedAluminium, machineStepStates, machineStepStatus, projectMaterialColors } from './materials';
import { qualitySettings } from './scene-contract';

interface VitrineProps {
  project: ProjectContent;
  active: boolean;
  machineOpen: boolean;
  machineStep: number;
  quality: QualityTier;
  onSelect: () => void;
  children: ReactNode;
}

const postPositions: Array<[number, number]> = [
  [-0.9, -0.9],
  [0.9, -0.9],
  [-0.9, 0.9],
  [0.9, 0.9],
];

function vitrineFacingCorrection(room: ProjectContent['room']) {
  const radius = Math.hypot(room.x, room.z);
  if (radius < 0.01) return -room.rotationY;
  return Math.atan2(room.x / radius, room.z / radius) - room.rotationY;
}

const plaqueRasterHeight = 100;
const plaqueRasterCellWidth = 300;
const plaqueFont = '600 44px "Be Vietnam Pro"';

function drawStepMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  status: ReturnType<typeof machineStepStatus>,
) {
  ctx.beginPath();
  if (status === 'completed') {
    ctx.moveTo(x - 13, 50);
    ctx.lineTo(x - 3, 60);
    ctx.lineTo(x + 15, 40);
  } else {
    ctx.arc(x, 50, 10, 0, 2 * Math.PI);
  }
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (status === 'current') ctx.fill();
  else ctx.stroke();
}

function MachineStepPlaque({ stepCount, currentStep }: {
  stepCount: number;
  currentStep: number;
}) {
  const compact = useThree((state) => state.size.width < 760);
  const mount = useRef<Group>(null);
  const [cameraInVitrine] = useState(() => new Vector3());
  const [plaque, setPlaque] = useState<CanvasTexture>();
  const width = compact ? 1.30 : 0.94;
  const height = width * plaqueRasterHeight / (plaqueRasterCellWidth * stepCount);

  useFrame(({ camera }) => {
    const parent = mount.current?.parent;
    if (!parent || !mount.current) return;

    parent.worldToLocal(cameraInVitrine.copy(camera.position));
    const distance = Math.hypot(cameraInVitrine.x, cameraInVitrine.z);
    if (distance > 0) {
      // Place the plaque on the visitor-facing rim as the camera circles the vitrine.
      const rim = 1.23 / distance;
      mount.current.position.set(cameraInVitrine.x * rim, 0.59, cameraInVitrine.z * rim);
    }
  });

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = plaqueRasterCellWidth * stepCount;
    canvas.height = plaqueRasterHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;

    const paint = () => {
      ctx.font = plaqueFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = atriumPalette.porcelain;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let index = 0; index < stepCount; index += 1) {
        const x = index * plaqueRasterCellWidth;
        const status = machineStepStatus(index, currentStep);
        const color = status === 'waiting' ? '#66736f' : atriumPalette.accentInk;
        if (status === 'current') {
          ctx.fillStyle = '#cfd8d2';
          ctx.fillRect(x, 0, plaqueRasterCellWidth, canvas.height);
          ctx.fillStyle = atriumPalette.amber;
          ctx.fillRect(x, canvas.height - 6, plaqueRasterCellWidth, 6);
        }
        if (index > 0) {
          ctx.fillStyle = '#9aa49e';
          ctx.fillRect(x, 20, 3, 60);
        }
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        drawStepMark(ctx, x + 39, status);
        ctx.fillText(machineStepStates[status].label, x + 169, 64);
      }
      texture.needsUpdate = true;
    };

    // Use the same self-hosted face (including Vietnamese subsets) as the panel.
    let mounted = true;
    paint();
    setPlaque(texture);
    const labels = Object.values(machineStepStates).map(({ label }) => label).join(' ');
    void document.fonts.load(plaqueFont, labels).then(() => {
      if (mounted) paint();
    }, () => {});

    return () => {
      mounted = false;
      texture.dispose();
    };
  }, [stepCount, currentStep]);

  return (
    <group ref={mount}>
      <Billboard>
        <mesh>
          <boxGeometry args={[width + 0.014, height + 0.014, 0.022]} />
          <meshPhysicalMaterial color={atriumPalette.metal} {...brushedAluminium} />
        </mesh>
        {plaque && (
          <mesh position={[0, 0, 0.012]} renderOrder={2}>
            <planeGeometry args={[width, height]} />
            <meshBasicMaterial map={plaque} toneMapped={false} transparent />
          </mesh>
        )}
      </Billboard>
    </group>
  );
}

export function Vitrine({
  project,
  active,
  machineOpen,
  machineStep,
  quality,
  onSelect,
  children,
}: VitrineProps) {
  const detail = qualitySettings[quality].artifactDetail;
  const accent = projectMaterialColors[project.material];
  const stepCount = project.machine.length;
  const currentStep = Math.min(Math.max(machineStep, 0), stepCount - 1);
  const frameColor = atriumPalette.metal;
  const facingCorrection = vitrineFacingCorrection(project.room);

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect();
  };

  return (
    <group rotation={[0, facingCorrection, 0]} onClick={handleClick}>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.04, 0.28, 2.04]} />
        <meshStandardMaterial color={atriumPalette.darkMetal} roughness={0.5} metalness={0.34} />
      </mesh>
      <mesh position={[0, 0.315, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.09, 1.9]} />
        <meshStandardMaterial color={atriumPalette.porcelain} roughness={0.42} metalness={0.1} />
      </mesh>
      {postPositions.map(([x, z], index) => (
        <mesh key={`plinth-tick-${x}-${z}`} position={[x * 0.92, 0.372, z * 0.92]} rotation={[0, index % 2 === 0 ? 0 : Math.PI / 2, 0]}>
          <boxGeometry args={[0.18, 0.012, 0.018]} />
          <meshStandardMaterial color={active ? atriumPalette.amber : atriumPalette.metal} roughness={0.36} metalness={0.2} />
        </mesh>
      ))}

      <mesh position={[0, 1.26, 0]}>
        <boxGeometry args={[1.82, 1.78, 1.82]} />
        <meshStandardMaterial
          color={atriumPalette.glass}
          transparent
          opacity={active ? 0.22 : 0.11}
          roughness={0.1}
          metalness={0.06}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>

      <mesh position={[-0.28, 1.32, 0.916]} rotation={[0, 0, -0.22]}>
        <planeGeometry args={[0.042, 1.42]} />
        <meshBasicMaterial color="#b8d7d2" transparent opacity={active ? 0.16 : 0.07} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[0.45, 1.28, 0.917]} rotation={[0, 0, -0.22]}>
        <planeGeometry args={[0.024, 1.08]} />
        <meshBasicMaterial color="#b8d7d2" transparent opacity={active ? 0.11 : 0.045} depthWrite={false} side={DoubleSide} />
      </mesh>

      {postPositions.map(([x, z]) => (
        <mesh key={`post-${x}-${z}`} position={[x, 1.27, z]} rotation={[0, 0, Math.PI / 2]} castShadow={active}>
          <boxGeometry args={[1.86, 0.038, 0.038]} />
          <meshPhysicalMaterial color={frameColor} {...brushedAluminium} />
        </mesh>
      ))}

      {[-0.9, 0.9].map((z) => (
        <mesh key={`rail-x-${z}`} position={[0, 2.18, z]}>
          <boxGeometry args={[1.86, 0.042, 0.042]} />
          <meshPhysicalMaterial color={frameColor} {...brushedAluminium} />
        </mesh>
      ))}
      {[-0.9, 0.9].map((x) => (
        <mesh key={`rail-z-${x}`} position={[x, 2.18, 0]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[1.86, 0.042, 0.042]} />
          <meshPhysicalMaterial color={frameColor} {...brushedAluminium} />
        </mesh>
      ))}

      <mesh position={[0, 0.37, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.02, 1.055, Math.max(48, detail * 2)]} />
        <meshStandardMaterial
          color={active ? atriumPalette.accent : atriumPalette.hairline}
          roughness={0.38}
          metalness={0.08}
          emissive={active ? atriumPalette.accent : '#000000'}
          emissiveIntensity={active ? 0.05 : 0}
        />
      </mesh>

      <pointLight
        position={[0, 1.34, 0.18]}
        color={accent}
        intensity={active ? 0.72 : 0.035}
        distance={2.75}
        decay={1.9}
      />

      <group position={[0, 0.39, 0]} rotation={[0, -facingCorrection, 0]}>
        {children}
      </group>

      {active && !machineOpen && (
        <group position={[0, 2.24, 0.96]}>
          <mesh position={[-0.73, 0, 0]}>
            <boxGeometry args={[0.072, 0.072, 0.04]} />
            <meshStandardMaterial color={accent} roughness={0.35} metalness={0.06} />
          </mesh>
          <mesh position={[0.73, 0, 0]}>
            <boxGeometry args={[0.072, 0.072, 0.04]} />
            <meshStandardMaterial color={atriumPalette.accent} roughness={0.35} metalness={0.06} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[1.36, 0.012, 0.016]} />
            <meshPhysicalMaterial color={frameColor} {...brushedAluminium} />
          </mesh>
          <mesh position={[-0.68, 0.038, 0]}>
            <sphereGeometry args={[0.038, Math.max(12, detail), Math.max(8, detail / 2)]} />
            <meshStandardMaterial color={accent} roughness={0.27} metalness={0.06} />
          </mesh>
        </group>
      )}

      {active && machineOpen && (
        <MachineStepPlaque stepCount={stepCount} currentStep={currentStep} />
      )}
    </group>
  );
}
