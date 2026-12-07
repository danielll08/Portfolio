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

export const introDurationMs = 14_800;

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
    id: 'water-drop',
    titleVi: 'Giọt nước',
    titleEn: 'Water drop',
    start: 0,
    end: 2,
    cut: 'leak',
    purpose: 'A realistic drop falls into the dark ocean; impact rings propagate across the water and resolve into the orbital instrument.',
  },
  {
    id: 'boot-signal',
    titleVi: 'Mở máy',
    titleEn: 'Roll',
    start: 2,
    end: 2.9,
    cut: 'cut',
    purpose: 'Near-black opening, sparse aurora bokeh/particles and one precise signal ping; establish cinematic quiet before information appears.',
  },
  {
    id: 'orbital-blueprint',
    titleVi: 'Bản vẽ quỹ đạo',
    titleEn: 'Orbital blueprint',
    start: 2.9,
    end: 4,
    cut: 'flash',
    purpose: 'Large Vietnamese typography on the left and a precise orbital measurement instrument on the right; typography carries the scene.',
  },
  {
    id: 'project-reel-one',
    titleVi: 'Hệ thống một',
    titleEn: 'Systems I',
    start: 4,
    end: 7.2,
    cut: 'cut',
    purpose: 'Project-first depth-pass: Control Desk, DuoSync and Reel Desk each receive one readable focal stop inside the continuous descent.',
  },
  {
    id: 'project-reel-two',
    titleVi: 'Hệ thống hai',
    titleEn: 'Systems II',
    start: 7.2,
    end: 10.4,
    cut: 'leak',
    purpose: 'Second depth-pass for IELTS Tutor, Lexinote and Dynamic Taskbar; the camera continues through z-depth without lateral sliding.',
  },
  {
    id: 'automation-flow',
    titleVi: 'Tự động hóa',
    titleEn: 'Automation',
    start: 10.4,
    end: 11.7,
    cut: 'leak',
    purpose: 'Input → process → output becomes a spatial network with labeled nodes, moving packets and a controlled light leak.',
  },
  {
    id: 'system-index',
    titleVi: 'Chỉ mục',
    titleEn: 'Systems index',
    start: 11.7,
    end: 12.75,
    cut: 'cut',
    purpose: 'A compressed six-system ledger plus constellation/index geometry; dense but still readable.',
  },
  {
    id: 'converge',
    titleVi: 'Hội tụ',
    titleEn: 'Converge',
    start: 12.75,
    end: 13.9,
    cut: 'flash',
    purpose: 'Particles, project nodes and scan arcs converge into the Daniel signal core; the wordmark assembles late, not at the start.',
  },
  {
    id: 'handoff',
    titleVi: 'Trao tay',
    titleEn: 'Handoff',
    start: 13.9,
    end: 14.8,
    cut: 'iris',
    purpose: 'A final white/cyan flash or iris resolves into the hero; the intro must feel continuous with the page rather than a separate poster.',
  },
];


export interface IntroProjectStopContract {
  projectId: string;
  sceneId: 'project-reel-one' | 'project-reel-two';
  start: number;
  end: number;
}

/**
 * Inside the two legacy reel scenes the camera now makes six individual
 * depth-stops. Keeping the stops inside the existing scene contract preserves
 * the public intro clock while making one project focal at a time.
 */
export const introProjectStops: IntroProjectStopContract[] = [
  { projectId: 'control-desk', sceneId: 'project-reel-one', start: 4, end: 5.0667 },
  { projectId: 'duosync', sceneId: 'project-reel-one', start: 5.0667, end: 6.1333 },
  { projectId: 'reel-desk', sceneId: 'project-reel-one', start: 6.1333, end: 7.2 },
  { projectId: 'ielts-tutor', sceneId: 'project-reel-two', start: 7.2, end: 8.2667 },
  { projectId: 'lexinote', sceneId: 'project-reel-two', start: 8.2667, end: 9.3333 },
  { projectId: 'dynamic-taskbar', sceneId: 'project-reel-two', start: 9.3333, end: 10.4 },
];

export const introSceneCount = introScenes.length;

export interface IntroDepthZoneContract {
  id: 'sunlit-shallows' | 'twilight' | 'midnight-deep';
  start: number;
  end: number;
  purpose: string;
}

/**
 * Environmental zones are continuous blends, not cuts: each range overlaps the
 * next so light, density, particulate character and palette mutate with depth.
 * The scene clock stays unchanged; these zones grade the world around it.
 */
export const introDepthZones: IntroDepthZoneContract[] = [
  {
    id: 'sunlit-shallows',
    start: 0,
    end: 0.38,
    purpose: 'Brightest azure water, surface god-rays and active caustics carry the impact, opening copy and first descent beats.',
  },
  {
    id: 'twilight',
    start: 0.25,
    end: 0.73,
    purpose: 'Light cools and dims while dense marine snow and bioluminescent motes drift past the middle project depth-stops.',
  },
  {
    id: 'midnight-deep',
    start: 0.6,
    end: 1,
    purpose: 'Near-black blue pressure darkness; the orbital instrument becomes the dominant discovery light for convergence, DANIEL and handoff.',
  },
];

export const auroraIntroPalette = {
  background: '#020f1c',
  deepest: '#00060d',
  panel: '#071b2d',
  panel2: '#0b2941',
  text: '#f2f8ff',
  secondary: '#bdd0e3',
  muted: '#9fb4ca',
  signal: '#6fc8ff',
  signalDim: '#3eb2f2',
  steel: '#8ab8ff',
  ice: '#e7f5ff',
  hairline: 'rgba(111, 200, 255, 0.24)',
} as const;
