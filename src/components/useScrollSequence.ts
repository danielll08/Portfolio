import { useEffect } from 'react';
import { depthBlurEase } from './scroll-engine';

interface ScrollElementOptions {
  behavior?: ScrollBehavior;
  focus?: boolean;
}

export function scrollElementIntoView(id: string, { behavior = 'smooth', focus = false }: ScrollElementOptions = {}) {
  const target = document.getElementById(id);
  if (!target) return false;
  const root = document.documentElement;
  const previousScrollBehavior = root.style.scrollBehavior;
  if (behavior === 'instant') root.style.scrollBehavior = 'auto';
  target.scrollIntoView({ behavior: behavior === 'instant' ? 'auto' : behavior, block: 'start', inline: 'nearest' });
  if (behavior === 'instant') root.style.scrollBehavior = previousScrollBehavior;
  if (focus) {
    const focusTarget = target.querySelector<HTMLElement>('[data-sequence-focus]') ?? target;
    focusTarget.focus({ preventScroll: true });
  }
  return true;
}

export function useScrollSequenceActive(elementIds: readonly string[], onActive: (elementId: string) => void) {
  const idsKey = elementIds.join('|');

  useEffect(() => {
    const ids = idsKey.split('|').filter(Boolean);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => Boolean(element));
    if (elements.length === 0) return;

    let frame = 0;
    let lastActive = '';

    function chooseActive() {
      frame = 0;
      const viewportHeight = Math.max(1, window.innerHeight);
      const bandTop = viewportHeight * 0.32;
      const bandBottom = viewportHeight * 0.68;
      const viewportCenter = viewportHeight * 0.5;
      let best: { id: string; score: number } | null = null;

      for (const element of elements) {
        const rect = element.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > viewportHeight) continue;
        const bandOverlap = Math.max(0, Math.min(rect.bottom, bandBottom) - Math.max(rect.top, bandTop));
        const visibleOverlap = Math.max(0, Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0));
        const centerDistance = Math.abs(rect.top + rect.height / 2 - viewportCenter);
        const score = bandOverlap * 2 + visibleOverlap * 0.35 - centerDistance;
        if (!best || score > best.score) best = { id: element.id, score };
      }

      if (best && best.id !== lastActive) {
        lastActive = best.id;
        onActive(best.id);
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(chooseActive);
    }

    let observer: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.setAttribute('data-sequence-inview', '');
        }
        schedule();
      }, { threshold: [0, 0.12, 0.32, 0.55], rootMargin: '-12% 0px -12% 0px' });
      elements.forEach((element) => observer?.observe(element));
    }

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [idsKey, onActive]);
}


function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

/**
 * Progressive scroll-motion instrumentation for the cinematic content route.
 * It never intercepts scrolling; it only measures the native scroll position
 * and writes a small set of CSS custom properties on the visible sequence
 * panels. Reduced-motion users never enter this route, but the media check is
 * kept here as a second safety boundary.
 */
export function useScrollMotionSystem() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const panels = [...document.querySelectorAll<HTMLElement>('[data-motion-panel]')];
    if (panels.length === 0) return;

    let frame = 0;
    let lastY = window.scrollY;
    let lastT = performance.now();
    let velocity = 0;

    function update() {
      frame = 0;
      const now = performance.now();
      const y = window.scrollY;
      const dt = Math.max(12, now - lastT);
      const instantaneous = (y - lastY) / dt;
      velocity = velocity * 0.82 + instantaneous * 0.18;
      lastY = y;
      lastT = now;
      const viewport = Math.max(1, window.innerHeight);
      const normalizedVelocity = Math.max(-1, Math.min(1, velocity / 1.45));
      const parallax = `${(normalizedVelocity * 28).toFixed(2)}px`;

      for (const panel of panels) {
        const rect = panel.getBoundingClientRect();
        const enter = clamp01((viewport * 0.92 - rect.top) / (viewport * 0.58));
        const exit = clamp01((viewport * 0.58 - rect.bottom) / (viewport * 0.44));
        const centerDistance = Math.abs(rect.top + rect.height / 2 - viewport / 2) / (viewport * 0.68);
        const focus = clamp01(1 - centerDistance);
        const clarity = clamp01(Math.min(enter, 1 - exit));
        const chain = clamp01((viewport * 0.84 - rect.top) / (viewport * 0.68));
        panel.style.setProperty('--motion-enter', enter.toFixed(3));
        panel.style.setProperty('--motion-exit', exit.toFixed(3));
        panel.style.setProperty('--motion-focus', focus.toFixed(3));
        panel.style.setProperty('--motion-chain', chain.toFixed(3));
        panel.style.setProperty('--motion-depth-scale', (0.92 + focus * 0.08).toFixed(4));
        panel.style.setProperty('--motion-panel-opacity', (0.74 + clarity * 0.26).toFixed(3));
        // Deblur by on-screen presence, not chapter clarity: a panel is crisp once ~a third of a viewport shows.
        const presence = clamp01(Math.min(viewport - rect.top, rect.bottom) / (viewport * 0.32));
        panel.style.setProperty('--motion-panel-blur', `${(depthBlurEase(presence) * 2.6).toFixed(2)}px`);
        panel.style.setProperty('--motion-parallax', parallax);
      }

      if (Math.abs(velocity) > 0.01) frame = requestAnimationFrame(update);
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
  }, []);
}

export {
  scrollCinematicEngineVersion,
  createScrollCinematicEngine,
  createScrollLayerFrame,
  getScrollStagingState,
  scrollLayerCssVars,
  useScrollCinematicEngine,
} from './scroll-engine';
export type {
  ScrollChapterStage,
  ScrollCinematicEngineController,
  ScrollCinematicEngineOptions,
  ScrollDirection,
  ScrollEngineFrame,
  ScrollLayerDepth,
  ScrollLayerFrame,
  ScrollStagingState,
} from './scroll-engine';
