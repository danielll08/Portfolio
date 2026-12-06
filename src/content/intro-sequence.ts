/**
 * Shared contract for the Aurora Orbital Cinema intro.
 * Owned by the leader; implementation workers may read but not redefine it.
 *
 * The timings are deliberately longer than the previous boot sequence. The
 * sequence is a directed film, not simultaneous decoration: one continuous camera
 * move carries the viewer through the beats. Light/flash punctuation is reserved
 * for the final convergence and handoff. All scenes must remain skippable and
 * auto-complete.
 */

export const introDurationMs = 11_800;

export type IntroCut = 'cut' | 'flash' | 'leak' | 'iris';

export interface IntroSceneContract {
  id: string;
  titleVi: string;
  titleEn: string;
  start: number;
  end: number;
  cut: IntroCut;
  purpose: string;
}

export const introScenes: IntroSceneContract[] = [
  {
    id: 'boot-signal',
    titleVi: 'Mở máy',
    titleEn: 'Roll',
    start: 0,
    end: 1.2,
    cut: 'cut',
    purpose: 'Near-black opening, sparse aurora bokeh/particles and one precise signal ping; establish cinematic quiet before information appears.',
  },
  {
    id: 'orbital-blueprint',
    titleVi: 'Bản vẽ quỹ đạo',
    titleEn: 'Orbital blueprint',
    start: 1.2,
    end: 2.9,
    cut: 'flash',
    purpose: 'Large Vietnamese typography on the left and a precise orbital measurement instrument on the right; typography carries the scene.',
  },
  {
    id: 'project-reel-one',
    titleVi: 'Hệ thống một',
    titleEn: 'Systems I',
    start: 2.9,
    end: 4.7,
    cut: 'cut',
    purpose: 'Project-first reel frame: big heading plus two rich procedural browser/system cards for Control Desk and DuoSync.',
  },
  {
    id: 'project-reel-two',
    titleVi: 'Hệ thống hai',
    titleEn: 'Systems II',
    start: 4.7,
    end: 6.3,
    cut: 'leak',
    purpose: 'Second project reel frame for Reel Desk and IELTS Tutor; cards slide/recompose rather than merely fading.',
  },
  {
    id: 'automation-flow',
    titleVi: 'Tự động hóa',
    titleEn: 'Automation',
    start: 6.3,
    end: 8.0,
    cut: 'leak',
    purpose: 'Input → process → output becomes a spatial network with labeled nodes, moving packets and a controlled light leak.',
  },
  {
    id: 'system-index',
    titleVi: 'Chỉ mục',
    titleEn: 'Systems index',
    start: 8.0,
    end: 9.7,
    cut: 'cut',
    purpose: 'A compressed six-system ledger plus constellation/index geometry; dense but still readable.',
  },
  {
    id: 'converge',
    titleVi: 'Hội tụ',
    titleEn: 'Converge',
    start: 9.7,
    end: 10.9,
    cut: 'flash',
    purpose: 'Particles, project nodes and scan arcs converge into the Daniel signal core; the wordmark assembles late, not at the start.',
  },
  {
    id: 'handoff',
    titleVi: 'Trao tay',
    titleEn: 'Handoff',
    start: 10.9,
    end: 11.8,
    cut: 'iris',
    purpose: 'A final white/cyan flash or iris resolves into the hero; the intro must feel continuous with the page rather than a separate poster.',
  },
];

export const introSceneCount = introScenes.length;

export const auroraIntroPalette = {
  background: '#041a2c',
  deepest: '#010b16',
  panel: '#0a243a',
  panel2: '#10344f',
  text: '#f2f8ff',
  secondary: '#bdd0e3',
  muted: '#9fb4ca',
  signal: '#6fc8ff',
  signalDim: '#3eb2f2',
  steel: '#8ab8ff',
  ice: '#e7f5ff',
  hairline: 'rgba(111, 200, 255, 0.24)',
} as const;
