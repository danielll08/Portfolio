import { useCallback, useEffect, useLayoutEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { ProjectContent } from '../content/types';
import { machineStepStates, machineStepStatus } from '../scene/materials';
import { ArrowIcon, CloseIcon } from './icons';

interface MachineModePanelProps {
  project: ProjectContent;
  machineStep: number;
  onMachineStep(step: number): void;
  onClose(): void;
}

export function MachineModePanel({ project, machineStep, onMachineStep, onClose }: MachineModePanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const maxStep = project.machine.length - 1;
  const currentStepIndex = Math.min(Math.max(machineStep, 0), maxStep);
  const step = project.machine[currentStepIndex];

  const containTabFocus = useCallback((event: ReactKeyboardEvent<HTMLElement> | KeyboardEvent) => {
    if (event.key !== 'Tab') return;

    const focusableSelector = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
    ].join(', ');
    const elements = [...(panelRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ?? [])].filter(
      (element) => element.getClientRects().length > 0,
    );
    if (elements.length === 0) {
      event.preventDefault();
      return;
    }

    const first = elements[0];
    const last = elements[elements.length - 1];
    const activeElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const activeIndex = activeElement ? elements.indexOf(activeElement) : -1;

    if (activeIndex === -1) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus({ preventScroll: true });
    } else if (!event.shiftKey && activeElement === last) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    } else if (event.shiftKey && activeElement === first) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    }
  }, []);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    closeButtonRef.current?.focus({ preventScroll: true });

    return () => {
      const activeElement = document.activeElement;
      if (activeElement instanceof HTMLElement && panel?.contains(activeElement)) {
        activeElement.blur();
      }
    };
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', containTabFocus, true);
    return () => document.removeEventListener('keydown', containTabFocus, true);
  }, [containTabFocus]);

  return (
    <aside
      ref={panelRef}
      className="machine-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="machine-title"
      aria-describedby="machine-description"
      onKeyDown={containTabFocus}
    >
      <div className="machine-panel-header">
        <div>
          <h2 id="machine-title">{project.name} vận hành thế nào?</h2>
          <p className="machine-step-count">Step {String(currentStepIndex + 1).padStart(2, '0')} / {String(project.machine.length).padStart(2, '0')}</p>
        </div>
        <button ref={closeButtonRef} type="button" className="icon-button" aria-label="Đóng chế độ máy" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <div className="machine-step-list" aria-label="Các bước vận hành">
        {project.machine.map((machineStepItem, index) => {
          const status = machineStepStatus(index, currentStepIndex);
          const { label, mark } = machineStepStates[status];
          return (
            <button
              key={machineStepItem.id}
              type="button"
              className={`machine-step-button${status === 'current' ? ' is-active' : ''}`}
              data-status={status}
              aria-current={status === 'current' ? 'step' : undefined}
              aria-label={`Bước ${index + 1}: ${machineStepItem.title.vi}, ${label.toLocaleLowerCase('vi')}`}
              onClick={() => onMachineStep(index)}
            >
              <span aria-hidden="true">{String(index + 1).padStart(2, '0')} <span className="machine-step-mark">{mark}</span></span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="machine-panel-body" aria-live="polite">
        <h3>{step.title.vi}</h3>
        <p id="machine-description">{step.body.vi}</p>

        <div className="machine-flow" aria-label="Đầu vào, xử lý và kết quả của bước này">
          <div className="flow-card">
            <span>Đầu vào</span>
            <strong>{step.input.vi}</strong>
          </div>
          <div className="flow-arrow" aria-hidden="true">
            <ArrowIcon direction="down" />
          </div>
          <div className="flow-card is-process">
            <span>Xử lý</span>
            <strong>{step.title.vi}</strong>
          </div>
          <div className="flow-arrow" aria-hidden="true">
            <ArrowIcon direction="down" />
          </div>
          <div className="flow-card is-output">
            <span>Kết quả</span>
            <strong>{step.output.vi}</strong>
          </div>
        </div>
      </div>

      <div className="machine-panel-footer">
        <p className="visualization-note">{project.visualizationNote.vi}</p>
        <div className="machine-controls">
          <button
            type="button"
            className="secondary-action"
            disabled={currentStepIndex === 0}
            onClick={() => onMachineStep(currentStepIndex - 1)}
          >
            Bước trước
          </button>
          <button
            type="button"
            className="primary-action"
            disabled={currentStepIndex === maxStep}
            onClick={() => onMachineStep(currentStepIndex + 1)}
          >
            Bước tiếp theo
          </button>
        </div>
      </div>
    </aside>
  );
}
