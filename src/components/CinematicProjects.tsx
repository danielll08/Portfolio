import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { formatCopy, useLanguage } from '../content/language';
import type { ProjectContent, ProjectId } from '../content/types';
import { machineStepStates, machineStepStatus } from '../scene/materials';
import { FilmIcon } from './FilmIcon';
import { ProjectArt } from './ProjectArt';
import { scrollElementIntoView, useScrollCinematicEngine, useScrollSequenceActive } from './useScrollSequence';
import { depthBlurEase } from './scroll-engine';
import { depthDissolve, waterFloat } from './interior-scroll-choreography';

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
    <div className="project-editorial" data-project-editorial="redesigned">
      <header className="editorial-masthead clear-water-stage">
        <h2 id="project-index-title" className="film-title">{copy.projects.indexTitleLead} <em>{copy.projects.indexTitleAccent}</em></h2>
        <p className="project-index-instrument editorial-counts film-mono">
          <span>{formatCopy(copy.projects.indexSystems, { count: orderLabel(projects.length) })}</span>
          <span>{formatCopy(copy.projects.indexSteps, { count: orderLabel(totalSteps) })}</span>
        </p>
      </header>
      <nav className="project-index-grid editorial-index" data-motion-panel="project-index" aria-labelledby="project-index-title" aria-describedby="project-visual-note">
        {projects.map((project, index) => {
          const lead = index === 0;
          return (
            <a className="editorial-entry" href={`#${projectFeaturePanelId(project.id)}`} key={project.id}
              data-project-card={project.id} data-editorial-focus={lead || undefined} data-cursor={copy.cursor.openProject}
              aria-label={formatCopy(copy.projects.jumpToProject, { name: project.name })}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                onSelect(project.id);
              }}>
              {lead && <div className="editorial-exhibit"><ProjectArt project={project} /></div>}
              <div className="editorial-entry-copy">
                <span className="editorial-order" aria-hidden="true">{orderLabel(project.order)}</span>
                <div>
                  <strong className="editorial-name">{project.name}</strong>
                  <p className="editorial-role">{localize(project.role)}</p>
                </div>
                <span className="editorial-arrow" aria-hidden="true"><FilmIcon name="upRight" /></span>
              </div>
            </a>
          );
        })}
      </nav>
      <p className="project-index-note editorial-note" id="project-visual-note">{copy.projects.visualNote}</p>
    </div>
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
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    scrollToProjectFeaturePanel(projectId, behavior, false);
  }, [onSelect]);

  const handleSequenceActive = useCallback((elementId: string) => {
    const active = projects.find((item) => projectFeaturePanelId(item.id) === elementId);
    if (active) onSelect(active.id);
  }, [projects, onSelect]);

  useScrollSequenceActive(panelIds, handleSequenceActive);

  const handleCinematicFrame = useCallback((frame: import('./scroll-engine').ScrollEngineFrame) => {
    const layers: Record<string, { depth: number; enter: number; exit: number; cap: number; scale: number; blur: number }> = {
      // The title stays on the lower side of the fixed ordinal throughout the
      // transition: it rises into place, then follows the copy downward on
      // exit, with no extra velocity lag. The previous upward enter/exit plus
      // velocity carried its moving box through the ordinal zone on narrow panels.
      title: { depth: 0, enter: 34, exit: 24, cap: 58, scale: 0.972, blur: 1.6 },
      artifact: { depth: 0.62, enter: 84, exit: 12, cap: 88, scale: 0.99, blur: 3 },
      copy: { depth: 0.26, enter: 46, exit: 30, cap: 50, scale: 0.972, blur: 1.4 },
      tags: { depth: 0.36, enter: 55, exit: 26, cap: 66, scale: 0.968, blur: 1.2 },
      chain: { depth: 0.48, enter: 67, exit: 20, cap: 78, scale: 0.958, blur: 1.5 },
      action: { depth: 0.22, enter: 20, exit: 16, cap: 34, scale: 1, blur: 1.2 },
    };
    const spaceScale = window.innerWidth <= 720 ? 0.68 : 1;
    for (const chapter of Object.values(frame.chapters)) {
      if (chapter.bottom <= 0 || chapter.top >= frame.viewportHeight) continue;
      const panel = document.getElementById(chapter.id);
      if (!panel) continue;
      const energy = Math.min(1, Math.abs(frame.velocity) / 1.45);
      panel.dataset.sceneState = chapter.state;
      panel.style.setProperty('--scene-progress', chapter.progress.toFixed(3));
      panel.style.setProperty('--scene-focus', chapter.focus.toFixed(3));
      panel.style.setProperty('--scene-clarity', chapter.clarity.toFixed(3));
      panel.style.setProperty('--scene-velocity', frame.velocity.toFixed(3));
      panel.style.setProperty('--scene-energy', energy.toFixed(3));
      panel.style.setProperty('--scene-scan-duration', `${(6.4 - energy * 3.15).toFixed(2)}s`);
      panel.style.setProperty('--scene-glint-duration', `${Math.max(1.8, 4.7 - energy * 2.4).toFixed(2)}s`);
      const entering = 1 - chapter.enter;
      const { sink, haze } = depthDissolve(chapter);
      panel.style.setProperty('--descent-panel-light', (waterFloat(chapter.enter) * (1 - chapter.exit * 0.85)).toFixed(3));
      for (const [kind, spec] of Object.entries(layers)) {
        const velocityY = Math.max(-14, Math.min(14, frame.velocity * spec.depth * 18 * chapter.clarity));
        const positionalY = (entering * spec.enter + chapter.exit * spec.exit + sink) * spaceScale;
        const y = Math.max(-spec.cap, Math.min(spec.cap, positionalY + velocityY));
        const scaleFloor = kind === 'artifact' && window.innerWidth <= 720 ? 1 : spec.scale;
        const scale = Math.min(1.012, scaleFloor + chapter.clarity * (1 - scaleFloor));
        const opacity = 1 - haze * (kind === 'artifact' ? 0.82 : 0.73);
        // Keep the established readable window, with extra scatter in the haze.
        const blur = depthBlurEase(Math.min(1, chapter.clarity * 1.24)) * (spec.blur + haze * 2.1);
        const captureScale = 1.08 + Math.min(0.16, Math.abs(y) * 0.0015);
        const laneX = kind === 'artifact' ? (entering * 18 - chapter.exit * 12) * spaceScale : 0;
        for (const item of panel.querySelectorAll<HTMLElement>(`[data-motion-item='${kind}']`)) {
          item.style.setProperty('--scene-layer-x', `${laneX.toFixed(2)}px`);
          item.style.setProperty('--scene-layer-y', `${y.toFixed(2)}px`);
          item.style.setProperty('--scene-layer-scale', scale.toFixed(4));
          item.style.setProperty('--scene-layer-opacity', opacity.toFixed(3));
          item.style.setProperty('--scene-layer-blur', `${blur.toFixed(2)}px`);
          item.style.setProperty('--scene-capture-scale', captureScale.toFixed(4));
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
              <div className="feature-panel-water" aria-hidden="true">
                <span className="feature-panel-rays" />
                <span className="feature-panel-snow">
                  {Array.from({ length: 12 }, (_, moteIndex) => <i key={moteIndex} />)}
                </span>
              </div>
              <h3 id={projectFeatureTitleId(item.id)} className="film-title" tabIndex={-1} data-sequence-focus data-motion-item="title" data-text={item.name}>{item.name}</h3>
              <div className="feature-stage" data-feature-artifact-stage>
                <div className="feature-plane" aria-hidden="true" />
                <div className="feature-artifact-motion" data-motion-item="artifact"><ProjectArt project={item} featured /></div>
              </div>
              <div className="feature-copy" data-feature-copy-region data-motion-item="copy">
                <p className="feature-panel__role">{localize(item.role)}</p>
                <p className="feature-hook">{localize(item.hook)}</p>
                <p>{localize(item.summary)}</p>
                <p className="feature-detail-copy">{localize(item.detail)}</p>
              </div>
              <dl className="feature-readout" data-motion-item="tags" aria-label={copy.projects.techAndChainAria}>
                <div><dt>{copy.common.technologies}</dt><dd><span className="feature-tech-tags">{item.technologies.map((technology) => <span key={technology}>{technology}</span>)}</span></dd></div>
                <div><dt>{copy.common.machineChain}</dt><dd>{formatCopy(copy.projects.simulatedStepCount, { count: item.machine.length })}</dd></div>
              </dl>
              <div className="feature-machine-band">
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
