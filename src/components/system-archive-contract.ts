import type { ProjectContent, ProjectId } from '../content/types';

export interface SystemArchiveProps {
  projects: ProjectContent[];
  activeProjectId: ProjectId;
  onInspectProject(projectId: ProjectId): void;
  onOpenMachine(projectId: ProjectId): void;
}
