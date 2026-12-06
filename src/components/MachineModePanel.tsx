import { useCallback, useEffect, useLayoutEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { formatCopy, useLanguage } from '../content/language';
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
  const { copy, language, localize } = useLanguage();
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
          <h2 id="machine-title">{formatCopy(copy.machine.title, { name: project.name })}</h2>
          <p className="machine-step-count">{formatCopy(copy.machine.stepCount, {
            current: String(currentStepIndex + 1).padStart(2, '0'),
            total: String(project.machine.length).padStart(2, '0'),
          })}</p>
        </div>
        <button ref={closeButtonRef} type="button" className="icon-button" aria-label={copy.machine.closeAria} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <div className="machine-step-list" aria-label={copy.machine.stepsAria}>
        {project.machine.map((machineStepItem, index) => {
          const status = machineStepStatus(index, currentStepIndex);
          const { label, mark } = machineStepStates[status];
          const stateLabel = localize(label);
          return (
            <button
              key={machineStepItem.id}
              type="button"
              className={`machine-step-button${status === 'current' ? ' is-active' : ''}`}
              data-status={status}
              aria-current={status === 'current' ? 'step' : undefined}
              aria-label={formatCopy(copy.machine.stepAria, {
                index: index + 1,
                title: localize(machineStepItem.title),
                state: stateLabel.toLocaleLowerCase(language),
              })}
              onClick={() => onMachineStep(index)}
            >
              <span aria-hidden="true">{String(index + 1).padStart(2, '0')} <span className="machine-step-mark">{mark}</span></span>
              <span>{stateLabel}</span>
            </button>
          );
        })}
      </div>

      <div className="machine-panel-body" aria-live="polite">
        <h3>{localize(step.title)}</h3>
        <p id="machine-description">{localize(step.body)}</p>

        <div className="machine-flow" aria-label={copy.machine.flowAria}>
          <div className="flow-card">
            <span>{copy.common.input}</span>
            <strong>{localize(step.input)}</strong>
          </div>
          <div className="flow-arrow" aria-hidden="true">
            <ArrowIcon direction="down" />
          </div>
          <div className="flow-card is-process">
            <span>{copy.common.process}</span>
            <strong>{localize(step.title)}</strong>
          </div>
          <div className="flow-arrow" aria-hidden="true">
            <ArrowIcon direction="down" />
          </div>
          <div className="flow-card is-output">
            <span>{copy.common.output}</span>
            <strong>{localize(step.output)}</strong>
          </div>
        </div>
      </div>

      <div className="machine-panel-footer">
        <p className="visualization-note">{localize(project.visualizationNote)}</p>
        <div className="machine-controls">
          <button
            type="button"
            className="secondary-action"
            disabled={currentStepIndex === 0}
            onClick={() => onMachineStep(currentStepIndex - 1)}
          >
            {copy.machine.previousStep}
          </button>
          <button
            type="button"
            className="primary-action"
            disabled={currentStepIndex === maxStep}
            onClick={() => onMachineStep(currentStepIndex + 1)}
          >
            {copy.machine.nextStep}
          </button>
        </div>
      </div>
    </aside>
  );
}
