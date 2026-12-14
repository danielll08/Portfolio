import { introDurationMs, introGlitchHits, introProjectStops, introScenes } from '../content/intro-sequence';
import type { IntroGlitchHitContract } from '../content/intro-sequence';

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

// The constellation reviews the lineup during the intro. The fish clock starts at completion.
export const introCeremonyDurationSeconds = 5.35;
export const introCeremonyEventName = 'portfolio:intro-grand-handoff';

export interface IntroCeremonyDetail {
  /** performance.now() timestamp at which the metamorphosis clock started. */
  ceremonyStartAt: number;
  durationSeconds: number;
}

export interface IntroGlitchFrame {
  hit: IntroGlitchHitContract | null;
  progress: number;
  stageX: number;
  stageY: number;
  sliceA: number;
  sliceB: number;
  sliceC: number;
  sliceAlpha: number;
  rgbOffset: number;
  rgbAlpha: number;
  ghostX: number;
  ghostY: number;
  ghostAlpha: number;
  flash: number;
  scan: number;
  repeat: number;
}

function resetIntroGlitchFrame(out: IntroGlitchFrame) {
  out.hit = null;
  out.progress = 0;
  out.stageX = 0;
  out.stageY = 0;
  out.sliceA = 0;
  out.sliceB = 0;
  out.sliceC = 0;
  out.sliceAlpha = 0;
  out.rgbOffset = 0;
  out.rgbAlpha = 0;
  out.ghostX = 0;
  out.ghostY = 0;
  out.ghostAlpha = 0;
  out.flash = 0;
  out.scan = 0;
  out.repeat = 0;
}

export function createIntroGlitchFrame(): IntroGlitchFrame {
  const frame: IntroGlitchFrame = {
    hit: null,
    progress: 0,
    stageX: 0,
    stageY: 0,
    sliceA: 0,
    sliceB: 0,
    sliceC: 0,
    sliceAlpha: 0,
    rgbOffset: 0,
    rgbAlpha: 0,
    ghostX: 0,
    ghostY: 0,
    ghostAlpha: 0,
    flash: 0,
    scan: 0,
    repeat: 0,
  };
  return frame;
}

function glitchUnit(seed: number, salt: number) {
  const value = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function glitchSigned(seed: number, salt: number) {
  return glitchUnit(seed, salt) * 2 - 1;
}

export function introGlitchHitAt(seconds: number): IntroGlitchHitContract | null {
  return introGlitchHits.find((hit) => seconds >= hit.at && seconds < hit.at + hit.durationMs / 1000) ?? null;
}

export const introGlitchFrameRepeatSteps = 5;

/**
 * Camera time used only by the DOM depth panels during a frame-repeat hit.
 * The ocean shader still receives the real clock, so this creates authored
 * repeated content frames without dropping rAF frames or freezing the water.
 */
export function introGlitchRepeatSecondsAt(seconds: number): number {
  const hit = introGlitchHitAt(seconds);
  if (!hit?.techniques.includes('frame-repeat')) return seconds;
  const durationSeconds = hit.durationMs / 1000;
  const progress = clamp01((seconds - hit.at) / durationSeconds);
  const stepIndex = Math.min(introGlitchFrameRepeatSteps - 1, Math.floor(progress * introGlitchFrameRepeatSteps));
  return hit.at + ((stepIndex + 0.5) / introGlitchFrameRepeatSteps) * durationSeconds;
}

function glitchEnvelope(progress: number) {
  const attack = smooth01(progress / 0.1);
  const release = 1 - smooth01((progress - 0.68) / 0.32);
  return clamp01(attack * release);
}

/**
 * Deterministic glitch-reel sampler. It moves only compositor-friendly CSS
 * variables; the ocean clock and camera clock continue underneath, so the
 * repeated-frame hits are authored visual repetitions rather than actual rAF
 * or water freezes.
 */
export function introGlitchFrameInto(seconds: number, out: IntroGlitchFrame): IntroGlitchFrame {
  const hit = introGlitchHitAt(seconds);
  if (!hit) {
    resetIntroGlitchFrame(out);
    return out;
  }

  const durationSeconds = hit.durationMs / 1000;
  const progress = clamp01((seconds - hit.at) / durationSeconds);
  const hitIndex = introGlitchHits.indexOf(hit) + 1;
  const has = (technique: IntroGlitchHitContract['techniques'][number]) => hit.techniques.includes(technique);
  const hasSlice = has('slice-jump');
  const hasRgb = has('rgb-split');
  const hasRepeat = has('frame-repeat');
  const hasFlash = has('hard-flash');
  const hasGhost = has('ghost-echo');
  const envelope = glitchEnvelope(progress);
  const stepCount = hasRepeat ? introGlitchFrameRepeatSteps : 4;
  const stepIndex = Math.min(stepCount - 1, Math.floor(progress * stepCount));
  const stepCenter = (stepIndex + 0.5) / stepCount;
  const repeatEnvelope = hasRepeat ? glitchEnvelope(stepCenter) : 0;
  const slice = hasSlice ? envelope : 0;
  const rgb = hasRgb ? envelope : 0;
  const ghost = hasGhost ? envelope : 0;
  const a = glitchSigned(hitIndex + 2.1, stepIndex + 1.7);
  const b = glitchSigned(hitIndex + 5.4, stepIndex + 4.2);
  const c = glitchSigned(hitIndex + 8.8, stepIndex + 7.9);
  const magnitudeA = 0.72 + glitchUnit(hitIndex + 3.2, stepIndex + 2.9) * 0.46;
  const magnitudeB = 0.68 + glitchUnit(hitIndex + 6.7, stepIndex + 5.1) * 0.5;
  const magnitudeC = 0.64 + glitchUnit(hitIndex + 9.3, stepIndex + 8.6) * 0.48;
  const repeatDirection = stepIndex % 2 === 0 ? 1 : -1;

  out.hit = hit;
  out.progress = progress;
  out.stageX = slice * a * 8.8 * magnitudeA + repeatEnvelope * repeatDirection * 2.6;
  out.stageY = slice * b * 2.1 + repeatEnvelope * (stepIndex === 1 ? -1.1 : stepIndex === 3 ? 0.8 : 0);
  out.sliceA = slice * a * (22 + glitchUnit(hitIndex + 4.4, stepIndex + 3.3) * 11);
  out.sliceB = slice * b * -(18 + glitchUnit(hitIndex + 7.1, stepIndex + 5.8) * 10) * magnitudeB;
  out.sliceC = slice * c * (14 + glitchUnit(hitIndex + 10.6, stepIndex + 8.2) * 9) * magnitudeC;
  out.sliceAlpha = slice * 0.84;
  out.rgbOffset = rgb * (2.5 + glitchUnit(hitIndex + 5.9, stepIndex + 2.2) * 1.9);
  out.rgbAlpha = rgb * (0.54 + glitchUnit(hitIndex + 8.1, stepIndex + 4.9) * 0.22);
  const ghostDirection = a >= 0 ? 1 : -1;
  out.ghostX = ghost * ghostDirection * (8.5 + glitchUnit(hitIndex + 3.8, stepIndex + 6.4) * 5.5);
  out.ghostY = ghost * b * 2.8;
  out.ghostAlpha = ghost * (0.36 + glitchUnit(hitIndex + 6.2, stepIndex + 9.5) * 0.18);

  let flash = 0;
  if (hasFlash) {
    const initial = progress < 0.12 ? 0.92 : Math.max(0, 0.92 * (1 - (progress - 0.12) / 0.34));
    const snap = progress > 0.43 && progress < 0.52 ? (1 - Math.abs(progress - 0.475) / 0.045) * 0.24 : 0;
    flash = clamp01(initial + snap);
  }
  out.flash = flash;
  out.repeat = repeatEnvelope;
  out.scan = clamp01(slice * 0.34 + rgb * 0.42 + repeatEnvelope * 0.5 + flash * 0.18);
  return out;
}

export function introGlitchFrameAt(seconds: number): IntroGlitchFrame {
  return introGlitchFrameInto(seconds, createIntroGlitchFrame());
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
