import type { ScrollChapterStage, ScrollEngineFrame, ScrollLayerDepth } from './scroll-engine';
import { createScrollLayerFrame } from './scroll-engine';

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function clamp01(value: number) {
  return clamp(value, 0, 1);
}

/** Exponential water arrival: fast release, long quiet settle, no bounce. */
export function waterOut(value: number) {
  const t = clamp01(value);
  return 1 - Math.pow(1 - t, 3);
}

/** A softer phase curve for buoyant stagger inside an already entering scene. */
export function waterFloat(value: number) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

export function sceneVelocity(frame: Pick<ScrollEngineFrame, 'velocity'>, limit = 1.65) {
  return clamp(frame.velocity, -limit, limit);
}

export function sceneSpeed(frame: Pick<ScrollEngineFrame, 'velocity'>, limit = 1.65) {
  return clamp01(Math.abs(sceneVelocity(frame, limit)) / limit);
}

export function cssNumber(value: number, digits = 3) {
  return value.toFixed(digits);
}

export function cssPx(value: number) {
  return `${value.toFixed(2)}px`;
}

export function setSceneVars(element: HTMLElement, vars: Record<string, string>) {
  for (const [name, value] of Object.entries(vars)) {
    element.style.setProperty(name, value);
  }
}

export function cinematicSceneElement(element: HTMLElement) {
  return element.closest('[data-cinematic-shell]') ? element : null;
}

/**
 * Depth response composed from the shared scroll-engine layer solver. The
 * parallax term is deliberately damped toward zero at full focus so scroll
 * targets and reading geometry settle instead of drifting forever.
 */
export function settledLayerY(depth: ScrollLayerDepth, chapter: ScrollChapterStage, frame: Pick<ScrollEngineFrame, 'velocity' | 'reducedMotion'>, strength = 1) {
  const layer = createScrollLayerFrame(depth, chapter, frame);
  return layer.y * (1 - chapter.focus) * strength;
}

export function settledLayerBlur(depth: ScrollLayerDepth, chapter: ScrollChapterStage, frame: Pick<ScrollEngineFrame, 'velocity' | 'reducedMotion'>, strength = 1) {
  const layer = createScrollLayerFrame(depth, chapter, frame);
  return layer.blur * strength;
}


export function depthSeam(frame: ScrollEngineFrame, chapterIds: readonly string[]) {
  // The swell tracks the seam through the water column, so reversing the
  // scroll retraces the same transition and never starts a second timer.
  let distance = 1;
  let position = 1;
  for (const id of chapterIds) {
    const chapter = frame.chapters[id];
    if (!chapter) continue;
    const top = chapter.top / frame.viewportHeight;
    const offset = Math.abs(top - 0.53) / 0.31;
    if (offset >= distance) continue;
    position = top;
    distance = offset;
  }

  const proximity = 1 - distance;
  return { position, strength: proximity * proximity * (3 - 2 * proximity) };
}

export function depthDissolve(chapter: ScrollChapterStage) {
  const emergence = clamp01((0.72 - chapter.enter) / 0.72);
  const submergence = clamp01(chapter.exit / 0.78);
  return {
    sink: 28 * emergence ** 2 + 54 * submergence ** 2,
    haze: Math.max(emergence ** 1.6 * 0.58, submergence ** 1.7),
  };
}
