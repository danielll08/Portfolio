import { useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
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
  return (
    <>
      <h2 id="project-index-title" className="film-title">Hồ sơ <em>dự án.</em></h2>
      <div className="project-index-grid" aria-describedby="project-visual-note">
        {projects.map((project) => (
          <a href="#project-feature" key={project.id} data-project-card={project.id}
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
          </a>
        ))}
      </div>
      <p className="project-index-note film-mono" id="project-visual-note">Hình minh họa mô phỏng các hệ thống</p>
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
          <button type="button" onClick={() => selectRelative(-1)} aria-label="Dự án trước"><FilmIcon name="previous" /></button>
          <button type="button" onClick={() => selectRelative(1)} aria-label="Dự án tiếp theo"><FilmIcon name="next" /></button>
        </div>
      </div>
      <article className="feature-article" key={project.id} data-project-card={project.id} aria-labelledby="project-feature-title">
        <div className="feature-stage">
          <div className="feature-plane" aria-hidden="true" />
          <h2 id="project-feature-title" className="film-title" tabIndex={-1}>{project.name}</h2>
          <ProjectArt project={project} featured />
        </div>
        <div className="feature-details">
          <p>{project.summary.vi}</p>
          <dl className="feature-readout" aria-label="Công nghệ và chuỗi máy">
            <div><dt>Công nghệ</dt><dd>{project.technologies.slice(0, 3).join(' · ')}</dd></div>
            <div><dt>Chuỗi máy</dt><dd>{project.machine.length} bước mô phỏng</dd></div>
          </dl>
          <button type="button" className="film-button" onClick={onOpen}>Xem cách hoạt động <FilmIcon name="upRight" /></button>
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
            <h2 id="film-dialog-title">{project.name}</h2>
            <p className="film-mono">Mô phỏng vận hành</p>
          </div>
          <button className="film-button" type="button" onClick={onClose} autoFocus>Đóng <FilmIcon name="close" /></button>
        </div>
        <p>{project.detail.vi}</p>
        <div className="film-dialog-steps" aria-label="Các bước vận hành">
          {project.machine.map((item, index) => {
            const status = machineStepStatus(index, stepIndex);
            const state = machineStepStates[status];
            return (
              <button className="film-button film-step-button" type="button" key={item.id} data-status={status}
                aria-current={status === 'current' ? 'step' : undefined}
                aria-label={`Bước ${index + 1}: ${item.title.vi}, ${state.label}`}
                onClick={() => setStepIndex(index)}>
                {orderLabel(index + 1)} · {item.title.vi} <span className="film-step-state">{state.mark} {state.label}</span>
              </button>
            );
          })}
        </div>
        <div className="film-dialog-readout" aria-live="polite">
          <h3>{step.title.vi}</h3>
          <p>{step.body.vi}</p>
          <dl>
            <div><dt>Đầu vào</dt><dd>{step.input.vi}</dd></div>
            <div><dt>Xử lý</dt><dd>{step.title.vi}</dd></div>
            <div><dt>Kết quả</dt><dd>{step.output.vi}</dd></div>
          </dl>
        </div>
        <p className="film-mono">{project.visualizationNote.vi}</p>
        {project.links.map((link) => <a className="film-button" key={link.href} href={link.href}>{link.label.vi} <FilmIcon name="upRight" /></a>)}
      </div>
    </dialog>
  );
}
