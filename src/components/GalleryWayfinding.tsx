import { useEffect, useRef } from 'react';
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

  useEffect(() => {
    scrollRef.current
      ?.querySelector(`[data-project-id="${activeProjectId}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [activeProjectId]);

  return (
    <nav className="gallery-wayfinding" aria-label="Đường đi trong phòng trưng bày">
      <button type="button" className="wayfinding-step" aria-label="Phòng trước" onClick={() => onStepProject(-1)}>
        <ArrowIcon direction="left" />
      </button>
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
              <span>{project.shortName}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="wayfinding-step" aria-label="Phòng tiếp theo" onClick={() => onStepProject(1)}>
        <ArrowIcon direction="right" />
      </button>
    </nav>
  );
}
