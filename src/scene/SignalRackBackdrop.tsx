import { useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const ACCENT = '#91c9d8';
const STEEL = '#6a9cb3';

interface ChannelSpec {
  y: number;
  speed: number;
  offset: number;
  gateX: number;
  pulses: number;
}

const channels: ChannelSpec[] = [
  { y: 2.15, speed: 0.62, offset: 0.08, gateX: -0.86, pulses: 3 },
  { y: 1.29, speed: 0.79, offset: 0.41, gateX: 0.22, pulses: 3 },
  { y: 0.43, speed: 0.55, offset: 0.73, gateX: -0.24, pulses: 3 },
  { y: -0.43, speed: 0.71, offset: 0.19, gateX: 0.72, pulses: 3 },
  { y: -1.29, speed: 0.58, offset: 0.57, gateX: -0.52, pulses: 3 },
  { y: -2.15, speed: 0.84, offset: 0.33, gateX: 0.35, pulses: 3 },
];

function CameraFit() {
  const { camera, size } = useThree();

  useLayoutEffect(() => {
    const aspect = Math.max(0.35, size.width / Math.max(1, size.height));
    const z = Math.max(8.3, 8.9 / (0.688 * aspect));
    camera.position.set(0, 0.15, z);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.height, size.width]);

  return null;
}

function Channel({ spec, index }: { spec: ChannelSpec; index: number }) {
  const pulses = useRef<Array<THREE.Mesh | null>>([]);
  const halo = useRef<Array<THREE.Mesh | null>>([]);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    for (let pulseIndex = 0; pulseIndex < spec.pulses; pulseIndex += 1) {
      const mesh = pulses.current[pulseIndex];
      const glow = halo.current[pulseIndex];
      if (!mesh) continue;
      const phase = (time * spec.speed * 0.13 + spec.offset + pulseIndex / spec.pulses) % 1;
      const x = -3.58 + phase * 7.16;
      const envelope = Math.sin(phase * Math.PI);
      mesh.position.x = x;
      const pulseScale = 0.58 + envelope * 0.74;
      mesh.scale.setScalar(pulseScale);
      if (glow) {
        glow.position.x = x;
        glow.scale.setScalar(0.7 + envelope * 0.9);
      }
      mesh.visible = phase < 0.985;
      if (glow) glow.visible = mesh.visible;
    }
  });

  return (
    <group position={[0, spec.y, 0]}>
      <mesh position={[0, 0, -0.04]}>
        <boxGeometry args={[7.5, 0.56, 0.018]} />
        <meshBasicMaterial color="#143145" transparent opacity={0.17} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[7.46, 0.022, 0.075]} />
        <meshStandardMaterial color="#1a3447" metalness={0.62} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.022, 0.03]}>
        <boxGeometry args={[7.38, 0.006, 0.012]} />
        <meshBasicMaterial color={STEEL} transparent opacity={0.46} toneMapped={false} />
      </mesh>

      <mesh position={[spec.gateX, 0, 0.055]}>
        <boxGeometry args={[0.022, 0.5, 0.045]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={index === 5 ? 0.9 : 0.62} toneMapped={false} />
      </mesh>
      <mesh position={[spec.gateX, 0, 0.055]}>
        <boxGeometry args={[0.09, 0.024, 0.05]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.46} toneMapped={false} />
      </mesh>

      <mesh position={[-3.72, 0, 0.02]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.062, 0.011, 8, 24]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.62} toneMapped={false} />
      </mesh>
      <mesh position={[3.72, 0, 0.02]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.062, 0.011, 8, 24]} />
        <meshBasicMaterial color={index === 5 ? ACCENT : STEEL} transparent opacity={index === 5 ? 0.86 : 0.56} toneMapped={false} />
      </mesh>

      {Array.from({ length: spec.pulses }, (_, pulseIndex) => (
        <group key={pulseIndex}>
          <mesh ref={(node) => { halo.current[pulseIndex] = node; }}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshBasicMaterial color={ACCENT} transparent opacity={0.14} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
          <mesh ref={(node) => { pulses.current[pulseIndex] = node; }}>
            <sphereGeometry args={[0.043, 12, 12]} />
            <meshBasicMaterial color={index === 5 ? '#d7f2f8' : ACCENT} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Dust() {
  const geometry = useMemo(() => {
    const count = 128;
    const positions = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const seed = Math.sin(index * 12.9898) * 43758.5453;
      const a = seed - Math.floor(seed);
      const b = Math.sin(index * 78.233) * 12543.123;
      const c = b - Math.floor(b);
      const d = Math.sin(index * 37.719) * 9876.543;
      const e = d - Math.floor(d);
      positions[index * 3] = (a - 0.5) * 10.4;
      positions[index * 3 + 1] = (c - 0.5) * 6.5;
      positions[index * 3 + 2] = (e - 0.5) * 4.8 - 0.4;
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, []);
  const points = useRef<THREE.Points>(null);

  useFrame((state) => {
    if (points.current) {
      points.current.rotation.z = state.clock.elapsedTime * 0.008;
      points.current.position.y = Math.sin(state.clock.elapsedTime * 0.09) * 0.08;
    }
  });

  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial color={ACCENT} size={0.022} sizeAttenuation transparent opacity={0.52} depthWrite={false} />
    </points>
  );
}

function Scanner() {
  const scanner = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!scanner.current) return;
    const phase = (state.clock.elapsedTime * 0.095) % 1;
    scanner.current.position.x = -3.58 + phase * 7.16;
  });

  return (
    <group ref={scanner} position={[-3.58, 0, 0.16]}>
      <mesh>
        <planeGeometry args={[0.018, 5.8]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[0.42, 5.8]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.045} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.86, 0]}>
        <boxGeometry args={[0.12, 0.018, 0.02]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} />
      </mesh>
      <mesh position={[0, -2.86, 0]}>
        <boxGeometry args={[0.12, 0.018, 0.02]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Rig() {
  const group = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!group.current) return;
    const dt = Math.min(delta, 0.05);
    const targetX = -0.07 + state.pointer.y * 0.075;
    const targetY = -0.17 + state.pointer.x * 0.13;
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, targetX, 3.2, dt);
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, targetY, 3.2, dt);
  });

  return (
    <group ref={group} rotation={[-0.07, -0.17, 0]}>
      {channels.map((spec, index) => (
        <Channel spec={spec} index={index} key={index} />
      ))}
      <Scanner />
      <Dust />
      <mesh position={[0, 0, -1.35]}>
        <planeGeometry args={[15, 8]} />
        <meshBasicMaterial color="#0a2032" transparent opacity={0.22} depthWrite={false} />
      </mesh>
    </group>
  );
}

export default function SignalRackBackdrop() {
  return (
    <Canvas
      aria-hidden="true"
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.15, 8.4], fov: 38, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      style={{ pointerEvents: 'none' }}
    >
      <CameraFit />
      <ambientLight intensity={0.72} color="#9bc8d6" />
      <directionalLight position={[-4.5, 5, 5.5]} intensity={2.1} color="#e5f4fa" />
      <pointLight position={[4.2, -1.6, 4]} intensity={7} distance={11} color={ACCENT} />
      <Rig />
    </Canvas>
  );
}
