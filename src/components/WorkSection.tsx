import { formatCopy, useLanguage } from '../content/language';
import { projects } from '../content/projects';
import { redesignCopy } from '../content/redesign-copy';
import type { ProjectContent } from '../content/types';

const orderLabel = (value: number) => String(value).padStart(2, '0');

function ProjectCase({ project, index, copy }: {
  project: ProjectContent;
  index: number;
  copy: (typeof redesignCopy)[keyof typeof redesignCopy]['work'];
}) {
  const { language, localize } = useLanguage();
  const asset = project.visualAsset;
  const titleId = `project-${project.id}-title`;

  return (
    <article
      className={`project-case${index % 2 === 1 ? ' is-flipped' : ''}`}
      id={`project-${project.id}`}
      aria-labelledby={titleId}
    >
      <header className="project-case-head" data-reveal>
        <span className="project-order mono">{orderLabel(project.order)} <i>/</i> {orderLabel(projects.length)}</span>
        <span className="project-rule" aria-hidden="true" />
        <span className="project-step-count mono">{formatCopy(copy.machineSteps, { count: orderLabel(project.machine.length) })}</span>
      </header>

      <div className="project-case-grid">
        <figure className="project-visual" data-reveal>
          <div className="capture-frame">
            <div className="capture-bar mono" aria-hidden="true">
              <span className="capture-dots"><i /><i /><i /></span>
              <span className="capture-title">{project.name}</span>
              <span className="capture-code">{orderLabel(project.order)} / 06</span>
            </div>
            <div className="capture-image">
              {asset ? (
                <img
                  src={`${import.meta.env.BASE_URL}${asset.src}`}
                  width={asset.width}
                  height={asset.height}
                  alt={localize(asset.alt)}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="capture-fallback" role="img" aria-label={localize(project.visualizationNote)}>
                  <span className="mono">{project.shortName} / visualization</span>
                </div>
              )}
              <span className="capture-sheen" aria-hidden="true" />
            </div>
          </div>
          <figcaption className="capture-caption mono">
            <span>{asset ? localize(asset.caption) : localize(project.visualizationNote)}</span>
            <span>{copy.captureLabel}</span>
          </figcaption>
        </figure>

        <div className="project-copy" data-reveal>
          <p className="project-role mono">{localize(project.role)}</p>
          <h3 className="project-name" id={titleId}>{project.name}</h3>
          <p className="project-hook">{localize(project.hook)}</p>
          <p className="project-summary">{localize(project.summary)}</p>

          <details className="project-details">
            <summary>
              <span>{copy.readMore}</span>
              <span className="details-glyph" aria-hidden="true" />
            </summary>
            <p>{localize(project.detail)}</p>
          </details>

          <div className="project-tech">
            <span className="tech-label mono">{copy.technologies}</span>
            <ul>
              {project.technologies.map((technology) => <li key={technology}>{technology}</li>)}
            </ul>
          </div>

          <div className="project-actions">
            <a className="text-link" href={`#flow-${project.id}`}>
              {copy.openFlow} <span aria-hidden="true">↓</span>
            </a>
            {project.links.map((link) => (
              <a
                className="text-link text-link--external"
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer"
              >
                {localize(link.label)} <span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
          <span className="sr-only">{copy.systemOrder.replace('{order}', orderLabel(project.order))} · {language === 'vi' ? 'mô phỏng' : 'visualization'}</span>
        </div>
      </div>
    </article>
  );
}

export function WorkSection() {
  const { language, localize } = useLanguage();
  const copy = redesignCopy[language].work;
  const totalSteps = projects.reduce((total, project) => total + project.machine.length, 0);

  return (
    <section className="section work-section" id="work" aria-labelledby="work-title">
      <div className="shell">
        <header className="section-head" data-reveal>
          <p className="eyebrow mono"><span className="eyebrow-tick" aria-hidden="true" />{copy.eyebrow}</p>
          <div className="section-head-row">
            <h2 className="section-title" id="work-title">
              {copy.title} <em>{copy.titleAccent}</em>
            </h2>
            <p className="section-lede">{copy.lede}</p>
          </div>
        </header>

        <nav className="work-index" aria-label={copy.indexAria} data-reveal>
          <div className="work-index-head mono">
            <span>{copy.indexTitle}</span>
            <span>{orderLabel(projects.length)} / {orderLabel(totalSteps)}</span>
          </div>
          <ol>
            {projects.map((project) => (
              <li key={project.id}>
                <a href={`#project-${project.id}`} aria-label={copy.jumpTo.replace('{name}', project.name)}>
                  <span className="work-index-order mono">{orderLabel(project.order)}</span>
                  <strong>{project.name}</strong>
                  <span className="work-index-role">{localize(project.role)}</span>
                  <span className="work-index-arrow" aria-hidden="true">↓</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="work-list">
          {projects.map((project, index) => (
            <ProjectCase project={project} index={index} copy={copy} key={project.id} />
          ))}
        </div>
      </div>
    </section>
  );
}
