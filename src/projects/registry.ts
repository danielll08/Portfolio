import type { ProjectArtifactRegistration, ProjectId } from '../content/types';
import { ControlDeskArtifact } from './control-desk/ControlDeskArtifact';
import { DuoSyncArtifact } from './duosync/DuoSyncArtifact';
import { PaintCodeFinderArtifact } from './paintcode-finder/PaintCodeFinderArtifact';
import { TernArtifact } from './tern/TernArtifact';
import { LexiNoteArtifact } from './lexinote/LexiNoteArtifact';
import { ReelDeskArtifact } from './reel-desk/ReelDeskArtifact';

export const artifactRegistry: Record<ProjectId, ProjectArtifactRegistration> = {
  'control-desk': { projectId: 'control-desk', component: ControlDeskArtifact },
  duosync: { projectId: 'duosync', component: DuoSyncArtifact },
  'reel-desk': { projectId: 'reel-desk', component: ReelDeskArtifact },
  tern: { projectId: 'tern', component: TernArtifact },
  lexinote: { projectId: 'lexinote', component: LexiNoteArtifact },
  'paintcode-finder': { projectId: 'paintcode-finder', component: PaintCodeFinderArtifact },
};
