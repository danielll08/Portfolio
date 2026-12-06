import { describe, expect, it } from 'vitest';
import { uiCopy } from '../../src/content/ui-copy';
import { cinematicChapters } from '../../src/content/cinematic';
import { profile } from '../../src/content/profile';
import { projects } from '../../src/content/projects';
import type { LocalizedText } from '../../src/content/types';
import { machineStepStates } from '../../src/scene/materials';
import { artifactInterfaceCopy } from '../../src/components/ProjectArt';

function objectKeys(value: unknown, prefix = ''): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return objectKeys(child, path);
  }).sort();
}

function placeholders(value: string) {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

function isLocalizedText(value: unknown): value is LocalizedText {
  return Boolean(value && typeof value === 'object' && 'vi' in value && 'en' in value);
}

function collectLocalizedText(value: unknown, output: LocalizedText[] = []): LocalizedText[] {
  if (isLocalizedText(value)) output.push(value);
  else if (Array.isArray(value)) value.forEach((item) => collectLocalizedText(item, output));
  else if (value && typeof value === 'object') Object.values(value).forEach((item) => collectLocalizedText(item, output));
  return output;
}

describe('bilingual UI copy contract', () => {
  it('keeps the Vietnamese and English dictionaries structurally identical', () => {
    expect(objectKeys(uiCopy.vi)).toEqual(objectKeys(uiCopy.en));
  });

  it('keeps every UI string non-empty and free of mojibake', () => {
    for (const language of ['vi', 'en'] as const) {
      const walk = (value: unknown): void => {
        if (typeof value === 'string') {
          expect(value.trim().length).toBeGreaterThan(0);
          expect(value).not.toContain('�');
        } else if (value && typeof value === 'object') {
          Object.values(value).forEach(walk);
        }
      };
      walk(uiCopy[language]);
    }
  });

  it('uses the same interpolation slots in both languages', () => {
    const compare = (viValue: unknown, enValue: unknown, path = 'copy'): void => {
      if (typeof viValue === 'string' && typeof enValue === 'string') {
        expect(placeholders(enValue), path).toEqual(placeholders(viValue));
      } else if (viValue && enValue && typeof viValue === 'object' && typeof enValue === 'object') {
        for (const key of Object.keys(viValue)) {
          compare(
            (viValue as Record<string, unknown>)[key],
            (enValue as Record<string, unknown>)[key],
            `${path}.${key}`,
          );
        }
      }
    };
    compare(uiCopy.vi, uiCopy.en);
  });

  it('keeps Vietnamese as the documented default and defines coherent metadata for both languages', () => {
    expect(uiCopy.vi.meta.locale).toBe('vi_VN');
    expect(uiCopy.en.meta.locale).toBe('en_US');
    expect(uiCopy.vi.meta.title).toBe(uiCopy.en.meta.title);
    expect(uiCopy.vi.meta.description).not.toBe(uiCopy.en.meta.description);
  });

  it('locks the personal builder statement into hero, fallback and profile copy', () => {
    expect(uiCopy.vi.hero.roleTop).toBe('Xây hệ thống phần mềm');
    expect(uiCopy.vi.hero.roleBottom).toBe('chạy thật, dùng thật.');
    expect(uiCopy.en.hero.roleTop).toBe('Building software systems');
    expect(uiCopy.en.hero.roleBottom).toBe('that actually run.');
    expect(profile.role.vi).toBe('Xây hệ thống phần mềm chạy thật, dùng thật.');
    expect(profile.role.en).toBe('Building software systems that actually run.');
    expect(uiCopy.vi.fallback.title).toContain('chạy thật, dùng thật.');
    expect(uiCopy.en.fallback.title).toContain('actually run');
  });
});

describe('localized content completeness', () => {
  it('keeps every localized project/profile/chapter field complete in both languages', () => {
    const localized = [
      ...collectLocalizedText(projects),
      ...collectLocalizedText(profile),
      ...collectLocalizedText(cinematicChapters),
      ...collectLocalizedText(artifactInterfaceCopy),
      machineStepStates.completed.label,
      machineStepStates.current.label,
      machineStepStates.waiting.label,
    ];
    expect(localized.length).toBeGreaterThan(100);
    for (const text of localized) {
      expect(text.vi.trim().length).toBeGreaterThan(0);
      expect(text.en.trim().length).toBeGreaterThan(0);
      expect(text.vi).not.toContain('�');
      expect(text.en).not.toContain('�');
    }
  });

  it('keeps every machine step fully localized', () => {
    for (const project of projects) {
      for (const step of project.machine) {
        for (const field of [step.title, step.body, step.input, step.output]) {
          expect(field.vi.length).toBeGreaterThan(0);
          expect(field.en.length).toBeGreaterThan(0);
        }
      }
    }
  });
});
