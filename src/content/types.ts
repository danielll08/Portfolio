import type { ComponentType } from 'react';

export type ProjectId =
  | 'control-desk'
  | 'duosync'
  | 'reel-desk'
  | 'ielts-tutor'
  | 'lexinote'
  | 'dynamic-taskbar';

export type MaterialKey = 'teal' | 'moss' | 'clay' | 'blue' | 'amber' | 'graphite';

export type QualityTier = 'low' | 'medium' | 'high';

export interface LocalizedText {
  vi: string;
  en: string;
}

export interface ProjectMachineStep {
  id: string;
  title: LocalizedText;
  body: LocalizedText;
  input: LocalizedText;
  output: LocalizedText;
}

export interface ProjectLink {
  label: LocalizedText;
  href: string;
  kind: 'github' | 'demo' | 'cv' | 'email';
}

export interface ProjectVisualAsset {
  src: string;
  width: number;
  height: number;
  alt: LocalizedText;
  caption: LocalizedText;
}

export interface ProjectContent {
  id: ProjectId;
  order: number;
  name: string;
  shortName: string;
  role: LocalizedText;
  hook: LocalizedText;
  summary: LocalizedText;
  detail: LocalizedText;
  technologies: string[];
  material: MaterialKey;
  room: {
    x: number;
    z: number;
    rotationY: number;
    scale: number;
  };
  machine: ProjectMachineStep[];
  visualizationNote: LocalizedText;
  visualAsset?: ProjectVisualAsset;
  links: ProjectLink[];
}

export interface ArtifactRenderProps {
  project: ProjectContent;
  active: boolean;
  machineOpen: boolean;
  machineStep: number;
  quality: QualityTier;
  reducedMotion: boolean;
}

export type ProjectArtifactComponent = ComponentType<ArtifactRenderProps>;

export interface ProjectArtifactRegistration {
  projectId: ProjectId;
  component: ProjectArtifactComponent;
}

export type CinematicChapterId =
  | 'boot'
  | 'blueprint'
  | 'hero'
  | 'project-index'
  | 'project-feature'
  | 'automation'
  | 'systems'
  | 'contact';

export interface CinematicChapterContract {
  id: CinematicChapterId;
  order: number;
  label: LocalizedText;
  totalOrderLabel: string;
}

export interface CinematicProgressContract {
  chapterId: CinematicChapterId;
  chapterIndex: number;
  chapterProgress: number;
  totalProgress: number;
  activeProjectId?: ProjectId;
  projectIndex?: number;
  projectProgress?: number;
}

export type ProjectVisualKind = 'browser' | 'dashboard' | 'pipeline' | 'learning' | 'notebook' | 'instrument';

export interface ProjectVisualCardContract {
  project: ProjectContent;
  kind: ProjectVisualKind;
  active: boolean;
  compact: boolean;
  reducedMotion: boolean;
}
