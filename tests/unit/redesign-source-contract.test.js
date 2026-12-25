import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

describe('deep signal redesign source contract', () => {
  it('mounts only the deep signal stylesheet and components from the active app', () => {
    const app = read('src/App.tsx');
    const main = read('src/main.tsx');
    expect(main).toContain("import './styles/deep-signal.css'");
    expect(main).not.toMatch(/styles\/(global|intro|hero|feature|automation|archive|contact)\.css/);
    expect(app).not.toMatch(/AboutClosing|AutomationObservatory|CinematicProjects|SystemArchive|IntroConstellation/);
    expect(app).toContain('SiteHeader');
    expect(app).toContain('WorkSection');
    expect(app).toContain('FlowSection');
    expect(app).toContain('PrinciplesSection');
    expect(app).toContain('ContactSection');
  });

  it('keeps superseded direction names and palette accents out of the active redesign', () => {
    const sources = [
      'src/App.tsx',
      'src/main.tsx',
      'src/components/SiteHeader.tsx',
      'src/components/Hero.tsx',
      'src/components/SignalRack.tsx',
      'src/components/WorkSection.tsx',
      'src/components/FlowSection.tsx',
      'src/components/PrinciplesSection.tsx',
      'src/components/ContactSection.tsx',
      'src/content/redesign-copy.ts',
      'src/styles/deep-signal.css',
      'index.html',
    ];
    for (const path of sources) {
      const source = read(path);
      expect(source, path).not.toMatch(/Aurora Orbital|Glitch Reel|phonh\.io\.vn/i);
      expect(source, path).not.toMatch(/#55d7ff|#6fc8ff|#7aa7ff|#3eb2f2/i);
    }
  });

  it('wires the approved Deep Signal core palette, bilingual font voices and reduced motion', () => {
    const css = read('src/styles/deep-signal.css');
    for (const token of ['#07121e', '#030a12', '#0d1d2c', '#13283a', '#edf4f7', '#bfd1d9', '#8fa5b1', '#91c9d8', '#06121c']) {
      expect(css).toContain(token);
    }
    expect(css).toContain("'Be Vietnam Pro'");
    expect(css).toContain("'JetBrains Mono'");
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('overflow-x: clip');
  });
});
