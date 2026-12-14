import { createElement as h } from 'react';
import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SystemArchive } from '../../src/components/SystemArchive';
import { LanguageProvider } from '../../src/content/language';
import { projects } from '../../src/content/projects';

function renderWithLanguage(node: ReactElement) {
  return renderToString(h(LanguageProvider, null, node));
}

function normalizeServerHtml(html: string) {
  return html.replace(/<!-- -->/g, '').replace(/\s+/g, ' ');
}

describe('system archive contract', () => {
  it('renders six selectable rows with one tab stop and complete row facts', () => {
    const html = renderWithLanguage(h(SystemArchive, {
      projects,
      activeProjectId: projects[0].id,
      onInspectProject: () => undefined,
      onOpenMachine: () => undefined,
    }));

    expect(html.match(/role="tab"/g)).toHaveLength(projects.length);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html.match(/tabindex="-1"/g)).toHaveLength(projects.length - 1);
    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-label="Chỉ mục các máy phần mềm"');

    for (const project of projects) {
      const outcome = project.machine[project.machine.length - 1].output.vi;
      expect(html).toContain(project.name);
      expect(html).toContain(project.role.vi);
      expect(html).toContain(outcome);
      expect(html).toContain(`title="${project.technologies.join(', ')}"`);
    }
  });

  it('keeps the command panel live, bilingual-ready and connected to archive actions', () => {
    const html = renderWithLanguage(h(SystemArchive, {
      projects,
      activeProjectId: projects[1].id,
      onInspectProject: () => undefined,
      onOpenMachine: () => undefined,
    }));
    const selected = projects[1];

    expect(html).toContain('role="tabpanel"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('Kết quả');
    expect(html).toContain(selected.machine[selected.machine.length - 1].output.vi);
    expect(html).toContain('archive-action archive-action--primary');
    expect(html).toContain('archive-action archive-action--secondary');
    expect(html).toContain('Mở trong hành trình');
    expect(html).toContain('Mở cách hoạt động');
    for (const step of selected.machine) {
      expect(html).toContain(step.title.vi);
    }
  });

  it('compresses visible technologies without losing the full technology list', () => {
    const html = normalizeServerHtml(renderWithLanguage(h(SystemArchive, {
      projects,
      activeProjectId: projects[0].id,
      onInspectProject: () => undefined,
      onOpenMachine: () => undefined,
    })));

    for (const project of projects) {
      const visibleTechnologies = project.technologies.slice(0, 3);
      const hiddenCount = project.technologies.length - visibleTechnologies.length;
      const title = `title="${project.technologies.join(', ')}"`;
      const titleIndex = html.indexOf(title);
      expect(titleIndex, `${project.name} full technology title`).toBeGreaterThanOrEqual(0);
      const contentStart = html.indexOf('>', titleIndex) + 1;
      const contentEnd = html.indexOf('archive-row__steps', contentStart);
      const rowTechnologyHtml = html.slice(contentStart, contentEnd);

      for (const technology of visibleTechnologies) {
        expect(rowTechnologyHtml).toContain(technology);
      }
      for (const technology of project.technologies.slice(3)) {
        expect(rowTechnologyHtml).not.toContain(technology);
      }
      if (hiddenCount > 0) expect(rowTechnologyHtml).toContain(`+${hiddenCount}`);
    }
  });
});
