import type { ProjectArtifactRegistration, ProjectId } from '../content/types';
import { ControlDeskArtifact } from './control-desk/ControlDeskArtifact';
import { DuoSyncArtifact } from './duosync/DuoSyncArtifact';
import { DynamicTaskbarArtifact } from './dynamic-taskbar/DynamicTaskbarArtifact';
import { IeltsTutorArtifact } from './ielts-tutor/IeltsTutorArtifact';
import { LexiNoteArtifact } from './lexinote/LexiNoteArtifact';
import { ReelDeskArtifact } from './reel-desk/ReelDeskArtifact';

export const artifactRegistry: Record<ProjectId, ProjectArtifactRegistration> = {
  'control-desk': { projectId: 'control-desk', component: ControlDeskArtifact },
  duosync: { projectId: 'duosync', component: DuoSyncArtifact },
  'reel-desk': { projectId: 'reel-desk', component: ReelDeskArtifact },
  'ielts-tutor': { projectId: 'ielts-tutor', component: IeltsTutorArtifact },
  lexinote: { projectId: 'lexinote', component: LexiNoteArtifact },
  'dynamic-taskbar': { projectId: 'dynamic-taskbar', component: DynamicTaskbarArtifact },
};
