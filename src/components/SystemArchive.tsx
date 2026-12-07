import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { formatCopy, useLanguage } from '../content/language';
import type { ProjectId } from '../content/types';
import type { SystemArchiveProps } from './system-archive-contract';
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
  const orderedProjects = useMemo(() => [...projects].sort((first, second) => first.order - second.order), [projects]);
  const fallbackProjectId = orderedProjects[0]?.id ?? activeProjectId;
  const [selectedProjectId, setSelectedProjectId] = useState<ProjectId>(() =>
    orderedProjects.some((project) => project.id === activeProjectId) ? activeProjectId : fallbackProjectId,
  );
  const tabRefs = useRef<Partial<Record<ProjectId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    if (orderedProjects.some((project) => project.id === activeProjectId)) {
      setSelectedProjectId(activeProjectId);
    }
  }, [activeProjectId, orderedProjects]);

  const selectProject = useCallback(
    (projectId: ProjectId) => {
      if (orderedProjects.some((project) => project.id === projectId)) {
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
                  <span className="archive-row__number" aria-hidden="true">
                    {formatOrder(project.order)}
                  </span>
                  <span className="archive-row__signal" aria-hidden="true" />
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
                  <span className="archive-row__technologies" title={project.technologies.join(', ')}>
                    {visibleTechnologies.map((technology) => (
                      <span className="archive-row__tech" key={technology}>{technology}</span>
                    ))}
                    {hiddenTechnologyCount > 0 ? <span className="archive-row__tech">+{hiddenTechnologyCount}</span> : null}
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
                </button>
              );
            })}
          </div>

          <aside
            className="system-archive__detail" data-motion-item="chain"
            id={panelId}
            role="tabpanel"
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

              <div className="archive-command__telemetry">
                <p>{localize(selectedProject.summary)}</p>
                <ul aria-label={copy.common.technologies}>
                  {selectedProject.technologies.map((technology) => <li key={technology}>{technology}</li>)}
                </ul>
                <p className="archive-command__visualnote">{localize(selectedProject.visualizationNote)}</p>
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
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
