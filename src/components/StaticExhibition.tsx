import type { CSSProperties } from 'react';
import { profile } from '../content/profile';
import type { ProjectContent, ProjectId } from '../content/types';
import { projectMaterialColors } from '../scene/materials';

interface StaticExhibitionProps {
  projects: ProjectContent[];
  activeProjectId: ProjectId;
  onSelectProject(projectId: ProjectId): void;
}

export function StaticExhibition({ projects, activeProjectId, onSelectProject }: StaticExhibitionProps) {
  return (
    <div className="static-exhibition">
      <header className="static-hero">
        <div>
          <h2 className="static-entry-title">Kiệt xây những cỗ máy phần mềm.</h2>
          <p className="museum-owner">{profile.name}</p>
          <p>{profile.positioning.vi}</p>
          <p className="fallback-note">Phiên bản console tĩnh: đầy đủ dự án và chuỗi máy, không cần WebGL hoặc chuyển động liên tục.</p>
        </div>
        <nav className="static-nav" aria-label="Danh sách dự án dạng tĩnh">
          {projects.map((project) => (
            <a
              key={project.id}
              href={`#project-${project.id}`}
              className={project.id === activeProjectId ? 'is-active' : ''}
              onClick={() => onSelectProject(project.id)}
            >
              <span>{String(project.order).padStart(2, '0')}</span>
              {project.shortName}
            </a>
          ))}
        </nav>
      </header>

      <div className="static-project-list">
        {projects.map((project, index) => (
          <article
            key={project.id}
            id={`project-${project.id}`}
            className={`static-project${index % 2 === 1 ? ' is-reversed' : ''}${project.id === activeProjectId ? ' is-active' : ''}`}
            style={{ '--project-accent': projectMaterialColors[project.material] } as CSSProperties}
          >
            <div className="fallback-visual" aria-hidden="true">
              <div className="fallback-console">
                <div className="fallback-console-scan" />
                <div className="fallback-console-core">
                  <span />
                  <span />
                  <span />
                </div>
                <ol className="fallback-console-steps">
                  {project.machine.map((step, stepIndex) => (
                    <li key={step.id}>
                      <span>{String(stepIndex + 1).padStart(2, '0')}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="static-copy">
              <h2>{project.name}</h2>
              <p className="room-meta">Hệ thống {String(project.order).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}</p>
              <p className="project-role">{project.role.vi}</p>
              <p>{project.summary.vi}</p>
              <p className="static-detail">{project.detail.vi}</p>
              <ul className="project-technologies" aria-label={`Công nghệ chính của ${project.name}`}>
                {project.technologies.map((technology) => (
                  <li key={technology}>{technology}</li>
                ))}
              </ul>
              <ol className="static-machine-steps">
                {project.machine.map((step) => (
                  <li key={step.id}>
                    <h3>{step.title.vi}</h3>
                    <p>{step.body.vi}</p>
                    <p className="static-io">
                      <span>Đầu vào: {step.input.vi}</span>
                      <span>Xử lý: {step.title.vi}</span>
                      <span>Kết quả: {step.output.vi}</span>
                    </p>
                  </li>
                ))}
              </ol>
              <p className="visualization-note">{project.visualizationNote.vi}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
