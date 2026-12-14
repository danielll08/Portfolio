import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const introCss = readFileSync(new URL('../../src/styles/intro.css', import.meta.url), 'utf8');

describe('Glitch Reel CSS rendering contract', () => {
  it('keeps glitch-hit rendering out of full-stage filter and backdrop-filter paths', () => {
    const start = introCss.search(/--glitch-stage-x\s*:\s*0(?:\D|$)/);
    const end = introCss.indexOf('.intro-constellation figure', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);

    const glitchCss = introCss.slice(start, end);
    expect(glitchCss).not.toMatch(/(?:^|[;{\s])(?:backdrop-)?filter\s*:/);
    expect(glitchCss).not.toMatch(/drop-shadow\s*\(/);
    expect(glitchCss).toContain('.cinematic-shell[data-glitch-hit] .intro-constellation');
    expect(glitchCss).toMatch(/\.intro-depth-panel--project\[data-focus\]\s+\.intro-project-copy\s+h3::after/);
    expect(glitchCss).toMatch(/\.intro-depth-panel--project\[data-focus\]\s+\.intro-project-glitch-chroma/);
  });
});
