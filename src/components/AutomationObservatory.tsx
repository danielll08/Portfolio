import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { formatCopy, useLanguage } from '../content/language';
import type { ProjectContent, ProjectId } from '../content/types';
import { scrollElementIntoView, useScrollSequenceActive } from './useScrollSequence';
import { useScrollCinematicEngine, depthBlurEase } from './scroll-engine';
import type { ScrollEngineFrame } from './scroll-engine';
import {
  cinematicSceneElement,
  clamp,
  clamp01,
  cssNumber,
  cssPx,
  sceneSpeed,
  sceneVelocity,
  setSceneVars,
  settledLayerBlur,
  settledLayerY,
  waterFloat,
  waterOut,
} from './interior-scroll-choreography';

const formatOrder = (order: number) => String(order).padStart(2, '0');

type FlowConnectorEdge = 'input-process' | 'process-output';

function FlowConnector({ edge, projectId, label }: { edge: FlowConnectorEdge; projectId: ProjectId; label: string }) {
  const markerId = `flow-arrow-${projectId}-${edge}`;
  return (
    <svg
      className={`automation-flow-connector automation-flow-connector--${edge}`}
      data-flow-connector={edge}
      role="img"
      aria-label={label}
      viewBox="0 0 120 120"
    >
      <defs>
        <marker id={markerId} markerWidth="9" markerHeight="9" refX="7.2" refY="4.5" orient="auto" color="#6fc8ff">
          <path d="M0.8 0.8 L8.1 4.5 L0.8 8.2 Z" fill="currentColor" />
        </marker>
      </defs>
      <g className="automation-flow-connector__horizontal">
        <path className="automation-flow-connector__bed" d="M7 72 C33 32 75 30 113 52" />
        <path className="automation-flow-connector__stream" d="M7 72 C33 32 75 30 113 52" markerEnd={`url(#${markerId})`} />
        <path className="automation-flow-connector__datagram" d="M7 72 C33 32 75 30 113 52" />
      </g>
      <g className="automation-flow-connector__vertical">
        <path className="automation-flow-connector__bed" d="M68 7 C34 33 31 75 48 113" />
        <path className="automation-flow-connector__stream" d="M68 7 C34 33 31 75 48 113" markerEnd={`url(#${markerId})`} />
        <path className="automation-flow-connector__datagram" d="M68 7 C34 33 31 75 48 113" />
      </g>
    </svg>
  );
}

export function automationSystemPanelId(projectId: ProjectId) {
  return `automation-system-${projectId}`;
}

export function scrollToAutomationSystemPanel(projectId: ProjectId, behavior: ScrollBehavior = 'smooth', focus = false) {
  return scrollElementIntoView(automationSystemPanelId(projectId), { behavior, focus });
}

export function AutomationObservatory({ projects }: { projects: ProjectContent[] }) {
  const { copy, localize } = useLanguage();
  const [selectedId, setSelectedId] = useState<ProjectId>(projects[0].id);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Partial<Record<ProjectId, HTMLButtonElement | null>>>({});
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const selected = projects.find((project) => project.id === selectedId) ?? projects[0];
  const selectedIndex = projects.indexOf(selected);
  const totalSteps = projects.reduce((total, project) => total + project.machine.length, 0);
  const panelIds = useMemo(() => projects.map((project) => automationSystemPanelId(project.id)), [projects]);

  // An explicit pick (click/arrow key) wins over the panels the smooth scroll passes on its way there.
  const pendingSelectionRef = useRef<{ id: ProjectId; until: number } | null>(null);

  useEffect(() => {
    const carrier = rootRef.current?.closest('figure[data-automation-flow]');
    if (!carrier) return;
    const previous = carrier.getAttribute('data-automation-flow');
    carrier.setAttribute('data-automation-flow', 'redesigned');
    return () => {
      if (previous === null) carrier.removeAttribute('data-automation-flow');
      else carrier.setAttribute('data-automation-flow', previous);
    };
  }, []);

  const activateProject = useCallback((projectId: ProjectId, focusPanel = false) => {
    pendingSelectionRef.current = { id: projectId, until: performance.now() + 2400 };
    setSelectedId(projectId);
    scrollToAutomationSystemPanel(projectId, 'smooth', focusPanel);
  }, []);

  const handleSequenceActive = useCallback((elementId: string) => {
    const active = projects.find((project) => automationSystemPanelId(project.id) === elementId);
    if (!active) return;
    const pending = pendingSelectionRef.current;
    if (pending && active.id !== pending.id && performance.now() < pending.until) return;
    pendingSelectionRef.current = null;
    setSelectedId(active.id);
  }, [projects]);

  useScrollSequenceActive(panelIds, handleSequenceActive);

  const handleCinematicFrame = useCallback((frame: ScrollEngineFrame) => {
    for (const project of projects) {
      const panelId = automationSystemPanelId(project.id);
      const element = document.getElementById(panelId);
      const chapter = frame.chapters[panelId];
      if (!element || !chapter || !cinematicSceneElement(element)) continue;

      const velocity = sceneVelocity(frame);
      const speed = sceneSpeed(frame);
      const enter = waterOut(chapter.enter);
      const exit = waterOut(chapter.exit);
      const focus = waterOut(chapter.focus);
      const clarity = waterOut(chapter.clarity);
      const progress = clamp01(chapter.progress);
      const flow = waterFloat(clamp01((progress - 0.04) / 0.54));
      const inputStage = waterOut(clamp01((flow - 0.02) / 0.36));
      const processStage = waterOut(clamp01((flow - 0.28) / 0.38));
      const outputStage = waterOut(clamp01((flow - 0.54) / 0.4));
      const inputEnergy = clamp01(inputStage * 0.82 + speed * clarity * 0.18);
      const processEnergy = clamp01(processStage * 0.82 + speed * clarity * 0.18);
      const outputEnergy = clamp01(outputStage * 0.82 + speed * clarity * 0.18);
      const flowEnergy = clamp01(flow * 0.74 + speed * clarity * 0.26);

      const copyLag = settledLayerY({ depth: 0.34, lag: 0.72, scale: 0.018 }, chapter, frame, 0.42);
      const artifactLag = settledLayerY({ depth: 0.72, lag: 1.08, scale: 0.038 }, chapter, frame, 0.58);
      const chainLag = settledLayerY({ depth: 0.5, lag: 0.9, scale: 0.026 }, chapter, frame, 0.46);
      const copyBlur = settledLayerBlur({ depth: 0.28, lag: 0.8 }, chapter, frame, 0.32);
      const artifactBlur = settledLayerBlur({ depth: 0.68, lag: 1 }, chapter, frame, 0.48);
      const entering = 1 - enter;
      const momentum = velocity * clarity;
      const spaceScale = window.innerWidth <= 720 ? 0.62 : 1;
      const chainY = clamp((entering * 40 - exit * 12 + chainLag * 1.7 + momentum * 6.5) * spaceScale, -62, 42);
      const artifactY = clamp((entering * 82 - exit * 24 + artifactLag * 1.65 + momentum * 9) * spaceScale, -78, 92);
      // Cards sit just above the chain rows; never let their lag carry them down into the chain.
      const cardsY = Math.min(artifactY, chainY + 12 * spaceScale);
      const cardDropLimit = chainY - cardsY + 10 * spaceScale;
      const inputY = ((1 - inputStage) * 22 + momentum * 4) * spaceScale;
      const processY = ((1 - processStage) * 29 + momentum * 5.5) * spaceScale;
      const outputY = ((1 - outputStage) * 36 + momentum * 7) * spaceScale;
      // Lift the three stages together so the lowest clears the chain without collapsing their separation.
      const cardDrop = Math.max(0, Math.max(inputY, processY, outputY) - cardDropLimit);

      setSceneVars(element, {
        '--scene-enter': cssNumber(enter),
        '--scene-exit': cssNumber(exit),
        '--scene-focus': cssNumber(focus),
        '--scene-clarity': cssNumber(clarity),
        '--scene-velocity': cssNumber(velocity),
        '--scene-speed': cssNumber(speed),
        '--scene-flow': cssNumber(flow),
        '--scene-flow-energy': cssNumber(flowEnergy),
        '--scene-flow-scale': cssNumber(clamp01(flow * 0.86 + speed * 0.14)),
        '--scene-packet-opacity': cssNumber(clamp01(0.18 + flowEnergy * 0.82)),
        '--scene-packet-duration': `${(3.15 - speed * 1.85).toFixed(2)}s`,
        '--scene-scan-duration': `${Math.max(1.35, 4.3 - speed * 2.5).toFixed(2)}s`,
        '--scene-input-energy': cssNumber(inputEnergy),
        '--scene-process-energy': cssNumber(processEnergy),
        '--scene-output-energy': cssNumber(outputEnergy),
        '--scene-input-glow': cssNumber(0.16 + inputEnergy * 0.68),
        '--scene-process-glow': cssNumber(0.16 + processEnergy * 0.68),
        '--scene-output-glow': cssNumber(0.16 + outputEnergy * 0.68),
        '--scene-input-y': cssPx(inputY - cardDrop),
        '--scene-process-y': cssPx(processY - cardDrop),
        '--scene-output-y': cssPx(outputY - cardDrop),
        '--scene-input-tilt': `${(-1.4 + inputStage * 1.4).toFixed(2)}deg`,
        '--scene-process-tilt': `${(1.1 - processStage * 1.1).toFixed(2)}deg`,
        '--scene-output-tilt': `${(-0.8 + outputStage * 0.8).toFixed(2)}deg`,
        '--scene-copy-y': cssPx(clamp((entering * 42 - exit * 34 + copyLag * 1.8 + momentum * 5) * spaceScale, -50, 50)),
        '--scene-copy-scale': cssNumber(0.968 + clarity * 0.032, 4),
        '--scene-copy-blur': cssPx(Math.min(3.2, depthBlurEase(clarity) * 2.5 + copyBlur * 1.1)),
        '--scene-artifact-y': cssPx(cardsY),
        '--scene-artifact-scale': cssNumber(0.94 + clarity * 0.06, 4),
        '--scene-artifact-blur': cssPx(Math.min(8.5, depthBlurEase(clarity) * 6.8 + artifactBlur * 1.6)),
        '--scene-chain-y': cssPx(chainY),
        '--scene-chain-scale': cssNumber(0.955 + clarity * 0.045, 4),
        '--scene-scan-x': `${(-18 + flow * 136).toFixed(2)}%`,
        '--scene-scan-opacity': cssNumber(clamp01(0.08 + flowEnergy * 0.58)),
        '--scene-panel-glow': cssNumber(clamp01(0.2 + focus * 0.48 + speed * 0.2)),
      });

      element.querySelectorAll<HTMLElement>('[data-chain-node]').forEach((node, index) => {
        const nodeStage = waterOut(clamp01((flow - (0.18 + index * 0.13)) / 0.32));
        const nodeLight = clamp01(nodeStage * 0.78 + clarity * 0.13 + speed * 0.12);
        node.style.setProperty('--chain-light', cssNumber(nodeLight));
        node.style.setProperty('--chain-node-brightness', cssNumber(0.78 + nodeLight * 0.32));
        node.style.setProperty('--chain-node-y', cssPx(((1 - nodeStage) * 14 + momentum * (index + 1) * 1.35) * spaceScale));
      });
    }
  }, [projects]);

  useScrollCinematicEngine(panelIds, handleCinematicFrame);

  useEffect(() => {
    const container = tabListRef.current;
    const button = tabRefs.current[selected.id];
    if (!container || !button) return;
    const left = button.offsetLeft - (container.clientWidth - button.clientWidth) / 2;
    container.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [selected.id]);

  function focusProject(index: number) {
    const project = projects[index];
    if (!project) return;
    activateProject(project.id);
    tabRefs.current[project.id]?.focus({ preventScroll: true });
  }

  function navigate(event: ReactKeyboardEvent<HTMLDivElement>, index: number) {
    let nextIndex: number | undefined;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % projects.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + projects.length) % projects.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = projects.length - 1;
    if (nextIndex === undefined) return;
    event.preventDefault();
    focusProject(nextIndex);
  }

  return (
    <>
      <div ref={rootRef} className="automation-observatory automation-observatory--sequence" data-automation-flow="redesigned">
        <div className="automation-sequence-controls">
          <div
            ref={tabListRef}
            className="automation-system-tabs"
            role="group"
            aria-label={copy.automation.selectSystem}
            onKeyDown={(event) => {
              const target = event.target as HTMLElement;
              const index = projects.findIndex((project) => tabRefs.current[project.id] === target);
              if (index >= 0) navigate(event, index);
            }}
          >
            {projects.map((project) => {
              const selectedShortcut = project.id === selected.id;
              return (
                <button
                  key={project.id}
                  ref={(element) => { tabRefs.current[project.id] = element; }}
                  type="button"
                  aria-current={selectedShortcut ? 'location' : undefined}
                  aria-label={formatCopy(copy.automation.jumpToSystem, { name: project.name })}
                  data-cursor={copy.cursor.choose}
                  onClick={() => activateProject(project.id, true)}
                >
                  <span>{formatOrder(project.order)}</span>
                  <strong>{project.shortName}</strong>
                </button>
              );
            })}
          </div>
          <div className="automation-sequence-status film-mono" aria-live="polite">
            <span>{formatCopy(copy.automation.systemCounter, { index: formatOrder(selectedIndex + 1), total: formatOrder(projects.length) })}</span>
            <span className="automation-sequence-meter" style={{ '--automation-progress': (selectedIndex + 1) / projects.length } as CSSProperties} aria-hidden="true"><i /></span>
          </div>
        </div>
        <p className="automation-scroll-hint film-mono">{copy.automation.sequenceHint}</p>

        <ol className="automation-flow-sequence" aria-label={copy.automation.sequenceAria}>
          {projects.map((project, projectIndex) => {
            const first = project.machine[0];
            const middle = project.machine[Math.min(1, project.machine.length - 1)];
            const last = project.machine[project.machine.length - 1];
            return (
              <li key={project.id}>
                <article
                  className="automation-system-panel"
                  id={automationSystemPanelId(project.id)}
                  data-automation-system-panel={project.id}
                  data-motion-panel="automation"
                  data-active={project.id === selected.id ? '' : undefined}
                  aria-labelledby={`${automationSystemPanelId(project.id)}-title`}
                >
                  <header className="automation-system-panel__header" data-motion-item="copy">
                    <div>
                      <h3 id={`${automationSystemPanelId(project.id)}-title`} tabIndex={-1} data-sequence-focus>{project.name}</h3>
                      <p className="automation-hook">{localize(project.hook)}</p>
                      <p>{localize(project.summary)}</p>
                    </div>
                    <span className="film-mono" aria-hidden="true">{formatOrder(projectIndex + 1)} / {formatOrder(projects.length)}</span>
                  </header>

                  <div
                    className="automation-readout"
                    aria-label={formatCopy(copy.automation.systemFlowAria, { name: project.name })}
                  >
                    <p className="automation-selected film-mono" data-motion-item="tags">
                      <span>{copy.automation.selectedSystem}</span>
                      <strong>{project.name}</strong>
                      <span>{formatCopy(copy.projects.indexSystems, { count: formatOrder(projects.length) })} · {formatCopy(copy.projects.indexSteps, { count: formatOrder(totalSteps) })}</span>
                    </p>
                    <div className="automation-flow-stage clear-water-stage" data-motion-item="artifact">
                      <div className="automation-flow-lane">
                        <article className="automation-node automation-node--input" data-flow-node="input">
                          <span className="film-mono">01 / {copy.common.input}</span>
                          <strong>{localize(first.input)}</strong>
                          <p>{localize(first.body)}</p>
                          <i className="automation-node__core" aria-hidden="true" />
                        </article>
                        <FlowConnector
                          edge="input-process"
                          projectId={project.id}
                          label={`${copy.common.input} → ${copy.common.process}`}
                        />
                        <article className="automation-node automation-node--process" data-flow-node="process">
                          <span className="film-mono">02 / {copy.common.process}</span>
                          <strong>{localize(middle.title)}</strong>
                          <p>{localize(middle.body)}</p>
                          <i className="automation-node__core" aria-hidden="true" />
                        </article>
                        <FlowConnector
                          edge="process-output"
                          projectId={project.id}
                          label={`${copy.common.process} → ${copy.common.output}`}
                        />
                        <article className="automation-node automation-node--output" data-flow-node="output">
                          <span className="film-mono">03 / {copy.common.output}</span>
                          <strong>{localize(last.output)}</strong>
                          <p>{localize(last.body)}</p>
                          <i className="automation-node__core" aria-hidden="true" />
                        </article>
                      </div>
                    </div>
                    <ol className="automation-chain" data-motion-item="chain" aria-label={formatCopy(copy.automation.chainAria, { name: project.name })}>
                      {project.machine.map((step, index) => (
                        <li key={step.id} data-chain-node style={{ '--chain-index': index } as CSSProperties}>
                          <span className="film-mono">{formatOrder(index + 1)}</span>
                          <strong>{localize(step.title)}</strong>
                          <small>{localize(step.input)} → {localize(step.output)}</small>
                        </li>
                      ))}
                    </ol>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
      <figcaption className="film-mono">{formatCopy(copy.automation.caption, { name: selected.name })}</figcaption>
    </>
  );
}
