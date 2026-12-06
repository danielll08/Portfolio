import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useLanguage } from '../content/language';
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
  const { copy, localize } = useLanguage();
  return (
    <ol className="automation-labels">
      <li><span className="film-mono">01 / {copy.common.input}</span><strong>{localize(workflow[0].input)}</strong></li>
      <li><span className="film-mono">02 / {copy.common.process}</span><strong>{copy.intro.processSummary}</strong></li>
      <li><span className="film-mono">03 / {copy.common.output}</span><strong>{localize(workflow[2].output)}</strong></li>
    </ol>
  );
}

function Reel({ second }: { second: boolean }) {
  const { copy } = useLanguage();
  const entries = second ? projects.slice(2, 4) : projects.slice(0, 2);
  return (
    <div className={`intro-reel${second ? ' intro-reel--second' : ''}`}>
      <h3>{second ? copy.intro.reelSecondTitle : copy.intro.reelFirstTitle}</h3>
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
  const introPercent = useRef<HTMLSpanElement>(null);
  const introTimecode = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const { copy, language } = useLanguage();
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
      if (introPercent.current) introPercent.current.textContent = `${String(Math.round((elapsed / introDurationMs) * 100)).padStart(3, '0')}%`;
      if (introTimecode.current) introTimecode.current.textContent = `00:${String(Math.floor(elapsed / 1000)).padStart(2, '0')}.${String(Math.floor((elapsed % 1000) / 10)).padStart(2, '0')}`;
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
      <div className="intro-shot" key={`${scene.id}-${language}`}>
        {scene.id === 'boot-signal' && <div className="intro-signal"><i /><span className="film-mono">{copy.intro.signalReceived}</span><strong>{copy.intro.signalOpenTop}<br /><em>{copy.intro.signalOpenBottom}</em></strong></div>}
        {scene.id === 'orbital-blueprint' && <div className="intro-blueprint"><h3>{copy.intro.blueprintTitleTop}<br />{copy.intro.blueprintTitleBottom}</h3></div>}
        {scene.id === 'project-reel-one' && <Reel second={false} />}
        {scene.id === 'project-reel-two' && <Reel second />}
        {flow && <div className="intro-flow"><h3>{copy.intro.flowTitleTop}<br />{copy.intro.flowTitleBottom}</h3><AutomationSteps /></div>}
        {scene.id === 'system-index' && (
          <div className="intro-ledger">
            <h3>{copy.intro.ledgerTitleTop} <span>{copy.intro.ledgerTitleBottom}</span></h3>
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
            <span>{copy.hero.roleTop}<br />{copy.hero.roleBottom}</span>
            <div className="intro-handoff-scan" />
          </div>
        )}
        <div className="intro-cut" />
        <div className="intro-burst"><i /><i /></div>
      </div>
      <div className="intro-register film-mono">
        <span>{String(active + 1).padStart(2, '0')} / {countLabel}</span>
        <span>{language === 'vi' ? scene.titleVi : scene.titleEn}</span>
        <span ref={introTimecode}>00:00.00</span>
        <span ref={introPercent}>000%</span>
      </div>
      <div className="intro-timeline">
        {introScenes.map(({ id, start, end }) => <i key={id} style={{ flexGrow: end - start }} />)}
      </div>
    </div>
  );
}
