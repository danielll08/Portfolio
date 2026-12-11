import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import OrbitalIntroCanvas, { auroraColors } from './components/OrbitalIntroCanvas';
import { IntroConstellation } from './components/IntroConstellation';
import { FilmIcon } from './components/FilmIcon';
import { AboutClosing } from './components/AboutClosing';
import { AutomationObservatory, automationSystemPanelId, scrollToAutomationSystemPanel } from './components/AutomationObservatory';
import { ProjectDialog, ProjectFeature, ProjectIndex, orderLabel, projectFeaturePanelId, scrollToProjectFeaturePanel } from './components/CinematicProjects';
import { OrbitalCursor } from './components/OrbitalCursor';
import { InteriorOcean } from './components/InteriorOcean';
import { FishSchool } from './components/FishSchool';
import { LanguageToggle } from './components/LanguageToggle';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { StaticExhibition } from './components/StaticExhibition';
import { SystemArchive } from './components/SystemArchive';
import { useScrollMotionSystem } from './components/useScrollSequence';
import { cinematicChapters } from './content/cinematic';
import { formatCopy, useLanguage } from './content/language';
import { profile } from './content/profile';
import { projects } from './content/projects';
import type { CinematicChapterId, ProjectId } from './content/types';

import { jumpToCinematicShot, useScrollDirector } from './components/scroll-director';
import './styles/scroll-director.css';

const CinematicSignal = lazy(() => import('./scene/CinematicSignal'));
const motionQuery = '(prefers-reduced-motion: reduce)';
const descentChapterIds = [
  'blueprint', 'hero', 'project-index', ...projects.map((project) => projectFeaturePanelId(project.id)),
  'automation', 'systems', 'contact',
] as const;

const directorShotIds = [
  ...descentChapterIds.slice(0, -2), ...projects.map((item) => automationSystemPanelId(item.id)), 'automation-summary',
  'systems', 'contact',
];

const heroSatellites = Array.from({ length: 12 }, (_, index) => ({
  angle: index * 30 + (index % 2 ? 9 : -6),
  radius: 35 + (index % 4) * 5,
  size: 3 + (index % 3),
  delay: -(index * 1.7),
  duration: 18 + (index % 5) * 3.5,
}));

const heroSnow = Array.from({ length: 28 }, (_, index) => ({
  x: (index * 37) % 100,
  y: (index * 53) % 100,
  size: 1.4 + (index % 4) * 0.55,
  drift: ((index % 7) - 3) * 8,
  duration: 15 + (index % 6) * 3,
  delay: -(index * 1.13),
  alpha: 0.18 + (index % 5) * 0.08,
}));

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

function DanielMark() {
  return (
    <span className="daniel-mark" aria-hidden="true">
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

function ChapterRail({ currentChapter, progress, booting, onNavigate }: {
  currentChapter: number;
  progress: number;
  booting: boolean;
  onNavigate(id: CinematicChapterId): void;
}) {
  const { copy, localize } = useLanguage();
  return (
    <nav className="chapter-rail" aria-label={copy.hud.chapterRailAria} inert={booting}>
      <span className="chapter-rail__line" style={{ '--chapter-progress': progress } as CSSProperties} aria-hidden="true" />
      {cinematicChapters.map((chapter, index) => (
        <button
          key={chapter.id}
          type="button"
          data-active={index === currentChapter ? '' : undefined}
          aria-current={index === currentChapter ? 'location' : undefined}
          aria-label={`${orderLabel(chapter.order)} — ${localize(chapter.label)}`}
          onClick={() => onNavigate(chapter.id)}
        >
          <i aria-hidden="true" />
          <span className="film-mono">{orderLabel(chapter.order)}</span>
          <em>{localize(chapter.label)}</em>
        </button>
      ))}
    </nav>
  );
}

function FilmHud({ chapter, booting, progress, onSkip, onNavigate }: {
  chapter: typeof cinematicChapters[number];
  booting: boolean;
  progress: number;
  onSkip(): void;
  onNavigate(id: CinematicChapterId): void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [sound, setSound] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { copy, localize } = useLanguage();

  function followMenuLink(event: MouseEvent<HTMLAnchorElement>, id: CinematicChapterId) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setMenuOpen(false);
    onNavigate(id);
  }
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
        <a className="film-brand" href="#hero" aria-label={copy.hud.brandIntro} onClick={booting ? (event) => { event.preventDefault(); onSkip(); } : undefined}>
          <DanielMark />
          <span>{booting ? 'ORBITAL' : 'DANIEL'}</span>
        </a>
        <nav className="film-hud-nav" aria-label={copy.hud.navAria} inert={booting}>
          <a href="#project-index">{copy.hud.projects}</a>
          <a href="#systems">{copy.hud.systems}</a>
          <a href="#contact">{copy.hud.contact}</a>
        </nav>
        <div className="film-hud-menu" onKeyDown={(event) => {
          if (!menuOpen || event.key !== 'Escape' || event.defaultPrevented) return;
          event.preventDefault();
          setMenuOpen(false);
          menuButton.current?.focus();
        }}>
          <button ref={menuButton} type="button" className="film-hud-menu-button" aria-expanded={menuOpen} aria-controls="film-mobile-nav"
            aria-label={menuOpen ? copy.hud.closeMenu : copy.hud.openMenu} disabled={booting}
            onClick={() => setMenuOpen((open) => !open)}>{copy.hud.menu}</button>
          <nav id="film-mobile-nav" className="film-hud-mobile-menu" aria-label={copy.hud.mobileNavAria} hidden={!menuOpen} inert={booting}>
            {cinematicChapters.filter((item) => item.id !== 'boot').map((item) => (
              <a key={item.id} href={`#${item.id}`} data-active={item.id === chapter.id ? '' : undefined} onClick={(event) => followMenuLink(event, item.id)}>
                <span className="film-mono">{orderLabel(item.order)}</span>
                <strong>{localize(item.label)}</strong>
              </a>
            ))}
          </nav>
        </div>
        <div className="film-hud-language"><LanguageToggle /></div>
        <div className="film-hud-counter">
          <span>{localize(chapter.label)}</span>
          <span>{chapter.totalOrderLabel}</span>
        </div>
      </header>
      <div className="film-hud film-hud--bottom" data-hud-bottom>
        <span className="film-hud-meter" style={{ '--film-progress': progress } as CSSProperties} role="progressbar" aria-label={copy.hud.scrollProgress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} />
        <span className="film-progress-value film-mono" aria-hidden="true">{orderLabel(Math.round(progress * 100))}%</span>
        <span className="film-clock" aria-hidden="true">{orderLabel(Math.floor(elapsed / 60))}:{orderLabel(elapsed % 60)}</span>
        <span className="film-status"><i aria-hidden="true" />3D<span className="film-status-word"> {copy.hud.running}</span></span>
        <button type="button" className="film-sound" aria-label={copy.hud.soundAria} aria-pressed={sound}
          onClick={toggleSound}><FilmIcon name={sound ? 'sound' : 'muted'} /> <span className="film-sound-label">{copy.hud.sound}</span></button>
        {!booting && <a className="film-hud-action" href="#project-index">{copy.hud.projectFiles} <FilmIcon name="downRight" /></a>}
      </div>
    </>
  );
}

function Blueprint({ onUnavailable }: { onUnavailable(): void }) {
  const { copy } = useLanguage();
  return (
    <Chapter id="blueprint" title="blueprint-title">
      <div className="film-blueprint-grid" data-parallax="28" aria-hidden="true" />
      <Suspense fallback={null}><CinematicSignal variant="blueprint" onUnavailable={onUnavailable} /></Suspense>
      <div className="film-blueprint-coordinates film-mono" aria-hidden="true">
        <span>DNL / ORBIT</span><span>SAT 05</span><span>SCAN −13°</span><span>SYNC +Y</span>
      </div>
      <div className="film-blueprint-label">
        <h2 id="blueprint-title" tabIndex={-1}>{copy.blueprint.title}</h2>
      </div>
      <a className="film-next film-mono" href="#hero">{copy.blueprint.next} <FilmIcon name="down" /></a>
    </Chapter>
  );
}

function Automation({ onUnavailable }: { onUnavailable(): void }) {
  const { copy } = useLanguage();
  return (
    <Chapter id="automation" title="automation-title">
      <figure className="automation-diagram" data-automation-flow>
        <div className="automation-canvas" data-parallax="30">
          <Suspense fallback={null}><CinematicSignal variant="flow" onUnavailable={onUnavailable} /></Suspense>
        </div>
        <AutomationObservatory projects={projects} />
      </figure>
      <div id="automation-summary" className="film-automation-intro">
        <h2 id="automation-title">{copy.automation.title}</h2>
      </div>
    </Chapter>
  );
}

function StaticRoute() {
  const [active, setActive] = useState<ProjectId>(projects[0].id);
  const [inspected, setInspected] = useState<ProjectId | null>(null);
  const { copy } = useLanguage();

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
      <header className="static-hud" aria-label={copy.fallback.utilityAria}>
        <span className="static-hud__brand">DANIEL</span>
        <LanguageToggle />
      </header>
      <a className="skip-link" href="#system-archive">{copy.fallback.skipToArchive}</a>
      <StaticExhibition projects={projects} activeProjectId={active} onSelectProject={setActive} />
      <SystemArchive projects={projects} activeProjectId={active} onInspectProject={inspect}
        onOpenMachine={(projectId) => { setActive(projectId); setInspected(projectId); }} />
      <AboutClosing />
      {inspected && <ProjectDialog project={projects.find((project) => project.id === inspected)!}
        onClose={() => setInspected(null)} />}
    </main>
  );
}

function restoringNavigation() {
  const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  return entry?.type === 'reload' || entry?.type === 'back_forward';
}

function CinematicRoute({ onUnavailable }: { onUnavailable(): void }) {
  useScrollMotionSystem();
  const [showBoot, setShowBoot] = useState(() => (window.location.hash === '' || window.location.hash === '#boot') && !restoringNavigation());
  const [currentChapter, setCurrentChapter] = useState(0);
  const [progress, setProgress] = useState(0);
  const [projectId, setProjectId] = useState<ProjectId>(projects[0].id);
  const [dialogProject, setDialogProject] = useState<ProjectId | null>(null);
  const restorePosition = useRef(restoringNavigation());
  const afterBoot = useRef<{ id: CinematicChapterId; headingId?: string }>({ id: 'hero' });
  const { copy, localize } = useLanguage();
  const project = projects.find((item) => item.id === projectId)!;

  useScrollDirector(directorShotIds, showBoot, !!dialogProject);

  const goToChapter = useCallback((id: CinematicChapterId, headingId?: string) => {
    const target = document.getElementById(id);
    setCurrentChapter(cinematicChapters.findIndex((chapter) => chapter.id === id));
    if (!jumpToCinematicShot(id)) target?.scrollIntoView({ behavior: 'instant' });
    if (headingId) document.getElementById(headingId)?.focus({ preventScroll: true });
  }, []);

  function navigateFromMenu(id: CinematicChapterId) {
    const hash = `#${id}`;
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    goToChapter(id);
    const heading = document.getElementById(id)?.querySelector<HTMLElement>('h2:not(.visually-hidden)');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  const skipIntro = useCallback(() => {
    afterBoot.current = { id: 'hero', headingId: 'hero-title' };
    restorePosition.current = false;
    setShowBoot(false);
  }, []);

  useEffect(() => {
    if (!showBoot) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        skipIntro();
      }
    }

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [showBoot, skipIntro]);

  const completeIntro = useCallback(() => {
    const focused = document.activeElement;
    const focusRemoved = focused?.hasAttribute('data-skip-intro');
    afterBoot.current = { id: 'hero', headingId: focusRemoved ? 'hero-title' : undefined };
    restorePosition.current = false;
    setShowBoot(false);
  }, []);

  useLayoutEffect(() => {
    if (showBoot || restorePosition.current) return;
    const hash = window.location.hash.slice(1);
    const featureProject = projects.find((item) => projectFeaturePanelId(item.id) === hash);
    if (featureProject) {
      setProjectId(featureProject.id);
      scrollToProjectFeaturePanel(featureProject.id, 'instant', false);
      return;
    }
    const automationProject = projects.find((item) => automationSystemPanelId(item.id) === hash);
    if (automationProject) {
      scrollToAutomationSystemPanel(automationProject.id, 'instant', false);
      return;
    }
    if (hash === 'system-archive' || hash === 'automation-summary') {
      jumpToCinematicShot(hash);
      return;
    }
    const requested = cinematicChapters.find(({ id }) => id === hash && id !== 'boot');
    if (requested && !afterBoot.current.headingId) {
      goToChapter(requested.id);
      return;
    }
    goToChapter(afterBoot.current.id, afterBoot.current.headingId);
  }, [goToChapter, showBoot]);

  useEffect(() => {
    const nodes = cinematicChapters.map(({ id }) => document.getElementById(id));
    const parallaxNodes = [...document.querySelectorAll<HTMLElement>('[data-parallax]')];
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
      for (const node of parallaxNodes) {
        const rect = node.getBoundingClientRect();
        const distance = (rect.top + rect.height / 2 - window.innerHeight / 2) / Math.max(1, window.innerHeight);
        node.style.setProperty('--parallax', (distance * Number(node.dataset.parallax ?? 0)).toFixed(2));
      }
      const heroNode = document.getElementById('hero');
      if (heroNode) {
        const heroRect = heroNode.getBoundingClientRect();
        const heroCopy = heroNode.querySelector<HTMLElement>('.film-hero-copy');
        let copyBottom = 0;
        for (let node: HTMLElement | null = heroCopy; node && node !== heroNode; node = node.offsetParent as HTMLElement | null) copyBottom += node.offsetTop;
        if (heroCopy) copyBottom += heroCopy.offsetHeight;
        const copyRoom = heroCopy ? Math.max(0, heroNode.clientHeight - copyBottom - 24) : Infinity;
        const exitShift = Math.max(0, Math.min(window.innerHeight * 0.26, copyRoom, (window.innerHeight - heroRect.bottom) * 0.52));
        const exitProgress = Math.max(0, Math.min(1, exitShift / Math.max(1, window.innerHeight * 0.26)));
        heroNode.style.setProperty('--hero-exit-y', `${exitShift.toFixed(2)}px`);
        heroNode.style.setProperty('--hero-exit-scale', (1 - exitProgress * 0.04).toFixed(4));
        heroNode.style.setProperty('--hero-exit-opacity', (1 - exitProgress * 0.42).toFixed(3));
        heroNode.style.setProperty('--hero-exit-blur', `${(exitProgress * 3.8).toFixed(2)}px`);
        heroNode.style.setProperty('--hero-instrument-opacity', (1 - exitProgress * 0.3).toFixed(3));
        heroNode.style.setProperty('--hero-instrument-blur', `${(exitProgress * 2.1).toFixed(2)}px`);
      }
      const active = document.activeElement;
      if (active instanceof HTMLElement && /^(?:hero|blueprint)-title$|^project-feature-title(?:-|$)/.test(active.id)) {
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
    const nodes = [...document.querySelectorAll<HTMLElement>('[data-cinematic-chapter]')];
    if (!('IntersectionObserver' in window)) {
      nodes.forEach((node) => node.setAttribute('data-inview', ''));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) entry.target.setAttribute('data-inview', '');
      }
    }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [showBoot]);

  function inspectProject(id: ProjectId) {
    setProjectId(id);
    requestAnimationFrame(() => scrollToProjectFeaturePanel(id, 'instant', true));
  }

  function openMachine(id: ProjectId) {
    setProjectId(id);
    setDialogProject(id);
  }

  return (
    <div data-cinematic-shell data-scroll-director={!showBoot && !dialogProject ? '' : undefined} data-active-chapter={cinematicChapters[currentChapter].id} data-booting={showBoot ? '' : undefined} className="cinematic-shell" style={auroraColors}>
      <InteriorOcean chapterIds={descentChapterIds} />
      <FishSchool booting={showBoot} />
      <IntroConstellation />
      <OrbitalCursor />
      <FilmHud chapter={cinematicChapters[currentChapter]} progress={progress} booting={showBoot} onSkip={skipIntro} onNavigate={navigateFromMenu} />
      <ChapterRail currentChapter={currentChapter} progress={progress} booting={showBoot} onNavigate={navigateFromMenu} />
      {showBoot && (
        <button type="button" className="intro-skip-control" data-skip-intro onClick={skipIntro}>
          {copy.hud.skipIntro} <FilmIcon name="downRight" />
        </button>
      )}
      <main>
        <Chapter id="boot" title="boot-title">
          <h2 id="boot-title" className="visually-hidden">{copy.intro.bootTitle}</h2>
          {showBoot ? <OrbitalIntroCanvas onComplete={completeIntro} onUnavailable={onUnavailable} /> : (
            <a className="film-button" href="#blueprint" onClick={(event) => {
              event.preventDefault();
              history.replaceState(null, '', '#boot');
              window.scrollTo({ top: 0, behavior: 'instant' });
              setShowBoot(true);
              requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-skip-intro]')?.focus());
            }}>{copy.intro.replay} <FilmIcon name="upRight" /></a>
          )}
        </Chapter>
        <div inert={showBoot}>
          <Blueprint onUnavailable={onUnavailable} />
          <Chapter id="hero" title="hero-title">
            <div className="hero-observatory" aria-hidden="true">
              <div className="hero-depth-haze"><i /><i /><i /></div>
              <div className="hero-godrays"><i /><i /><i /></div>
              <div className="hero-instrument-stage" data-parallax="-86">
                <div className="film-hero-orbit">
                  <Suspense fallback={null}><CinematicSignal variant="blueprint" onUnavailable={onUnavailable} /></Suspense>
                </div>
                <div className="hero-instrument-glow" />
                <div className="hero-orbit-ring hero-orbit-ring--outer"><i /></div>
                <div className="hero-orbit-ring hero-orbit-ring--middle"><i /></div>
                <div className="hero-orbit-ring hero-orbit-ring--inner"><i /></div>
                <div className="hero-scan-sweep" />
                <div className="hero-satellites">
                  {heroSatellites.map((satellite, index) => <i key={index} style={{
                    '--satellite-angle': `${satellite.angle}deg`,
                    '--satellite-radius': `${satellite.radius}%`,
                    '--satellite-size': `${satellite.size}px`,
                    '--satellite-delay': `${satellite.delay}s`,
                    '--satellite-duration': `${satellite.duration}s`,
                  } as CSSProperties} />)}
                </div>
              </div>
              <div className="hero-marine-snow">
                {heroSnow.map((mote, index) => <i key={index} style={{
                  '--mote-x': `${mote.x}%`,
                  '--mote-y': `${mote.y}%`,
                  '--mote-size': `${mote.size}px`,
                  '--mote-drift': `${mote.drift}px`,
                  '--mote-duration': `${mote.duration}s`,
                  '--mote-delay': `${mote.delay}s`,
                  '--mote-alpha': mote.alpha,
                } as CSSProperties} />)}
              </div>
            </div>
            <div className="film-hero-copy">
              <h1 id="hero-title" className="film-title daniel-wordmark" data-word="DANIEL" tabIndex={-1}><span>DANIEL</span><em>.</em></h1>
              <div className="film-hero-caption">
                <div>
                  <p>{copy.hero.roleTop}<br />{copy.hero.roleBottom}</p>
                  <p className="film-mono hero-location">{localize(profile.location)} · {copy.hero.privateConsole}</p>
                  <p className="hero-thesis">{localize(profile.positioning)}</p>
                </div>
                <div className="hero-action-row">
                  <a className="film-button hero-view-work" href="#project-index" data-cursor={copy.cursor.openProject}>{copy.hero.viewProjects} <FilmIcon name="downRight" /></a>
                  <span className="hero-action-meta film-mono">{formatCopy(copy.projects.indexSystems, { count: orderLabel(projects.length) })}</span>
                </div>
              </div>
              <div className="hero-tech-belt" aria-label={copy.hero.technologyAria}>
                <span className="hero-tech-label film-mono">{copy.hero.technologyLabel}</span>
                <div className="hero-tech-track">
                  {[false, true].map((duplicate) => (
                    <ul key={String(duplicate)} aria-hidden={duplicate || undefined}>
                      {[...new Set(projects.flatMap((item) => item.technologies))].map((technology) => (
                        <li key={technology}>{technology}</li>
                      ))}
                    </ul>
                  ))}
                </div>
              </div>
            </div>
          </Chapter>
          <Chapter id="project-index" title="project-index-title">
            <ProjectIndex projects={projects} onSelect={inspectProject} />
          </Chapter>
          <Chapter id="project-feature" title="project-feature-title">
            <ProjectFeature projects={projects} project={project} onSelect={setProjectId} onOpen={openMachine} />
          </Chapter>
          <Automation onUnavailable={onUnavailable} />
          <Chapter id="systems" title="systems-title">
            <h2 id="systems-title" className="visually-hidden">{copy.hero.systemsTitle}</h2>
            <div data-system-ledger>
              <SystemArchive projects={projects} activeProjectId={projectId} onInspectProject={inspectProject} onOpenMachine={openMachine} />
            </div>
          </Chapter>
          <Chapter id="contact" title="contact-title">
            <h2 id="contact-title" className="visually-hidden">{copy.hero.contactTitle}</h2>
            <AboutClosing cinematic />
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
