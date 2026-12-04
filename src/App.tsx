import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutClosing } from './components/AboutClosing';
import { GalleryWayfinding } from './components/GalleryWayfinding';
import { MachineModePanel } from './components/MachineModePanel';
import { MuseumLabel } from './components/MuseumLabel';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { StaticExhibition } from './components/StaticExhibition';
import { projects } from './content/projects';
import type { ProjectId, QualityTier } from './content/types';
import { defaultSceneState, type SceneState } from './scene/scene-contract';

const AtriumScene = lazy(() => import('./scene/AtriumScene').then((module) => ({ default: module.AtriumScene })));

function ensureAtriumFavicon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1f5f5b"/><path d="M16 45h32" stroke="#fffdf7" stroke-width="3" stroke-linecap="round"/><rect x="22" y="17" width="20" height="22" fill="none" stroke="#fffdf7" stroke-width="3"/><path d="M25 36 39 20" stroke="#e9efeb" stroke-width="2" stroke-linecap="round" opacity=".8"/></svg>`;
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

  const selectProject = useCallback((projectId: ProjectId) => {
    setSceneState((current) => ({
      ...current,
      activeProjectId: projectId,
      machineStep: 0,
      entered: true,
    }));
  }, []);

  const enterGallery = useCallback(() => {
    setSceneState((current) => ({ ...current, entered: true }));
  }, []);

  const openMachine = useCallback((projectId?: ProjectId) => {
    setSceneState((current) => ({
      ...current,
      activeProjectId: projectId ?? current.activeProjectId,
      machineOpen: true,
      machineStep: projectId && projectId !== current.activeProjectId ? 0 : current.machineStep,
      entered: true,
    }));
  }, []);

  const closeMachine = useCallback(() => {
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

  const webglAvailable = useMemo(canUseWebGL, []);
  const lowPower = useMemo(isLowPowerDevice, []);
  const useStaticExhibition = !webglAvailable || lowPower || sceneState.reducedMotion;
  const galleryRef = useRef<HTMLElement>(null);
  const machineWasOpenRef = useRef(false);

  useEffect(() => {
    const machineWasOpen = machineWasOpenRef.current;
    machineWasOpenRef.current = sceneState.machineOpen;
    if (!machineWasOpen || sceneState.machineOpen || useStaticExhibition) return undefined;

    const frame = window.requestAnimationFrame(() => {
      document
        .querySelector<HTMLButtonElement>('.museum-label.is-room .museum-actions .primary-action')
        ?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [sceneState.machineOpen, useStaticExhibition]);

  useEffect(() => {
    if (useStaticExhibition) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      const gallery = galleryRef.current;
      if (!gallery) return;

      // Focus can stay on a gallery control after scrolling to the closing section.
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

  const staticExhibition = (
    <StaticExhibition projects={projects} activeProjectId={sceneState.activeProjectId} onSelectProject={selectProject} />
  );

  return (
    <main className="app-shell">
      <h1 className="visually-hidden">Phòng trưng bày những cỗ máy phần mềm của Đặng Tuấn Kiệt</h1>
      <section
        ref={galleryRef}
        className={`atrium-stage${useStaticExhibition ? ' is-static' : ''}`}
        aria-label="Phòng trưng bày dự án của Đặng Tuấn Kiệt"
      >
        {useStaticExhibition ? (
          staticExhibition
        ) : (
          <SceneErrorBoundary fallback={staticExhibition}>
            <div className="canvas-wrap">
              <Suspense fallback={<div className="scene-loading" role="status">Đang mở phòng trưng bày…</div>}>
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
            <p className="scene-help">
              {sceneState.machineOpen
                ? '←/→ đổi bước máy, M hoặc Esc đóng máy.'
                : 'Mũi tên/PageUp/PageDown đổi phòng, M mở máy.'}
            </p>
          </SceneErrorBoundary>
        )}
      </section>
      <AboutClosing />
    </main>
  );
}
