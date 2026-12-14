import { describe, expect, it } from 'vitest';
import { introDurationMs, introGlitchHits, introProjectStops } from '../../src/content/intro-sequence';
import { createIntroGlitchFrame, introCameraAt, introChoreographyAt, introDepthBeats, introGlitchFrameAt, introGlitchFrameInto, introGlitchHitAt, introGlitchRepeatSecondsAt, signatureEvents, zoneCrossings } from '../../src/components/intro-timeline';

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

  it('activates each authored glitch hit only inside its authored window', () => {
    for (const hit of introGlitchHits) {
      const end = hit.at + hit.durationMs / 1000;
      expect(introGlitchHitAt(hit.at - 0.001)).toBeNull();
      expect(introGlitchHitAt(hit.at + 0.001)?.id).toBe(hit.id);
      expect(introGlitchHitAt(end - 0.001)?.id).toBe(hit.id);
      expect(introGlitchHitAt(end + 0.001)).toBeNull();
    }
  });

  it('finishes glitch hits during the incoming glide, before copy reaches its readable dwell', () => {
    for (const hit of introGlitchHits) {
      const beatIndex = introDepthBeats.findIndex((beat) => hit.at >= beat.start && hit.at < beat.start + beat.travel);
      expect(beatIndex).toBeGreaterThanOrEqual(0);
      const beat = introDepthBeats[beatIndex];
      const hitEnd = hit.at + hit.durationMs / 1000;
      expect(hitEnd).toBeLessThanOrEqual(beat.start + beat.travel * 0.56);
      expect(Math.abs(introCameraAt(hitEnd) - beatIndex)).toBeGreaterThan(0.35);
    }
  });

  it('maps the authored techniques into deterministic visual channels', () => {
    const control = introGlitchFrameAt(4.45);
    expect(control.hit?.id).toBe('control-depth-impact');
    expect(control.sliceAlpha).toBeGreaterThan(0.2);
    expect(control.ghostAlpha).toBeGreaterThan(0.1);
    expect(control.flash).toBe(0);

    const duosync = introGlitchFrameAt(6.15);
    expect(duosync.hit?.id).toBe('duosync-frame-split');
    expect(duosync.repeat).toBeGreaterThan(0.4);
    expect(duosync.rgbOffset).toBeGreaterThan(0.5);

    const reelBreak = introGlitchFrameAt(8.92);
    expect(reelBreak.hit?.id).toBe('reel-break-hard-cut');
    expect(reelBreak.flash).toBeGreaterThan(0.5);
    expect(reelBreak.scan).toBeGreaterThan(0.3);
  });

  it('keeps frame-repeat displacement constant inside each authored repeated slice', () => {
    const first = introGlitchFrameAt(13.405);
    const second = introGlitchFrameAt(13.415);
    expect(first.hit?.id).toBe('automation-frame-flash');
    expect(second.hit?.id).toBe('automation-frame-flash');
    expect(second.repeat).toBeCloseTo(first.repeat, 6);
    expect(second.stageX).toBeCloseTo(first.stageX, 6);
    expect(introGlitchRepeatSecondsAt(13.405)).toBeCloseTo(13.415, 6);
    expect(introGlitchRepeatSecondsAt(13.415)).toBeCloseTo(13.415, 6);
    expect(introGlitchRepeatSecondsAt(13.431)).toBeCloseTo(13.445, 6);
    expect(introGlitchRepeatSecondsAt(4.45)).toBe(4.45);
  });

  it('returns a fully clean glitch frame outside every hit and supports allocation-free reuse', () => {
    const frame = createIntroGlitchFrame();
    introGlitchFrameInto(4.45, frame);
    expect(frame.hit).not.toBeNull();
    introGlitchFrameInto(4.8, frame);
    expect(frame.hit).toBeNull();
    expect(frame.stageX).toBe(0);
    expect(frame.sliceAlpha).toBe(0);
    expect(frame.rgbAlpha).toBe(0);
    expect(frame.ghostAlpha).toBe(0);
    expect(frame.flash).toBe(0);
    expect(frame.scan).toBe(0);
  });
});
