import { describe, expect, it } from 'vitest';
import { auroraIntroPalette, introDurationMs, introScenes } from '../../src/content/intro-sequence';

describe('Aurora Orbital Cinema intro contract', () => {
  it('defines eight directed scenes in the approved order', () => {
    expect(introScenes.map((scene) => scene.id)).toEqual([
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

  it('keeps the sequence contiguous and approximately 11.8 seconds', () => {
    expect(introDurationMs).toBe(11_800);
    expect(introScenes[0].start).toBe(0);
    for (let index = 0; index < introScenes.length; index += 1) {
      const scene = introScenes[index];
      expect(scene.end).toBeGreaterThan(scene.start);
      const next = introScenes[index + 1];
      if (next) expect(next.start).toBeCloseTo(scene.end, 3);
    }
    expect(introScenes.at(-1)?.end).toBeCloseTo(introDurationMs / 1000, 3);
  });

  it('locks the aurora palette contract to navy, pearl, ice cyan and steel blue', () => {
    expect(auroraIntroPalette.background).toBe('#010711');
    expect(auroraIntroPalette.text).toBe('#eef6ff');
    expect(auroraIntroPalette.signal).toBe('#55d7ff');
    expect(auroraIntroPalette.steel).toBe('#7aa7ff');
  });
});
