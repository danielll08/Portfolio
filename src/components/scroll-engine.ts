import { useEffect, useRef } from 'react';

export const scrollCinematicEngineVersion = 'scroll-slide-engine/1' as const;

export type ScrollStagingState = 'before' | 'entering' | 'centered' | 'exiting' | 'after' | 'static';
export type ScrollDirection = -1 | 0 | 1;

export interface ScrollChapterStage {
  id: string;
  /** 0 when the chapter first touches the viewport bottom, 1 when it has fully passed the top. */
  progress: number;
  /** 0 → 1 as the chapter enters the cinematic band. */
  enter: number;
  /** 0 → 1 as the chapter leaves the cinematic band. */
  exit: number;
  /** 0 at the viewport edges, 1 nearest the optical center. */
  focus: number;
  /** enter × not-exited clarity; use this for opacity/blur settle. */
  clarity: number;
  state: ScrollStagingState;
  top: number;
  bottom: number;
  height: number;
}

export interface ScrollEngineFrame {
  scrollY: number;
  viewportHeight: number;
  /** Time since the previous sample, in ms, including any idle gap. */
  elapsed?: number;
  scrollRange?: number;
  /** Smoothed native-scroll velocity in px/ms. Positive means scrolling down. */
  velocity: number;
  direction: ScrollDirection;
  reducedMotion: boolean;
  chapters: Readonly<Record<string, ScrollChapterStage>>;
}

export interface ScrollCinematicEngineOptions {
  chapterIds: readonly string[];
  root?: ParentNode;
  onFrame?: (frame: ScrollEngineFrame) => void;
  reducedMotionQuery?: string;
  measureScrollRange?: boolean;
}

export interface ScrollCinematicEngineController {
  readonly frame: ScrollEngineFrame;
  start(): void;
  stop(): void;
  /** Re-resolve chapter elements after route/content changes, then measure immediately. */
  refresh(): void;
}

export interface ScrollLayerDepth {
  /** Signed layer depth in the range -1..1; positive layers lag behind the scroll. */
  depth: number;
  /** Multiplier for the depth response, default 1. */
  lag?: number;
  /** Maximum scale response at full focus, default 0.035. */
  scale?: number;
  /** Opacity ceiling, default 1. */
  opacity?: number;
}

export interface ScrollLayerFrame {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  blur: number;
}

const defaultReducedMotionQuery = '(prefers-reduced-motion: reduce)';

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function clamp01(value: number) {
  return clamp(value, 0, 1);
}

/** Depth blur weight: fully resolved (0) once a layer is ~72% clear, so content is crisp before it is readable. */
export function depthBlurEase(clarity: number) {
  return Math.pow(1 - clamp01(clarity / 0.72), 2.4);
}

export function getScrollStagingState(enter: number, exit: number, focus: number, reducedMotion = false): ScrollStagingState {
  if (reducedMotion) return 'static';
  if (enter <= 0.001) return 'before';
  if (exit >= 0.999) return 'after';
  if (exit > 0.02) return 'exiting';
  if (enter < 0.98) return 'entering';
  return focus >= 0.32 ? 'centered' : 'entering';
}

/**
 * Pure layer solver shared by cinematic rows. It is deliberately small: rows
 * compose these values into their own transforms/filters without editing the
 * engine core. Positive depths lag; negative depths lead.
 */
export function createScrollLayerFrame(depth: ScrollLayerDepth, chapter: ScrollChapterStage, frame: Pick<ScrollEngineFrame, 'velocity' | 'reducedMotion'>): ScrollLayerFrame {
  if (frame.reducedMotion || chapter.state === 'static') return { x: 0, y: 0, scale: 1, opacity: depth.opacity ?? 1, blur: 0 };
  const intensity = clamp(depth.depth, -1, 1);
  const lag = depth.lag ?? 1;
  const focusOffset = 0.5 - chapter.focus;
  const scaleResponse = depth.scale ?? 0.035;
  return {
    x: 0,
    y: focusOffset * intensity * 72 * lag + frame.velocity * intensity * 22 * lag,
    scale: 1 + chapter.focus * Math.abs(intensity) * scaleResponse,
    opacity: clamp01((depth.opacity ?? 1) * (0.72 + chapter.clarity * 0.28)),
    blur: depthBlurEase(chapter.clarity) * Math.abs(intensity) * 2.4,
  };
}

export function scrollLayerCssVars(layer: ScrollLayerFrame, prefix = '--scroll-layer'): Record<string, string> {
  return {
    [`${prefix}-x`]: `${layer.x.toFixed(2)}px`,
    [`${prefix}-y`]: `${layer.y.toFixed(2)}px`,
    [`${prefix}-scale`]: layer.scale.toFixed(4),
    [`${prefix}-opacity`]: layer.opacity.toFixed(3),
    [`${prefix}-blur`]: `${layer.blur.toFixed(2)}px`,
  };
}

/**
 * Measurement-only cinematic scroll engine. Native scrolling is never
 * intercepted: listeners are passive, work is batched through rAF, and the
 * subscriber receives plain measurements. In reduced motion the emitted
 * chapters are complete/static (state "static", enter/focus/clarity/progress
 * 1, exit/velocity 0) so consumers can render the same final content without
 * animation.
 */
export function createScrollCinematicEngine(options: ScrollCinematicEngineOptions): ScrollCinematicEngineController {
  const root = options.root ?? document;
  const motionQuery = options.reducedMotionQuery ?? defaultReducedMotionQuery;
  let elements: HTMLElement[] = [];
  let frameHandle = 0;
  let running = false;
  let media: MediaQueryList | null = null;
  let rangeObserver: ResizeObserver | undefined;
  let rangeDirty = true;
  let scrollRange: number | undefined;
  let reducedMotion = matchMedia(motionQuery).matches;
  let lastY = window.scrollY;
  let lastT = performance.now();
  let velocity = 0;
  let frame: ScrollEngineFrame = {
    scrollY: lastY,
    viewportHeight: window.innerHeight,
    velocity: 0,
    direction: 0,
    reducedMotion,
    chapters: {},
  };

  function resolveElements() {
    elements = options.chapterIds
      .map((id) => root.querySelector<HTMLElement>(`#${CSS.escape(id)}`))
      .filter((element): element is HTMLElement => Boolean(element));
  }

  function measure(now = performance.now()) {
    frameHandle = 0;
    const y = window.scrollY;
    const previousSampleTime = lastT;
    const dt = Math.max(12, now - previousSampleTime);
    const instantaneous = (y - lastY) / dt;
    velocity = velocity * 0.82 + instantaneous * 0.18;
    if (Math.abs(velocity) < 0.006 && instantaneous === 0) velocity = 0;
    lastY = y;
    lastT = now;

    const viewportHeight = Math.max(1, window.innerHeight);
    if (options.measureScrollRange && rangeDirty) {
      scrollRange = Math.max(1, document.documentElement.scrollHeight - viewportHeight);
      rangeDirty = false;
    }
    const chapters: Record<string, ScrollChapterStage> = {};
    for (const element of elements) {
      const rect = element.getBoundingClientRect();
      const progress = reducedMotion ? 1 : clamp01((viewportHeight - rect.top) / (viewportHeight + Math.max(1, rect.height)));
      const enter = reducedMotion ? 1 : clamp01((viewportHeight * 0.92 - rect.top) / (viewportHeight * 0.58));
      const exit = reducedMotion ? 0 : clamp01((viewportHeight * 0.58 - rect.bottom) / (viewportHeight * 0.44));
      const centerDistance = Math.abs(rect.top + rect.height / 2 - viewportHeight / 2) / (viewportHeight * 0.68);
      const focus = reducedMotion ? 1 : clamp01(1 - centerDistance);
      const clarity = reducedMotion ? 1 : clamp01(Math.min(enter, 1 - exit));
      chapters[element.id] = {
        id: element.id,
        progress,
        enter,
        exit,
        focus,
        clarity,
        state: getScrollStagingState(enter, exit, focus, reducedMotion),
        top: rect.top,
        bottom: rect.bottom,
        height: rect.height,
      };
    }

    frame = {
      scrollY: y,
      viewportHeight,
      elapsed: now - previousSampleTime,
      scrollRange,
      velocity: reducedMotion ? 0 : velocity,
      direction: reducedMotion || Math.abs(velocity) < 0.006 ? 0 : velocity > 0 ? 1 : -1,
      reducedMotion,
      chapters,
    };
    options.onFrame?.(frame);

    if (!reducedMotion && Math.abs(velocity) > 0.006) frameHandle = requestAnimationFrame(measure);
  }

  function handleMotionChange(event: MediaQueryListEvent) {
    reducedMotion = event.matches;
    velocity = 0;
    schedule();
  }

  function schedule() {
    if (running && !frameHandle) frameHandle = requestAnimationFrame(measure);
  }

  function markRangeDirty() {
    rangeDirty = true;
    schedule();
  }

  function start() {
    if (running) return;
    running = true;
    resolveElements();
    media = matchMedia(motionQuery);
    reducedMotion = media.matches;
    media.addEventListener('change', handleMotionChange);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', markRangeDirty);
    if (options.measureScrollRange && typeof ResizeObserver !== 'undefined') {
      rangeObserver = new ResizeObserver(markRangeDirty);
      rangeObserver.observe(document.body);
    }
    markRangeDirty();
  }

  function stop() {
    running = false;
    cancelAnimationFrame(frameHandle);
    frameHandle = 0;
    media?.removeEventListener('change', handleMotionChange);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', markRangeDirty);
    rangeObserver?.disconnect();
  }

  return {
    get frame() { return frame; },
    start,
    stop,
    refresh() {
      resolveElements();
      lastY = window.scrollY;
      lastT = performance.now();
      schedule();
    },
  };
}

/** React lifecycle wrapper for createScrollCinematicEngine. */
export function useScrollCinematicEngine(chapterIds: readonly string[], onFrame?: (frame: ScrollEngineFrame) => void, measureScrollRange = false) {
  const idsKey = chapterIds.join('|');
  const callbackRef = useRef(onFrame);
  useEffect(() => {
    callbackRef.current = onFrame;
  }, [onFrame]);

  useEffect(() => {
    const ids = idsKey.split('|').filter(Boolean);
    if (ids.length === 0) return;
    const engine = createScrollCinematicEngine({
      chapterIds: ids,
      measureScrollRange,
      onFrame: (frame) => callbackRef.current?.(frame),
    });
    engine.start();
    return () => engine.stop();
  }, [idsKey, measureScrollRange]);
}
