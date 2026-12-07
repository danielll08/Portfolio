import { describe, expect, it } from 'vitest';
import { projects } from '../../src/content/projects';
import { profile } from '../../src/content/profile';
import { uiCopy } from '../../src/content/ui-copy';
import { artifactRegistry } from '../../src/projects/registry';

describe('portfolio content contract', () => {
  it('has six featured projects in stable order', () => {
    expect(projects).toHaveLength(6);
    expect(projects.map((project) => project.order)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('registers an artifact for every project', () => {
    for (const project of projects) {
      expect(artifactRegistry[project.id]).toBeDefined();
      expect(artifactRegistry[project.id].component).toBeTypeOf('function');
    }
  });

  it('keeps machine explanations concise and bilingual', () => {
    for (const project of projects) {
      expect(project.machine.length).toBeGreaterThanOrEqual(3);
      for (const step of project.machine) {
        expect(step.title.vi.length).toBeGreaterThan(0);
        expect(step.title.en.length).toBeGreaterThan(0);
        expect(step.input.vi.length).toBeGreaterThan(0);
        expect(step.input.en.length).toBeGreaterThan(0);
        expect(step.output.vi.length).toBeGreaterThan(0);
        expect(step.output.en.length).toBeGreaterThan(0);
        expect(step.body.vi.length).toBeGreaterThan(0);
        expect(step.body.en.length).toBeGreaterThan(0);
      }
    }
  });

  it('uses the verified public GitHub profile and local public assets', () => {
    expect(profile.githubUrl).toBe('https://github.com/danielll08');
    expect('cvUrl' in profile).toBe(false);
    expect('portraitUrl' in profile).toBe(false);
    expect(profile.positioning.vi).not.toBe(profile.positioning.en);
  });

  it('keeps the rewritten VI/EN copy structurally complete and factual', () => {
    const vietnameseCharacters = /[ăâđêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i;
    const flattenLocalized = (value: unknown, pathSegments: string[] = [], output: Array<{ path: string; vi: string; en: string }> = []) => {
      if (!value || typeof value !== 'object') return output;
      const record = value as Record<string, unknown> & { vi?: unknown; en?: unknown };
      if (typeof record.vi === 'string' && typeof record.en === 'string') {
        output.push({ path: pathSegments.join('.'), vi: record.vi, en: record.en });
        return output;
      }
      for (const [key, child] of Object.entries(record)) flattenLocalized(child, [...pathSegments, key], output);
      return output;
    };
    const pairs = [
      ...flattenLocalized(uiCopy, ['uiCopy']),
      ...flattenLocalized(projects, ['projects']),
      ...flattenLocalized(profile, ['profile']),
    ];
    expect(pairs.length).toBeGreaterThan(100);
    for (const pair of pairs) {
      expect(pair.vi.trim().length, `${pair.path} vi`).toBeGreaterThan(0);
      expect(pair.en.trim().length, `${pair.path} en`).toBeGreaterThan(0);
      expect(vietnameseCharacters.test(pair.en), `${pair.path} leaks Vietnamese into English`).toBe(false);
      if (pair.vi.length > 12) expect(pair.vi, `${pair.path} is untranslated`).not.toBe(pair.en);
      expect(pair.vi + pair.en, `${pair.path} fake metric`).not.toMatch(/\d+(?:[.,]\d+)?\s*%|\b\d+(?:[.,]\d+)?x\b/i);
    }
    for (const project of projects) {
      expect(project.hook.vi.length).toBeGreaterThan(0);
      expect(project.detail.vi.length).toBeGreaterThan(0);
      expect(project.hook.en.length).toBeGreaterThan(0);
      expect(project.detail.en.length).toBeGreaterThan(0);
    }
  });

});
