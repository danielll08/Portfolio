import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, MouseEvent, ReactNode } from 'react';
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
import { jumpToCinematicShot, useScrollDirector } from './components/scroll-director';
import { useScrollMotionSystem } from './components/useScrollSequence';
import { cinematicChapters } from './content/cinematic';
import { formatCopy, useLanguage } from './content/language';
import { profile } from './content/profile';
import { projects } from './content/projects';
import type { CinematicChapterId, ProjectId } from './content/types';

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

const quickChapters = ['project-index', 'systems', 'contact'] as const;

function followLink(event: MouseEvent<HTMLAnchorElement>, navigate: () => void) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const { hash } = event.currentTarget;
  if (window.location.hash !== hash) window.history.pushState(null, '', hash);
  navigate();
}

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

function FilmHud({ chapter, booting, progress, onNavigate }: {
  chapter: typeof cinematicChapters[number];
  booting: boolean;
  progress: number;
  onNavigate(id: CinematicChapterId): void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [sound, setSound] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const lastSoundChapter = useRef(chapter.order);
  const { copy } = useLanguage();
  const { chapters } = copy.hud;
  const next = cinematicChapters[chapter.order]?.id ?? 'hero';

  useEffect(() => {
    if (!menuOpen) return;
    function closeOutside(event: Event) {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) setMenuOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      setMenuOpen(false);
      menuButton.current?.focus({ preventScroll: true });
    }
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [menuOpen]);

  function followChapter(id: CinematicChapterId) {
    return (event: MouseEvent<HTMLAnchorElement>) => followLink(event, () => {
      setMenuOpen(false);
      onNavigate(id);
    });
  }

  function handleMenuKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!menuOpen || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    const links = [...event.currentTarget.querySelectorAll('a')];
    const index = links.findIndex((link) => link === document.activeElement);
    let nextLink: HTMLAnchorElement;
    switch (event.key) {
      case 'Home': nextLink = links[0]; break;
      case 'End': nextLink = links[links.length - 1]; break;
      case 'ArrowDown': nextLink = links[(index + 1) % links.length]; break;
      case 'ArrowUp': nextLink = links[index > 0 ? index - 1 : links.length - 1]; break;
      default: return;
    }
    event.preventDefault();
    nextLink.focus();
  }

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
      <header className="film-hud film-hud--top" data-hud-top inert={booting}>
        <a className="film-brand" href="#hero" aria-label={copy.hud.brandIntro} onClick={followChapter('hero')}>
          <DanielMark />
          <span>DANIEL</span>
        </a>
        <nav className="film-hud-nav" aria-label={copy.hud.navAria}>
          {quickChapters.map((id) => (
            <a key={id} href={`#${id}`} aria-current={id === chapter.id ? 'location' : undefined} onClick={followChapter(id)}>{chapters[id]}</a>
          ))}
        </nav>
        <div className="film-hud-counter">
          <span>{chapters[chapter.id]}</span>
          <span>{chapter.totalOrderLabel}</span>
        </div>
        <div className="film-hud-language"><LanguageToggle /></div>
        <div className="film-hud-menu" ref={menu} onKeyDown={handleMenuKey}>
          <button ref={menuButton} type="button" className="film-hud-menu-button" aria-expanded={menuOpen} aria-controls="film-mobile-nav"
            aria-label={menuOpen ? copy.hud.closeMenu : copy.hud.openMenu} onClick={() => setMenuOpen((open) => !open)}>
            <span className="film-menu-glyph" aria-hidden="true" />
            {menuOpen ? copy.common.close : copy.hud.menu}
          </button>
          <nav id="film-mobile-nav" className="film-hud-mobile-menu" data-native-scroll aria-label={copy.hud.chaptersAria} hidden={!menuOpen}>
            {cinematicChapters.map((item) => (
              <a key={item.id} href={`#${item.id}`} aria-current={item.id === chapter.id ? 'location' : undefined}
                onClick={followChapter(item.id)}>
                <span className="film-mono">{orderLabel(item.order)}</span>
                <strong>{chapters[item.id]}</strong>
                <FilmIcon name={item.order < chapter.order ? 'upRight' : 'downRight'} />
              </a>
            ))}
          </nav>
        </div>
      </header>
      <div className="film-hud film-hud--bottom" data-hud-bottom inert={booting}>
        <span className="film-hud-meter" style={{ '--film-progress': progress } as CSSProperties} role="progressbar" aria-label={copy.hud.scrollProgress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} />
        <span className="film-progress-value film-mono" aria-hidden="true">{orderLabel(Math.round(progress * 100))}%</span>
        <span className="film-clock" aria-hidden="true">{orderLabel(Math.floor(elapsed / 60))}:{orderLabel(elapsed % 60)}</span>
        <span className="film-status"><i aria-hidden="true" />3D<span className="film-status-word"> {copy.hud.running}</span></span>
        <button type="button" className="film-sound" aria-label={copy.hud.soundAria} aria-pressed={sound}
          onClick={toggleSound}><FilmIcon name={sound ? 'sound' : 'muted'} /> <span className="film-sound-label">{copy.hud.sound}</span></button>
        <a className="film-hud-action" href={`#${next}`} onClick={followChapter(next)}>{chapters[next]} <FilmIcon name={chapter.id === 'contact' ? 'upRight' : 'down'} /></a>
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

// The chart and its HTML links use the same 600-unit coordinate space.
const stationColumns = [216, 407, 191, 384, 223, 336];
const soundings = projects.map((project, index) => ({
  project,
  x: stationColumns[index],
  y: 75 + index * 450 / (projects.length - 1),
}));

// Project a ribbon around the descent path once, not on each scroll frame.
const currentLines = Array.from({ length: 36 }, (_, index) => {
  const t = index / 35;
  const points = soundings.map(({ x, y }, i) => ({
    x: x + Math.round((300 - x) * t * (i % 2 ? 0.84 : 0.58)),
    y: y + Math.round(Math.sin(t * Math.PI + i) * t * 52),
  }));
  return points.map(({ x, y }, i) => {
    const previous = points[i - 1];
    const bend = Math.round(69 - t * 34);
    return previous ? `C${previous.x} ${previous.y + bend} ${x} ${y - bend} ${x} ${y}` : `M${x} ${y}`;
  }).join(' ');
});

const sonarChart = (
  <svg className="hero-observatory" aria-hidden="true" viewBox="0 0 600 600" preserveAspectRatio="none" fill="none">
    <defs>
      <linearGradient id="current-light" x1="0" y1="0" x2="1" y2="0.12">
        <stop stopColor="#d8f5ff" />
        <stop offset=".24" stopColor="#6fc8ff" />
        <stop offset=".56" stopColor="#397fb9" stopOpacity=".38" />
        <stop offset=".85" stopColor="#6fc8ff" />
        <stop offset="1" stopColor="#edfaff" />
      </linearGradient>
      <linearGradient id="sounding-axis" gradientUnits="userSpaceOnUse" x1="300" y1="0" x2="300" y2="600">
        <stop stopColor="#6fc8ff" stopOpacity="0" />
        <stop offset=".45" stopColor="#6fc8ff" />
        <stop offset="1" stopColor="#6fc8ff" stopOpacity="0" />
      </linearGradient>
    </defs>
    <g className="hero-sonar-field" stroke="url(#sounding-axis)">
      <path d="M300 0v600" />
      <path d="M295 0v600" strokeDasharray="1 9" strokeWidth="5" />
      <ellipse cx="300" cy="300" rx="233" ry="266" strokeDasharray="1 9" />
      <ellipse cx="300" cy="300" rx="253" ry="282" strokeDasharray="40 8 2 9 125 52" />
    </g>
    <g stroke="url(#current-light)" className="hero-sonar-rings">
      {soundings.map(({ x, y }) => (
        <g key={y} transform={`translate(300 ${y}) skewY(-6)`}>
          <ellipse rx={Math.abs(x - 300) + 52} ry="48" strokeDasharray="2 6" />
          <ellipse rx={Math.abs(x - 300) + 26} ry="36" />
          <ellipse rx={Math.abs(x - 300)} ry="27" />
        </g>
      ))}
    </g>
    <g className="hero-current" stroke="url(#current-light)">
      {currentLines.map((path, i) => <path key={i} d={path} />)}
    </g>
    <path className="hero-route" stroke="url(#current-light)" pathLength="1" d={currentLines[0]} />
  </svg>
);

function HeroMap({ onSelect }: { onSelect(id: ProjectId): void }) {
  const { copy } = useLanguage();
  return (
    <nav className="hero-instrument-stage" aria-label={copy.hero.mapAria}>
      {sonarChart}
      {soundings.map(({ project, x, y }) => (
        <a key={project.id} className="hero-map-link" href={`#${projectFeaturePanelId(project.id)}`}
          style={{ '--station-x': `${x / 6}%`, '--station-y': `${y / 6}%` } as CSSProperties}
          aria-label={formatCopy(copy.projects.jumpToProject, { name: project.name })}
          onClick={(event) => followLink(event, () => onSelect(project.id))}>
          <span className="hero-map-index film-mono">{orderLabel(project.order)}</span>
          <span className="hero-map-name">{project.name}</span>
          <i aria-hidden="true" />
        </a>
      ))}
    </nav>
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

  function navigateToChapter(id: CinematicChapterId) {
    goToChapter(id);
    const section = document.getElementById(id);
    const target = section?.querySelector<HTMLElement>(
      id === 'project-feature' ? '[data-sequence-focus]' : 'h1, h2:not(.visually-hidden), button, a[href]',
    );
    if (target) {
      if (target.matches('h1, h2')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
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
      <FilmHud chapter={cinematicChapters[currentChapter]} progress={progress} booting={showBoot} onNavigate={navigateToChapter} />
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
            <div className="film-hero-copy clear-water-stage">
              <h1 id="hero-title" className="film-title daniel-wordmark" tabIndex={-1}>DANIEL<em>.</em></h1>
              <div className="film-hero-caption">
                <p className="film-mono hero-location">{localize(profile.location)}</p>
                <p className="hero-statement">{copy.hero.roleTop}<br />{copy.hero.roleBottom}</p>
                <a className="film-button hero-view-work" href="#project-index"
                  onClick={(event) => followLink(event, () => navigateToChapter('project-index'))}>
                  {formatCopy(copy.hero.viewProjects, { count: projects.length })} <FilmIcon name="down" />
                </a>
              </div>
            </div>
            <HeroMap onSelect={inspectProject} />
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
