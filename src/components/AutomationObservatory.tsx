import { useId, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { formatCopy, useLanguage } from '../content/language';
import type { ProjectContent, ProjectId } from '../content/types';

const formatOrder = (order: number) => String(order).padStart(2, '0');

export function AutomationObservatory({ projects }: { projects: ProjectContent[] }) {
  const { copy, localize } = useLanguage();
  const idPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [selectedId, setSelectedId] = useState<ProjectId>(projects[0].id);
  const tabRefs = useRef<Partial<Record<ProjectId, HTMLButtonElement | null>>>({});
  const selected = projects.find((project) => project.id === selectedId) ?? projects[0];
  const totalSteps = projects.reduce((total, project) => total + project.machine.length, 0);
  const first = selected.machine[0];
  const middle = selected.machine[Math.min(1, selected.machine.length - 1)];
  const last = selected.machine[selected.machine.length - 1];
  const panelId = `${idPrefix}-automation-panel`;

  function focusProject(index: number) {
    const project = projects[index];
    if (!project) return;
    setSelectedId(project.id);
    tabRefs.current[project.id]?.focus();
  }

  function navigate(event: ReactKeyboardEvent<HTMLButtonElement>, index: number) {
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
      <div className="automation-observatory">
        <div className="automation-system-tabs" role="tablist" aria-label={copy.automation.selectSystem}>
          {projects.map((project, index) => {
            const selectedTab = project.id === selected.id;
            return (
              <button
                key={project.id}
                ref={(element) => { tabRefs.current[project.id] = element; }}
                id={`${idPrefix}-automation-tab-${project.id}`}
                type="button"
                role="tab"
                aria-selected={selectedTab}
                aria-controls={panelId}
                tabIndex={selectedTab ? 0 : -1}
                data-cursor={copy.cursor.choose}
                onClick={() => setSelectedId(project.id)}
                onKeyDown={(event) => navigate(event, index)}
              >
                <span>{formatOrder(project.order)}</span>
                <strong>{project.shortName}</strong>
              </button>
            );
          })}
        </div>

        <div
          className="automation-readout"
          id={panelId}
          role="tabpanel"
          aria-labelledby={`${idPrefix}-automation-tab-${selected.id}`}
          aria-label={formatCopy(copy.automation.systemFlowAria, { name: selected.name })}
          key={selected.id}
        >
          <p className="automation-selected film-mono">
            <span>{copy.automation.selectedSystem}</span>
            <strong>{selected.name}</strong>
            <span>{formatCopy(copy.projects.indexSystems, { count: formatOrder(projects.length) })} · {formatCopy(copy.projects.indexSteps, { count: formatOrder(totalSteps) })}</span>
          </p>
          <div className="automation-flow-cards">
            <article className="automation-node automation-node--input">
              <span className="film-mono">01 / {copy.common.input}</span>
              <strong>{localize(first.input)}</strong>
              <p>{localize(first.body)}</p>
            </article>
            <article className="automation-node automation-node--process">
              <span className="film-mono">02 / {copy.common.process}</span>
              <strong>{localize(middle.title)}</strong>
              <p>{localize(middle.body)}</p>
            </article>
            <article className="automation-node automation-node--output">
              <span className="film-mono">03 / {copy.common.output}</span>
              <strong>{localize(last.output)}</strong>
              <p>{localize(last.body)}</p>
            </article>
          </div>
          <ol className="automation-chain" aria-label={formatCopy(copy.automation.chainAria, { name: selected.name })}>
            {selected.machine.map((step, index) => (
              <li key={step.id}>
                <span className="film-mono">{formatOrder(index + 1)}</span>
                <strong>{localize(step.title)}</strong>
                <small>{localize(step.input)} → {localize(step.output)}</small>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <figcaption className="film-mono">{formatCopy(copy.automation.caption, { name: selected.name })}</figcaption>
    </>
  );
}
