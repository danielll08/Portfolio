/**
 * Shared contract for the Aurora Orbital Cinema intro.
 * Owned in this wave by the intro/motion implementer; other workers may read
 * but not redefine it.
 *
 * The timings are deliberately longer than the previous boot sequence. The
 * sequence is a directed film, not simultaneous decoration: one continuous camera
 * move carries the viewer through the beats. Light/flash punctuation is reserved
 * for the final convergence and handoff. All scenes must remain skippable and
 * auto-complete.
 */

export const introDurationMs = 17_800;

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
    end: 3.2,
    cut: 'cut',
    purpose: 'Near-black opening, sparse aurora bokeh/particles and one precise signal ping; establish cinematic quiet before information appears.',
  },
  {
    id: 'orbital-blueprint',
    titleVi: 'Bản vẽ quỹ đạo',
    titleEn: 'Orbital blueprint',
    start: 3.2,
    end: 4.4,
    cut: 'flash',
    purpose: 'Large Vietnamese typography on the left and a precise orbital measurement instrument on the right; typography carries the scene.',
  },
  {
    id: 'project-reel-one',
    titleVi: 'Hệ thống một',
    titleEn: 'Systems I',
    start: 4.4,
    end: 8.9,
    cut: 'cut',
    purpose: 'Project-first depth-pass: Control Desk, DuoSync and Reel Desk each receive one readable focal stop inside the continuous descent.',
  },
  {
    id: 'project-reel-two',
    titleVi: 'Hệ thống hai',
    titleEn: 'Systems II',
    start: 8.9,
    end: 13.4,
    cut: 'leak',
    purpose: 'Second depth-pass for Tern, LexiNote and PaintCode Finder; the camera continues through z-depth without lateral sliding.',
  },
  {
    id: 'automation-flow',
    titleVi: 'Tự động hóa',
    titleEn: 'Automation',
    start: 13.4,
    end: 14.6,
    cut: 'leak',
    purpose: 'Input → process → output becomes a spatial network with labeled nodes, moving packets and a controlled light leak.',
  },
  {
    id: 'system-index',
    titleVi: 'Chỉ mục',
    titleEn: 'Systems index',
    start: 14.6,
    end: 15.8,
    cut: 'cut',
    purpose: 'A compressed six-system ledger plus constellation/index geometry; dense but still readable.',
  },
  {
    id: 'converge',
    titleVi: 'Hội tụ',
    titleEn: 'Converge',
    start: 15.8,
    end: 16.95,
    cut: 'flash',
    purpose: 'Particles, project nodes and scan arcs converge into the Daniel signal core; the wordmark assembles late, not at the start.',
  },
  {
    id: 'handoff',
    titleVi: 'Trao tay',
    titleEn: 'Handoff',
    start: 16.95,
    end: 17.8,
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
  { projectId: 'control-desk', sceneId: 'project-reel-one', start: 4.4, end: 5.9 },
  { projectId: 'duosync', sceneId: 'project-reel-one', start: 5.9, end: 7.4 },
  { projectId: 'reel-desk', sceneId: 'project-reel-one', start: 7.4, end: 8.9 },
  { projectId: 'tern', sceneId: 'project-reel-two', start: 8.9, end: 10.4 },
  { projectId: 'lexinote', sceneId: 'project-reel-two', start: 10.4, end: 11.9 },
  { projectId: 'paintcode-finder', sceneId: 'project-reel-two', start: 11.9, end: 13.4 },
];

export type IntroGlitchTechnique = 'slice-jump' | 'rgb-split' | 'frame-repeat' | 'hard-flash' | 'ghost-echo';

export interface IntroGlitchHitContract {
  id: string;
  at: number;
  durationMs: number;
  anchor: 'project-stop' | 'reel-break' | 'automation' | 'convergence' | 'handoff';
  techniques: IntroGlitchTechnique[];
  purpose: string;
}

/**
 * B · Glitch Reel hit map. No scene or project-stop timing changed: most hits
 * start exactly on an existing camera-beat boundary and end while the incoming
 * panel is still travelling. DuoSync and PaintCode are offset 240ms into their
 * 720ms glides (and lightly extended) so their chroma/repeat layers land on a
 * visible incoming/outgoing composite instead of an opacity-zero panel; every
 * hit still resolves before readable dwell. The rhythm is intentionally uneven: the first two
 * project stops establish the reel syntax, Reel Desk and LexiNote are left
 * clean, the reel break doubles as Tern's entry impact, then PaintCode,
 * automation, convergence and handoff answer with
 * stronger impacts. This is the restrained strongest subset, not a hit on
 * every possible boundary.
 */
export const introGlitchHits: IntroGlitchHitContract[] = [
  {
    id: 'control-depth-impact',
    at: 4.4,
    durationMs: 130,
    anchor: 'project-stop',
    techniques: ['slice-jump', 'ghost-echo'],
    purpose: 'A short horizontal slice and receding echo slam the first project artifact into the reel without covering settled copy.',
  },
  {
    id: 'duosync-frame-split',
    at: 6.14,
    durationMs: 150,
    anchor: 'project-stop',
    techniques: ['frame-repeat', 'rgb-split'],
    purpose: 'A quantized repeat with restrained chromatic separation makes the second stop feel machine-assembled while its artifact joins the visible composite.',
  },
  {
    id: 'reel-break-hard-cut',
    at: 8.9,
    durationMs: 170,
    anchor: 'reel-break',
    techniques: ['hard-flash', 'slice-jump', 'frame-repeat'],
    purpose: 'The reel-one/reel-two break gets the strongest impact: one hard cyan-white flash, sliced horizontal displacement and a repeated-frame stutter.',
  },
  {
    id: 'paintcode-chroma-echo',
    at: 12.14,
    durationMs: 150,
    anchor: 'project-stop',
    techniques: ['rgb-split', 'ghost-echo'],
    purpose: 'PaintCode enters through chromatic separation and a brief ghosted artifact echo on the visible incoming composite, then immediately returns to a clean readable stop.',
  },
  {
    id: 'automation-frame-flash',
    at: 13.4,
    durationMs: 150,
    anchor: 'automation',
    techniques: ['hard-flash', 'frame-repeat'],
    purpose: 'The automation chapter starts with a hard machine pulse and stepped frame repeat; the water itself keeps moving underneath.',
  },
  {
    id: 'convergence-chroma-assembly',
    at: 15.8,
    durationMs: 175,
    anchor: 'convergence',
    techniques: ['rgb-split', 'ghost-echo', 'slice-jump'],
    purpose: 'The convergence assembly receives one layered chromatic/ghosted slice before the wordmark settles, amplifying the existing flash cut.',
  },
  {
    id: 'handoff-hard-release',
    at: 16.95,
    durationMs: 145,
    anchor: 'handoff',
    techniques: ['hard-flash', 'slice-jump'],
    purpose: 'The handoff releases through one final hard flash and slice jump that resolves into the hero rather than freezing the water.',
  },
];

/**
 * Reduced-motion behaviour is intentionally stricter than “plain cuts”: the
 * application routes those users directly to the complete static exhibition,
 * so there is no intro playback, no fish ceremony and no glitch hit at all.
 * Do not add motion to this path merely to satisfy a reduced-motion intro.
 */
export const introReducedMotionPath = 'complete-static-exhibition-no-intro-playback' as const;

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
    end: 0.48,
    purpose: 'Brightest azure water, surface god-rays and active caustics carry the impact, opening copy and first descent beats.',
  },
  {
    id: 'twilight',
    start: 0.38,
    end: 0.74,
    purpose: 'Light cools and dims while dense marine snow and bioluminescent motes drift past the middle project depth-stops.',
  },
  {
    id: 'midnight-deep',
    start: 0.64,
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
