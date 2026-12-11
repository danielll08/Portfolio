import { projects } from '../content/projects';

export function IntroConstellation() {
  return (
    <div className="intro-constellation" aria-hidden="true">
      {projects.map((project) => (
        <figure key={project.id} data-intro-origin={project.id}>
          {project.visualAsset ? (
            <img src={project.visualAsset.src} width={project.visualAsset.width} height={project.visualAsset.height} alt="" decoding="async" />
          ) : (
            <span className="intro-origin-sigil">{project.name.slice(0, 1)}</span>
          )}
          <figcaption>{project.name}</figcaption>
        </figure>
      ))}
    </div>
  );
}
