import { createElement as h } from 'react';
import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AutomationObservatory, automationSystemPanelId } from '../../src/components/AutomationObservatory';
import { ProjectFeature, ProjectIndex, projectFeaturePanelId } from '../../src/components/CinematicProjects';
import { LanguageProvider } from '../../src/content/language';
import { projects } from '../../src/content/projects';

function renderWithLanguage(node: ReactElement) {
  return renderToString(h(LanguageProvider, null, node));
}

describe('scroll-first sequence contracts', () => {
  it('renders every project feature as its own scrollable panel instead of one click-only selection', () => {
    const html = renderWithLanguage(h(ProjectFeature, {
      projects,
      project: projects[0],
      onSelect: () => undefined,
      onOpen: () => undefined,
    }));

    expect(html.match(/data-project-feature-panel=/g)).toHaveLength(projects.length);
    expect(html.match(/class="film-button"/g)?.length ?? 0).toBeGreaterThanOrEqual(projects.length);
    expect(html).toContain('Cuộn là cách xem chính');
    for (const project of projects) {
      expect(html).toContain(`id="${projectFeaturePanelId(project.id)}"`);
      expect(html).toContain(project.name);
    }
  });

  it('links project-index cards directly to their feature panels', () => {
    const html = renderWithLanguage(h(ProjectIndex, {
      projects,
      onSelect: () => undefined,
    }));

    for (const project of projects) {
      expect(html).toContain(`href="#${projectFeaturePanelId(project.id)}"`);
    }
  });

  it('renders every automation flow in the scroll sequence while keeping shortcut controls', () => {
    const html = renderWithLanguage(h(AutomationObservatory, { projects }));

    expect(html.match(/data-automation-system-panel=/g)).toHaveLength(projects.length);
    expect(html.match(/automation-node--input/g)).toHaveLength(projects.length);
    expect(html.match(/automation-node--process/g)).toHaveLength(projects.length);
    expect(html.match(/automation-node--output/g)).toHaveLength(projects.length);
    expect(html).toContain('Cuộn là đường chính');
    expect(html).not.toContain('role="tab"');
    for (const project of projects) {
      expect(html).toContain(`id="${automationSystemPanelId(project.id)}"`);
      expect(html).toContain(project.name);
    }
  });
});
