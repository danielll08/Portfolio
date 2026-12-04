import { useEffect, useRef } from 'react';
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
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const maxStep = project.machine.length - 1;
  const currentStepIndex = Math.min(Math.max(machineStep, 0), maxStep);
  const step = project.machine[currentStepIndex];

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  return (
    <aside className="machine-panel" role="dialog" aria-labelledby="machine-title" aria-describedby="machine-description">
      <div className="machine-panel-header">
        <div>
          <h2 id="machine-title">{project.name} vận hành thế nào?</h2>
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
