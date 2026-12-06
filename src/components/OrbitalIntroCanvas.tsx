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


function WaterDropOpening() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = 112, h = 63;
    canvas.width = w; canvas.height = h;
    const maybeCtx = canvas.getContext('2d');
    if (!maybeCtx) return;
    const ctx = maybeCtx;
    let cur = new Float32Array(w*h), prev = new Float32Array(w*h), next = new Float32Array(w*h);
    const img = ctx.createImageData(w,h);
    const start = performance.now();
    let frame = 0, impacted = false;
    const cx = Math.floor(w*.5), cy = Math.floor(h*.58);
    function tick(now: number) {
      const t = (now-start)/1000;
      if (t > 1.22 && !impacted) {
        impacted = true;
        for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
          const d=Math.hypot(x-cx,y-cy); if (d<5) cur[y*w+x]+=Math.cos(d/5*Math.PI/2)*8;
        }
      }
      for (let y=1;y<h-1;y++) for (let x=1;x<w-1;x++) {
        const i=y*w+x;
        next[i]=(cur[i-1]+cur[i+1]+cur[i-w]+cur[i+w])*.5-prev[i];
        next[i]*=.986;
      }
      [prev,cur,next]=[cur,next,prev];
      const data=img.data;
      for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
        const i=y*w+x, v=cur[i], shade=Math.max(0,Math.min(1,(y/h)*.45+.22+v*.06));
        const spec=Math.max(0,Math.min(1,v*.22));
        data[i*4]=2+spec*90; data[i*4+1]=20+shade*34+spec*118; data[i*4+2]=43+shade*58+spec*98; data[i*4+3]=255;
      }
      ctx.putImageData(img,0,0);
      if (t < 3.05) frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <div className="water-opening"><canvas ref={canvasRef}/><div className="water-drop"/><div className="water-morph-ring"/><span className="film-mono">Một giọt nước / một hệ thống mở ra</span></div>;
}

function continuityEase(value: number) {
  return value - Math.sin(value * Math.PI * 2) * 0.0875;
}

function introCameraAt(seconds: number) {
  const midpoint = introScenes.map(({ start, end }) => (start + end) / 2);
  const total = introDurationMs / 1000;
  if (seconds <= midpoint[0]) return -0.18 + continuityEase(seconds / midpoint[0]) * 0.18;
  for (let index = 0; index < midpoint.length - 1; index += 1) {
    if (seconds <= midpoint[index + 1]) {
      const local = (seconds - midpoint[index]) / (midpoint[index + 1] - midpoint[index]);
      return index + continuityEase(local);
    }
  }
  const last = midpoint.at(-1) ?? total;
  return introSceneCount - 1 + continuityEase(Math.min((seconds - last) / Math.max(total - last, 0.001), 1)) * 0.18;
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
      const progress = elapsed / introDurationMs;
      const camera = introCameraAt(elapsed / 1000);
      element.style.setProperty('--intro-progress', String(progress));
      element.style.setProperty('--intro-camera-x', `${(-camera * 100).toFixed(3)}vw`);
      element.style.setProperty('--intro-parallax-x', `${(-camera * 5).toFixed(3)}vw`);
      element.style.setProperty('--intro-sweep-x', `${(-82 + progress * 214).toFixed(3)}vw`);
      if (introPercent.current) introPercent.current.textContent = `${String(Math.round(progress * 100)).padStart(3, '0')}%`;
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

  return (
    <div ref={host} className="intro-cinema" data-intro-scene={scene.id} data-intro-cut={scene.cut}
      style={auroraColors} aria-hidden="true">
      <div className="intro-field">
        <Suspense fallback={null}><CinematicSignal variant="blueprint" onUnavailable={onUnavailable} /></Suspense>
      </div>
      <div className="intro-light-sweep" />
      <div className="intro-film-track">
        <section className="intro-shot intro-shot-panel" data-panel="water-drop"><WaterDropOpening /></section>
        <section className="intro-shot intro-shot-panel" data-panel="boot-signal">
          <div className="intro-signal"><i /><span className="film-mono">{copy.intro.signalReceived}</span><strong>{copy.intro.signalOpenTop}<br /><em>{copy.intro.signalOpenBottom}</em></strong></div>
        </section>
        <section className="intro-shot intro-shot-panel" data-panel="orbital-blueprint">
          <div className="intro-blueprint"><h3>{copy.intro.blueprintTitleTop}<br />{copy.intro.blueprintTitleBottom}</h3></div>
        </section>
        <section className="intro-shot intro-shot-panel" data-panel="project-reel-one"><Reel second={false} /></section>
        <section className="intro-shot intro-shot-panel" data-panel="project-reel-two"><Reel second /></section>
        <section className="intro-shot intro-shot-panel" data-panel="automation-flow">
          <div className="intro-flow">
            <h3>{copy.intro.flowTitleTop}<br />{copy.intro.flowTitleBottom}</h3>
            <div className="intro-flow-lines" aria-hidden="true">{projects.map((project) => <i key={project.id} />)}</div>
            <AutomationSteps />
          </div>
        </section>
        <section className="intro-shot intro-shot-panel" data-panel="system-index">
          <div className="intro-ledger">
            <h3>{copy.intro.ledgerTitleTop} <span>{copy.intro.ledgerTitleBottom}</span></h3>
            <ol>{projects.map((project) => <li key={project.id}>
              <span className="film-mono">{String(project.order).padStart(2, '0')}</span>
              <strong>{project.name}</strong><span>{project.technologies[0]}</span>
            </li>)}</ol>
          </div>
        </section>
        <section className="intro-shot intro-shot-panel" data-panel="converge">
          <div className="intro-convergence">
            <div className="intro-beacons">{projects.map((project) => <i key={project.id} />)}</div>
            <div className="intro-lockframe" />
            <strong>DANIEL<em>.</em></strong>
          </div>
        </section>
        <section className="intro-shot intro-shot-panel" data-panel="handoff">
          <div className="intro-handoff">
            <strong>DANIEL<em>.</em></strong>
            <span>{copy.hero.roleTop}<br />{copy.hero.roleBottom}</span>
            <div className="intro-handoff-scan" />
          </div>
        </section>
      </div>
      <div className="intro-cut" />
      <div className="intro-burst"><i /><i /></div>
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
