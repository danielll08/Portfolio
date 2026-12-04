import { describe, expect, it } from 'vitest';
import { projects } from '../../src/content/projects';
import { profile } from '../../src/content/profile';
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
        expect(step.output.vi.length).toBeGreaterThan(0);
      }
    }
  });

  it('uses the verified public GitHub profile and local public assets', () => {
    expect(profile.githubUrl).toBe('https://github.com/danielll08');
    expect(profile.cvUrl).toBe('/Portfolio/assets/cv-dang-tuan-kiet.pdf');
    expect(profile.portraitUrl).toBe('/Portfolio/assets/dang-tuan-kiet.jpg');
  });
});
