import { useLayoutEffect } from 'react';
import type { CSSProperties } from 'react';
import { formatCopy, useLanguage } from '../content/language';
import { profile } from '../content/profile';
import type { ProjectContent, ProjectId } from '../content/types';
import '../styles/system-archive.css';

interface StaticExhibitionProps {
  projects: ProjectContent[];
  activeProjectId: ProjectId;
  onSelectProject(projectId: ProjectId): void;
}

const formatOrder = (order: number) => String(order).padStart(2, '0');
const staticProjectElementId = (projectId: ProjectId) => `project-${projectId}`;
const cinematicProjectHash = (projectId: ProjectId) => `project-feature-${projectId}`;

const auroraProjectAccents: Record<ProjectId, string> = {
  'control-desk': '#6fc8ff',
  duosync: '#8ab8ff',
  'reel-desk': '#8ed0ff',
  'tern': '#62c8ff',
  lexinote: '#9db9ff',
  'paintcode-finder': '#45b5f2',
};

function StaticProjectVisual({ project }: { project: ProjectContent }) {
  const { copy, localize } = useLanguage();
  return (
    <div className="fallback-visual" aria-hidden="true">
      <div className="fallback-console" data-static-visual={project.id} data-order={formatOrder(project.order)}>
        <div className="fallback-console-scan" />
        <div className="fallback-console-readout">
          <span>{copy.common.systemSimulation}</span>
          <span>{formatCopy(copy.fallback.machineStepCount, { count: formatOrder(project.machine.length) })}</span>
        </div>
        <div className={`fallback-schematic fallback-schematic--${project.id}`}>
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="fallback-window">
          <div className="fallback-window__bar">
            <span className="fallback-window__dots"><i /><i /><i /></span>
            <span>{project.shortName}</span>
            <span>{formatOrder(project.order)}</span>
          </div>
          <div className="fallback-window__body">
            <div className="fallback-window__rail">
              {project.technologies.slice(0, 4).map((technology) => (
                <span key={technology}>{technology}</span>
              ))}
            </div>
            <div className="fallback-window__workspace">
              <div className="fallback-window__signal">
                <i />
                <i />
                <i />
              </div>
              <div className="fallback-window__nodes">
                {project.machine.map((step, index) => (
                  <div className="fallback-node" key={step.id}>
                    <span>{formatOrder(index + 1)}</span>
                    <strong>{localize(step.title)}</strong>
                    <i />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <ol className="fallback-console-steps">
          {project.machine.map((step, stepIndex) => (
            <li key={step.id}>
              <span>{formatOrder(stepIndex + 1)}</span>
              <strong>{stepIndex === 0 ? copy.common.input : stepIndex === 1 ? copy.common.process : copy.common.output}</strong>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function StaticExhibition({ projects, activeProjectId, onSelectProject }: StaticExhibitionProps) {
  const { copy, localize } = useLanguage();
  const totalSteps = projects.reduce((total, project) => total + project.machine.length, 0);

  useLayoutEffect(() => {
    function scrollHashProjectIntoView() {
      const hash = window.location.hash.slice(1);
      const project = projects.find((item) => hash === staticProjectElementId(item.id) || hash === cinematicProjectHash(item.id));
      if (!project) return;
      onSelectProject(project.id);
      document.getElementById(staticProjectElementId(project.id))?.scrollIntoView({ behavior: 'instant', block: 'start' });
    }

    scrollHashProjectIntoView();
    window.addEventListener('hashchange', scrollHashProjectIntoView);
    return () => window.removeEventListener('hashchange', scrollHashProjectIntoView);
  }, [projects, onSelectProject]);

  return (
    <div className="static-exhibition" data-static-continuity="redesigned">
      <div className="static-continuity-field" aria-hidden="true"><i /><i /><b /><span /></div>
      <nav className="static-contact-continuity" aria-label={copy.contact.linksAria}>
        <a href={`mailto:${profile.email}`}>Email</a>
        <a href={profile.githubUrl} target="_blank" rel="noreferrer">GitHub</a>
      </nav>
      <header className="static-hero">
        <div className="static-hero__copy">
          <h1 className="static-entry-title">{copy.fallback.title}</h1>
          <p className="museum-owner">{profile.name}</p>
          <p className="static-positioning">{localize(profile.positioning)}</p>
          <p className="fallback-note">
            {formatCopy(copy.fallback.note, { systems: formatOrder(projects.length), steps: totalSteps })}
          </p>
        </div>
        <div className="static-hero__console">
          <div className="static-observatory" aria-hidden="true">
            <span className="static-observatory__orbit static-observatory__orbit--outer" />
            <span className="static-observatory__orbit static-observatory__orbit--inner" />
            <span className="static-observatory__scan" />
            <span className="static-observatory__core" />
            {projects.map((project) => (
              <span key={project.id} className={`static-observatory__node static-observatory__node--${project.order}`}>{formatOrder(project.order)}</span>
            ))}
          </div>
          <dl className="static-readout" aria-label={copy.fallback.readoutAria}>
            <div>
              <dt>{copy.fallback.systems}</dt>
              <dd>{formatOrder(projects.length)}</dd>
            </div>
            <div>
              <dt>{copy.fallback.machineSteps}</dt>
              <dd>{formatOrder(totalSteps)}</dd>
            </div>
            <div>
              <dt>{copy.fallback.mode}</dt>
              <dd>{copy.fallback.modeValue}</dd>
            </div>
            <div>
              <dt>{copy.fallback.content}</dt>
              <dd>{copy.fallback.contentValue}</dd>
            </div>
          </dl>
          <nav className="static-nav" aria-label={copy.fallback.navAria}>
            {projects.map((project) => (
              <a
                key={project.id}
                href={`#${staticProjectElementId(project.id)}`}
                className={project.id === activeProjectId ? 'is-active' : ''}
                onClick={() => onSelectProject(project.id)}
              >
                <span>{formatOrder(project.order)}</span>
                <strong>{project.shortName}</strong>
              </a>
            ))}
          </nav>
        </div>
      </header>

      <div className="static-project-list">
        {projects.map((project, index) => (
          <article
            key={project.id}
            id={staticProjectElementId(project.id)}
            data-order={formatOrder(project.order)}
            className={`static-project${index % 2 === 1 ? ' is-reversed' : ''}${project.id === activeProjectId ? ' is-active' : ''}`}
            style={{ '--project-accent': auroraProjectAccents[project.id] } as CSSProperties}
          >
            <div className="static-copy">
              <h2>{project.name}</h2>
              <p className="room-meta">
                {formatCopy(copy.fallback.systemStepsLine, { order: formatOrder(project.order), count: formatOrder(project.machine.length) })}
              </p>
              <p className="project-role">{localize(project.role)}</p>
              <p className="static-summary">{localize(project.summary)}</p>
              <p className="static-detail">{localize(project.detail)}</p>
              <ul className="project-technologies" aria-label={formatCopy(copy.fallback.technologiesAria, { name: project.name })}>
                {project.technologies.map((technology) => (
                  <li key={technology}>{technology}</li>
                ))}
              </ul>
            </div>

            <StaticProjectVisual project={project} />

            <ol className="static-machine-steps">
              {project.machine.map((step, stepIndex) => (
                <li key={step.id}>
                  <span className="static-machine-index">{formatOrder(stepIndex + 1)}</span>
                  <div>
                    <h3>{localize(step.title)}</h3>
                    <p>{localize(step.body)}</p>
                    <p className="static-io">
                      <span><b>{copy.common.input}</b>{localize(step.input)}</span>
                      <span><b>{copy.common.process}</b>{localize(step.title)}</span>
                      <span><b>{copy.common.output}</b>{localize(step.output)}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="visualization-note">{localize(project.visualizationNote)}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
