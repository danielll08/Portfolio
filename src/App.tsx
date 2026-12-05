import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { FilmIcon } from './components/FilmIcon';
import { AboutClosing } from './components/AboutClosing';
import { ProjectDialog, ProjectFeature, ProjectIndex, orderLabel } from './components/CinematicProjects';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { StaticExhibition } from './components/StaticExhibition';
import { SystemArchive } from './components/SystemArchive';
import { cinematicChapters } from './content/cinematic';
import { profile } from './content/profile';
import { projects } from './content/projects';
import type { CinematicChapterId, ProjectId } from './content/types';

const CinematicSignal = lazy(() => import('./scene/CinematicSignal'));
const motionQuery = '(prefers-reduced-motion: reduce)';
const bootDuration = 5800;

function Chapter({ id, title, children }: { id: CinematicChapterId; title: string; children: ReactNode }) {
  return (
    <section className={`film-chapter film-chapter--${id}`} id={id}
      data-cinematic-chapter={id}
      data-project-feature={id === 'project-feature' ? '' : undefined}
      aria-labelledby={title}>
      <div className="film-chapter-inner">{children}</div>
    </section>
  );
}

function DanielMark({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? 'daniel-mark daniel-mark--large' : 'daniel-mark'} aria-hidden="true">
      <svg viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="11.2" pathLength="100" />
        <circle className="daniel-mark-orbit" cx="16" cy="16" r="14.1" pathLength="100" />
        <path d="M16 1.9v3M16 27.1v3M1.9 16h3M27.1 16h3M24.2 7.8l-2 2M9.8 24.2l-2 2" />
        <path className="daniel-mark-letter" d="M11.7 10.2h4.9c4.1 0 6.8 2.3 6.8 5.8s-2.7 5.8-6.8 5.8h-4.9zM14.7 13v6h1.8c2 0 3.5-1.1 3.5-3s-1.5-3-3.5-3z" />
        <circle className="daniel-mark-satellite" cx="26.7" cy="8.7" r="1.55" />
      </svg>
    </span>
  );
}

function FilmHud({ chapter, booting, progress, onSkip }: {
  chapter: typeof cinematicChapters[number];
  booting: boolean;
  progress: number;
  onSkip(): void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [sound, setSound] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const lastSoundChapter = useRef(chapter.order);

  const playCue = useCallback((order: number) => {
    const context = audio.current;
    if (!context || context.state !== 'running') return;
    const pulse = context.createOscillator();
    const level = context.createGain();
    pulse.type = 'sine';
    pulse.frequency.setValueAtTime(155 + order * 12, context.currentTime);
    pulse.frequency.exponentialRampToValueAtTime(86, context.currentTime + 0.15);
    level.gain.setValueAtTime(0.06, context.currentTime);
    level.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.22);
    pulse.connect(level).connect(context.destination);
    pulse.start();
    pulse.stop(context.currentTime + 0.23);
    pulse.onended = () => { pulse.disconnect(); level.disconnect(); };
  }, []);

  async function toggleSound() {
    if (sound) {
      setSound(false);
      return;
    }
    try {
      audio.current ??= new AudioContext();
      await audio.current.resume();
      setSound(true);
      playCue(chapter.order);
    } catch {
      setSound(false);
    }
  }

  useEffect(() => {
    if (sound && chapter.order !== lastSoundChapter.current) playCue(chapter.order);
    lastSoundChapter.current = chapter.order;
  }, [chapter.order, playCue, sound]);

  useEffect(() => () => {
    void audio.current?.close();
    audio.current = null;
  }, []);

  useEffect(() => {
    const start = performance.now();
    const tick = window.setInterval(() => setElapsed(Math.floor((performance.now() - start) / 1000)), 1000);
    return () => window.clearInterval(tick);
  }, []);

  return (
    <>
      <header className="film-hud film-hud--top" data-hud-top>
        <a className="film-brand" href="#hero" onClick={booting ? (event) => { event.preventDefault(); onSkip(); } : undefined}>
          <DanielMark />
          <span>DANIEL</span>
        </a>
        <nav className="film-hud-nav" aria-label="Điều hướng portfolio" inert={booting}>
          <a href="#project-index">Dự án</a>
          <a href="#systems">Hệ thống</a>
          <a href="#contact">Liên hệ</a>
        </nav>
        <div className="film-hud-menu">
          <button type="button" className="film-hud-menu-button" aria-expanded={menuOpen} aria-controls="film-mobile-nav"
            aria-label={menuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'} disabled={booting}
            onClick={() => setMenuOpen((open) => !open)}>Menu</button>
          <nav id="film-mobile-nav" className="film-hud-mobile-menu" aria-label="Điều hướng portfolio di động" hidden={!menuOpen} inert={booting}>
            <a href="#project-index" onClick={() => setMenuOpen(false)}>Dự án</a>
            <a href="#systems" onClick={() => setMenuOpen(false)}>Hệ thống</a>
            <a href="#contact" onClick={() => setMenuOpen(false)}>Liên hệ</a>
          </nav>
        </div>
        <div className="film-hud-counter">
          <span>{chapter.label.vi}</span>
          <span>{chapter.totalOrderLabel}</span>
        </div>
      </header>
      <div className="film-hud film-hud--bottom" data-hud-bottom>
        <span className="film-hud-meter" style={{ '--film-progress': progress } as CSSProperties} aria-hidden="true" />
        <span className="film-clock" aria-hidden="true">{orderLabel(Math.floor(elapsed / 60))}:{orderLabel(elapsed % 60)}</span>
        <span className="film-status"><i aria-hidden="true" />3D<span className="film-status-word"> đang chạy</span></span>
        <button type="button" className="film-sound" aria-label="Âm thanh chuyển cảnh" aria-pressed={sound}
          onClick={toggleSound}><FilmIcon name={sound ? 'sound' : 'muted'} /> <span className="film-sound-label">Âm thanh</span></button>
        {booting || chapter.order < 3 ? (
          <button type="button" className="film-hud-action" data-skip-intro onClick={onSkip}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); onSkip(); } }}>Bỏ qua intro <FilmIcon name="downRight" /></button>
        ) : (
          <a className="film-hud-action" href="#project-index">Hồ sơ dự án <FilmIcon name="downRight" /></a>
        )}
      </div>
    </>
  );
}

function Blueprint({ onUnavailable }: { onUnavailable(): void }) {
  return (
    <Chapter id="blueprint" title="blueprint-title">
      <div className="film-blueprint-grid" aria-hidden="true" />
      <Suspense fallback={null}><CinematicSignal variant="blueprint" onUnavailable={onUnavailable} /></Suspense>
      <div className="film-blueprint-coordinates film-mono" aria-hidden="true">
        <span>DNL / ORBIT</span><span>SAT 05</span><span>SCAN −13°</span><span>SYNC +Y</span>
      </div>
      <div className="film-blueprint-label">
        <h2 id="blueprint-title" tabIndex={-1}>Từ bản vẽ đến vận hành.</h2>
      </div>
      <a className="film-next film-mono" href="#hero">Lướt tiếp <FilmIcon name="down" /></a>
    </Chapter>
  );
}

function Automation({ onUnavailable }: { onUnavailable(): void }) {
  const workflow = projects[0].machine;
  return (
    <Chapter id="automation" title="automation-title">
      <figure className="automation-diagram" data-automation-flow>
        <div className="automation-canvas">
          <Suspense fallback={null}><CinematicSignal variant="flow" onUnavailable={onUnavailable} /></Suspense>
        </div>
        <ol className="automation-labels">
          <li><span className="film-mono">01 / Đầu vào</span><strong>{workflow[0].input.vi}</strong></li>
          <li><span className="film-mono">02 / Xử lý</span><strong>Tác vụ AI</strong></li>
          <li><span className="film-mono">03 / Đầu ra</span><strong>{workflow[2].output.vi}</strong></li>
        </ol>
        <figcaption className="film-mono">Mô phỏng luồng điều phối của Control Desk</figcaption>
      </figure>
      <div className="film-automation-intro">
        <h2 id="automation-title">Hệ thống tự vận hành.</h2>
      </div>
    </Chapter>
  );
}

function StaticRoute() {
  const [active, setActive] = useState<ProjectId>(projects[0].id);
  const [inspected, setInspected] = useState<ProjectId | null>(null);

  function inspect(projectId: ProjectId) {
    setActive(projectId);
    const target = document.getElementById(`project-${projectId}`);
    target?.scrollIntoView({ behavior: 'instant' });
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  }

  return (
    <main className="app-shell">
      <a className="skip-link" href="#system-archive">Bỏ qua tới chỉ mục hệ thống</a>
      <StaticExhibition projects={projects} activeProjectId={active} onSelectProject={setActive} />
      <SystemArchive projects={projects} activeProjectId={active} onInspectProject={inspect}
        onOpenMachine={(projectId) => { setActive(projectId); setInspected(projectId); }} />
      <AboutClosing />
      {inspected && <ProjectDialog project={projects.find((project) => project.id === inspected)!}
        onClose={() => setInspected(null)} />}
    </main>
  );
}

function CinematicRoute({ onUnavailable }: { onUnavailable(): void }) {
  const [showBoot, setShowBoot] = useState(() => window.location.hash === '' || window.location.hash === '#boot');
  const [currentChapter, setCurrentChapter] = useState(0);
  const [progress, setProgress] = useState(0);
  const [bootProgress, setBootProgress] = useState(0);
  const [projectId, setProjectId] = useState<ProjectId>(projects[0].id);
  const [dialogProject, setDialogProject] = useState<ProjectId | null>(null);
  const afterBoot = useRef<{ id: CinematicChapterId; headingId?: string }>({ id: 'blueprint' });
  const project = projects.find((item) => item.id === projectId)!;

  function goToChapter(id: CinematicChapterId, headingId?: string) {
    const target = document.getElementById(id);
    target?.scrollIntoView({ behavior: 'instant' });
    if (headingId) document.getElementById(headingId)?.focus({ preventScroll: true });
  }

  function skipIntro() {
    if (showBoot) {
      afterBoot.current = { id: 'hero', headingId: 'hero-title' };
      setShowBoot(false);
    } else {
      goToChapter('hero', 'hero-title');
    }
  }

  useEffect(() => {
    if (!showBoot) return;
    const started = performance.now();
    const meter = window.setInterval(() => {
      setBootProgress(Math.min(100, Math.floor(((performance.now() - started) / bootDuration) * 100)));
    }, 48);
    return () => window.clearInterval(meter);
  }, [showBoot]);

  useEffect(() => {
    if (!showBoot) return;
    const timer = window.setTimeout(() => {
      const skipWasFocused = document.activeElement?.hasAttribute('data-skip-intro');
      afterBoot.current = { id: 'blueprint', headingId: skipWasFocused ? 'blueprint-title' : undefined };
      setShowBoot(false);
    }, bootDuration);
    return () => window.clearTimeout(timer);
  }, [showBoot]);

  useEffect(() => {
    if (showBoot) return;
    const hash = window.location.hash.slice(1);
    const frame = requestAnimationFrame(() => {
      if (hash && hash !== 'boot' && afterBoot.current.id === 'blueprint' && !afterBoot.current.headingId) {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'instant' });
      } else {
        goToChapter(afterBoot.current.id, afterBoot.current.headingId);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [showBoot]);

  useEffect(() => {
    const nodes = cinematicChapters.map(({ id }) => document.getElementById(id));
    let frame = 0;
    function update() {
      frame = 0;
      const scrollRange = document.documentElement.scrollHeight - window.innerHeight;
      const atEnd = scrollRange > 0 && window.scrollY >= scrollRange - 2;
      const center = window.innerHeight * 0.51;
      const index = atEnd ? nodes.length - 1 : nodes.reduce((active, node, order) =>
        node && node.getBoundingClientRect().top <= center ? order : active, 0);
      setCurrentChapter(showBoot ? 0 : Math.max(0, index));
      setProgress(scrollRange > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollRange)) : 0);
      const active = document.activeElement;
      if (active instanceof HTMLElement && /^(?:hero|blueprint|project-feature)-title$/.test(active.id)) {
        const rect = active.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) active.blur();
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [showBoot]);

  useEffect(() => {
    if (!currentChapter) return;
    const section = document.getElementById(cinematicChapters[currentChapter].id);
    if (section && Math.abs(section.getBoundingClientRect().top) < 24) {
      const transition = document.querySelector('.film-cut')?.animate(
        [{ opacity: 0.35 }, { opacity: 0 }],
        { duration: 290, easing: 'ease-out' },
      );
      return () => transition?.cancel();
    }
  }, [currentChapter]);

  function inspectProject(id: ProjectId) {
    setProjectId(id);
    requestAnimationFrame(() => goToChapter('project-feature', 'project-feature-title'));
  }

  function openMachine(id: ProjectId) {
    setProjectId(id);
    setDialogProject(id);
  }

  return (
    <div data-cinematic-shell data-booting={showBoot ? '' : undefined} className="cinematic-shell">
      <div className="film-cut" aria-hidden="true" />
      <FilmHud chapter={cinematicChapters[currentChapter]} progress={progress} booting={showBoot} onSkip={skipIntro} />
      <main>
        <Chapter id="boot" title="boot-title">
          <div className="orbital-intro" aria-hidden="true">
            <div className="orbital-intro-rings"><i /><i /><i /><i /></div>
            <div className="orbital-scan-arc" />
            <div className="orbital-comets" aria-hidden="true"><i /><i /><i /><i /></div>
            <div className="orbital-crosshair" aria-hidden="true"><i /><i /></div>
            <div className="orbital-telemetry film-mono" aria-hidden="true"><span>SIGNAL LOCK</span><b>98.6%</b><small>ALT 420KM · SYNC 06</small></div>
            <div className="orbital-diagonal" />
            <ol className="orbital-nodes">
              {projects.map((item) => <li key={item.id}><span>{orderLabel(item.order)}</span><small>{item.name}</small></li>)}
            </ol>
            <div className="orbital-reel" aria-hidden="true">
              <section className="reel-scene reel-scene-map"><span>01 / ORBIT MAP</span><i /><b /></section>
              <section className="reel-scene reel-scene-type"><span>02 / IDENTITY</span><strong>D</strong><i /></section>
              <section className="reel-scene reel-scene-flow"><span>03 / SIGNAL FLOW</span><i /><i /><i /></section>
              <section className="reel-scene reel-scene-ledger"><span>04 / SYSTEM INDEX</span><i /><i /><i /><i /></section>
            </div>
            <div className="orbital-assembly">
              <DanielMark large />
              <strong>DANIEL</strong>
              <span>Orbital Observatory</span>
            </div>
            <div className="orbital-readout film-mono"><span>CAL 06</span><span>ORBIT SYNC</span><span>DNL-01</span></div><div className="orbital-sequence film-mono" aria-hidden="true"><span>01 / CALIBRATE</span><span>02 / SIGNAL LOCK</span><span>03 / ORBIT ONLINE</span></div><div className="orbital-bootlog film-mono" aria-hidden="true"><span>SYS/06 · TELEMETRY LINK ESTABLISHED</span><span>ORBITAL MESH · SYNCHRONIZING</span><span>DNL-01 · VISUAL CHANNEL OPEN</span><strong>{bootProgress}%</strong></div>
          </div>
          <h2 id="boot-title" className="film-mono">{showBoot ? 'Đang khởi tạo đài quan sát quỹ đạo' : 'Quỹ đạo sẵn sàng'}</h2>
          <span className="film-boot-progress" aria-hidden="true" />
        </Chapter>
        <div inert={showBoot}>
          <Blueprint onUnavailable={onUnavailable} />
          <Chapter id="hero" title="hero-title">
            <div className="film-hero-trace" aria-hidden="true"><DanielMark large /></div>
            <div className="film-hero-copy">
              <h1 id="hero-title" className="film-title daniel-wordmark" data-word="DANIEL" tabIndex={-1}><span>DANIEL</span><em>.</em></h1>
              <div className="film-hero-caption">
                <div>
                  <p>Frontend Developer<br />&amp; người xây hệ thống AI.</p>
                  <p className="film-mono hero-location">{profile.location.vi} · Orbital console riêng</p>
                </div>
                <a className="film-button" href="#project-index">Xem dự án <FilmIcon name="downRight" /></a>
              </div>
            </div>
          </Chapter>
          <Chapter id="project-index" title="project-index-title">
            <ProjectIndex projects={projects} onSelect={inspectProject} />
          </Chapter>
          <Chapter id="project-feature" title="project-feature-title">
            <ProjectFeature projects={projects} project={project} onSelect={setProjectId} onOpen={() => openMachine(project.id)} />
          </Chapter>
          <Automation onUnavailable={onUnavailable} />
          <Chapter id="systems" title="systems-title">
            <h2 id="systems-title" className="visually-hidden">Các hệ thống của Daniel</h2>
            <div data-system-ledger>
              <SystemArchive projects={projects} activeProjectId={projectId} onInspectProject={inspectProject} onOpenMachine={openMachine} />
            </div>
          </Chapter>
          <Chapter id="contact" title="contact-title">
            <h2 id="contact-title" className="visually-hidden">Liên hệ Daniel</h2>
            <AboutClosing />
          </Chapter>
        </div>
      </main>
      {dialogProject && <ProjectDialog project={projects.find((item) => item.id === dialogProject)!}
        onClose={() => setDialogProject(null)} />}
    </div>
  );
}

const softwareRendererPattern = /swiftshader|llvmpipe|softpipe|subzero|software|basic render|virgl/i;

function isVeryWeakDevice() {
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  return cores <= 2 || memory <= 2;
}

function hasPerformantWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: true,
      powerPreference: 'low-power',
    });
    if (!context) return false;
    const debugInfo = context.getExtension('WEBGL_debug_renderer_info');
    const rendererName = String(
      (debugInfo
        ? context.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
        : context.getParameter(context.RENDERER)) ?? '',
    );
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return !softwareRendererPattern.test(rendererName);
  } catch {
    return false;
  }
}

function hasCinematicCapability() {
  return !isVeryWeakDevice() && hasPerformantWebGL();
}

export default function App() {
  const [unavailable, setUnavailable] = useState(() => !matchMedia(motionQuery).matches && !hasCinematicCapability());
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia(motionQuery).matches);
  const useFallback = useCallback(() => setUnavailable(true), []);

  useEffect(() => {
    const media = matchMedia(motionQuery);
    const update = () => setReducedMotion(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  if (unavailable || reducedMotion) return <StaticRoute />;
  return <SceneErrorBoundary fallback={<StaticRoute />}><CinematicRoute onUnavailable={useFallback} /></SceneErrorBoundary>;
}
