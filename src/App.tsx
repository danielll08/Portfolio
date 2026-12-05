import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { AboutClosing } from './components/AboutClosing';
import { GalleryWayfinding } from './components/GalleryWayfinding';
import { MachineModePanel } from './components/MachineModePanel';
import { MuseumLabel } from './components/MuseumLabel';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { StaticExhibition } from './components/StaticExhibition';
import type { SystemArchiveProps } from './components/system-archive-contract';
import { projects } from './content/projects';
import type { ProjectId, QualityTier } from './content/types';
import { defaultSceneState, type SceneState } from './scene/scene-contract';

const AtriumScene = lazy(() => import('./scene/AtriumScene').then((module) => ({ default: module.AtriumScene })));

type SystemArchiveModule = { SystemArchive: ComponentType<SystemArchiveProps> };
const systemArchiveLoaders = import.meta.glob<SystemArchiveModule>('./components/SystemArchive.tsx');
const systemArchiveLoader = systemArchiveLoaders['./components/SystemArchive.tsx'];
const SystemArchiveLazy = systemArchiveLoader
  ? lazy(() => systemArchiveLoader().then((module) => ({ default: module.SystemArchive })))
  : null;

function ensureAtriumFavicon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#010402"/><path d="M14 32h36" stroke="#52ff9a" stroke-width="3" stroke-linecap="round"/><path d="M32 14v36" stroke="#52ff9a" stroke-width="3" stroke-linecap="round" opacity=".72"/><rect x="20" y="20" width="24" height="24" fill="none" stroke="#e9f0e6" stroke-width="2"/></svg>`;
  const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.type = 'image/svg+xml';
  link.href = href;
}

function canUseWebGL() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) ||
          canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true })),
    );
  } catch {
    return false;
  }
}

function hasReducedMotionPreference() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function deviceMemory() {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
}

function isLowPowerDevice() {
  if (typeof navigator === 'undefined') return false;
  const memory = deviceMemory();
  return (typeof memory === 'number' && memory <= 2) || (navigator.hardwareConcurrency ?? 8) <= 2;
}

function qualityForViewport(): QualityTier {
  if (typeof window === 'undefined') return 'medium';
  if (window.innerWidth < 760) return 'low';
  const memory = deviceMemory();
  if ((typeof memory === 'number' && memory <= 4) || (navigator.hardwareConcurrency ?? 8) <= 4) return 'medium';
  return 'high';
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function smootherstep(value: number) {
  const x = clamp(value, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

function pacedJourneyProgress(rawProgress: number) {
  const progress = clamp(rawProgress, 0, projects.length);
  if (progress >= projects.length) return projects.length;
  const segment = Math.floor(progress);
  const local = progress - segment;
  const transitionStart = 0.32;
  const transitionEnd = 0.72;
  if (local <= transitionStart) return segment;
  if (local >= transitionEnd) return segment + 1;
  return segment + smootherstep((local - transitionStart) / (transitionEnd - transitionStart));
}

function formatElapsed(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `T+${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

const totalMachineSteps = projects.reduce((total, project) => total + project.machine.length, 0);

export default function App() {
  const [sceneState, setSceneState] = useState<SceneState>(() => ({
    ...defaultSceneState,
    quality: qualityForViewport(),
    reducedMotion: hasReducedMotionPreference(),
  }));

  const activeIndex = Math.max(
    projects.findIndex((project) => project.id === sceneState.activeProjectId),
    0,
  );
  const activeProject = projects[activeIndex];
  const webglAvailable = useMemo(canUseWebGL, []);
  const lowPower = useMemo(isLowPowerDevice, []);
  const useStaticExhibition = !webglAvailable || lowPower || sceneState.reducedMotion;
  const galleryRef = useRef<HTMLElement>(null);
  const machineWasOpenRef = useRef(false);
  const machineAnchorRef = useRef<number | null>(null);
  const machineCloseFocusRef = useRef<'trigger' | 'none'>('none');
  const bootSkipRef = useRef<HTMLButtonElement>(null);
  const bootStartedAtRef = useRef(Date.now());
  const [bootPhase, setBootPhase] = useState<'active' | 'closing' | 'done'>('active');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const bootVisible = !useStaticExhibition && bootPhase !== 'done';

  const finishBoot = useCallback(() => {
    setBootPhase((current) => (current === 'active' ? 'closing' : current));
  }, []);

  const measureRunway = useCallback(() => {
    const gallery = galleryRef.current;
    if (!gallery) return null;
    const rect = gallery.getBoundingClientRect();
    const scrollable = Math.max(rect.height - window.innerHeight, 1);
    return {
      top: rect.top + window.scrollY,
      scrollable,
    };
  }, []);

  const scrollToProjectRoom = useCallback(
    (projectId: ProjectId, behavior: ScrollBehavior = 'instant') => {
      const index = Math.max(projects.findIndex((project) => project.id === projectId), 0);
      const metrics = measureRunway();
      if (!metrics) return window.scrollY;
      const target = metrics.top + metrics.scrollable * ((index + 1) / projects.length);
      window.scrollTo({ top: target, behavior });
      return target;
    },
    [measureRunway],
  );

  const selectProject = useCallback(
    (projectId: ProjectId) => {
      if (!useStaticExhibition) scrollToProjectRoom(projectId);
      machineCloseFocusRef.current = 'none';
      machineAnchorRef.current = null;
      const projectIndex = projects.findIndex((project) => project.id === projectId);
      setSceneState((current) => ({
        ...current,
        activeProjectId: projectId,
        journeyProgress: projectIndex >= 0 ? projectIndex + 1 : current.journeyProgress,
        scrollProgress: projectIndex >= 0 ? (projectIndex + 1) / projects.length : current.scrollProgress,
        machineOpen: false,
        machineStep: 0,
        entered: true,
      }));
    },
    [scrollToProjectRoom, useStaticExhibition],
  );

  const scrollStaticProjectIntoView = useCallback(
    (projectId: ProjectId) => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          document.getElementById(`project-${projectId}`)?.scrollIntoView({
            behavior: sceneState.reducedMotion ? 'instant' : 'smooth',
            block: 'start',
          });
        });
      });
    },
    [sceneState.reducedMotion],
  );

  const enterGallery = useCallback(() => {
    selectProject('control-desk');
  }, [selectProject]);

  const openMachine = useCallback(
    (projectId?: ProjectId) => {
      const projectIdToOpen = projectId ?? activeProject.id;
      if (useStaticExhibition) {
        selectProject(projectIdToOpen);
        scrollStaticProjectIntoView(projectIdToOpen);
        return;
      }

      const targetScroll = projectId ? scrollToProjectRoom(projectIdToOpen) : window.scrollY;
      machineAnchorRef.current = targetScroll;
      setSceneState((current) => ({
        ...current,
        activeProjectId: projectIdToOpen,
        machineOpen: true,
        machineStep: projectId && projectId !== current.activeProjectId ? 0 : current.machineStep,
        entered: true,
      }));
    },
    [activeProject.id, scrollToProjectRoom, scrollStaticProjectIntoView, selectProject, useStaticExhibition],
  );

  const closeMachine = useCallback(() => {
    machineCloseFocusRef.current = 'trigger';
    machineAnchorRef.current = null;
    setSceneState((current) => ({ ...current, machineOpen: false }));
  }, []);

  const setMachineStep = useCallback((step: number) => {
    setSceneState((current) => {
      const project = projects.find((candidate) => candidate.id === current.activeProjectId) ?? projects[0];
      const maxStep = project.machine.length - 1;
      return { ...current, machineStep: Math.min(Math.max(step, 0), maxStep) };
    });
  }, []);

  const stepMachine = useCallback((direction: -1 | 1) => {
    setSceneState((current) => {
      const project = projects.find((candidate) => candidate.id === current.activeProjectId) ?? projects[0];
      const maxStep = project.machine.length - 1;
      return { ...current, machineStep: Math.min(Math.max(current.machineStep + direction, 0), maxStep) };
    });
  }, []);

  const stepProject = useCallback(
    (direction: -1 | 1) => {
      const nextIndex = (activeIndex + direction + projects.length) % projects.length;
      selectProject(projects[nextIndex].id);
    },
    [activeIndex, selectProject],
  );

  useEffect(() => {
    if (useStaticExhibition) setBootPhase('done');
  }, [useStaticExhibition]);

  useEffect(() => {
    if (bootPhase === 'active') {
      bootSkipRef.current?.focus({ preventScroll: true });
      const timeout = window.setTimeout(finishBoot, 620);
      return () => window.clearTimeout(timeout);
    }
    if (bootPhase === 'closing') {
      const timeout = window.setTimeout(() => setBootPhase('done'), 240);
      return () => window.clearTimeout(timeout);
    }
    return undefined;
  }, [bootPhase, finishBoot]);

  useEffect(() => {
    if (useStaticExhibition) return undefined;
    const updateElapsed = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - bootStartedAtRef.current) / 1000)));
    };
    updateElapsed();
    const interval = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(interval);
  }, [useStaticExhibition]);

  useEffect(() => {
    ensureAtriumFavicon();
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateReducedMotion = () => {
      setSceneState((current) =>
        current.reducedMotion === media.matches ? current : { ...current, reducedMotion: media.matches },
      );
    };
    updateReducedMotion();
    media.addEventListener('change', updateReducedMotion);
    return () => media.removeEventListener('change', updateReducedMotion);
  }, []);

  useEffect(() => {
    const updateQuality = () => {
      const quality = qualityForViewport();
      setSceneState((current) => (current.quality === quality ? current : { ...current, quality }));
    };
    updateQuality();
    window.addEventListener('resize', updateQuality);
    return () => window.removeEventListener('resize', updateQuality);
  }, []);

  useEffect(() => {
    if (useStaticExhibition) return undefined;

    let frame = 0;
    const updateJourney = () => {
      frame = 0;
      const gallery = galleryRef.current;
      if (!gallery) return;
      const rect = gallery.getBoundingClientRect();
      const scrollable = Math.max(rect.height - window.innerHeight, 1);
      const scrollProgress = clamp(-rect.top / scrollable, 0, 1);
      const rawJourneyProgress = scrollProgress * projects.length;
      const journeyProgress = pacedJourneyProgress(rawJourneyProgress);
      const nearestIndex = clamp(Math.floor(journeyProgress + 0.08) - 1, 0, projects.length - 1);
      const nearestProject = projects[nearestIndex];
      const entered = rawJourneyProgress > 0.18;

      setSceneState((current) => {
        let machineOpen = current.machineOpen;
        if (machineOpen) {
          const anchor = machineAnchorRef.current ?? window.scrollY;
          // Machine mode is a pinned inspection moment: deliberate scrolling past
          // a small threshold closes it and returns the visitor to the cinematic runway.
          if (Math.abs(window.scrollY - anchor) > 96) {
            machineCloseFocusRef.current = 'none';
            machineOpen = false;
            machineAnchorRef.current = null;
          }
        }

        const activeProjectId = machineOpen ? current.activeProjectId : nearestProject.id;
        const nextEntered = machineOpen ? true : entered;
        if (
          Math.abs(current.journeyProgress - journeyProgress) < 0.001 &&
          Math.abs(current.scrollProgress - scrollProgress) < 0.001 &&
          current.activeProjectId === activeProjectId &&
          current.machineOpen === machineOpen &&
          current.entered === nextEntered
        ) {
          return current;
        }

        return {
          ...current,
          journeyProgress,
          scrollProgress,
          activeProjectId,
          machineOpen,
          entered: nextEntered,
        };
      });
    };

    const requestUpdate = () => {
      if (frame === 0) frame = window.requestAnimationFrame(updateJourney);
    };

    updateJourney();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
    };
  }, [useStaticExhibition]);

  useEffect(() => {
    const machineWasOpen = machineWasOpenRef.current;
    machineWasOpenRef.current = sceneState.machineOpen;
    if (!machineWasOpen || sceneState.machineOpen || useStaticExhibition) return;

    if (machineCloseFocusRef.current !== 'trigger') {
      const activeElement = document.activeElement;
      if (
        activeElement instanceof HTMLElement &&
        activeElement.closest('.museum-label.is-room .museum-actions .primary-action')
      ) {
        activeElement.blur();
      }
      return;
    }
    machineCloseFocusRef.current = 'none';

    const trigger = document.querySelector<HTMLButtonElement>(
      '.museum-label.is-room .museum-actions .primary-action',
    );
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const isInViewport = rect.bottom >= 0 && rect.right >= 0 && rect.top <= window.innerHeight && rect.left <= window.innerWidth;
    if (isInViewport) trigger.focus({ preventScroll: true });
  }, [sceneState.machineOpen, useStaticExhibition]);

  useEffect(() => {
    if (useStaticExhibition) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      const gallery = galleryRef.current;
      if (!gallery) return;

      const galleryBounds = gallery.getBoundingClientRect();
      if (galleryBounds.bottom < Math.min(galleryBounds.height, window.innerHeight) - 1) return;

      const target = event.target instanceof Element ? event.target : null;
      if (target && target !== document.body && target !== document.documentElement && !gallery.contains(target)) return;

      if (event.key === 'Escape' && sceneState.machineOpen) {
        event.preventDefault();
        closeMachine();
        return;
      }

      if (target?.closest('input, textarea, select, [contenteditable]')) return;

      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (sceneState.machineOpen) {
        if (event.key.toLowerCase() === 'm') {
          event.preventDefault();
          closeMachine();
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          stepMachine(1);
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          stepMachine(-1);
        }
        return;
      }

      if (event.key.toLowerCase() === 'm') {
        event.preventDefault();
        openMachine();
      } else if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault();
        stepProject(1);
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        stepProject(-1);
      } else if (target?.closest('button, a')) {
        if (event.key === 'Enter' && target.closest('.museum-label.is-room .museum-actions .primary-action')) {
          event.preventDefault();
          openMachine();
        }
        return;
      } else if (event.key === 'Enter') {
        event.preventDefault();
        openMachine();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeMachine, openMachine, sceneState.machineOpen, stepMachine, stepProject, useStaticExhibition]);

  const inspectProject = useCallback(
    (projectId: ProjectId) => {
      selectProject(projectId);

      if (useStaticExhibition) {
        scrollStaticProjectIntoView(projectId);
        return;
      }

      const focusAtriumControl = () => {
        const gallery = galleryRef.current;
        const wayfindingControl = gallery?.querySelector<HTMLElement>(`.wayfinding-button[data-project-id="${projectId}"]`);
        const wayfindingRect = wayfindingControl?.getBoundingClientRect();
        const wayfindingContainer = wayfindingControl?.closest('.wayfinding-scroll');
        const containerRect = wayfindingContainer?.getBoundingClientRect();
        const visibleWidth =
          wayfindingRect && containerRect
            ? Math.min(wayfindingRect.right, containerRect.right, window.innerWidth) -
              Math.max(wayfindingRect.left, containerRect.left, 0)
            : 0;
        const wayfindingVisible = Boolean(
          wayfindingRect &&
            wayfindingRect.bottom >= 0 &&
            wayfindingRect.top <= window.innerHeight &&
            visibleWidth >= wayfindingRect.width * 0.65,
        );
        const roomAction = gallery?.querySelector<HTMLElement>('.museum-label.is-room .museum-actions .primary-action');
        const atriumControl =
          (wayfindingVisible ? wayfindingControl : null) ??
          roomAction ??
          wayfindingControl;
        if (atriumControl && document.activeElement !== atriumControl) {
          atriumControl.focus({ preventScroll: true });
        }
      };

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          focusAtriumControl();
          window.setTimeout(focusAtriumControl, 120);
          window.setTimeout(focusAtriumControl, 420);
        });
      });
    },
    [scrollStaticProjectIntoView, selectProject, useStaticExhibition],
  );

  const staticExhibition = (
    <StaticExhibition projects={projects} activeProjectId={sceneState.activeProjectId} onSelectProject={selectProject} />
  );
  const journeyRatio = clamp(sceneState.scrollProgress, 0, 1);

  return (
    <main className="app-shell">
      <h1 className="visually-hidden">Đặng Tuấn Kiệt — sáu hệ thống phần mềm đang vận hành</h1>
      <a className="skip-link" href="#system-archive">Bỏ qua tới chỉ mục hệ thống</a>
      <section
        ref={galleryRef}
        className={`atrium-stage${useStaticExhibition ? ' is-static' : ''}`}
        aria-label="Console cinematic các dự án của Đặng Tuấn Kiệt"
      >
        {useStaticExhibition ? (
          staticExhibition
        ) : (
          <div className="atrium-sticky">
            {bootVisible && (
              <div className={`boot-console${bootPhase === 'closing' ? ' is-closing' : ''}`} aria-labelledby="boot-title">
                <div className="boot-console-frame">
                  <p className="boot-readout">SYS/06 · {totalMachineSteps} BƯỚC · TÍN HIỆU THỦ CÔNG</p>
                  <h2 id="boot-title">Hiệu chỉnh tín hiệu.</h2>
                  <div className="boot-sequence" aria-hidden="true">
                    <span>nguồn</span>
                    <span>lưới</span>
                    <span>khóa tín hiệu</span>
                  </div>
                  <div className="boot-progress" aria-hidden="true"><span /></div>
                  <button ref={bootSkipRef} type="button" className="boot-skip" onClick={finishBoot}>
                    Bỏ qua
                  </button>
                </div>
              </div>
            )}
            <SceneErrorBoundary fallback={staticExhibition}>
              <div className="canvas-wrap">
                <Suspense fallback={<div className="scene-loading" role="status">Đang mở phòng điều khiển…</div>}>
                  <AtriumScene sceneState={sceneState} onSelectProject={selectProject} />
                </Suspense>
              </div>
              <GalleryWayfinding
                projects={projects}
                activeProjectId={sceneState.activeProjectId}
                onSelectProject={selectProject}
                onStepProject={stepProject}
              />
              {!sceneState.machineOpen && (
                <MuseumLabel
                  entered={sceneState.entered}
                  activeProject={activeProject}
                  totalProjects={projects.length}
                  onEnter={enterGallery}
                  onOpenMachine={() => openMachine()}
                />
              )}
              {sceneState.machineOpen && (
                <MachineModePanel
                  project={activeProject}
                  machineStep={sceneState.machineStep}
                  onMachineStep={setMachineStep}
                  onClose={closeMachine}
                />
              )}
              <div className="atrium-hud" aria-hidden="true">
                <span>SYS/06</span>
                <span>{formatElapsed(elapsedSeconds)}</span>
                <span>{String(activeProject.order).padStart(2, '0')} · {activeProject.shortName}</span>
                <span>{Math.round(journeyRatio * 100)}%</span>
              </div>
              <div className="scroll-instrument" aria-hidden="true">
                <span className="scroll-instrument-track">
                  <span style={{ transform: `scaleY(${journeyRatio})` }} />
                </span>
                <span className="scroll-instrument-label">cuộn</span>
              </div>
              {!sceneState.machineOpen && (
                <p className="scene-help">Cuộn để chuyển hệ thống; ←/→ chọn nhanh, M mở console máy.</p>
              )}
            </SceneErrorBoundary>
          </div>
        )}
      </section>
      {SystemArchiveLazy && (
        <Suspense fallback={<div className="system-archive-loading" role="status">Đang mở kho hệ thống…</div>}>
          <SystemArchiveLazy
            projects={projects}
            activeProjectId={sceneState.activeProjectId}
            onInspectProject={inspectProject}
            onOpenMachine={openMachine}
          />
        </Suspense>
      )}
      <AboutClosing />
    </main>
  );
}
