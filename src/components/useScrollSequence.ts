import { useEffect } from 'react';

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
