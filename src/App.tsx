import { useMemo, useState } from 'react';
import { projects } from './content/projects';
import type { ProjectId } from './content/types';
import { AtriumScene } from './scene/AtriumScene';
import { defaultSceneState, type SceneState } from './scene/scene-contract';

export default function App() {
  const [sceneState, setSceneState] = useState<SceneState>(() => ({
    ...defaultSceneState,
    reducedMotion: typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  }));

  const activeProject = useMemo(
    () => projects.find((project) => project.id === sceneState.activeProjectId) ?? projects[0],
    [sceneState.activeProjectId],
  );

  const selectProject = (projectId: ProjectId) => {
    setSceneState((current) => ({ ...current, activeProjectId: projectId, machineStep: 0 }));
  };

  return (
    <main className="app-shell">
      <section className="atrium-stage" aria-label="Phòng trưng bày 3D">
        <AtriumScene sceneState={sceneState} />
        <div className="museum-label">
          <p className="label-small">Đặng Tuấn Kiệt</p>
          <h1>Phòng trưng bày những cỗ máy phần mềm.</h1>
          <p>
            Khám phá các dự án agent, học tập, automation và desktop qua những artifact 3D đang hoạt động.
          </p>
        </div>
        <nav className="project-index" aria-label="Danh sách dự án">
          {projects.map((project) => (
            <button
              key={project.id}
              type="button"
              className={project.id === sceneState.activeProjectId ? 'active' : ''}
              onClick={() => selectProject(project.id)}
            >
              {project.shortName}
            </button>
          ))}
        </nav>
        <aside className="project-caption" aria-live="polite">
          <h2>{activeProject.name}</h2>
          <p>{activeProject.summary.vi}</p>
          <small>{activeProject.visualizationNote.vi}</small>
        </aside>
      </section>
    </main>
  );
}
