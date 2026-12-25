import { describe, expect, it } from 'vitest';
import { projects } from '../../src/content/projects';
import { redesignCopy } from '../../src/content/redesign-copy';

function keys(value: unknown, prefix = ''): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [prefix];
  return Object.entries(value as Record<string, unknown>)
    .flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key))
    .sort();
}

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (!value || typeof value !== 'object') return [];
  return Object.values(value).flatMap(strings);
}

function placeholders(value: string) {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

describe('deep signal redesign copy contract', () => {
  it('keeps Vietnamese and English dictionaries structurally identical', () => {
    expect(keys(redesignCopy.vi)).toEqual(keys(redesignCopy.en));
  });

  it('keeps every redesign string non-empty with aligned interpolation slots', () => {
    const vi = strings(redesignCopy.vi);
    const en = strings(redesignCopy.en);
    expect(vi.length).toBeGreaterThan(80);
    expect(vi.length).toBe(en.length);

    const walk = (a: unknown, b: unknown, path = 'copy'): void => {
      if (typeof a === 'string' && typeof b === 'string') {
        expect(a.trim().length, `${path} vi`).toBeGreaterThan(0);
        expect(b.trim().length, `${path} en`).toBeGreaterThan(0);
        expect(placeholders(b), path).toEqual(placeholders(a));
        expect(a, path).not.toContain('�');
        expect(b, path).not.toContain('�');
      } else if (a && b && typeof a === 'object' && typeof b === 'object') {
        for (const key of Object.keys(a)) {
          walk((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], `${path}.${key}`);
        }
      }
    };
    walk(redesignCopy.vi, redesignCopy.en);
  });

  it('keeps the approved five-part structure and truthful machine language', () => {
    expect(redesignCopy.vi.nav.chapters).toEqual({
      top: 'Giới thiệu',
      work: 'Tác phẩm',
      flow: 'Luồng máy',
      principles: 'Cách làm',
      contact: 'Liên hệ',
    });
    expect(redesignCopy.vi.flow.simulation).toBe('Mô phỏng');
    expect(redesignCopy.vi.flow.lede).toContain('không phải dữ liệu vận hành thật');
    expect(redesignCopy.en.flow.lede.toLowerCase()).toContain('not live operational data');
  });

  it('keeps all six systems and eighteen machine steps represented', () => {
    expect(projects.map((project) => project.name)).toEqual([
      'Control Desk',
      'DuoSync',
      'Reel Desk',
      'Tern',
      'LexiNote',
      'PaintCode Finder',
    ]);
    expect(projects).toHaveLength(6);
    expect(projects.reduce((total, project) => total + project.machine.length, 0)).toBe(18);
    for (const project of projects) {
      expect(project.visualAsset?.src).toMatch(/^assets\/project-captures\/[\w-]+\.webp$/);
      expect(project.machine).toHaveLength(3);
    }
  });
});
