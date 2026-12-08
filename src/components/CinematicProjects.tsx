import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { formatCopy, useLanguage } from '../content/language';
import type { ProjectContent, ProjectId } from '../content/types';
import { machineStepStates, machineStepStatus } from '../scene/materials';
import { FilmIcon } from './FilmIcon';
import { ProjectArt } from './ProjectArt';
import { createScrollLayerFrame, scrollElementIntoView, useScrollCinematicEngine, useScrollSequenceActive } from './useScrollSequence';

export function orderLabel(order: number) {
  return String(order).padStart(2, '0');
}

export function projectFeaturePanelId(projectId: ProjectId) {
  return `project-feature-${projectId}`;
}

export function projectFeatureTitleId(projectId: ProjectId) {
  return `project-feature-title-${projectId}`;
}

export function scrollToProjectFeaturePanel(projectId: ProjectId, behavior: ScrollBehavior = 'instant', focus = true) {
  return scrollElementIntoView(projectFeaturePanelId(projectId), { behavior, focus });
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
      <div className="project-index-grid" data-motion-panel="project-index" aria-describedby="project-visual-note">
        {projects.map((project) => (
          <a href={`#${projectFeaturePanelId(project.id)}`} key={project.id} data-project-card={project.id} data-motion-item="artifact" data-cursor={copy.cursor.openProject}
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
  onOpen(projectId: ProjectId): void;
}) {
  const controls = useRef<(HTMLButtonElement | null)[]>([]);
  const { copy, localize } = useLanguage();
  const index = projects.indexOf(project);
  const panelIds = useMemo(() => projects.map((item) => projectFeaturePanelId(item.id)), [projects]);

  const activateProject = useCallback((projectId: ProjectId) => {
    onSelect(projectId);
    scrollToProjectFeaturePanel(projectId, 'smooth', false);
  }, [onSelect]);

  const handleSequenceActive = useCallback((elementId: string) => {
    const active = projects.find((item) => projectFeaturePanelId(item.id) === elementId);
    if (active) onSelect(active.id);
  }, [projects, onSelect]);

  useScrollSequenceActive(panelIds, handleSequenceActive);

  const handleCinematicFrame = useCallback((frame: import('./scroll-engine').ScrollEngineFrame) => {
    const depths: Record<string, number> = { artifact: 0.58, copy: 0.26, chain: 0.42, tags: 0.34, action: 0.2 };
    for (const chapter of Object.values(frame.chapters)) {
      const panel = document.getElementById(chapter.id);
      if (!panel) continue;
      panel.dataset.sceneState = chapter.state;
      panel.style.setProperty('--scene-progress', chapter.progress.toFixed(3));
      panel.style.setProperty('--scene-focus', chapter.focus.toFixed(3));
      panel.style.setProperty('--scene-clarity', chapter.clarity.toFixed(3));
      panel.style.setProperty('--scene-velocity', frame.velocity.toFixed(3));
      for (const [kind, depth] of Object.entries(depths)) {
        const layer = createScrollLayerFrame({ depth }, chapter, frame);
        const velocityY = Math.max(-7, Math.min(7, frame.velocity * depth * 6 * chapter.clarity));
        const positionalY = (layer.y - frame.velocity * depth * 22) * (1 - chapter.focus) * 0.58;
        const yCap = kind === 'artifact' ? 8 : kind === 'copy' ? 10 : 7;
        const blurCap = kind === 'artifact' ? 0.7 : kind === 'copy' ? 0.28 : 0.38;
        const yLimitDown = kind === 'artifact' ? Math.min(4, yCap) : yCap;
        const y = Math.max(-yCap, Math.min(yLimitDown, positionalY + velocityY));
        const scale = Math.min(1.014, 0.992 + chapter.focus * 0.008 + Math.max(0, layer.scale - 1) * 0.22);
        const opacity = Math.min(1, 0.86 + chapter.clarity * 0.14);
        const blur = Math.min(blurCap, layer.blur * (1 - chapter.focus) * 0.32);
        for (const item of panel.querySelectorAll<HTMLElement>(`[data-motion-item='${kind}']`)) {
          item.style.setProperty('--scene-layer-y', `${y.toFixed(2)}px`);
          item.style.setProperty('--scene-layer-scale', scale.toFixed(4));
          item.style.setProperty('--scene-layer-opacity', opacity.toFixed(3));
          item.style.setProperty('--scene-layer-blur', `${blur.toFixed(2)}px`);
        }
      }
    }
  }, []);

  useScrollCinematicEngine(panelIds, handleCinematicFrame);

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
    activateProject(projects[next].id);
    controls.current[next]?.focus();
  }

  return (
    <>
      <div className="feature-sequence-heading">
        <h2 id="project-feature-title" className="film-title" tabIndex={-1}>
          {copy.projects.featureTitleLead} <em>{copy.projects.featureTitleAccent}</em>
        </h2>
        <p>{copy.projects.sequenceIntro}</p>
      </div>

      <div className="feature-controls" data-feature-controls>
        <div className="feature-ticks" role="group" aria-label={copy.projects.chooseProject} onKeyDown={navigate}>
          {projects.map((item, itemIndex) => (
            <button type="button" key={item.id} ref={(node) => { controls.current[itemIndex] = node; }}
              aria-label={formatCopy(copy.projects.jumpToProject, { name: item.name })}
              aria-current={item.id === project.id ? 'location' : undefined}
              onClick={() => activateProject(item.id)}><span>{orderLabel(item.order)}</span></button>
          ))}
        </div>
        <div className="feature-arrows">
          <button type="button" onClick={() => activateProject(projects[(index - 1 + projects.length) % projects.length].id)} aria-label={copy.projects.previousProject}><FilmIcon name="previous" /></button>
          <button type="button" onClick={() => activateProject(projects[(index + 1) % projects.length].id)} aria-label={copy.projects.nextProject}><FilmIcon name="next" /></button>
        </div>
      </div>
      <p className="feature-sequence-hint film-mono">{copy.projects.sequenceHint}</p>

      <ol className="feature-sequence" data-feature-sequence>
        {projects.map((item, itemIndex) => (
          <li key={item.id}>
            <article
              className="feature-article feature-panel"
              id={projectFeaturePanelId(item.id)}
              data-project-card={item.id}
              data-project-feature-panel={item.id}
              data-motion-panel="feature"
              data-active={item.id === project.id ? '' : undefined}
              aria-labelledby={projectFeatureTitleId(item.id)}
            >
              <span className="feature-panel__ordinal film-mono" aria-hidden="true">{orderLabel(itemIndex + 1)} / {orderLabel(projects.length)}</span>
              <div className="feature-stage">
                <div className="feature-plane" aria-hidden="true" />
                <h3 id={projectFeatureTitleId(item.id)} className="film-title" tabIndex={-1} data-sequence-focus data-motion-item="copy">{item.name}</h3>
                <div className="feature-artifact-motion" data-motion-item="artifact"><ProjectArt project={item} featured /></div>
              </div>
              <div className="feature-details">
                <div className="feature-copy" data-motion-item="copy">
                  <p className="feature-panel__role">{localize(item.role)}</p>
                  <p className="feature-hook">{localize(item.hook)}</p>
                  <p>{localize(item.summary)}</p>
                  <p className="feature-detail-copy">{localize(item.detail)}</p>
                </div>
                <dl className="feature-readout" data-motion-item="tags" aria-label={copy.projects.techAndChainAria}>
                  <div><dt>{copy.common.technologies}</dt><dd><span className="feature-tech-tags">{item.technologies.map((technology) => <span key={technology}>{technology}</span>)}</span></dd></div>
                  <div><dt>{copy.common.machineChain}</dt><dd>{formatCopy(copy.projects.simulatedStepCount, { count: item.machine.length })}</dd></div>
                </dl>
                <ol className="feature-machine-strip" data-motion-item="chain" aria-label={formatCopy(copy.projects.featureChainAria, { name: item.name })}>
                  {item.machine.map((step, stepIndex) => (
                    <li key={step.id} data-chain-node style={{ '--chain-index': stepIndex } as React.CSSProperties}>
                      <span className="film-mono">{orderLabel(stepIndex + 1)}</span>
                      <strong>{localize(step.title)}</strong>
                      <small>{localize(step.input)} → {localize(step.output)}</small>
                    </li>
                  ))}
                </ol>
                <button type="button" className="film-button" data-motion-item="action" data-cursor={copy.cursor.openMachine} onClick={() => onOpen(item.id)}>{copy.projects.viewHow} <FilmIcon name="upRight" /></button>
              </div>
            </article>
          </li>
        ))}
      </ol>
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
