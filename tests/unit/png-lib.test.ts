import { describe, expect, it } from 'vitest';
import { comparePngBuffers, decodePng } from '../e2e/png-lib.mjs';

function pngFromBase64(encoded: string): Uint8Array {
  const bufferConstructor = (globalThis as { Buffer?: { from(value: string, encoding: string): Uint8Array } }).Buffer;
  if (!bufferConstructor) throw new Error('Node Buffer is unavailable in the test runtime');
  return bufferConstructor.from(encoded, 'base64');
}

const fixtures = {
  filterZero: 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGPgEpHTMLIBAAI3ANNbVlHYAAAAAElFTkSuQmCC',
  subUp: 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGPkEpFjZWVlYgQDAAOCAFWnWygnAAAAAElFTkSuQmCC',
  changed: 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGPgEpE7cekOAAX3ArOc9xLjAAAAAElFTkSuQmCC',
};

describe('PNG evidence comparison utility', () => {
  it('decodes non-interlaced truecolor PNG filter zero', () => {
    const decoded = decodePng(pngFromBase64(fixtures.filterZero));
    expect(decoded.width).toBe(2);
    expect(decoded.height).toBe(1);
    expect(decoded.channels).toBe(3);
    expect([...decoded.pixels]).toEqual([10, 20, 30, 40, 50, 60]);
  });

  it('decodes sub and up filters used by Chromium screenshots', () => {
    const decoded = decodePng(pngFromBase64(fixtures.subUp));
    expect([...decoded.pixels]).toEqual([
      10, 20, 30, 15, 25, 35,
      11, 21, 31, 16, 26, 36,
    ]);
  });

  it('reports zero difference for identical buffers and a high difference for changed pixels', () => {
    const original = pngFromBase64(fixtures.filterZero);
    const changed = pngFromBase64(fixtures.changed);
    expect(comparePngBuffers(original, original, { step: 1 }).diffRatio).toBe(0);
    expect(comparePngBuffers(original, changed, { step: 1 }).diffRatio).toBe(0.5);
  });
});
