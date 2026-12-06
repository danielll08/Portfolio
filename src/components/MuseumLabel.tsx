import { formatCopy, useLanguage } from '../content/language';
import { profile } from '../content/profile';
import type { ProjectContent } from '../content/types';

interface MuseumLabelProps {
  entered: boolean;
  activeProject: ProjectContent;
  totalProjects: number;
  onEnter(): void;
  onOpenMachine(): void;
}

export function MuseumLabel({ entered, activeProject, totalProjects, onEnter, onOpenMachine }: MuseumLabelProps) {
  const { copy, localize } = useLanguage();
  if (!entered) {
    return (
      <section className="museum-label is-entry" aria-labelledby="atrium-title">
        <h2 id="atrium-title" className="museum-entry-title">{copy.museum.entryTitle}</h2>
        <p className="museum-owner">{profile.name}</p>
        <p className="museum-positioning">{localize(profile.positioning)}</p>
        <dl className="entry-readout" aria-label={copy.museum.walkthroughAria}>
          <div>
            <dt>{copy.fallback.systems}</dt>
            <dd>{String(totalProjects).padStart(2, '0')}</dd>
          </div>
          <div>
            <dt>{copy.fallback.mode}</dt>
            <dd>{copy.museum.modeValue}</dd>
          </div>
          <div>
            <dt>{copy.museum.signal}</dt>
            <dd>{copy.museum.signalValue}</dd>
          </div>
        </dl>
        <div className="museum-actions">
          <button type="button" className="primary-action" onClick={onEnter}>
            {copy.museum.enter}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="museum-label is-room" aria-live="polite" aria-labelledby="room-title">
      <h2 id="room-title">{activeProject.name}</h2>
      <p className="room-meta">
        {formatCopy(copy.museum.roomMeta, { current: String(activeProject.order).padStart(2, '0'), total: String(totalProjects).padStart(2, '0') })}
      </p>
      <p className="project-role">{localize(activeProject.role)}</p>
      <p className="project-summary">{localize(activeProject.summary)}</p>
      <ul className="project-technologies" aria-label={copy.museum.technologiesAria}>
        {activeProject.technologies.map((technology) => (
          <li key={technology}>{technology}</li>
        ))}
      </ul>
      <p className="visualization-note">{localize(activeProject.visualizationNote)}</p>
      <div className="museum-actions">
        <button type="button" className="primary-action" onClick={onOpenMachine}>
          {copy.projects.viewHow}
        </button>
      </div>
    </section>
  );
}
