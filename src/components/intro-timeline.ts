import { introDurationMs, introProjectStops, introScenes } from '../content/intro-sequence';

/*
 * Deterministic clock → choreography for the underwater intro. Every value is a
 * pure function of intro seconds so the shader, the DOM depth panels and the
 * CSS transition layers stay frame-locked without reading scroll position.
 *
 * Camera: one depth beat per panel. A beat starts with a heavy z-glide
 * (smootherstep: zero velocity and zero acceleration at both ends, so the
 * camera visibly gathers and sheds mass) and then holds with a slow forward
 * creep, so readable stops never freeze and never slide laterally.
 */

const sceneStart = (id: string) => introScenes.find((scene) => scene.id === id)?.start ?? 0;
const totalSeconds = introDurationMs / 1000;

export interface IntroDepthBeat {
  start: number;
  travel: number;
}

const projectTravel = 0.82;
const chapterTravel = 0.7;

export const introDepthBeats: IntroDepthBeat[] = [
  { start: 0, travel: 0.95 },
  { start: sceneStart('boot-signal'), travel: chapterTravel },
  { start: sceneStart('orbital-blueprint'), travel: chapterTravel },
  ...introProjectStops.map((stop) => ({ start: stop.start, travel: projectTravel })),
  { start: sceneStart('automation-flow'), travel: chapterTravel },
  { start: sceneStart('system-index'), travel: chapterTravel },
  { start: sceneStart('converge'), travel: chapterTravel },
  { start: sceneStart('handoff'), travel: 0.6 },
];

const holdCreep = 0.03;
const finalPush = 0.18;

export function massGlide(value: number) {
  const x = clamp01(value);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function smooth01(value: number) {
  const x = clamp01(value);
  return x * x * (3 - 2 * x);
}

function bell(seconds: number, center: number, halfWidth: number) {
  return smooth01(1 - Math.abs(seconds - center) / halfWidth);
}

function gauss(seconds: number, center: number, sigma: number) {
  const d = (seconds - center) / sigma;
  return Math.exp(-d * d);
}

export function introCameraAt(seconds: number) {
  const first = introDepthBeats[0];
  if (seconds <= first.travel) return -finalPush + massGlide(seconds / first.travel) * finalPush;
  let index = 0;
  for (let candidate = introDepthBeats.length - 1; candidate >= 0; candidate -= 1) {
    if (seconds >= introDepthBeats[candidate].start) {
      index = candidate;
      break;
    }
  }
  const beat = introDepthBeats[index];
  const arrive = beat.start + beat.travel;
  if (index > 0 && seconds < arrive) {
    const from = index - 1 + holdCreep;
    return from + (index - from) * massGlide((seconds - beat.start) / beat.travel);
  }
  const isLast = index === introDepthBeats.length - 1;
  const holdEnd = isLast ? totalSeconds : introDepthBeats[index + 1].start;
  const hold = smooth01((seconds - arrive) / Math.max(holdEnd - arrive, 0.001));
  return index + hold * (isLast ? finalPush : holdCreep);
}

function travelCenter(beat: IntroDepthBeat) {
  return beat.start + beat.travel / 2;
}

// Zone crossings ride the glide into Reel Desk (shallows → twilight) and into PaintCode Finder (twilight → abyss).
const shallowBeat = introDepthBeats[3 + 2];
const midnightBeat = introDepthBeats[3 + 5];
export const zoneCrossings = {
  shallow: { center: travelCenter(shallowBeat), halfWindow: 1 },
  midnight: { center: travelCenter(midnightBeat), halfWindow: 1 },
};

const convergeStart = sceneStart('converge');
const handoffStart = sceneStart('handoff');

export interface IntroChoreography {
  sun: number;
  twilight: number;
  midnight: number;
  shallowPulse: number;
  midnightPulse: number;
  shallowFlare: number;
  midnightFlare: number;
  passage: number;
  passagePhase: number;
  zoneSweep: number;
  radiance: number;
  strataNear: number;
  strataMid: number;
  strataFar: number;
  immersion: number;
  crescendo: number;
  handoffBloom: number;
  handoffIris: number;
  instrumentIn: number;
  abyssGlow: number;
}

export function introChoreographyAt(seconds: number): IntroChoreography {
  const { shallow, midnight: deep } = zoneCrossings;
  const shallowLocal = (seconds - (shallow.center - shallow.halfWindow)) / (shallow.halfWindow * 2);
  const deepLocal = (seconds - (deep.center - deep.halfWindow)) / (deep.halfWindow * 2);
  const midnight = smooth01(deepLocal);
  const sun = 1 - smooth01(shallowLocal);
  const twilight = smooth01(shallowLocal) * (1 - midnight);

  let passage = 0;
  let passagePhase = 0;
  let strataLocal = -1;
  for (let index = 1; index < introDepthBeats.length; index += 1) {
    const beat = introDepthBeats[index];
    const local = (seconds - beat.start) / beat.travel;
    if (local > 0 && local < 1) {
      passage = Math.sin(local * Math.PI);
      passagePhase = local;
    }
    // Strata need a little run-up and run-out so they enter and leave the frame fully.
    const lead = 0.32;
    const extended = (seconds - (beat.start - lead)) / (beat.travel + lead * 2);
    if (extended >= 0 && extended <= 1) strataLocal = extended;
  }
  const strataVisible = strataLocal >= 0;
  // Positions in vh: strata rise past the descending camera at three parallax speeds.
  const strataNear = strataVisible ? 130 - massGlide(strataLocal) * 190 : 130;
  const strataMid = strataVisible ? 115 - massGlide(strataLocal) * 140 : 130;
  const strataFar = strataVisible ? 100 - massGlide(strataLocal) * 95 : 130;

  const shallowPulse = bell(seconds, shallow.center, shallow.halfWindow);
  const midnightPulse = bell(seconds, deep.center, deep.halfWindow);
  const shallowFlare = gauss(seconds, shallow.center, 0.2);
  const midnightFlare = gauss(seconds, deep.center, 0.22);
  const zoneSweep = shallowLocal > 0 && shallowLocal < 1 ? shallowLocal : deepLocal > 0 && deepLocal < 1 ? deepLocal : 0;
  let travelGlints = 0;
  for (let index = 1; index < introDepthBeats.length; index += 1) travelGlints = Math.max(travelGlints, gauss(seconds, travelCenter(introDepthBeats[index]), 0.16));
  const radiance = Math.max(shallowFlare, midnightFlare, travelGlints * 0.42);

  const immersionIn = smooth01((seconds - 0.96) / 1.26);
  const immersionOut = smooth01((seconds - convergeStart) / 1.75);
  const immersion = clamp01(immersionIn * (1 - immersionOut));
  const crescendo = smooth01((seconds - (convergeStart - 0.6)) / 1.9);
  const handoffBloom = smooth01((seconds - (handoffStart - 0.35)) / 1.05);
  const handoffIris = gauss(seconds, totalSeconds - 0.52, 0.352);
  const instrumentLocal = clamp01((seconds - (deep.center - 0.4)) / 4.4);
  const instrumentIn = instrumentLocal - Math.sin(instrumentLocal * Math.PI * 2) * 0.0875;
  const abyssGlow = smooth01((seconds - (deep.center - 1.4)) / 2.6);

  return {
    sun,
    twilight,
    midnight,
    shallowPulse,
    midnightPulse,
    shallowFlare,
    midnightFlare,
    passage,
    passagePhase,
    zoneSweep,
    radiance,
    strataNear,
    strataMid,
    strataFar,
    immersion,
    crescendo,
    handoffBloom,
    handoffIris,
    instrumentIn,
    abyssGlow,
  };
}
