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

const projectTravel = 0.72;
const chapterTravel = 0.62;

export const introDepthBeats: IntroDepthBeat[] = [
  { start: 0, travel: 0.95 },
  { start: sceneStart('boot-signal'), travel: chapterTravel },
  { start: sceneStart('orbital-blueprint'), travel: chapterTravel },
  ...introProjectStops.map((stop) => ({ start: stop.start, travel: projectTravel })),
  { start: sceneStart('automation-flow'), travel: chapterTravel },
  { start: sceneStart('system-index'), travel: chapterTravel },
  { start: sceneStart('converge'), travel: chapterTravel },
  { start: sceneStart('handoff'), travel: 0.55 },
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

export const signatureEvents = {
  eclipse: { start: zoneCrossings.shallow.center - 0.85, peak: zoneCrossings.shallow.center, end: zoneCrossings.shallow.center + 1.05 },
  shockwave: { start: zoneCrossings.midnight.center - 0.6, peak: zoneCrossings.midnight.center, end: zoneCrossings.midnight.center + 1.2 },
};

const convergeStart = sceneStart('converge');
const handoffStart = sceneStart('handoff');

/**
 * Grand intro→interior metamorphosis contract.
 *
 * The fish ceremony is deliberately hybrid rather than scrubbed: the intro
 * clock triggers it once, then the school flows autonomously across the
 * handoff. Scroll input only bends the current around that autonomous swim;
 * it never reverses the creatures like a video wipe and never blocks the
 * skip control. The first part overlaps the intro convergence so the fish
 * can visibly be born out of the six project constellation nodes before the
 * intro unmounts. It starts once those artifacts have assembled (their entry
 * motion holds from roughly 0.32s to 0.60s after the scene begins), so their
 * dissolve overlaps the fish births instead of the school appearing beside
 * still-moving panels.
 */
export const introCeremonyStartSeconds = convergeStart + 0.52;
export const introCeremonyDurationSeconds = 5.35;
export const introCeremonyEventName = 'portfolio:intro-grand-handoff';

export interface IntroCeremonyDetail {
  /** performance.now() timestamp at which the metamorphosis clock started. */
  ceremonyStartAt: number;
  /** performance.now() timestamp at which the intro component is scheduled to hand off. */
  introEndAt: number;
  durationSeconds: number;
}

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
  /** Descent burst: bubble/particle rush sweeping up past the camera on every glide. */
  burst: number;
  /** Accumulated burst rise in screen heights; monotonic so bubbles never stutter. */
  burstRise: number;
  /** Shallows → twilight signature: a whale silhouette crossing overhead (0..1 path progress). */
  eclipsePath: number;
  eclipse: number;
  eclipseDim: number;
  causticCollapse: number;
  causticReform: number;
  /** Twilight → abyss signature: inhale, shockwave ring, full-frame bloom flood. */
  inhale: number;
  shockRadius: number;
  shock: number;
  flood: number;
  signature: '' | 'eclipse' | 'shockwave';
}

export function createIntroChoreography(): IntroChoreography {
  return {
    sun: 1, twilight: 0, midnight: 0, shallowPulse: 0, midnightPulse: 0, shallowFlare: 0, midnightFlare: 0,
    passage: 0, passagePhase: 0, zoneSweep: 0, radiance: 0, strataNear: 130, strataMid: 130, strataFar: 130,
    immersion: 0, crescendo: 0, handoffBloom: 0, handoffIris: 0, instrumentIn: 0, abyssGlow: 0,
    burst: 0, burstRise: 0, eclipsePath: 0, eclipse: 0, eclipseDim: 0, causticCollapse: 0, causticReform: 0,
    inhale: 0, shockRadius: 0, shock: 0, flood: 0, signature: '',
  };
}

/*
 * Signature events. Each zone crossing gets one unmistakable moment with an
 * explicit beginning, peak and settle:
 *  - shallows → twilight "eclipse": a whale silhouette enters far overhead,
 *    its shadow column sweeps through the god rays and the caustic net
 *    collapses beneath it (peak), then the caustics re-form outward in the
 *    twilight palette as it leaves (settle).
 *  - twilight → abyss "shockwave": the water inhales and dims (beginning),
 *    a bioluminescent shockwave tears outward with a full-frame bloom flood
 *    (peak), then the ring thins into darkness and the instrument light
 *    takes over (settle).
 * Every other glide carries a bubble rush rising past the camera.
 */
const burstLead = 0.14;
const burstTail = 0.5;
const burstSpan = 1.9;

export function introChoreographyAt(seconds: number): IntroChoreography {
  return introChoreographyInto(seconds, createIntroChoreography());
}

/** Allocation-free variant for render loops: fills and returns `out`. */
export function introChoreographyInto(seconds: number, out: IntroChoreography): IntroChoreography {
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

  let burst = 0;
  let burstRise = 0;
  for (let index = 1; index < introDepthBeats.length; index += 1) {
    const beat = introDepthBeats[index];
    const from = beat.start - burstLead;
    const peak = beat.start + beat.travel * 0.45;
    const to = beat.start + beat.travel + burstTail;
    burstRise += massGlide((seconds - from) / (to - from)) * burstSpan;
    if (seconds > from && seconds < to) {
      const envelope = seconds < peak ? smooth01((seconds - from) / (peak - from)) : 1 - smooth01((seconds - peak) / (to - peak));
      burst = Math.max(burst, envelope);
    }
  }

  const { eclipse: eclipseWindow, shockwave } = signatureEvents;
  const eclipseLocal = (seconds - eclipseWindow.start) / (eclipseWindow.end - eclipseWindow.start);
  const eclipseActive = eclipseLocal > 0 && eclipseLocal < 1;
  const eclipse = eclipseActive ? smooth01(eclipseLocal / 0.14) * (1 - smooth01((eclipseLocal - 0.86) / 0.14)) : 0;
  const eclipseDim = gauss(seconds, eclipseWindow.peak, 0.3);
  const causticCollapse = smooth01((seconds - (eclipseWindow.peak - 0.6)) / 0.52) * (1 - smooth01((seconds - eclipseWindow.peak) / 0.14));
  const causticReform = seconds > eclipseWindow.peak ? clamp01((seconds - eclipseWindow.peak) / 0.95) : 0;

  const inhale = smooth01((seconds - shockwave.start) / (shockwave.peak - shockwave.start - 0.06)) * (1 - smooth01((seconds - (shockwave.peak - 0.06)) / 0.1));
  const shockLocal = clamp01((seconds - (shockwave.peak - 0.06)) / (shockwave.end - shockwave.peak));
  const shockRadius = 1 - (1 - shockLocal) * (1 - shockLocal) * (1 - shockLocal);
  const shock = shockLocal > 0 && shockLocal < 1 ? Math.pow(1 - shockLocal, 1.25) * smooth01(shockLocal / 0.05) : 0;
  const flood = gauss(seconds, shockwave.peak, 0.17);
  const signature = eclipseActive ? 'eclipse' : seconds > shockwave.start && seconds < shockwave.end ? 'shockwave' : '';
  // The zone glides keep a lighter bubble rush so the signature reads as the single headline event.
  if (eclipseActive || signature === 'shockwave') burst *= 0.45;

  out.sun = sun;
  out.twilight = twilight;
  out.midnight = midnight;
  out.shallowPulse = shallowPulse;
  out.midnightPulse = midnightPulse;
  out.shallowFlare = shallowFlare;
  out.midnightFlare = midnightFlare;
  out.passage = passage;
  out.passagePhase = passagePhase;
  out.zoneSweep = zoneSweep;
  out.radiance = radiance;
  out.strataNear = strataNear;
  out.strataMid = strataMid;
  out.strataFar = strataFar;
  out.immersion = immersion;
  out.crescendo = crescendo;
  out.handoffBloom = handoffBloom;
  out.handoffIris = handoffIris;
  out.instrumentIn = instrumentIn;
  out.abyssGlow = abyssGlow;
  out.burst = burst;
  out.burstRise = burstRise;
  out.eclipsePath = eclipseActive ? eclipseLocal : 0;
  out.eclipse = eclipse;
  out.eclipseDim = eclipseDim;
  out.causticCollapse = causticCollapse;
  out.causticReform = causticReform;
  out.inhale = inhale;
  out.shockRadius = shockRadius;
  out.shock = shock;
  out.flood = flood;
  out.signature = signature;
  return out;
}
