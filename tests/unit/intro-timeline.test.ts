import { describe, expect, it } from 'vitest';
import { introDurationMs, introProjectStops } from '../../src/content/intro-sequence';
import { introCameraAt, introChoreographyAt, introDepthBeats, signatureEvents, zoneCrossings } from '../../src/components/intro-timeline';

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

  it('gives every project stop at least 0.75s of still, readable dwell', () => {
    const step = 0.01;
    for (const [stopIndex, stop] of introProjectStops.entries()) {
      const panel = 3 + stopIndex;
      const dwell = sample(step).filter((seconds) => seconds >= stop.start && seconds < stop.end && Math.abs(introCameraAt(seconds) - panel) < 0.05).length * step;
      expect(dwell).toBeGreaterThanOrEqual(0.75);
    }
  });

  it('keeps zone weights continuous and centres crossings on the matching camera glides', () => {
    expect(zoneCrossings.shallow.center).toBeCloseTo(7.76, 3);
    expect(zoneCrossings.midnight.center).toBeCloseTo(12.26, 3);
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

  it('gives each zone crossing one signature event with a beginning, peak and settle', () => {
    const { eclipse, shockwave } = signatureEvents;
    expect(introChoreographyAt(eclipse.start - 0.05).signature).toBe('');
    expect(introChoreographyAt(eclipse.start + 0.3).eclipse).toBeGreaterThan(0.9);
    expect(introChoreographyAt(eclipse.peak - 0.12).causticCollapse).toBeGreaterThan(0.8);
    expect(introChoreographyAt(eclipse.peak).eclipseDim).toBeCloseTo(1, 5);
    expect(introChoreographyAt(eclipse.peak + 0.5).causticReform).toBeGreaterThan(0.4);
    expect(introChoreographyAt(eclipse.end + 0.05).eclipse).toBe(0);

    expect(introChoreographyAt(shockwave.peak - 0.1).inhale).toBeGreaterThan(0.8);
    expect(introChoreographyAt(shockwave.peak).flood).toBeCloseTo(1, 5);
    expect(introChoreographyAt(shockwave.peak + 0.2).shock).toBeGreaterThan(0.6);
    expect(introChoreographyAt(shockwave.end - 0.1).shock).toBeLessThan(0.1);
    expect(introChoreographyAt(shockwave.end + 0.05).signature).toBe('');
  });

  it('rushes bubbles up past the camera on every glide, with a monotonic rise', () => {
    for (const beat of introDepthBeats.slice(1)) {
      expect(introChoreographyAt(beat.start + beat.travel * 0.45).burst).toBeGreaterThan(0.4);
    }
    let previous = -Infinity;
    for (const seconds of sample(0.02)) {
      const rise = introChoreographyAt(seconds).burstRise;
      expect(rise).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = rise;
    }
  });
});
