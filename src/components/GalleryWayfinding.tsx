import { useEffect, useRef } from 'react';
import { useLanguage } from '../content/language';
import type { ProjectContent, ProjectId } from '../content/types';
import { ArrowIcon } from './icons';

interface GalleryWayfindingProps {
  projects: ProjectContent[];
  activeProjectId: ProjectId;
  onSelectProject(projectId: ProjectId): void;
  onStepProject(direction: -1 | 1): void;
}

export function GalleryWayfinding({
  projects,
  activeProjectId,
  onSelectProject,
  onStepProject,
}: GalleryWayfindingProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { copy } = useLanguage();
  const activeProject = projects.find((project) => project.id === activeProjectId) ?? projects[0];

  useEffect(() => {
    const container = scrollRef.current;
    const activeButton = container?.querySelector<HTMLElement>(`[data-project-id="${activeProjectId}"]`);
    if (!container || !activeButton) return;
    const targetLeft = activeButton.offsetLeft - container.clientWidth / 2 + activeButton.clientWidth / 2;
    container.scrollTo({ left: Math.max(targetLeft, 0), behavior: 'smooth' });
  }, [activeProjectId]);

  return (
    <nav className="gallery-wayfinding" aria-label={copy.wayfinding.aria}>
      <button type="button" className="wayfinding-step" aria-label={copy.wayfinding.previous} onClick={() => onStepProject(-1)}>
        <ArrowIcon direction="left" />
      </button>
      <div className="wayfinding-core">
        <div ref={scrollRef} className="wayfinding-scroll">
          {projects.map((project) => {
            const active = project.id === activeProjectId;
            return (
              <button
                key={project.id}
                type="button"
                className={`wayfinding-button${active ? ' is-active' : ''}`}
                data-project-id={project.id}
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectProject(project.id)}
              >
                <span className="wayfinding-number">{String(project.order).padStart(2, '0')}</span>
                <span className="wayfinding-name">{project.shortName}</span>
              </button>
            );
          })}
        </div>
        <p className="wayfinding-current" aria-live="polite">
          <span>{String(activeProject.order).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}</span>
          <strong>{activeProject.shortName}</strong>
        </p>
      </div>
      <button type="button" className="wayfinding-step" aria-label={copy.wayfinding.next} onClick={() => onStepProject(1)}>
        <ArrowIcon direction="right" />
      </button>
    </nav>
  );
}
