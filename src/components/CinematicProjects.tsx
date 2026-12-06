import { useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { formatCopy, useLanguage } from '../content/language';
import type { ProjectContent, ProjectId } from '../content/types';
import { machineStepStates, machineStepStatus } from '../scene/materials';
import { FilmIcon } from './FilmIcon';
import { ProjectArt } from './ProjectArt';

export function orderLabel(order: number) {
  return String(order).padStart(2, '0');
}

export function ProjectIndex({ projects, onSelect }: {
  projects: ProjectContent[];
  onSelect(projectId: ProjectId): void;
}) {
  const { copy, localize } = useLanguage();
  const totalSteps = projects.reduce((total, project) => total + project.machine.length, 0);
  return (
    <>
      <h2 id="project-index-title" className="film-title">{copy.projects.indexTitleLead} <em>{copy.projects.indexTitleAccent}</em></h2>
      <div className="project-index-instrument film-mono">
        <span>{formatCopy(copy.projects.indexSystems, { count: orderLabel(projects.length) })}</span>
        <span>{formatCopy(copy.projects.indexSteps, { count: orderLabel(totalSteps) })}</span>
        <span>{copy.projects.indexHint}</span>
      </div>
      <div className="project-index-grid" aria-describedby="project-visual-note">
        {projects.map((project) => (
          <a href="#project-feature" key={project.id} data-project-card={project.id} data-cursor={copy.cursor.openProject}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              onSelect(project.id);
            }}>
            <ProjectArt project={project} />
            <span className="project-index-label">
              <span className="film-mono">{orderLabel(project.order)}</span>
              <strong>{project.name}</strong>
              <span className="project-arrow"><FilmIcon name="upRight" /></span>
            </span>
            <span className="project-index-detail">
              <span className="project-index-role">{localize(project.role)}</span>
              <span className="project-index-tech">{project.technologies.slice(0, 3).join(' · ')}</span>
              <span className="project-index-chain">{project.machine.map((step) => localize(step.title)).join(' → ')}</span>
            </span>
          </a>
        ))}
      </div>
      <p className="project-index-note film-mono" id="project-visual-note">{copy.projects.visualNote}</p>
    </>
  );
}

export function ProjectFeature({ projects, project, onSelect, onOpen }: {
  projects: ProjectContent[];
  project: ProjectContent;
  onSelect(projectId: ProjectId): void;
  onOpen(): void;
}) {
  const controls = useRef<(HTMLButtonElement | null)[]>([]);
  const { copy, localize } = useLanguage();
  const index = projects.indexOf(project);
  const selectRelative = (delta: number) => onSelect(projects[(index + delta + projects.length) % projects.length].id);

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const keys: Record<string, number> = {
      ArrowLeft: (index - 1 + projects.length) % projects.length,
      ArrowRight: (index + 1) % projects.length,
      Home: 0,
      End: projects.length - 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onSelect(projects[next].id);
    controls.current[next]?.focus();
  }

  return (
    <>
      <div className="feature-controls">
        <div className="feature-ticks" aria-label={copy.projects.chooseProject} onKeyDown={navigate}>
          {projects.map((item, itemIndex) => (
            <button type="button" key={item.id} ref={(node) => { controls.current[itemIndex] = node; }}
              aria-label={item.name} aria-pressed={item.id === project.id}
              onClick={() => onSelect(item.id)}><span>{orderLabel(item.order)}</span></button>
          ))}
        </div>
        <div className="feature-arrows">
          <button type="button" onClick={() => selectRelative(-1)} aria-label={copy.projects.previousProject}><FilmIcon name="previous" /></button>
          <button type="button" onClick={() => selectRelative(1)} aria-label={copy.projects.nextProject}><FilmIcon name="next" /></button>
        </div>
      </div>
      <article className="feature-article" key={project.id} data-project-card={project.id} aria-labelledby="project-feature-title">
        <div className="feature-stage">
          <div className="feature-plane" aria-hidden="true" />
          <h2 id="project-feature-title" className="film-title" tabIndex={-1}>{project.name}</h2>
          <ProjectArt project={project} featured />
        </div>
        <div className="feature-details">
          <div className="feature-copy">
            <p>{localize(project.summary)}</p>
            <p className="feature-detail-copy">{localize(project.detail)}</p>
          </div>
          <dl className="feature-readout" aria-label={copy.projects.techAndChainAria}>
            <div><dt>{copy.common.technologies}</dt><dd>{project.technologies.join(' · ')}</dd></div>
            <div><dt>{copy.common.machineChain}</dt><dd>{formatCopy(copy.projects.simulatedStepCount, { count: project.machine.length })}</dd></div>
          </dl>
          <ol className="feature-machine-strip" aria-label={formatCopy(copy.projects.featureChainAria, { name: project.name })}>
            {project.machine.map((step, stepIndex) => (
              <li key={step.id}>
                <span className="film-mono">{orderLabel(stepIndex + 1)}</span>
                <strong>{localize(step.title)}</strong>
                <small>{localize(step.input)} → {localize(step.output)}</small>
              </li>
            ))}
          </ol>
          <button type="button" className="film-button" data-cursor={copy.cursor.openMachine} onClick={onOpen}>{copy.projects.viewHow} <FilmIcon name="upRight" /></button>
        </div>
      </article>
    </>
  );
}

export function ProjectDialog({ project, onClose }: { project: ProjectContent; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const { copy, localize } = useLanguage();
  const step = project.machine[stepIndex];

  useLayoutEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={dialog} className="film-dialog" aria-labelledby="film-dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="film-dialog-body">
        <div className="film-dialog-header">
          <div>
            <h2 id="film-dialog-title">{project.name}</h2>
            <p className="film-mono">{copy.common.operationSimulation}</p>
          </div>
          <button className="film-button" type="button" onClick={onClose} autoFocus>{copy.common.close} <FilmIcon name="close" /></button>
        </div>
        <p>{localize(project.detail)}</p>
        <div className="film-dialog-steps" aria-label={copy.projects.machineStepsAria}>
          {project.machine.map((item, index) => {
            const status = machineStepStatus(index, stepIndex);
            const state = machineStepStates[status];
            const stateLabel = localize(state.label);
            return (
              <button className="film-button film-step-button" type="button" key={item.id} data-status={status}
                aria-current={status === 'current' ? 'step' : undefined}
                aria-label={formatCopy(copy.projects.stepAria, { index: index + 1, title: localize(item.title), state: stateLabel })}
                onClick={() => setStepIndex(index)}>
                {orderLabel(index + 1)} · {localize(item.title)} <span className="film-step-state">{state.mark} {stateLabel}</span>
              </button>
            );
          })}
        </div>
        <div className="film-dialog-readout" aria-live="polite">
          <h3>{localize(step.title)}</h3>
          <p>{localize(step.body)}</p>
          <dl>
            <div><dt>{copy.common.input}</dt><dd>{localize(step.input)}</dd></div>
            <div><dt>{copy.common.process}</dt><dd>{localize(step.title)}</dd></div>
            <div><dt>{copy.common.output}</dt><dd>{localize(step.output)}</dd></div>
          </dl>
        </div>
        <p className="film-mono">{localize(project.visualizationNote)}</p>
        {project.links.map((link) => <a className="film-button" key={link.href} href={link.href}>{localize(link.label)} <FilmIcon name="upRight" /></a>)}
      </div>
    </dialog>
  );
}
