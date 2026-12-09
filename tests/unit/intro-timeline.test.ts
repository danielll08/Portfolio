import { describe, expect, it } from 'vitest';
import { introDurationMs, introProjectStops } from '../../src/content/intro-sequence';
import { introCameraAt, introChoreographyAt, introDepthBeats, zoneCrossings } from '../../src/components/intro-timeline';

const total = introDurationMs / 1000;
const sample = (step = 0.01) => Array.from({ length: Math.floor(total / step) + 1 }, (_, index) => index * step);

describe('intro timeline choreography', () => {
  it('moves the camera forward only, ending on the handoff panel', () => {
    let previous = -Infinity;
    for (const seconds of sample()) {
      const camera = introCameraAt(seconds);
      expect(camera).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = camera;
    }
    expect(introCameraAt(total)).toBeCloseTo(introDepthBeats.length - 1 + 0.18, 3);
  });

  it('gives every project stop at least 1s of readable dwell', () => {
    const step = 0.01;
    for (const [stopIndex, stop] of introProjectStops.entries()) {
      const panel = 3 + stopIndex;
      const dwell = sample(step).filter((seconds) => seconds >= stop.start && seconds < stop.end && Math.abs(introCameraAt(seconds) - panel) < 0.05).length * step;
      expect(dwell).toBeGreaterThanOrEqual(1);
    }
  });

  it('keeps zone weights continuous and centres crossings on the matching camera glides', () => {
    expect(zoneCrossings.shallow.center).toBeCloseTo(9.21, 3);
    expect(zoneCrossings.midnight.center).toBeCloseTo(14.91, 3);
    let previous = introChoreographyAt(0);
    for (const seconds of sample(0.05)) {
      const state = introChoreographyAt(seconds);
      expect(state.sun + state.twilight + state.midnight).toBeCloseTo(1, 5);
      expect(Math.abs(state.midnight - previous.midnight)).toBeLessThan(0.06);
      expect(Math.abs(state.sun - previous.sun)).toBeLessThan(0.06);
      previous = state;
    }
  });

  it('never leaves a glide without a passage event', () => {
    for (const beat of introDepthBeats.slice(1)) {
      const mid = introChoreographyAt(beat.start + beat.travel / 2);
      expect(mid.passage).toBeGreaterThan(0.95);
      expect(mid.radiance).toBeGreaterThan(0.3);
    }
  });
});
