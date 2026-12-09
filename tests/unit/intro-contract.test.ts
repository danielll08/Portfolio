import { describe, expect, it } from 'vitest';
import { auroraIntroPalette, introDurationMs, introScenes } from '../../src/content/intro-sequence';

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

  it('locks the deep-radiance palette contract to ocean black-blue, pearl, azure and steel blue', () => {
    expect(auroraIntroPalette.background).toBe('#020f1c');
    expect(auroraIntroPalette.text).toBe('#f2f8ff');
    expect(auroraIntroPalette.signal).toBe('#6fc8ff');
    expect(auroraIntroPalette.steel).toBe('#8ab8ff');
  });
});
