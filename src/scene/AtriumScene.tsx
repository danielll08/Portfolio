import { Canvas, type RootState } from '@react-three/fiber';
import { useLanguage } from '../content/language';
import { projects } from '../content/projects';
import type { ProjectId } from '../content/types';
import { artifactRegistry } from '../projects/registry';
import { AtriumArchitecture } from './AtriumArchitecture';
import { CameraRig } from './CameraRig';
import { atriumPalette } from './materials';
import { qualitySettings, type SceneState } from './scene-contract';
import { carouselFocus, projectCarouselPosition, stageCenter } from './stage-layout';
import { Vitrine } from './Vitrine';

interface AtriumSceneProps {
  sceneState: SceneState;
  onSelectProject(projectId: ProjectId): void;
}

const preferredStageRotations: Record<string, number> = {
  'control-desk': 0,
  duosync: -1.72,
  'reel-desk': 2.82,
  'ielts-tutor': -1.06,
  lexinote: 2.16,
  'dynamic-taskbar': Math.PI + 0.58,
};

function applyCanvasAccessibility(state: RootState, label: string) {
  state.gl.domElement.setAttribute('role', 'img');
  state.gl.domElement.setAttribute('aria-label', label);
}

export function AtriumScene({ sceneState, onSelectProject }: AtriumSceneProps) {
  const { copy } = useLanguage();
  const quality = qualitySettings[sceneState.quality];
  const lightCenter = stageCenter(sceneState.machineOpen, sceneState.quality === 'low');

  return (
    <Canvas
      onCreated={(state) => applyCanvasAccessibility(state, copy.scene.canvasLabel)}
      camera={{ position: [4.3, 2.85, 10.2], fov: 41, near: 0.1, far: 42 }}
      dpr={quality.dpr}
      shadows={quality.shadows}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={[atriumPalette.background]} />
      <fog attach="fog" args={[atriumPalette.background, 10, 27]} />
      <CameraRig sceneState={sceneState} />

      <hemisphereLight args={['#6eeaae', '#000201', 0.28 * quality.environmentIntensity]} />
      <directionalLight
        position={[3.8, 7.4, 4.8]}
        intensity={0.56 * quality.environmentIntensity}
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
        position={[lightCenter.x, 2.6, lightCenter.z + 0.25]}
        intensity={2.35 * quality.environmentIntensity}
        color="#52ff9a"
        distance={5.2}
        decay={1.8}
      />
      <pointLight
        position={[lightCenter.x - 0.9, 1.35, lightCenter.z - 0.75]}
        intensity={0.42 * quality.environmentIntensity}
        color="#e9f0e6"
        distance={2.8}
        decay={2}
      />

      <AtriumArchitecture sceneState={sceneState} />

      {projects.map((project, projectIndex) => {
        const Artifact = artifactRegistry[project.id].component;
        const active = sceneState.activeProjectId === project.id;
        const machineOpen = active && sceneState.machineOpen;
        const compact = sceneState.quality === 'low';
        const position = projectCarouselPosition(projectIndex, sceneState.journeyProgress, sceneState.machineOpen, compact);
        const focus = carouselFocus(projectIndex, sceneState.journeyProgress);
        const scale = project.room.scale * (0.74 + focus * 0.34);
        return (
          <group
            key={project.id}
            position={[position.x, position.y, position.z]}
            rotation={[0, preferredStageRotations[project.id] ?? project.room.rotationY, 0]}
            scale={scale}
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
