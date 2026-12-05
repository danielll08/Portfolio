import { profile } from '../content/profile';
import type { ProjectContent } from '../content/types';

interface MuseumLabelProps {
  entered: boolean;
  activeProject: ProjectContent;
  totalProjects: number;
  onEnter(): void;
  onOpenMachine(): void;
}

export function MuseumLabel({ entered, activeProject, totalProjects, onEnter, onOpenMachine }: MuseumLabelProps) {
  if (!entered) {
    return (
      <section className="museum-label is-entry" aria-labelledby="atrium-title">
        <h2 id="atrium-title" className="museum-entry-title">Kiệt xây những cỗ máy phần mềm.</h2>
        <p className="museum-owner">{profile.name}</p>
        <p className="museum-positioning">{profile.positioning.vi}</p>
        <dl className="entry-readout" aria-label="Thông tin walkthrough">
          <div>
            <dt>Hệ thống</dt>
            <dd>{String(totalProjects).padStart(2, '0')}</dd>
          </div>
          <div>
            <dt>Chế độ</dt>
            <dd>Đầu vào → Xử lý → Kết quả</dd>
          </div>
          <div>
            <dt>Tín hiệu</dt>
            <dd>Mô phỏng thủ công</dd>
          </div>
        </dl>
        <div className="museum-actions">
          <button type="button" className="primary-action" onClick={onEnter}>
            Bắt đầu đi qua hệ thống
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="museum-label is-room" aria-live="polite" aria-labelledby="room-title">
      <h2 id="room-title">{activeProject.name}</h2>
      <p className="room-meta">
        Hệ thống {String(activeProject.order).padStart(2, '0')} / {String(totalProjects).padStart(2, '0')}
      </p>
      <p className="project-role">{activeProject.role.vi}</p>
      <p className="project-summary">{activeProject.summary.vi}</p>
      <ul className="project-technologies" aria-label="Công nghệ chính">
        {activeProject.technologies.map((technology) => (
          <li key={technology}>{technology}</li>
        ))}
      </ul>
      <p className="visualization-note">{activeProject.visualizationNote.vi}</p>
      <div className="museum-actions">
        <button type="button" className="primary-action" onClick={onOpenMachine}>
          Xem cách hoạt động
        </button>
      </div>
    </section>
  );
}
