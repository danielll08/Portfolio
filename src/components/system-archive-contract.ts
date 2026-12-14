import type { ProjectContent, ProjectId } from '../content/types';

export interface SystemArchiveProps {
  projects: ProjectContent[];
  activeProjectId: ProjectId;
  onInspectProject(projectId: ProjectId): void;
  onOpenMachine(projectId: ProjectId): void;
}

export function orderSystemArchiveProjects(projects: readonly ProjectContent[]) {
  return [...projects].sort((first, second) => first.order - second.order);
}

export function resolveSystemArchiveSelection(projects: readonly ProjectContent[], preferredProjectId: ProjectId) {
  if (projects.some((project) => project.id === preferredProjectId)) return preferredProjectId;
  return projects[0]?.id;
}

export function isSystemArchiveProject(projects: readonly ProjectContent[], projectId: ProjectId) {
  return projects.some((project) => project.id === projectId);
}
