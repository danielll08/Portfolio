import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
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
        <div className="system-archive__frame">
          <header className="system-archive__header">
            <h2 id={`${idPrefix}-title`} className="system-archive__title">
              <span>Hồ sơ</span>
              <span>hệ thống.</span>
            </h2>
            <p className="system-archive__lede">Chưa có hồ sơ máy nào để mở.</p>
          </header>
        </div>
      </section>
    );
  }

  const inputStep = selectedProject.machine[0];
  const outputStep = selectedProject.machine[selectedProject.machine.length - 1] ?? inputStep;

  return (
    <section className="system-archive" id="system-archive" aria-labelledby={`${idPrefix}-title`}>
      <div className="system-archive__frame">
        <header className="system-archive__header">
          <h2 id={`${idPrefix}-title`} className="system-archive__title">
            <span>Chỉ mục</span>
            <span>hệ thống.</span>
          </h2>
          <p className="system-archive__lede">
            Sáu hệ thống được xếp như một console index: số thứ tự, tên, vai trò, công nghệ và luồng máy. Chọn một hàng
            để đọc hồ sơ chi tiết hoặc quay lại đúng đoạn cinematic.
          </p>
          <dl className="system-archive__meta" aria-label="Thông tin chỉ mục hệ thống">
            <div>
              <dt>Hệ thống</dt>
              <dd>
                {formatOrder(firstOrder)}–{formatOrder(lastOrder)}
              </dd>
            </div>
            <div>
              <dt>Chuỗi máy</dt>
              <dd>{totalSteps} bước</dd>
            </div>
            <div>
              <dt>Điều khiển</dt>
              <dd>Chạm, rê hoặc phím mũi tên</dd>
            </div>
            <div>
              <dt>Dữ liệu</dt>
              <dd>Mô phỏng minh họa, không phải dữ liệu thật</dd>
            </div>
          </dl>
        </header>

        <div className="system-archive__console">
          <div
            className="system-archive__ledger"
            role="tablist"
            aria-label="Chỉ mục các máy phần mềm"
            aria-orientation="vertical"
          >
            {orderedProjects.map((project, index) => {
              const selected = project.id === selectedProject.id;
              const inAtrium = project.id === activeProjectId;
              const tabId = `${idPrefix}-archive-tab-${project.id}`;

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
                  onClick={() => selectProject(project.id)}
                  onFocus={() => selectProject(project.id)}
                  onMouseEnter={() => selectProject(project.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  <span className="archive-row__number" aria-hidden="true">
                    {formatOrder(project.order)}
                  </span>
                  <span className="archive-row__main">
                    <span className="archive-row__name">{project.name}</span>
                    <span className="archive-row__role">{project.role.vi}</span>
                    <span className="archive-row__summary">{project.summary.vi}</span>
                  </span>
                  <span className="archive-row__technologies">{project.technologies.join(' · ')}</span>
                  <span className="archive-row__steps">
                    {inAtrium && <span className="archive-row__location">Trong hành trình</span>}
                    <span className="archive-row__stepmeter" aria-hidden="true">
                      {project.machine.map((step) => (
                        <i key={step.id} />
                      ))}
                    </span>
                    <span className="archive-row__stepcount">{project.machine.length} bước máy</span>
                  </span>
                </button>
              );
            })}
          </div>

          <aside
            className="system-archive__detail"
            id={panelId}
            role="tabpanel"
            aria-labelledby={`${idPrefix}-archive-tab-${selectedProject.id}`}
          >
            <div className="archive-detail__inner" key={selectedProject.id}>
              <div className="archive-detail__register" aria-label="Thông tin hồ sơ đang chọn">
                <span>Hệ thống {formatOrder(selectedProject.order)}</span>
                <span>{selectedProject.machine.length} bước máy</span>
                <span>
                  Máy {formatOrder(selectedProject.order)}/{formatOrder(lastOrder)}
                </span>
              </div>

              <h3>{selectedProject.name}</h3>
              <p className="archive-detail__role">{selectedProject.role.vi}</p>

              <div className="archive-detail__actions">
                <button
                  type="button"
                  className="archive-action archive-action--primary"
                  onClick={() => onInspectProject(selectedProject.id)}
                >
                  <InspectIcon />
                  <span>Xem trong hành trình</span>
                </button>
                <button
                  type="button"
                  className="archive-action archive-action--secondary"
                  onClick={() => onOpenMachine(selectedProject.id)}
                >
                  <MachineIcon />
                  <span>Mở cách hoạt động</span>
                </button>
              </div>

              <p className="archive-detail__copy">{selectedProject.detail.vi}</p>

              <ul className="archive-detail__technologies" aria-label={`Công nghệ chính của ${selectedProject.name}`}>
                {selectedProject.technologies.map((technology) => (
                  <li key={technology}>{technology}</li>
                ))}
              </ul>

              {inputStep && outputStep ? (
                <div className="archive-flow" aria-label={`Luồng đầu vào, xử lý và kết quả của ${selectedProject.name}`}>
                  <div className="archive-flow__node">
                    <span className="archive-flow__label">Đầu vào</span>
                    <strong>{inputStep.input.vi}</strong>
                  </div>
                  <div className="archive-flow__connector" aria-hidden="true" />
                  <div className="archive-flow__node is-process">
                    <span className="archive-flow__label">Xử lý · {selectedProject.machine.length} bước</span>
                    <ol>
                      {selectedProject.machine.map((step, index) => (
                        <li key={step.id}>
                          <span>{formatOrder(index + 1)}</span>
                          <strong>{step.title.vi}</strong>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="archive-flow__connector" aria-hidden="true" />
                  <div className="archive-flow__node is-output">
                    <span className="archive-flow__label">Kết quả</span>
                    <strong>{outputStep.output.vi}</strong>
                  </div>
                </div>
              ) : (
                <p className="archive-flow__empty">Chưa có chuỗi máy cho hồ sơ này.</p>
              )}

              <p className="archive-detail__note">{selectedProject.visualizationNote.vi}</p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
