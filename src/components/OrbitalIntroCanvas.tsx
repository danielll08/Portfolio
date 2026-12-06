import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { auroraIntroPalette, introDurationMs, introSceneCount, introScenes } from '../content/intro-sequence';
import { projects } from '../content/projects';
import { ProjectArt } from './ProjectArt';

const CinematicSignal = lazy(() => import('../scene/CinematicSignal'));

export const auroraColors = Object.fromEntries(
  Object.entries(auroraIntroPalette).map(([name, color]) => [`--aurora-${name}`, color]),
) as CSSProperties;

const workflow = projects[0].machine;
const countLabel = String(introSceneCount).padStart(2, '0');

export function AutomationSteps() {
  return (
    <ol className="automation-labels">
      <li><span className="film-mono">01 / Đầu vào</span><strong>{workflow[0].input.vi}</strong></li>
      <li><span className="film-mono">02 / Xử lý</span><strong>Quét trạng thái, xếp hàng</strong></li>
      <li><span className="film-mono">03 / Đầu ra</span><strong>{workflow[2].output.vi}</strong></li>
    </ol>
  );
}

function Reel({ second }: { second: boolean }) {
  const entries = second ? projects.slice(2, 4) : projects.slice(0, 2);
  return (
    <div className={`intro-reel${second ? ' intro-reel--second' : ''}`}>
      <h3>{second ? 'Bản dựng. Bài học. Đào sâu.' : 'Hệ thống đã xây.'}</h3>
      <div className="intro-reel-grid">
        {entries.map((project) => (
          <article key={project.id}>
            <ProjectArt project={project} />
            <div className="intro-reel-caption">
              <span className="film-mono">{String(project.order).padStart(2, '0')}</span>
              <strong>{project.name}</strong>
              <span>{project.technologies.slice(0, 2).join(' / ')}</span>
            </div>
          </article>
        ))}
      </div>
      <ol className="intro-reel-index">
        {projects.map((project) => <li key={project.id} data-active={entries.some((entry) => entry.id === project.id) ? '' : undefined}>{project.name}</li>)}
      </ol>
    </div>
  );
}

export default function OrbitalIntroCanvas({ onComplete, onUnavailable }: {
  onComplete(): void;
  onUnavailable(): void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const scene = introScenes[active];

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const start = performance.now();
    let index = 0;
    let frame = 0;

    function tick(now: number) {
      if (!element) return;
      const elapsed = Math.min(introDurationMs, now - start);
      element.style.setProperty('--intro-progress', String(elapsed / introDurationMs));
      const next = introScenes.findIndex(({ end }) => elapsed < end * 1000);
      if (next !== -1 && next !== index) {
        setActive(next);
        index = next;
      }
      if (elapsed < introDurationMs) frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    const timeout = window.setTimeout(onComplete, introDurationMs);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    };
  }, [onComplete]);

  const flow = scene.id === 'automation-flow';
  const instrument = scene.id !== 'project-reel-one' && scene.id !== 'project-reel-two' && !flow;

  return (
    <div ref={host} className="intro-cinema" data-intro-scene={scene.id} data-intro-cut={scene.cut}
      style={auroraColors} aria-hidden="true">
      <div className="intro-field">
        {instrument && <Suspense fallback={null}><CinematicSignal variant="blueprint" onUnavailable={onUnavailable} /></Suspense>}
        {flow && <Suspense fallback={null}><CinematicSignal variant="flow" onUnavailable={onUnavailable} /></Suspense>}
      </div>
      <div className="intro-shot" key={scene.id}>
        {scene.id === 'boot-signal' && <div className="intro-signal"><i /><span className="film-mono">DNL / Tín hiệu đã nhận</span><strong>TÍN HIỆU<br /><em>ĐÃ MỞ.</em></strong></div>}
        {scene.id === 'orbital-blueprint' && <div className="intro-blueprint"><h3>Từ bản vẽ<br />đến vận hành.</h3></div>}
        {scene.id === 'project-reel-one' && <Reel second={false} />}
        {scene.id === 'project-reel-two' && <Reel second />}
        {flow && <div className="intro-flow"><h3>Tự động hóa<br />có kiểm soát.</h3><AutomationSteps /></div>}
        {scene.id === 'system-index' && (
          <div className="intro-ledger">
            <h3>Chỉ mục <span>hệ thống.</span></h3>
            <ol>{projects.map((project) => <li key={project.id}>
              <span className="film-mono">{String(project.order).padStart(2, '0')}</span>
              <strong>{project.name}</strong><span>{project.technologies[0]}</span>
            </li>)}</ol>
          </div>
        )}
        {scene.id === 'converge' && (
          <div className="intro-convergence">
            <div className="intro-beacons">{projects.map((project) => <i key={project.id} />)}</div>
            <div className="intro-lockframe" />
            <strong>DANIEL<em>.</em></strong>
          </div>
        )}
        {scene.id === 'handoff' && (
          <div className="intro-handoff">
            <strong>DANIEL<em>.</em></strong>
            <span>Frontend Developer<br />&amp; người xây hệ thống AI.</span>
            <div className="intro-handoff-scan" />
          </div>
        )}
        <div className="intro-cut" />
        <div className="intro-burst"><i /><i /></div>
      </div>
      <div className="intro-register film-mono">
        <span>{String(active + 1).padStart(2, '0')} / {countLabel}</span>
        <span>{scene.titleVi}</span>
      </div>
      <div className="intro-timeline">
        {introScenes.map(({ id, start, end }) => <i key={id} style={{ flexGrow: end - start }} />)}
      </div>
    </div>
  );
}
