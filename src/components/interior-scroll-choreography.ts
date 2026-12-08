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
