import { useEffect } from 'react';
import type { RefObject } from 'react';

const finePointerQuery = '(pointer: fine)';
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

const magneticSelector = [
  '.film-button',
  '.film-brand',
  '.film-sound',
  '.film-hud-action',
  '.film-hud-menu-button',
  '.feature-controls button',
  '.automation-system-tabs button',
  '.archive-action',
  '.film-step-button',
  '.language-toggle button',
  '.contact-links a',
  '.contact-links button',
  '.about-return',
  '.intro-skip-control',
].join(',');

const interactiveSelector = 'a, button, [role="button"], [role="tab"]';

interface SpringValue {
  value: number;
  velocity: number;
  target: number;
}

interface SpringPair {
  x: SpringValue;
  y: SpringValue;
}

interface TiltState {
  rx: SpringValue;
  ry: SpringValue;
  lift: SpringValue;
  scale: SpringValue;
}

function spring(target = 0): SpringValue {
  return { value: 0, velocity: 0, target };
}

function springPair(): SpringPair {
  return { x: spring(), y: spring() };
}

function tiltState(): TiltState {
  return { rx: spring(), ry: spring(), lift: spring(), scale: spring() };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function stepSpring(value: SpringValue, dt: number, stiffness: number, damping: number) {
  const acceleration = (value.target - value.value) * stiffness - value.velocity * damping;
  value.velocity += acceleration * dt;
  value.value += value.velocity * dt;
}

function springBusy(value: SpringValue, epsilon: number) {
  return Math.abs(value.target - value.value) > epsilon || Math.abs(value.velocity) > epsilon;
}

function resetSpring(value: SpringValue) {
  value.value = 0;
  value.velocity = 0;
  value.target = 0;
}

function clearTilt(element: HTMLElement) {
  element.style.removeProperty('--tilt-rx');
  element.style.removeProperty('--tilt-ry');
  element.style.removeProperty('--tilt-lift');
  element.style.removeProperty('--tilt-scale');
  element.style.removeProperty('--sheen-x');
  element.style.removeProperty('--sheen-y');
  element.style.removeProperty('--sheen-opacity');
  delete element.dataset.tiltLive;
}

function clearMagnetic(element: HTMLElement) {
  element.style.removeProperty('--magnet-x');
  element.style.removeProperty('--magnet-y');
  delete element.dataset.magnetic;
}

/**
 * Pointer choreography for the cinematic route. All spatial effects are gated
 * behind fine-pointer/no-reduced-motion media, batch-read in one rAF tick and
 * written only as transforms or CSS custom properties.
 */
export function usePointerChoreography(
  cursorRef: RefObject<HTMLDivElement | null>,
  onLabelChange: (label: string) => void,
) {
  useEffect(() => {
    const cursorNode = cursorRef.current;
    if (!cursorNode) return undefined;
    const cursor: HTMLDivElement = cursorNode;
    if (!matchMedia(finePointerQuery).matches || matchMedia(reducedMotionQuery).matches) return undefined;
    document.documentElement.dataset.orbitalCursor = '';

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let cursorX = targetX;
    let cursorY = targetY;
    let cursorAngle = 0;
    let targetAngle = 0;
    let cursorSpeed = 0;
    let frame = 0;
    let lastTime = 0;
    let currentLabel = '';
    let activeMagnetic: HTMLElement | null = null;
    let activeTilt: HTMLElement | null = null;
    const magnetics = new Map<HTMLElement, SpringPair>();
    const tilts = new Map<HTMLElement, TiltState>();
    const shell = cursor.closest<HTMLElement>('[data-cinematic-shell]');

    function ensureMagnetic(element: HTMLElement) {
      let state = magnetics.get(element);
      if (!state) {
        state = springPair();
        magnetics.set(element, state);
      }
      return state;
    }

    function ensureTilt(element: HTMLElement) {
      let state = tilts.get(element);
      if (!state) {
        state = tiltState();
        tilts.set(element, state);
      }
      return state;
    }

    function schedule() {
      if (!frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(render);
      }
    }

    function chooseMagnetic(target: Element | null) {
      const next = target?.closest<HTMLElement>(magneticSelector) ?? null;
      if (!next || next.matches('[disabled], [aria-disabled="true"]') || next.getClientRects().length === 0) return;
      if (next !== activeMagnetic) {
        activeMagnetic = next;
        ensureMagnetic(next);
        schedule();
      }
    }

    function chooseTilt(target: Element | null) {
      const next = target?.closest<HTMLElement>('[data-tilt]') ?? null;
      if (!next) return;
      if (next !== activeTilt) {
        activeTilt = next;
        ensureTilt(next);
        schedule();
      }
    }

    function updateMagnetic() {
      if (!activeMagnetic) return;
      if (!activeMagnetic.isConnected || activeMagnetic.matches('[disabled], [aria-disabled="true"]') || activeMagnetic.getClientRects().length === 0) {
        activeMagnetic = null;
        return;
      }

      const rect = activeMagnetic.getBoundingClientRect();
      const outsideX = Math.max(rect.left - targetX, targetX - rect.right, 0);
      const outsideY = Math.max(rect.top - targetY, targetY - rect.bottom, 0);
      const outsideDistance = Math.hypot(outsideX, outsideY);
      if (outsideDistance > 30) {
        activeMagnetic = null;
        return;
      }

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const deltaX = targetX - centerX;
      const deltaY = targetY - centerY;
      const distance = Math.hypot(deltaX, deltaY);
      const reach = Math.max(rect.width, rect.height) * 0.48 + 10;
      const proximity = outsideDistance === 0 ? 1 : clamp(1 - outsideDistance / 30, 0, 1);
      const pull = clamp(distance / Math.max(1, reach), 0, 1) * proximity;
      const compactControl = activeMagnetic.matches('.film-hud *, .feature-controls button, .automation-system-tabs button, .language-toggle button');
      const maximumPull = compactControl ? 2.35 : 3;
      const unitX = distance > 0.01 ? deltaX / distance : 0;
      const unitY = distance > 0.01 ? deltaY / distance : 0;
      const state = ensureMagnetic(activeMagnetic);
      state.x.target = unitX * pull * maximumPull;
      state.y.target = unitY * pull * maximumPull;
    }

    function updateTilt() {
      if (!activeTilt) return;
      if (!activeTilt.isConnected || activeTilt.getClientRects().length === 0) {
        activeTilt = null;
        return;
      }

      const rect = activeTilt.getBoundingClientRect();
      const outsideX = Math.max(rect.left - targetX, targetX - rect.right, 0);
      const outsideY = Math.max(rect.top - targetY, targetY - rect.bottom, 0);
      if (Math.hypot(outsideX, outsideY) > 10) {
        activeTilt = null;
        return;
      }

      const nx = clamp((targetX - (rect.left + rect.width / 2)) / Math.max(1, rect.width / 2), -1, 1);
      const ny = clamp((targetY - (rect.top + rect.height / 2)) / Math.max(1, rect.height / 2), -1, 1);
      const state = ensureTilt(activeTilt);
      state.ry.target = nx * 4.1;
      state.rx.target = -ny * 3.35;
      state.lift.target = 1.7;
      state.scale.target = 0.007;

      if (activeTilt.matches('[data-sheen]')) {
        const sheenX = clamp(((targetX - rect.left) / Math.max(1, rect.width)) * 100, 0, 100);
        const sheenY = clamp(((targetY - rect.top) / Math.max(1, rect.height)) * 100, 0, 100);
        activeTilt.style.setProperty('--sheen-x', `${sheenX.toFixed(2)}%`);
        activeTilt.style.setProperty('--sheen-y', `${sheenY.toFixed(2)}%`);
        activeTilt.style.setProperty('--sheen-opacity', '0.9');
      }
    }

    function render(now: number) {
      frame = 0;
      const dt = clamp((now - lastTime) / 1000, 0.008, 0.033);
      lastTime = now;
      let keepAnimating = false;

      const cursorEase = 1 - Math.exp(-dt * 34);
      cursorX += (targetX - cursorX) * cursorEase;
      cursorY += (targetY - cursorY) * cursorEase;
      const remainingX = targetX - cursorX;
      const remainingY = targetY - cursorY;
      const remainingDistance = Math.hypot(remainingX, remainingY);
      if (remainingDistance > 0.35) targetAngle = Math.atan2(remainingY, remainingX) * 180 / Math.PI;
      const angleDelta = ((targetAngle - cursorAngle + 540) % 360) - 180;
      cursorAngle += angleDelta * (1 - Math.exp(-dt * 11));
      const speedTarget = clamp(remainingDistance / 110, 0, 1);
      cursorSpeed += (speedTarget - cursorSpeed) * (1 - Math.exp(-dt * 8));

      cursor.style.transform = `translate3d(${cursorX.toFixed(2)}px, ${cursorY.toFixed(2)}px, 0)`;
      cursor.style.setProperty('--cursor-angle', `${cursorAngle.toFixed(2)}deg`);
      cursor.style.setProperty('--cursor-speed', cursorSpeed.toFixed(3));
      cursor.style.setProperty('--cursor-wake-opacity', (0.15 + cursorSpeed * 0.33).toFixed(3));
      shell?.style.setProperty('--pointer-x-percent', `${((cursorX / Math.max(1, window.innerWidth)) * 100).toFixed(2)}%`);
      shell?.style.setProperty('--pointer-y-percent', `${((cursorY / Math.max(1, window.innerHeight)) * 100).toFixed(2)}%`);
      shell?.style.setProperty('--pointer-energy', cursorSpeed.toFixed(3));
      if (remainingDistance > 0.18 || cursorSpeed > 0.012) keepAnimating = true;

      updateMagnetic();
      updateTilt();

      for (const [element, state] of [...magnetics]) {
        if (!element.isConnected) {
          magnetics.delete(element);
          continue;
        }
        if (element !== activeMagnetic) {
          state.x.target = 0;
          state.y.target = 0;
        }
        stepSpring(state.x, dt, 190, 24);
        stepSpring(state.y, dt, 190, 24);
        const busy = springBusy(state.x, 0.012) || springBusy(state.y, 0.012);
        if (busy) {
          element.dataset.magnetic = '';
          element.style.setProperty('--magnet-x', `${state.x.value.toFixed(2)}px`);
          element.style.setProperty('--magnet-y', `${state.y.value.toFixed(2)}px`);
          keepAnimating = true;
        } else if (Math.abs(state.x.target) > 0.012 || Math.abs(state.y.target) > 0.012) {
          state.x.value = state.x.target;
          state.y.value = state.y.target;
          state.x.velocity = 0;
          state.y.velocity = 0;
          element.dataset.magnetic = '';
          element.style.setProperty('--magnet-x', `${state.x.value.toFixed(2)}px`);
          element.style.setProperty('--magnet-y', `${state.y.value.toFixed(2)}px`);
        } else {
          resetSpring(state.x);
          resetSpring(state.y);
          clearMagnetic(element);
          magnetics.delete(element);
        }
      }

      for (const [element, state] of [...tilts]) {
        if (!element.isConnected) {
          tilts.delete(element);
          continue;
        }
        if (element !== activeTilt) {
          state.rx.target = 0;
          state.ry.target = 0;
          state.lift.target = 0;
          state.scale.target = 0;
          element.style.setProperty('--sheen-opacity', '0');
        }
        stepSpring(state.rx, dt, 118, 18);
        stepSpring(state.ry, dt, 118, 18);
        stepSpring(state.lift, dt, 145, 23);
        stepSpring(state.scale, dt, 145, 23);
        const busy = springBusy(state.rx, 0.012) || springBusy(state.ry, 0.012) || springBusy(state.lift, 0.008) || springBusy(state.scale, 0.0004);
        if (busy) {
          element.dataset.tiltLive = '';
          element.style.setProperty('--tilt-rx', `${state.rx.value.toFixed(3)}deg`);
          element.style.setProperty('--tilt-ry', `${state.ry.value.toFixed(3)}deg`);
          element.style.setProperty('--tilt-lift', `${state.lift.value.toFixed(2)}px`);
          element.style.setProperty('--tilt-scale', state.scale.value.toFixed(4));
          keepAnimating = true;
        } else if (Math.abs(state.rx.target) > 0.012 || Math.abs(state.ry.target) > 0.012 || state.lift.target > 0.008 || state.scale.target > 0.0004) {
          state.rx.value = state.rx.target;
          state.ry.value = state.ry.target;
          state.lift.value = state.lift.target;
          state.scale.value = state.scale.target;
          state.rx.velocity = 0;
          state.ry.velocity = 0;
          state.lift.velocity = 0;
          state.scale.velocity = 0;
          element.dataset.tiltLive = '';
          element.style.setProperty('--tilt-rx', `${state.rx.value.toFixed(3)}deg`);
          element.style.setProperty('--tilt-ry', `${state.ry.value.toFixed(3)}deg`);
          element.style.setProperty('--tilt-lift', `${state.lift.value.toFixed(2)}px`);
          element.style.setProperty('--tilt-scale', state.scale.value.toFixed(4));
        } else {
          resetSpring(state.rx);
          resetSpring(state.ry);
          resetSpring(state.lift);
          resetSpring(state.scale);
          window.setTimeout(() => {
            if (!element.isConnected || element.dataset.tiltLive) return;
            element.style.removeProperty('--sheen-x');
            element.style.removeProperty('--sheen-y');
            element.style.removeProperty('--sheen-opacity');
          }, 180);
          clearTilt(element);
          tilts.delete(element);
        }
      }

      if (keepAnimating) frame = requestAnimationFrame(render);
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      targetX = event.clientX;
      targetY = event.clientY;
      const target = event.target instanceof Element ? event.target : null;
      const labelled = target?.closest('[data-cursor]');
      const nextLabel = labelled?.getAttribute('data-cursor') ?? '';
      if (nextLabel !== currentLabel) {
        currentLabel = nextLabel;
        onLabelChange(nextLabel);
      }
      if (target?.closest(interactiveSelector)) cursor.dataset.active = '';
      else delete cursor.dataset.active;
      chooseMagnetic(target);
      chooseTilt(target);
      cursor.dataset.visible = '';
      schedule();
    }

    function hideCursor() {
      delete cursor.dataset.visible;
      delete cursor.dataset.active;
      activeMagnetic = null;
      activeTilt = null;
      schedule();
    }

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerdown', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', hideCursor);
    window.addEventListener('blur', hideCursor);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      delete document.documentElement.dataset.orbitalCursor;
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerdown', onPointerMove);
      document.documentElement.removeEventListener('mouseleave', hideCursor);
      window.removeEventListener('blur', hideCursor);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
      for (const element of magnetics.keys()) clearMagnetic(element);
      for (const element of tilts.keys()) clearTilt(element);
      shell?.style.removeProperty('--pointer-x-percent');
      shell?.style.removeProperty('--pointer-y-percent');
      shell?.style.removeProperty('--pointer-energy');
    };
  }, [cursorRef, onLabelChange]);
}
