import { Canvas } from '@react-three/fiber';
import { projects } from '../content/projects';
import type { SceneState } from './scene-contract';
import { qualitySettings } from './scene-contract';
import { artifactRegistry } from '../projects/registry';

interface AtriumSceneProps {
  sceneState: SceneState;
}

export function AtriumScene({ sceneState }: AtriumSceneProps) {
  const quality = qualitySettings[sceneState.quality];

  return (
    <Canvas
      aria-label="Phòng trưng bày 3D các dự án của Đặng Tuấn Kiệt"
      camera={{ position: [0, 4.2, 8.5], fov: 44 }}
      dpr={quality.dpr}
      shadows={quality.shadows}
    >
      <color attach="background" args={['#f7f4ed']} />
      <ambientLight intensity={0.72} />
      <directionalLight position={[3, 7, 4]} intensity={1.6} castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial color="#eee9de" roughness={0.78} metalness={0.02} />
      </mesh>
      {projects.map((project) => {
        const Artifact = artifactRegistry[project.id].component;
        return (
          <group
            key={project.id}
            position={[project.room.x, 0, project.room.z]}
            rotation={[0, project.room.rotationY, 0]}
            scale={project.room.scale}
          >
            <Artifact
              project={project}
              active={sceneState.activeProjectId === project.id}
              machineOpen={sceneState.machineOpen && sceneState.activeProjectId === project.id}
              machineStep={sceneState.machineStep}
              quality={sceneState.quality}
              reducedMotion={sceneState.reducedMotion}
            />
          </group>
        );
      })}
    </Canvas>
  );
}
