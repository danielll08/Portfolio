import type { ProjectId, QualityTier } from '../content/types';

export interface SceneState {
  activeProjectId: ProjectId;
  machineOpen: boolean;
  machineStep: number;
  quality: QualityTier;
  reducedMotion: boolean;
  entered: boolean;
  journeyProgress: number;
  scrollProgress: number;
}

export interface SceneActions {
  selectProject(projectId: ProjectId): void;
  enterGallery(): void;
  openMachine(projectId?: ProjectId): void;
  closeMachine(): void;
  setMachineStep(step: number): void;
}

export const defaultSceneState: SceneState = {
  activeProjectId: 'control-desk',
  machineOpen: false,
  machineStep: 0,
  quality: 'medium',
  reducedMotion: false,
  entered: false,
  journeyProgress: 0,
  scrollProgress: 0,
};

export const qualitySettings: Record<
  QualityTier,
  {
    dpr: [number, number];
    shadows: boolean;
    artifactDetail: number;
    environmentIntensity: number;
    architectureDetail: number;
  }
> = {
  low: {
    dpr: [1, 1.25],
    shadows: false,
    artifactDetail: 12,
    environmentIntensity: 0.55,
    architectureDetail: 8,
  },
  medium: {
    dpr: [1, 1.75],
    shadows: true,
    artifactDetail: 24,
    environmentIntensity: 0.75,
    architectureDetail: 14,
  },
  high: {
    dpr: [1, 2],
    shadows: true,
    artifactDetail: 40,
    environmentIntensity: 0.9,
    architectureDetail: 20,
  },
};
