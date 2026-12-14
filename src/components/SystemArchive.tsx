import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { formatCopy, useLanguage } from '../content/language';
import type { ProjectId } from '../content/types';
import type { SystemArchiveProps } from './system-archive-contract';
import { isSystemArchiveProject, orderSystemArchiveProjects, resolveSystemArchiveSelection } from './system-archive-contract';
import { useScrollCinematicEngine, depthBlurEase } from './scroll-engine';
import type { ScrollEngineFrame } from './scroll-engine';
import {
  cinematicSceneElement,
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
import '../styles/system-archive.css';

const formatOrder = (order: number) => String(order).padStart(2, '0');

function InspectIcon() {
  return (
    <svg className="archive-action__icon" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 4h9v9" />
        <path d="M16 4 9.5 10.5" />
        <path d="M13.5 15.8h-9.7v-9.7" />
      </g>
    </svg>
  );
}

function MachineIcon() {
  return (
    <svg className="archive-action__icon" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 6h12M4 10h12M4 14h12" />
        <path d="M7 6v8M13 6v8" />
      </g>
    </svg>
  );
}

export function SystemArchive({ projects, activeProjectId, onInspectProject, onOpenMachine }: SystemArchiveProps) {
  const { copy, localize } = useLanguage();
  const idPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const panelId = `${idPrefix}-system-archive-panel`;
  const orderedProjects = useMemo(() => orderSystemArchiveProjects(projects), [projects]);
  const [selectedProjectId, setSelectedProjectId] = useState<ProjectId>(() =>
    resolveSystemArchiveSelection(orderedProjects, activeProjectId) ?? activeProjectId,
  );
  const tabRefs = useRef<Partial<Record<ProjectId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const nextSelection = resolveSystemArchiveSelection(orderedProjects, activeProjectId);
    if (nextSelection) {
      setSelectedProjectId(nextSelection);
    }
  }, [activeProjectId, orderedProjects]);

  const selectProject = useCallback(
    (projectId: ProjectId) => {
      if (isSystemArchiveProject(orderedProjects, projectId)) {
        setSelectedProjectId(projectId);
      }
    },
    [orderedProjects],
  );

  const focusProjectByIndex = useCallback(
    (index: number) => {
      const project = orderedProjects[index];
      if (project) {
        tabRefs.current[project.id]?.focus();
      }
    },
    [orderedProjects],
  );

  const handleTabKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
      const lastIndex = orderedProjects.length - 1;
      let nextIndex: number | undefined;

      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        nextIndex = index === lastIndex ? 0 : index + 1;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        nextIndex = index === 0 ? lastIndex : index - 1;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = lastIndex;
      }

      if (nextIndex !== undefined) {
        event.preventDefault();
        focusProjectByIndex(nextIndex);
      }
    },
    [focusProjectByIndex, orderedProjects.length],
  );

  const handleArchiveFrame = useCallback((frame: ScrollEngineFrame) => {
    const section = document.getElementById('system-archive');
    const chapter = frame.chapters['system-archive'];
    if (!section || !chapter || !cinematicSceneElement(section)) return;

    const velocity = sceneVelocity(frame);
    const speed = sceneSpeed(frame);
    const enter = waterOut(chapter.enter);
    const exit = waterOut(chapter.exit);
    const focus = waterOut(chapter.focus);
    const clarity = waterOut(chapter.clarity);
    const entering = 1 - enter;
    const momentum = velocity * clarity;
    const spaceScale = window.innerWidth <= 720 ? 0.68 : 1;
    const laneSpaceScale = window.innerWidth <= 720 ? 0.78 : 1;
    const copyLag = settledLayerY({ depth: 0.32, lag: 0.72, scale: 0.018 }, chapter, frame, 0.38);
    const ledgerLag = settledLayerY({ depth: 0.66, lag: 1.04, scale: 0.034 }, chapter, frame, 0.52);
    const detailLag = settledLayerY({ depth: 0.82, lag: 1.12, scale: 0.04 }, chapter, frame, 0.58);
    const copyBlur = settledLayerBlur({ depth: 0.28, lag: 0.8 }, chapter, frame, 0.3);
    const detailBlur = settledLayerBlur({ depth: 0.72, lag: 1 }, chapter, frame, 0.44);
    const detailStage = waterOut(clamp01((chapter.enter - 0.14) / 0.72));
    // Match the shared chain-item entrance opacity, then dissolve the command
    // card decisively during the chapter exit. Without this exit term the card
    // remained fully opaque while the scroll geometry clipped it to a broken
    // strip under the top HUD during the contact handoff.
    const detailItemProgress = clamp01((chapter.enter - 0.31) * 2.15);
    const detailExitFade = waterOut(clamp01((exit - 0.08) / 0.68));
    const detailOpacity = clamp01((0.28 + detailItemProgress * 0.72) * (1 - detailExitFade));
    // The detail card sinks into place from below; cap the sink so its command never runs under the bottom HUD.
    const detailElement = section.querySelector<HTMLElement>('.archive-command') ?? section.querySelector<HTMLElement>('.system-archive__detail');
    const bottomHudTop = document.querySelector('[data-hud-bottom]')?.getBoundingClientRect().top ?? window.innerHeight;
    const appliedDetailY = Number.parseFloat(section.style.getPropertyValue('--archive-scene-detail-y')) || 0;
    const detailRoom = detailElement
      ? Math.max(-12, bottomHudTop - 5 - (detailElement.getBoundingClientRect().bottom - appliedDetailY))
      : Infinity;
    const detailY = Math.min(((1 - detailStage) * 68 - exit * 42 + detailLag + momentum * 12) * spaceScale, detailRoom);

    setSceneVars(section, {
      '--archive-scene-enter': cssNumber(enter),
      '--archive-scene-exit': cssNumber(exit),
      '--archive-scene-focus': cssNumber(focus),
      '--archive-scene-clarity': cssNumber(clarity),
      '--archive-scene-velocity': cssNumber(velocity),
      '--archive-scene-speed': cssNumber(speed),
      '--archive-scene-copy-y': cssPx((entering * 30 - exit * 22 + copyLag + momentum * 4.5) * spaceScale),
      '--archive-scene-copy-scale': cssNumber(1 + clarity * 0.01, 4),
      '--archive-scene-copy-blur': cssPx(depthBlurEase(clarity) * 1.8 + copyBlur),
      '--archive-scene-ledger-y': cssPx((entering * 38 - exit * 30 + ledgerLag + momentum * 8) * spaceScale),
      '--archive-scene-ledger-scale': cssNumber(0.962 + detailStage * 0.038, 4),
      '--archive-scene-detail-y': cssPx(detailY),
      '--archive-scene-detail-scale': cssNumber(0.972 + detailStage * 0.028, 4),
      '--archive-scene-detail-blur': cssPx(depthBlurEase(clarity) * 2.8 + detailBlur),
      '--archive-scene-detail-open': cssNumber(detailStage),
      '--archive-scene-detail-opacity': cssNumber(detailOpacity),
      '--archive-scene-detail-rotate': cssNumber((1 - detailStage) * 4.8, 3),
      '--archive-scene-scan-x': `${(-24 + enter * 142).toFixed(2)}%`,
      '--archive-scene-scan-opacity': cssNumber(clamp01(0.06 + enter * 0.42 + speed * 0.18)),
      '--archive-scene-glow': cssNumber(clamp01(0.24 + focus * 0.48 + speed * 0.18)),
      '--archive-scene-caustic-x': `${(-12 + enter * 24 + velocity * 4.5).toFixed(2)}%`,
      '--archive-scene-shimmer-y': cssPx((enter - 0.5) * 38 + momentum * 9),
    });

    section.querySelectorAll<HTMLElement>('.archive-row').forEach((row, index) => {
      const rowIn = waterOut(clamp01((chapter.enter * 1.08 - index * 0.036) / 0.7));
      const buoyancy = waterFloat(rowIn);
      const direction = index % 2 === 0 ? -1 : 1;
      const rowY = ((1 - buoyancy) * (30 + index * 3.1) - exit * 16 + momentum * (2.2 + index * 0.5)) * laneSpaceScale;
      const rowX = (1 - buoyancy) * direction * 12 * laneSpaceScale;
      const telemetryWave = waterOut(clamp01((chapter.enter * 1.42 - 0.12 - index * 0.105) / 0.62));
      const rowLight = clamp01(buoyancy * 0.5 + telemetryWave * 0.38 + focus * 0.18 + speed * 0.18);
      row.style.setProperty('--archive-row-x', cssPx(rowX));
      row.style.setProperty('--archive-row-y', cssPx(rowY));
      row.style.setProperty('--archive-row-scale', cssNumber(1 + buoyancy * 0.004, 4));
      row.style.setProperty('--archive-row-opacity', cssNumber(clamp01(0.28 + buoyancy * 0.72 - exit * 0.12)));
      row.style.setProperty('--archive-row-light', cssNumber(rowLight));
      row.style.setProperty('--archive-row-scan-x', `${(-34 + telemetryWave * 560).toFixed(2)}%`);
      row.style.setProperty('--archive-row-telemetry', cssNumber(telemetryWave));
      row.style.setProperty('--archive-row-wake', cssNumber(clamp01((1 - buoyancy) * 0.9 + speed * 0.18)));
      row.style.setProperty('--chain-light', cssNumber(rowLight));
      row.style.setProperty('--chain-node-y', cssPx(rowY * 0.18));
      row.style.setProperty('--chain-node-brightness', cssNumber(0.82 + rowLight * 0.28));
      row.querySelectorAll<HTMLElement>('.archive-row__stepmeter i').forEach((meter, stepIndex) => {
        const stepLight = clamp01((telemetryWave - 0.16 - stepIndex * 0.15) / 0.44 + speed * 0.1);
        meter.style.setProperty('--archive-meter-light', cssNumber(0.2 + stepLight * 0.8));
      });
    });
  }, []);

  useScrollCinematicEngine(['system-archive'], handleArchiveFrame);

  const selectedProject = orderedProjects.find((project) => project.id === selectedProjectId) ?? orderedProjects[0];
  const totalSteps = orderedProjects.reduce((total, project) => total + project.machine.length, 0);
  const firstOrder = orderedProjects[0]?.order ?? 0;
  const lastOrder = orderedProjects[orderedProjects.length - 1]?.order ?? 0;

  if (!selectedProject) {
    return (
      <section className="system-archive" id="system-archive" aria-labelledby={`${idPrefix}-title`}>
        <div className="system-archive__frame" data-motion-panel="archive">
          <header className="system-archive__header" data-motion-item="copy">
            <h2 id={`${idPrefix}-title`} className="system-archive__title">
              <span>{copy.archive.emptyTitleLead}</span>
              <span>{copy.archive.emptyTitleAccent}</span>
            </h2>
            <p className="system-archive__lede">{copy.archive.emptyLede}</p>
          </header>
        </div>
      </section>
    );
  }

  const outputStep = selectedProject.machine[selectedProject.machine.length - 1];

  return (
    <section className="system-archive" id="system-archive" aria-labelledby={`${idPrefix}-title`}>
      <div className="system-archive__atmosphere" aria-hidden="true">
        <i /><i /><i /><b />
      </div>
      <div className="system-archive__frame" data-motion-panel="archive">
        <header className="system-archive__header" data-motion-item="copy">
          <div className="system-archive__heading-copy">
            <h2 id={`${idPrefix}-title`} className="system-archive__title">
              <span>{copy.archive.titleLead}</span>
              <span>{copy.archive.titleAccent}</span>
            </h2>
            <p className="system-archive__lede">{copy.archive.lede}</p>
          </div>
          <dl className="system-archive__meta" data-motion-item="tags" aria-label={copy.archive.metaAria}>
            <div>
              <dt>{copy.common.system}</dt>
              <dd>
                {formatOrder(firstOrder)}—{formatOrder(lastOrder)}
              </dd>
            </div>
            <div>
              <dt>{copy.common.machineChain}</dt>
              <dd>{formatCopy(copy.archive.stepCount, { count: formatOrder(totalSteps) })}</dd>
            </div>
            <div>
              <dt>{copy.archive.control}</dt>
              <dd>{copy.archive.controlValue}</dd>
            </div>
            <div>
              <dt>{copy.archive.data}</dt>
              <dd>{copy.archive.dataValue}</dd>
            </div>
          </dl>
        </header>

        <div className="system-archive__console">
          <div
            className="system-archive__ledger" data-motion-item="artifact"
            role="tablist"
            aria-label={copy.archive.ledgerAria}
            aria-orientation="vertical"
          >
            {orderedProjects.map((project, index) => {
              const selected = project.id === selectedProject.id;
              const inAtrium = project.id === activeProjectId;
              const tabId = `${idPrefix}-archive-tab-${project.id}`;
              const outcome = project.machine[project.machine.length - 1]?.output && localize(project.machine[project.machine.length - 1].output);
              const visibleTechnologies = project.technologies.slice(0, 3);
              const hiddenTechnologyCount = project.technologies.length - visibleTechnologies.length;

              return (
                <button
                  key={project.id}
                  ref={(element) => {
                    tabRefs.current[project.id] = element;
                  }}
                  id={tabId}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  className="archive-row"
                  data-chain-node
                  style={{ '--chain-index': index } as CSSProperties}
                  data-cursor={copy.cursor.choose}
                  onClick={() => selectProject(project.id)}
                  onFocus={() => selectProject(project.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  <span className="archive-row__scan" aria-hidden="true" />
                  <span className="archive-row__pressure" aria-hidden="true" />
                  <span className="archive-row__buoy">
                    <span className="archive-row__ordinal" aria-hidden="true">
                      <span className="archive-row__number">
                        {formatOrder(project.order)}
                      </span>
                      <span className="archive-row__signal" />
                    </span>
                    <span className="archive-row__main">
                      <span className="archive-row__name">{project.name}</span>
                      <span className="archive-row__role">{localize(project.role)}</span>
                      {outcome ? (
                        <span className="archive-row__summary">
                          <span>{copy.archive.outcome}</span>
                          {outcome}
                        </span>
                      ) : null}
                    </span>
                    <span className="archive-row__meta">
                      <span className="archive-row__technologies" title={project.technologies.join(', ')}>
                        {visibleTechnologies.map((technology) => (
                          <span className="archive-row__tech" key={technology}>{technology}</span>
                        ))}
                        {hiddenTechnologyCount > 0 ? <span className="archive-row__tech archive-row__tech--more">+{hiddenTechnologyCount}</span> : null}
                      </span>
                      <span className="archive-row__steps">
                        {inAtrium && <span className="archive-row__location">{copy.archive.showing}</span>}
                        <span className="archive-row__stepmeter" aria-hidden="true">
                          {project.machine.map((step) => (
                            <i key={step.id} />
                          ))}
                        </span>
                        <span className="archive-row__stepcount">{formatCopy(copy.archive.stepCount, { count: formatOrder(project.machine.length) })}</span>
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <aside
            className="system-archive__detail" data-motion-item="chain"
            id={panelId}
            role="tabpanel"
            aria-live="polite"
            aria-labelledby={`${idPrefix}-archive-tab-${selectedProject.id}`}
          >
            <div className="archive-detail__inner archive-command" key={selectedProject.id}>
              <div className="archive-command__identity">
                <h3>{selectedProject.name}</h3>
                <div className="archive-detail__register" aria-label={copy.archive.selectedRegisterAria}>
                  <span>{formatCopy(copy.archive.systemNumber, { order: formatOrder(selectedProject.order) })}</span>
                  <span>{formatCopy(copy.archive.machineStepCount, { count: formatOrder(selectedProject.machine.length) })}</span>
                </div>
              </div>

              <div className="archive-command__result">
                {outputStep ? (
                  <p className="archive-command__outcome">
                    <span>{copy.archive.outcome}</span>
                    {localize(outputStep.output)}
                  </p>
                ) : null}
                <ol className="archive-command__flow" aria-label={copy.archive.flowSummaryAria}>
                  {selectedProject.machine.map((step, index) => (
                    <li key={step.id}>
                      <b>{formatOrder(index + 1)}</b>
                      {localize(step.title)}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="archive-detail__actions">
                <button
                  type="button"
                  className="archive-action archive-action--primary"
                  onClick={() => onInspectProject(selectedProject.id)}
                >
                  <InspectIcon />
                  <span>{copy.archive.inspect}</span>
                </button>
                <button
                  type="button"
                  className="archive-action archive-action--secondary"
                  onClick={() => onOpenMachine(selectedProject.id)}
                >
                  <MachineIcon />
                  <span>{copy.archive.openMachine}</span>
                </button>
              </div>

              <div className="archive-command__telemetry">
                <p>{localize(selectedProject.summary)}</p>
                <ul aria-label={copy.common.technologies}>
                  {selectedProject.technologies.map((technology) => <li key={technology}>{technology}</li>)}
                </ul>
                <p className="archive-command__visualnote">{localize(selectedProject.visualizationNote)}</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
