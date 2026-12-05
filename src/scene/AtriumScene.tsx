import { Canvas, type RootState } from '@react-three/fiber';
import { projects } from '../content/projects';
import type { ProjectId } from '../content/types';
import { artifactRegistry } from '../projects/registry';
import { AtriumArchitecture } from './AtriumArchitecture';
import { CameraRig } from './CameraRig';
import { atriumPalette } from './materials';
import { qualitySettings, type SceneState } from './scene-contract';
import { Vitrine } from './Vitrine';

interface AtriumSceneProps {
  sceneState: SceneState;
  onSelectProject(projectId: ProjectId): void;
}

const atriumCanvasLabel = 'Phòng trưng bày 3D các dự án của Đặng Tuấn Kiệt';

function applyCanvasAccessibility(state: RootState) {
  state.gl.domElement.setAttribute('role', 'img');
  state.gl.domElement.setAttribute('aria-label', atriumCanvasLabel);
}

export function AtriumScene({ sceneState, onSelectProject }: AtriumSceneProps) {
  const quality = qualitySettings[sceneState.quality];
  const activeProject = projects.find((project) => project.id === sceneState.activeProjectId) ?? projects[0];

  return (
    <Canvas
      onCreated={applyCanvasAccessibility}
      camera={{ position: [4.15, 3.28, 10.65], fov: 42, near: 0.1, far: 42 }}
      dpr={quality.dpr}
      shadows={quality.shadows}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={[atriumPalette.background]} />
      <fog attach="fog" args={[atriumPalette.background, 11, 27]} />
      <CameraRig activeProject={activeProject} sceneState={sceneState} />

      <hemisphereLight args={['#9fb8bb', '#10161b', 0.46 * quality.environmentIntensity]} />
      <directionalLight
        position={[3.8, 7.4, 4.8]}
        intensity={0.92 * quality.environmentIntensity}
        color="#d9e5df"
        castShadow={quality.shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <spotLight
        position={[-3.8, 4.9, 5.5]}
        angle={0.48}
        penumbra={0.72}
        intensity={0.7 * quality.environmentIntensity}
        color="#a8d2ca"
        castShadow={quality.shadows}
      />
      <pointLight
        position={[activeProject.room.x, 2.7, activeProject.room.z + 0.25]}
        intensity={1.25 * quality.environmentIntensity}
        color="#8ed0c3"
        distance={4.6}
        decay={1.8}
      />
      <pointLight
        position={[activeProject.room.x - 0.9, 1.45, activeProject.room.z - 0.75]}
        intensity={0.38 * quality.environmentIntensity}
        color={atriumPalette.amber}
        distance={3.2}
        decay={2}
      />

      <AtriumArchitecture sceneState={sceneState} />

      {projects.map((project) => {
        const Artifact = artifactRegistry[project.id].component;
        const active = sceneState.activeProjectId === project.id;
        const machineOpen = active && sceneState.machineOpen;
        return (
          <group
            key={project.id}
            position={[project.room.x, 0, project.room.z]}
            rotation={[0, project.room.rotationY, 0]}
            scale={project.room.scale}
          >
            <Vitrine
              project={project}
              active={active}
              machineOpen={machineOpen}
              machineStep={sceneState.machineStep}
              quality={sceneState.quality}
              onSelect={() => onSelectProject(project.id)}
            >
              <Artifact
                project={project}
                active={active}
                machineOpen={machineOpen}
                machineStep={sceneState.machineStep}
                quality={sceneState.quality}
                reducedMotion={sceneState.reducedMotion}
              />
            </Vitrine>
          </group>
        );
      })}
    </Canvas>
  );
}
