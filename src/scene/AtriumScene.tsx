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

const consoleCanvasLabel = 'Bản đồ console 3D các hệ thống phần mềm của Đặng Tuấn Kiệt';

function applyCanvasAccessibility(state: RootState) {
  state.gl.domElement.setAttribute('role', 'img');
  state.gl.domElement.setAttribute('aria-label', consoleCanvasLabel);
}

export function AtriumScene({ sceneState, onSelectProject }: AtriumSceneProps) {
  const quality = qualitySettings[sceneState.quality];
  const activeProject = projects.find((project) => project.id === sceneState.activeProjectId) ?? projects[0];

  return (
    <Canvas
      onCreated={applyCanvasAccessibility}
      camera={{ position: [4.3, 2.85, 10.2], fov: 41, near: 0.1, far: 42 }}
      dpr={quality.dpr}
      shadows={quality.shadows}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={[atriumPalette.background]} />
      <fog attach="fog" args={[atriumPalette.background, 10, 27]} />
      <CameraRig activeProject={activeProject} sceneState={sceneState} />

      <hemisphereLight args={['#6eeaae', '#000201', 0.28 * quality.environmentIntensity]} />
      <directionalLight
        position={[3.8, 7.4, 4.8]}
        intensity={0.48 * quality.environmentIntensity}
        color="#d8eadf"
        castShadow={quality.shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <spotLight
        position={[-3.8, 4.9, 5.5]}
        angle={0.44}
        penumbra={0.78}
        intensity={0.72 * quality.environmentIntensity}
        color="#52ff9a"
        castShadow={quality.shadows}
      />
      <pointLight
        position={[activeProject.room.x, 2.6, activeProject.room.z + 0.25]}
        intensity={1.6 * quality.environmentIntensity}
        color="#52ff9a"
        distance={4.4}
        decay={1.8}
      />
      <pointLight
        position={[activeProject.room.x - 0.9, 1.35, activeProject.room.z - 0.75]}
        intensity={0.28 * quality.environmentIntensity}
        color="#e9f0e6"
        distance={2.8}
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
              reducedMotion={sceneState.reducedMotion}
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
