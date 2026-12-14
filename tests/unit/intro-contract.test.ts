import { describe, expect, it } from 'vitest';
import { auroraIntroPalette, introDurationMs, introGlitchHits, introProjectStops, introReducedMotionPath, introScenes } from '../../src/content/intro-sequence';
import introCss from '../../src/styles/intro.css?raw';

describe('Aurora Orbital Cinema intro contract', () => {
  it('defines nine directed scenes in the approved order', () => {
    expect(introScenes.map((scene) => scene.id)).toEqual([
      'water-drop',
      'boot-signal',
      'orbital-blueprint',
      'project-reel-one',
      'project-reel-two',
      'automation-flow',
      'system-index',
      'converge',
      'handoff',
    ]);
  });

  it('keeps the sequence contiguous and deliberately paced at 17.8 seconds', () => {
    expect(introDurationMs).toBe(17_800);
    expect(introScenes[0].start).toBe(0);
    for (let index = 0; index < introScenes.length; index += 1) {
      const scene = introScenes[index];
      expect(scene.end).toBeGreaterThan(scene.start);
      const next = introScenes[index + 1];
      if (next) expect(next.start).toBeCloseTo(scene.end, 3);
    }
    expect(introScenes.at(-1)?.end).toBeCloseTo(introDurationMs / 1000, 3);
  });

  it('defines seven authored Glitch Reel hits inside the restrained impact vocabulary', () => {
    expect(introGlitchHits).toHaveLength(7);
    expect([...new Set(introGlitchHits.flatMap((hit) => hit.techniques))].sort()).toEqual([
      'frame-repeat',
      'ghost-echo',
      'hard-flash',
      'rgb-split',
      'slice-jump',
    ]);
    for (const hit of introGlitchHits) {
      expect(hit.durationMs).toBeGreaterThanOrEqual(120);
      expect(hit.durationMs).toBeLessThanOrEqual(180);
      expect(hit.techniques.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('anchors every glitch hit to an existing scene or project-stop boundary without overlaps', () => {
    const boundaries = new Set([
      ...introScenes.slice(1).map((scene) => scene.start),
      ...introProjectStops.map((stop) => stop.start),
    ]);
    let previousEnd = -Infinity;
    for (const hit of [...introGlitchHits].sort((a, b) => a.at - b.at)) {
      expect(boundaries.has(hit.at)).toBe(true);
      expect(hit.at).toBeGreaterThanOrEqual(previousEnd);
      previousEnd = hit.at + hit.durationMs / 1000;
    }
  });

  it('keeps glitch-hit rendering out of full-stage filter and backdrop-filter paths', () => {
    const css = introCss;
    const start = css.search(/--glitch-stage-x\s*:\s*0(?:\D|$)/);
    const end = css.indexOf('.intro-constellation figure', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const glitchCss = css.slice(start, end);
    expect(glitchCss).not.toMatch(/(?:^|[;{\s])(?:backdrop-)?filter\s*:/);
    expect(glitchCss).not.toMatch(/drop-shadow\s*\(/);
    expect(glitchCss).toContain('.cinematic-shell[data-glitch-hit] .intro-constellation');
    expect(glitchCss).toMatch(/\.intro-depth-panel--project\[data-focus\]\s+\.intro-project-copy\s+h3::after/);
    expect(glitchCss).toMatch(/\.intro-depth-panel--project\[data-focus\]\s+\.intro-project-glitch-chroma/);
  });

  it('documents the stricter reduced-motion static-exhibition path explicitly', () => {
    expect(introReducedMotionPath).toBe('complete-static-exhibition-no-intro-playback');
  });

  it('locks the deep-radiance palette contract to ocean black-blue, pearl, azure and steel blue', () => {
    expect(auroraIntroPalette.background).toBe('#020f1c');
    expect(auroraIntroPalette.text).toBe('#f2f8ff');
    expect(auroraIntroPalette.signal).toBe('#6fc8ff');
    expect(auroraIntroPalette.steel).toBe('#8ab8ff');
  });
});
