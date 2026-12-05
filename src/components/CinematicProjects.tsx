import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import type { ProjectContent, ProjectId, ProjectVisualKind } from '../content/types';

const projectKinds: Record<ProjectId, ProjectVisualKind> = {
  'control-desk': 'dashboard',
  duosync: 'browser',
  'reel-desk': 'pipeline',
  'ielts-tutor': 'learning',
  lexinote: 'notebook',
  'dynamic-taskbar': 'instrument',
};

const projectColors: Record<ProjectId, string> = {
  'control-desk': '#83e6ab',
  duosync: '#9ac9fb',
  'reel-desk': '#e9a997',
  'ielts-tutor': '#bbb4f0',
  lexinote: '#e6c087',
  'dynamic-taskbar': '#8bdad4',
};

export function orderLabel(order: number) {
  return String(order).padStart(2, '0');
}

function ProjectVisual({ project }: { project: ProjectContent }) {
  const kind = projectKinds[project.id];
  return (
    <div className="project-visual" data-visual-kind={kind} aria-hidden="true"
      style={{ '--project-color': projectColors[project.id] } as CSSProperties}>
      <div className="visual-orbit visual-orbit--outer" />
      <div className="visual-orbit visual-orbit--inner" />
      <div className="visual-window">
        <div className="visual-toolbar">
          <span className="visual-dots"><i /><i /><i /></span>
          <span>{project.shortName}</span>
          <span>{orderLabel(project.order)}</span>
        </div>
        <div className="visual-interface">
          <div className="visual-sidebar">
            {project.technologies.slice(0, 4).map((technology) => <span key={technology}>{technology}</span>)}
          </div>
          <div className="visual-workspace">
            <div className="visual-workspace-heading">{project.machine[0].output.vi}</div>
            <div className="visual-widgets">
              {project.machine.map((step, index) => (
                <div className="visual-widget" key={step.id}>
                  <span>0{index + 1}</span>
                  <strong>{step.title.vi}</strong>
                  <i /><i />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="visual-caption"><span /><span>Mô phỏng giao diện</span></div>
    </div>
  );
}

export function ProjectIndex({ projects, onSelect }: {
  projects: ProjectContent[];
  onSelect(projectId: ProjectId): void;
}) {
  return (
    <>
      <h2 id="project-index-title" className="film-title">Hồ sơ <em>dự án.</em></h2>
      <div className="project-index-grid">
        {projects.map((project) => (
          <a href="#project-feature" key={project.id} data-project-card={project.id}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              onSelect(project.id);
            }}>
            <ProjectVisual project={project} />
            <span className="project-index-label">
              <span className="film-mono">{orderLabel(project.order)}</span>
              <strong>{project.name}</strong>
              <span className="project-arrow" aria-hidden="true">↗</span>
            </span>
          </a>
        ))}
      </div>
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
        <div className="feature-ticks" aria-label="Chọn dự án" onKeyDown={navigate}>
          {projects.map((item, itemIndex) => (
            <button type="button" key={item.id} ref={(node) => { controls.current[itemIndex] = node; }}
              aria-label={item.name} aria-pressed={item.id === project.id}
              onClick={() => onSelect(item.id)}><span>{orderLabel(item.order)}</span></button>
          ))}
        </div>
        <div className="feature-arrows">
          <button type="button" onClick={() => selectRelative(-1)} aria-label="Dự án trước">←</button>
          <button type="button" onClick={() => selectRelative(1)} aria-label="Dự án tiếp theo">→</button>
        </div>
      </div>
      <article className="feature-article" key={project.id} data-project-card={project.id} aria-labelledby="project-feature-title">
        <ProjectVisual project={project} />
        <div className="feature-name">
          <span className="film-mono">{orderLabel(project.order)} / {orderLabel(projects.length)}</span>
          <h2 id="project-feature-title" className="film-title" tabIndex={-1}>{project.name}</h2>
        </div>
        <div className="feature-details">
          <p>{project.summary.vi}</p>
          <button type="button" className="film-button" onClick={onOpen}>Xem cách hoạt động <span aria-hidden="true">↗</span></button>
        </div>
      </article>
    </>
  );
}

export function ProjectDialog({ project, onClose }: { project: ProjectContent; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [stepIndex, setStepIndex] = useState(0);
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
            <p className="film-mono">{orderLabel(project.order)} / Mô phỏng vận hành</p>
            <h2 id="film-dialog-title">{project.name}</h2>
          </div>
          <button className="film-button" type="button" onClick={onClose} autoFocus>Đóng <span aria-hidden="true">×</span></button>
        </div>
        <p>{project.detail.vi}</p>
        <div className="film-dialog-steps" aria-label="Các bước vận hành">
          {project.machine.map((item, index) => (
            <button className="film-button" type="button" key={item.id} aria-pressed={stepIndex === index}
              onClick={() => setStepIndex(index)}>{orderLabel(index + 1)} · {item.title.vi}</button>
          ))}
        </div>
        <div className="film-dialog-readout" aria-live="polite">
          <h3>{step.title.vi}</h3>
          <p>{step.body.vi}</p>
          <dl>
            <div><dt>Đầu vào</dt><dd>{step.input.vi}</dd></div>
            <div><dt>Kết quả</dt><dd>{step.output.vi}</dd></div>
          </dl>
        </div>
        <p className="film-mono">{project.visualizationNote.vi}</p>
        {project.links.map((link) => <a className="film-button" key={link.href} href={link.href}>{link.label.vi} ↗</a>)}
      </div>
    </dialog>
  );
}
