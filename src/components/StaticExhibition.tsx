import type { CSSProperties } from 'react';
import { profile } from '../content/profile';
import type { ProjectContent, ProjectId } from '../content/types';
import '../styles/system-archive.css';

interface StaticExhibitionProps {
  projects: ProjectContent[];
  activeProjectId: ProjectId;
  onSelectProject(projectId: ProjectId): void;
}

const formatOrder = (order: number) => String(order).padStart(2, '0');

const auroraProjectAccents: Record<ProjectId, string> = {
  'control-desk': '#55d7ff',
  duosync: '#7aa7ff',
  'reel-desk': '#8be4ff',
  'ielts-tutor': '#62c8ff',
  lexinote: '#9db9ff',
  'dynamic-taskbar': '#38bcea',
};

function StaticProjectVisual({ project }: { project: ProjectContent }) {
  return (
    <div className="fallback-visual" aria-hidden="true">
      <div className="fallback-console" data-static-visual={project.id} data-order={formatOrder(project.order)}>
        <div className="fallback-console-scan" />
        <div className="fallback-console-readout">
          <span>Mô phỏng hệ thống</span>
          <span>{formatOrder(project.machine.length)} bước máy</span>
        </div>
        <div className={`fallback-schematic fallback-schematic--${project.id}`}>
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="fallback-window">
          <div className="fallback-window__bar">
            <span className="fallback-window__dots"><i /><i /><i /></span>
            <span>{project.shortName}</span>
            <span>{formatOrder(project.order)}</span>
          </div>
          <div className="fallback-window__body">
            <div className="fallback-window__rail">
              {project.technologies.slice(0, 4).map((technology) => (
                <span key={technology}>{technology}</span>
              ))}
            </div>
            <div className="fallback-window__workspace">
              <div className="fallback-window__signal">
                <i />
                <i />
                <i />
              </div>
              <div className="fallback-window__nodes">
                {project.machine.map((step, index) => (
                  <div className="fallback-node" key={step.id}>
                    <span>{formatOrder(index + 1)}</span>
                    <strong>{step.title.vi}</strong>
                    <i />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <ol className="fallback-console-steps">
          {project.machine.map((step, stepIndex) => (
            <li key={step.id}>
              <span>{formatOrder(stepIndex + 1)}</span>
              <strong>{stepIndex === 0 ? 'Đầu vào' : stepIndex === 1 ? 'Xử lý' : 'Kết quả'}</strong>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function StaticExhibition({ projects, activeProjectId, onSelectProject }: StaticExhibitionProps) {
  const totalSteps = projects.reduce((total, project) => total + project.machine.length, 0);

  return (
    <div className="static-exhibition">
      <header className="static-hero">
        <div className="static-hero__copy">
          <h1 className="static-entry-title">Daniel xây những hệ thống phần mềm vận hành thật.</h1>
          <p className="museum-owner">{profile.name}</p>
          <p className="static-positioning">{profile.positioning.vi}</p>
          <p className="fallback-note">
            Bản quan sát tĩnh này vẫn là một portfolio đầy đủ: {formatOrder(projects.length)} hệ thống, {totalSteps} bước máy
            và liên hệ thật, ổn định khi trình duyệt giảm chuyển động hoặc không có WebGL, nhưng vẫn giữ nhịp observatory cinematic.
          </p>
        </div>
        <div className="static-hero__console">
          <div className="static-observatory" aria-hidden="true">
            <span className="static-observatory__orbit static-observatory__orbit--outer" />
            <span className="static-observatory__orbit static-observatory__orbit--inner" />
            <span className="static-observatory__scan" />
            <span className="static-observatory__core" />
            {projects.map((project) => (
              <span key={project.id} className={`static-observatory__node static-observatory__node--${project.order}`}>{formatOrder(project.order)}</span>
            ))}
          </div>
          <dl className="static-readout" aria-label="Thông số portfolio tĩnh">
            <div>
              <dt>Hệ thống</dt>
              <dd>{formatOrder(projects.length)}</dd>
            </div>
            <div>
              <dt>Bước máy</dt>
              <dd>{formatOrder(totalSteps)}</dd>
            </div>
            <div>
              <dt>Chế độ</dt>
              <dd>Orbital tĩnh</dd>
            </div>
            <div>
              <dt>Nội dung</dt>
              <dd>Tiếng Việt</dd>
            </div>
          </dl>
          <nav className="static-nav" aria-label="Danh sách dự án dạng tĩnh">
            {projects.map((project) => (
              <a
                key={project.id}
                href={`#project-${project.id}`}
                className={project.id === activeProjectId ? 'is-active' : ''}
                onClick={() => onSelectProject(project.id)}
              >
                <span>{formatOrder(project.order)}</span>
                <strong>{project.shortName}</strong>
              </a>
            ))}
          </nav>
        </div>
      </header>

      <div className="static-project-list">
        {projects.map((project, index) => (
          <article
            key={project.id}
            id={`project-${project.id}`}
            data-order={formatOrder(project.order)}
            className={`static-project${index % 2 === 1 ? ' is-reversed' : ''}${project.id === activeProjectId ? ' is-active' : ''}`}
            style={{ '--project-accent': auroraProjectAccents[project.id] } as CSSProperties}
          >
            <div className="static-copy">
              <h2>{project.name}</h2>
              <p className="room-meta">
                SYS/{formatOrder(project.order)} · {formatOrder(project.machine.length)} bước máy
              </p>
              <p className="project-role">{project.role.vi}</p>
              <p className="static-summary">{project.summary.vi}</p>
              <p className="static-detail">{project.detail.vi}</p>
              <ul className="project-technologies" aria-label={`Công nghệ chính của ${project.name}`}>
                {project.technologies.map((technology) => (
                  <li key={technology}>{technology}</li>
                ))}
              </ul>
            </div>

            <StaticProjectVisual project={project} />

            <ol className="static-machine-steps">
              {project.machine.map((step, stepIndex) => (
                <li key={step.id}>
                  <span className="static-machine-index">{formatOrder(stepIndex + 1)}</span>
                  <div>
                    <h3>{step.title.vi}</h3>
                    <p>{step.body.vi}</p>
                    <p className="static-io">
                      <span><b>Đầu vào</b>{step.input.vi}</span>
                      <span><b>Xử lý</b>{step.title.vi}</span>
                      <span><b>Kết quả</b>{step.output.vi}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="visualization-note">{project.visualizationNote.vi}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
