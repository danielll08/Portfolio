import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { formatCopy, useLanguage } from '../content/language';
import type { ProjectContent, ProjectId } from '../content/types';
import { scrollElementIntoView, useScrollSequenceActive } from './useScrollSequence';

const formatOrder = (order: number) => String(order).padStart(2, '0');

export function automationSystemPanelId(projectId: ProjectId) {
  return `automation-system-${projectId}`;
}

export function scrollToAutomationSystemPanel(projectId: ProjectId, behavior: ScrollBehavior = 'smooth', focus = false) {
  return scrollElementIntoView(automationSystemPanelId(projectId), { behavior, focus });
}

export function AutomationObservatory({ projects }: { projects: ProjectContent[] }) {
  const { copy, localize } = useLanguage();
  const [selectedId, setSelectedId] = useState<ProjectId>(projects[0].id);
  const tabRefs = useRef<Partial<Record<ProjectId, HTMLButtonElement | null>>>({});
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const selected = projects.find((project) => project.id === selectedId) ?? projects[0];
  const selectedIndex = projects.indexOf(selected);
  const totalSteps = projects.reduce((total, project) => total + project.machine.length, 0);
  const panelIds = useMemo(() => projects.map((project) => automationSystemPanelId(project.id)), [projects]);

  const activateProject = useCallback((projectId: ProjectId, focusPanel = false) => {
    setSelectedId(projectId);
    scrollToAutomationSystemPanel(projectId, 'smooth', focusPanel);
  }, []);

  const handleSequenceActive = useCallback((elementId: string) => {
    const active = projects.find((project) => automationSystemPanelId(project.id) === elementId);
    if (active) setSelectedId(active.id);
  }, [projects]);

  useScrollSequenceActive(panelIds, handleSequenceActive);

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
      <div className="automation-observatory automation-observatory--sequence">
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
                    <div className="automation-flow-cards" data-motion-item="artifact">
                      <span className="automation-flow-cards__current" aria-hidden="true"><i /><i /><i /></span>
                      <article className="automation-node automation-node--input">
                        <span className="film-mono">01 / {copy.common.input}</span>
                        <strong>{localize(first.input)}</strong>
                        <p>{localize(first.body)}</p>
                        <i className="automation-node__core" aria-hidden="true" />
                      </article>
                      <article className="automation-node automation-node--process">
                        <span className="film-mono">02 / {copy.common.process}</span>
                        <strong>{localize(middle.title)}</strong>
                        <p>{localize(middle.body)}</p>
                        <i className="automation-node__core" aria-hidden="true" />
                      </article>
                      <article className="automation-node automation-node--output">
                        <span className="film-mono">03 / {copy.common.output}</span>
                        <strong>{localize(last.output)}</strong>
                        <p>{localize(last.body)}</p>
                        <i className="automation-node__core" aria-hidden="true" />
                      </article>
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
