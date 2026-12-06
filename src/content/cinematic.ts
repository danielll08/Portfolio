import type { CinematicChapterContract } from './types';

export const cinematicChapterCount = 8;

export const cinematicChapters: CinematicChapterContract[] = [
  {
    id: 'boot',
    order: 1,
    label: { vi: 'Mở máy', en: 'Roll' },
    totalOrderLabel: '01 / 08',
  },
  {
    id: 'blueprint',
    order: 2,
    label: { vi: 'Bản vẽ', en: 'Blueprint' },
    totalOrderLabel: '02 / 08',
  },
  {
    id: 'hero',
    order: 3,
    label: { vi: 'Giới thiệu', en: 'Intro' },
    totalOrderLabel: '03 / 08',
  },
  {
    id: 'project-index',
    order: 4,
    label: { vi: 'Hồ sơ dự án', en: 'Project files' },
    totalOrderLabel: '04 / 08',
  },
  {
    id: 'project-feature',
    order: 5,
    label: { vi: 'Dòng dự án', en: 'Work sequence' },
    totalOrderLabel: '05 / 08',
  },
  {
    id: 'automation',
    order: 6,
    label: { vi: 'Luồng máy', en: 'Machine flows' },
    totalOrderLabel: '06 / 08',
  },
  {
    id: 'systems',
    order: 7,
    label: { vi: 'Hệ thống', en: 'Systems' },
    totalOrderLabel: '07 / 08',
  },
  {
    id: 'contact',
    order: 8,
    label: { vi: 'Trao tay', en: 'Handoff' },
    totalOrderLabel: '08 / 08',
  },
];

export const cinematicDomContract = {
  shell: '[data-cinematic-shell]',
  chapter: '[data-cinematic-chapter]',
  hudTop: '[data-hud-top]',
  hudBottom: '[data-hud-bottom]',
  skipIntro: '[data-skip-intro]',
  projectCard: '[data-project-card]',
  projectFeature: '[data-project-feature]',
  automationFlow: '[data-automation-flow]',
  systemLedger: '[data-system-ledger]',
} as const;
