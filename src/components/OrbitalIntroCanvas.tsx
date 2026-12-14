import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { CSSProperties, MutableRefObject } from 'react';
import { useLanguage } from '../content/language';
import { auroraIntroPalette, introDurationMs, introProjectStops, introScenes } from '../content/intro-sequence';
import { projects } from '../content/projects';
import type { ProjectContent } from '../content/types';
import { ProjectArt } from './ProjectArt';
import { useScrollCinematicEngine, depthBlurEase } from './scroll-engine';
import { clamp01, createIntroChoreography, createIntroGlitchFrame, introCameraAt, introCeremonyDurationSeconds, introCeremonyEventName, introChoreographyInto, introGlitchFrameInto, introGlitchRepeatSecondsAt } from './intro-timeline';
import type { IntroCeremonyDetail } from './intro-timeline';

const CinematicSignal = lazy(() => import('../scene/CinematicSignal'));

export const auroraColors = Object.fromEntries(
  Object.entries(auroraIntroPalette).map(([name, color]) => [`--aurora-${name}`, color]),
) as CSSProperties;

const workflow = projects[0].machine;

interface IntroMoteSpec {
  x: number;
  y: number;
  size: number;
  alpha: number;
  delay: number;
  duration: number;
  drift: number;
}

interface IntroStreakSpec {
  x: number;
  y: number;
  length: number;
  alpha: number;
  delay: number;
  duration: number;
  drift: number;
}

interface IntroNearMoteSpec extends IntroMoteSpec {
  blur: number;
  depthScale: number;
  brightness: number;
}

interface IntroDensityWaveSpec {
  y: number;
  width: number;
  alpha: number;
  delay: number;
  duration: number;
  tilt: number;
}

interface IntroMotionState {
  progress: number;
  camera: number;
  cameraRate: number;
  inputVelocity: number;
  flowVelocity: number;
  energy: number;
}

function deterministicUnit(index: number, salt: number) {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function makeIntroMotes(count: number, salt: number): IntroMoteSpec[] {
  return Array.from({ length: count }, (_, index) => ({
    x: 3 + deterministicUnit(index + 1, salt) * 94,
    y: 4 + deterministicUnit(index + 1, salt + 2.7) * 92,
    size: 0.75 + deterministicUnit(index + 1, salt + 5.1) * 2.8,
    alpha: 0.34 + deterministicUnit(index + 1, salt + 7.9) * 0.58,
    delay: -deterministicUnit(index + 1, salt + 11.3) * 12,
    duration: 7 + deterministicUnit(index + 1, salt + 13.7) * 8,
    drift: -2.8 + deterministicUnit(index + 1, salt + 17.1) * 5.6,
  }));
}

function makeIntroStreaks(count: number, salt: number): IntroStreakSpec[] {
  return Array.from({ length: count }, (_, index) => ({
    x: 2 + deterministicUnit(index + 1, salt) * 96,
    y: -8 + deterministicUnit(index + 1, salt + 2.4) * 116,
    length: 34 + deterministicUnit(index + 1, salt + 4.8) * 112,
    alpha: 0.16 + deterministicUnit(index + 1, salt + 7.2) * 0.44,
    delay: -deterministicUnit(index + 1, salt + 9.6) * 7,
    duration: 2.8 + deterministicUnit(index + 1, salt + 12) * 4.4,
    drift: -1.4 + deterministicUnit(index + 1, salt + 14.4) * 2.8,
  }));
}

function makeIntroNearMotes(count: number, salt: number): IntroNearMoteSpec[] {
  return Array.from({ length: count }, (_, index) => {
    const base = makeIntroMotes(1, salt + index * 2.13)[0];
    return {
      ...base,
      x: -4 + deterministicUnit(index + 1, salt + 1.8) * 108,
      y: -10 + deterministicUnit(index + 1, salt + 3.6) * 120,
      size: 3.8 + deterministicUnit(index + 1, salt + 5.4) * 13.5,
      alpha: 0.16 + deterministicUnit(index + 1, salt + 7.2) * 0.48,
      delay: -deterministicUnit(index + 1, salt + 9) * 15,
      duration: 8 + deterministicUnit(index + 1, salt + 10.8) * 9,
      drift: -5.8 + deterministicUnit(index + 1, salt + 12.6) * 11.6,
      blur: 0.25 + deterministicUnit(index + 1, salt + 14.4) * 2.4,
      depthScale: 0.72 + deterministicUnit(index + 1, salt + 16.2) * 1.25,
      brightness: 0.62 + deterministicUnit(index + 1, salt + 18) * 0.68,
    };
  });
}

function makeIntroDensityWaves(count: number, salt: number): IntroDensityWaveSpec[] {
  return Array.from({ length: count }, (_, index) => ({
    y: 4 + deterministicUnit(index + 1, salt) * 92,
    width: 112 + deterministicUnit(index + 1, salt + 2.9) * 34,
    alpha: 0.18 + deterministicUnit(index + 1, salt + 5.8) * 0.34,
    delay: -deterministicUnit(index + 1, salt + 8.7) * 11,
    duration: 7.5 + deterministicUnit(index + 1, salt + 11.6) * 7,
    tilt: -4.5 + deterministicUnit(index + 1, salt + 14.5) * 9,
  }));
}

const marineSnowMotes = makeIntroMotes(34, 3.1);
const fineSiltMotes = makeIntroMotes(18, 47.3);
const bioluminescentMotes = makeIntroMotes(24, 9.4);
const abyssMotes = makeIntroMotes(16, 15.8);
const currentStreaks = makeIntroStreaks(16, 21.6);
const nearCameraMotes = makeIntroNearMotes(12, 31.4);
const densityWaves = makeIntroDensityWaves(4, 39.2);
const passageSurge = makeIntroStreaks(16, 57.7);

function introMoteStyle(mote: IntroMoteSpec): CSSProperties {
  return {
    '--mote-x': `${mote.x}%`,
    '--mote-y': `${mote.y}%`,
    '--mote-size': `${mote.size}px`,
    '--mote-alpha': String(mote.alpha),
    '--mote-delay': `${mote.delay}s`,
    '--mote-duration': `${mote.duration}s`,
    '--mote-drift': `${mote.drift}vw`,
  } as CSSProperties;
}

function introStreakStyle(streak: IntroStreakSpec): CSSProperties {
  return {
    '--streak-x': `${streak.x}%`,
    '--streak-y': `${streak.y}%`,
    '--streak-length': `${streak.length}px`,
    '--streak-alpha': String(streak.alpha),
    '--streak-delay': `${streak.delay}s`,
    '--streak-duration': `${streak.duration}s`,
    '--streak-drift': `${streak.drift}vw`,
  } as CSSProperties;
}

function introNearMoteStyle(mote: IntroNearMoteSpec): CSSProperties {
  return {
    '--near-x': `${mote.x}%`,
    '--near-y': `${mote.y}%`,
    '--near-size': `${mote.size}px`,
    '--near-alpha': String(mote.alpha),
    '--near-delay': `${mote.delay}s`,
    '--near-duration': `${mote.duration}s`,
    '--near-drift': `${mote.drift}vw`,
    '--near-blur': `${mote.blur}px`,
    '--near-scale': String(mote.depthScale),
    '--near-brightness': String(mote.brightness),
  } as CSSProperties;
}

function introDensityWaveStyle(wave: IntroDensityWaveSpec): CSSProperties {
  return {
    '--wave-y': `${wave.y}%`,
    '--wave-width': `${wave.width}%`,
    '--wave-alpha': String(wave.alpha),
    '--wave-delay': `${wave.delay}s`,
    '--wave-duration': `${wave.duration}s`,
    '--wave-tilt': `${wave.tilt}deg`,
  } as CSSProperties;
}

export function AutomationSteps() {
  const { copy, localize } = useLanguage();
  return (
    <ol className="automation-labels">
      <li><span className="film-mono">01 / {copy.common.input}</span><strong>{localize(workflow[0].input)}</strong></li>
      <li><span className="film-mono">02 / {copy.common.process}</span><strong>{copy.intro.processSummary}</strong></li>
      <li><span className="film-mono">03 / {copy.common.output}</span><strong>{localize(workflow[2].output)}</strong></li>
    </ol>
  );
}

const oceanVertexShader = `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

/*
 * Cost model (per fragment). Value noise is one bilinear fetch from a 256²
 * R8 lattice texture instead of four ALU hashes; the surface model (wave
 * normals, foam, glints) only runs until the dive completes and the water
 * model only once it begins, so no frame pays for both outside the 1.2s
 * plunge. High-frequency detail uses 3-octave fbm, and zone-specific layers
 * (caustics, bioluminescence, signature events) are skipped by uniform
 * branches when their weight is zero.
 */
const oceanFragmentShader = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform float uProgress;
uniform float uEnergy;
uniform float uSignedFlow;
uniform float uFlowPhase;
uniform vec3 uZones;
uniform vec4 uPulses;
uniform vec4 uFinale;
uniform sampler2D uNoise;
uniform vec4 uSigA;
uniform vec4 uSigB;
uniform vec4 uBurst;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return textureLod(uNoise, (i + u + 0.5) / 256.0, 0.0).r;
}
float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.52;
  for (int i = 0; i < 5; i++) {
    value += noise(p) * amplitude;
    p = mat2(1.62, 1.18, -1.18, 1.62) * p;
    amplitude *= 0.5;
  }
  return value;
}
float fbm3(vec2 p) {
  float value = noise(p) * 0.52;
  p = mat2(1.62, 1.18, -1.18, 1.62) * p;
  value += noise(p) * 0.26;
  p = mat2(1.62, 1.18, -1.18, 1.62) * p;
  return value + noise(p) * 0.13 + 0.0975;
}

float impactRadius(vec2 p) {
  return length((p - vec2(0.0, -0.04)) * vec2(1.0, 1.68));
}

float waveHeight(vec2 p, float t) {
  float impactTime = max(t - 1.22, 0.0);
  float r = impactRadius(p);
  float front = impactTime * 0.44;
  float settle = exp(-impactTime * 0.43) / (1.0 + r * 1.25);
  float dispersive = sin((r - front) * 64.0 - impactTime * 3.8) * exp(-abs(r - front) * 7.5);
  dispersive += 0.48 * sin((r - front * 0.72) * 86.0 - impactTime * 5.0) * exp(-abs(r - front * 0.72) * 10.0);
  dispersive += 0.24 * sin((r - front * 0.48) * 112.0) * exp(-abs(r - front * 0.48) * 14.0);
  float ring = dispersive * settle * smoothstep(0.0, 0.08, impactTime);

  float distanceFade = 1.0 - smoothstep(-0.58, 0.64, p.y);
  vec2 q = vec2(p.x * (1.55 + distanceFade * 0.75), p.y * 1.95 + distanceFade * 1.25);
  float swell = sin(dot(q, vec2(0.25, 0.97)) * 1.75 + t * 0.42) * 0.1;
  swell += sin(dot(q, vec2(0.9, 0.44)) * 2.9 - t * 0.28 + 1.7) * 0.045;
  swell += sin(dot(q, vec2(-0.72, 0.69)) * 4.8 + t * 0.55 + 4.2) * 0.018;
  float detail = (fbm(q * 4.2 + vec2(t * 0.035, t * 0.018)) - 0.5) * 0.035;
  detail += (fbm3(q * 10.5 + vec2(-t * 0.08, t * 0.05)) - 0.5) * 0.016;
  detail += (fbm3(q * 24.0 + vec2(t * 0.12, -t * 0.09)) - 0.5) * 0.007;
  return swell + detail + ring * 0.82;
}
float particleLayer(vec2 p, float scale, float speed, float drift, float seed, float density) {
  float boost = 1.0 + uEnergy * 2.8;
  vec2 q = vec2(p.x + uSignedFlow * uEnergy * 0.018, p.y - uProgress * drift - uFlowPhase * speed * boost) * scale;
  vec2 id = floor(q);
  vec2 local = fract(q) - 0.5;
  float rnd = hash(id + seed);
  vec2 jitter = (vec2(hash(id + seed + 2.1), hash(id + seed + 7.7)) - 0.5) * 0.64;
  vec2 offset = local - jitter;
  offset.y /= 1.0 + uEnergy * 2.4;
  float radius = 0.018 + rnd * 0.045;
  return (1.0 - smoothstep(0.0, radius, length(offset))) * step(max(0.08, density - uEnergy * 0.12), rnd);
}

float marineSnowLayer(vec2 p, float scale, float speed, float drift, float seed, float density, float size) {
  float boost = 1.0 + uEnergy * 3.6;
  vec2 q = vec2(
    p.x + sin((p.y - uProgress * drift) * 2.7 + seed) * (0.026 + uEnergy * 0.018) + uSignedFlow * uEnergy * 0.024,
    p.y - uProgress * drift - uFlowPhase * speed * boost
  ) * scale;
  vec2 id = floor(q);
  vec2 local = fract(q) - 0.5;
  float rnd = hash(id + seed);
  vec2 jitter = (vec2(hash(id + seed + 3.1), hash(id + seed + 8.7)) - 0.5) * 0.7;
  vec2 offset = local - jitter;
  offset.y /= 1.0 + uEnergy * 4.2;
  float distanceToMote = length(offset);
  float radius = (0.012 + rnd * 0.034) * size;
  float core = 1.0 - smoothstep(radius * 0.22, radius, distanceToMote);
  return core * step(max(0.1, density - uEnergy * 0.16), rnd) * (0.42 + rnd * 0.58);
}

float bioluminescentLayer(vec2 p, float scale, float speed, float drift, float seed, float density) {
  float boost = 1.0 + uEnergy * 2.2;
  vec2 q = vec2(
    p.x + sin((p.y - uProgress * drift) * 3.4 + seed * 0.7) * (0.045 + uEnergy * 0.022),
    p.y - uProgress * drift - uFlowPhase * speed * boost
  ) * scale;
  vec2 id = floor(q);
  vec2 local = fract(q) - 0.5;
  float rnd = hash(id + seed);
  vec2 jitter = (vec2(hash(id + seed + 4.3), hash(id + seed + 9.9)) - 0.5) * 0.76;
  float distanceToMote = length(local - jitter);
  float radius = 0.015 + rnd * 0.03;
  float core = 1.0 - smoothstep(0.0, radius, distanceToMote);
  float halo = 1.0 - smoothstep(radius, radius * (3.7 + uEnergy * 2.4), distanceToMote);
  float pulse = pow(0.5 + 0.5 * sin((uTime + uFlowPhase * 0.35) * (1.35 + rnd * 3.8) + rnd * 57.0), 8.0 - uEnergy * 2.5);
  return (core + halo * (0.26 + uEnergy * 0.16)) * step(max(0.2, density - uEnergy * 0.08), rnd) * pulse;
}

float nearLifeLayer(vec2 p, float scale, float speed, float drift, float seed, float density) {
  float boost = 1.0 + uEnergy * 4.8;
  vec2 q = vec2(
    p.x + sin((p.y - uProgress * drift) * 2.1 + seed) * (0.075 + uEnergy * 0.035) + uSignedFlow * uEnergy * 0.038,
    p.y - uProgress * drift - uFlowPhase * speed * boost
  ) * scale;
  vec2 id = floor(q);
  vec2 local = fract(q) - 0.5;
  float rnd = hash(id + seed);
  vec2 jitter = (vec2(hash(id + seed + 5.7), hash(id + seed + 11.3)) - 0.5) * 0.3;
  vec2 offset = local - jitter;
  offset.x *= 0.72 + rnd * 0.5;
  offset.y /= 1.0 + uEnergy * 5.2;
  float distanceToMote = length(offset);
  float radius = 0.035 + rnd * 0.065;
  float core = 1.0 - smoothstep(radius * 0.12, radius, distanceToMote);
  float halo = 1.0 - smoothstep(radius * 0.7, radius * (2.0 + uEnergy * 1.1), distanceToMote);
  float pulse = 0.42 + 0.58 * pow(0.5 + 0.5 * sin((uTime + uFlowPhase * 0.2) * (0.9 + rnd * 2.6) + rnd * 43.0), 2.0);
  return (core * (0.42 + rnd * 0.5) + halo * (0.12 + uEnergy * 0.14)) * step(max(0.24, density - uEnergy * 0.08), rnd) * pulse;
}

float bubbleLayer(vec2 p, float scale, float rise, float seed, float burst) {
  vec2 q = vec2(p.x * scale + sin(p.y * 6.0 + seed) * 0.22, (p.y - rise) * scale);
  vec2 id = floor(q);
  vec2 local = fract(q) - 0.5;
  float rnd = hash(id + seed);
  vec2 jitter = (vec2(hash(id + seed + 1.7), hash(id + seed + 6.1)) - 0.5) * 0.56;
  vec2 o = local - jitter;
  o.y /= 1.0 + burst * 1.4;
  float radius = 0.05 + rnd * 0.09;
  float d = length(o);
  float rim = smoothstep(radius, radius * 0.8, d) - smoothstep(radius * 0.76, radius * 0.46, d) * 0.78;
  float glint = smoothstep(radius * 0.34, 0.0, length(o - vec2(-radius * 0.34, radius * 0.38)));
  return (rim + glint * 0.85) * step(1.0 - burst * 0.36, rnd);
}

float surfaceGlints(vec2 p, float t) {
  float total = 0.0;
  for (int layer = 0; layer < 2; layer++) {
    float fl = float(layer);
    float scale = 68.0 + fl * 42.0;
    vec2 q = (p + vec2(t * (0.006 + fl * 0.004), -t * 0.003)) * scale;
    vec2 id = floor(q);
    vec2 local = fract(q) - 0.5;
    float rnd = hash(id + 91.7 + fl * 17.0);
    vec2 jitter = (vec2(hash(id + 4.3 + fl), hash(id + 9.1 + fl)) - 0.5) * 0.72;
    float star = 1.0 - smoothstep(0.0, 0.024 + rnd * 0.032, length(local - jitter));
    float twinkle = pow(0.5 + 0.5 * sin(t * (2.2 + rnd * 4.8) + rnd * 39.0), 7.0);
    total += star * step(0.9 - fl * 0.04, rnd) * twinkle * (0.72 - fl * 0.18);
  }
  return total;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution.xy;
  vec2 p = (gl_FragCoord.xy - uResolution.xy * 0.5) / uResolution.y;
  float t = uTime;
  float dive = smoothstep(1.52, 2.72, t);
  float descent = smoothstep(0.025, 0.96, uProgress);

  float impactTime = max(t - 1.22, 0.0);
  float r = impactRadius(p);
  float front = impactTime * 0.44;
  vec3 surface = vec3(0.0);
  if (dive < 0.999) {
  float e = 0.014;
  float h = waveHeight(p, t);
  float hx = waveHeight(p + vec2(e, 0.0), t) - h;
  float hy = waveHeight(p + vec2(0.0, e), t) - h;
  vec3 normal = normalize(vec3(-hx / e * 0.095, -hy / e * 0.095, 1.0));
  vec3 lightDir = normalize(vec3(-0.32, 0.48, 0.82));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 halfVector = normalize(lightDir + viewDir);
  float specular = pow(max(dot(normal, halfVector), 0.0), 220.0);
  float glitter = pow(max(dot(normal, halfVector), 0.0), 42.0);
  float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.0);

  float ringMask = exp(-pow((r - front) * 16.0, 2.0));
  float trailingMask = exp(-pow((r - front * 0.68) * 21.0, 2.0));
  float foamNoise = fbm(p * 22.0 + vec2(t * 0.18, -t * 0.13));
  float impactCore = exp(-r * 19.0) * exp(-impactTime * 2.1);
  float crown = exp(-pow((r - 0.055 - impactTime * 0.06) * 34.0, 2.0)) * exp(-impactTime * 3.0);
  float foam = (ringMask * (0.34 + foamNoise * 0.62) + trailingMask * 0.24 + impactCore * 0.9 + crown * 0.52) * exp(-impactTime * 0.28) * smoothstep(0.0, 0.08, impactTime);

  float horizonGlow = smoothstep(0.08, 0.68, uv.y) * 0.34;
  float reflectionColumn = exp(-pow((p.x + 0.2 + normal.x * 1.65) * 3.8, 2.0)) * smoothstep(-0.68, 0.28, p.y);
  float surfaceDistanceFade = 1.0 - smoothstep(-0.58, 0.64, p.y);
  vec2 surfaceQ = vec2(p.x * (1.55 + surfaceDistanceFade * 0.75), p.y * 1.95 + surfaceDistanceFade * 1.25);
  float surfaceWarp = (noise(surfaceQ * 1.7 + vec2(t * 0.028, -t * 0.019)) - 0.5) * 3.8;
  float crossSurfaceWarp = (noise(surfaceQ * 2.3 + vec2(-t * 0.021, t * 0.026) + 5.2) - 0.5) * 2.7;
  float crestA = pow(max(0.0, sin(dot(surfaceQ, vec2(0.25, 0.97)) * 2.1 + t * 0.52 + surfaceWarp)), 7.0);
  float crestB = pow(max(0.0, sin(dot(surfaceQ, vec2(0.9, 0.44)) * 3.6 + t * 0.31 + 1.7 - crossSurfaceWarp)), 9.0);
  float crestC = pow(max(0.0, sin(dot(surfaceQ, vec2(-0.72, 0.69)) * 6.1 + t * 0.68 + 4.2 + surfaceWarp * 0.7)), 12.0);
  float rippleA = pow(max(0.0, sin(dot(surfaceQ, vec2(0.25, 0.97)) * 32.0 + t * 1.18 + surfaceWarp * 2.4)), 15.0);
  float rippleB = pow(max(0.0, sin(dot(surfaceQ, vec2(0.9, 0.44)) * 54.0 - t * 1.55 + 2.1 - crossSurfaceWarp * 2.0)), 19.0);
  float rippleC = pow(max(0.0, sin(dot(surfaceQ, vec2(-0.72, 0.69)) * 86.0 + t * 2.05 + 4.6 + surfaceWarp * 1.4)), 24.0);
  float crestPattern = crestA * 0.072 + crestB * 0.044 + crestC * 0.026;
  float ripplePattern = rippleA * 0.034 + rippleB * 0.024 + rippleC * 0.016;

  vec3 deepNavy = vec3(0.0012, 0.012, 0.032);
  vec3 surfaceBlue = vec3(0.004, 0.056, 0.118);
  surface = mix(deepNavy, surfaceBlue, clamp(0.18 + h * 0.9 + horizonGlow * 0.18, 0.0, 1.0));
  float refractionGlint = pow(max(0.0, sin((p.x + h * 2.8) * 7.0) * sin((p.y - h * 2.1) * 8.0)), 3.0) * 0.055;
  surface += vec3(0.06, 0.24, 0.48) * crestPattern * 0.34;
  surface += vec3(0.1, 0.38, 0.72) * ripplePattern * (0.42 + reflectionColumn * 0.72);
  surface += vec3(0.08, 0.32, 0.66) * fresnel * 0.25;
  surface += vec3(0.18, 0.55, 0.94) * reflectionColumn * (0.004 + glitter * 0.18);
  surface += vec3(0.72, 0.92, 1.0) * specular * 1.55;
  surface += vec3(0.2, 0.58, 0.95) * glitter * 0.42;
  surface += vec3(0.12, 0.44, 0.76) * refractionGlint;
  float microGlints = surfaceGlints(p, t);
  float microFacet = pow(max(dot(normalize(vec3(-hx / e * 0.21, -hy / e * 0.21, 1.0)), halfVector), 0.0), 620.0);
  surface += vec3(0.66, 0.9, 1.0) * microGlints * (0.2 + reflectionColumn * 1.55);
  surface += vec3(0.86, 0.97, 1.0) * microFacet * 1.15;
  surface.r += specular * 0.075;
  surface.g += specular * 0.028;
  surface.b += specular * 0.18;
  surface += vec3(0.78, 0.93, 1.0) * foam * 0.68;
  surface.r += normal.x * 0.018;
  surface.b += normal.y * 0.025;
  }

  float sunZone = uZones.x;
  float twilightZone = uZones.y;
  float midnightZone = uZones.z;
  float passage = uPulses.z;
  float passagePhase = uFinale.w;
  float shallowTransition = uPulses.x;
  float midnightTransition = uPulses.y;
  float shockD = length(p * vec2(1.0, 1.15)) - uSigB.x * 1.55;
  vec3 water = vec3(0.0);
  if (dive > 0.001) {
  vec3 sunlitShallows = vec3(0.006, 0.145, 0.285);
  vec3 twilightWater = vec3(0.002, 0.052, 0.128);
  vec3 midnightWater = vec3(0.0002, 0.004, 0.016);
  water = sunlitShallows * sunZone + twilightWater * twilightZone + midnightWater * midnightZone;
  water += vec3(0.025, 0.14, 0.27) * pow(max(uv.y, 0.0), 1.5) * sunZone * 0.34;
  water += vec3(0.008, 0.052, 0.13) * pow(max(uv.y, 0.0), 1.25) * twilightZone * 0.1;

  float rayNoise = noise(vec2(uv.x * 3.6 + descent * 1.7 + uSignedFlow * uEnergy * 0.16, uv.y * 0.72 - t * 0.018 - uFlowPhase * 0.014));
  float rayNoise2 = noise(vec2(uv.x * 7.0 - t * 0.013 + uSignedFlow * uEnergy * 0.11, uv.y * 1.2 + descent));
  float shaftA = exp(-pow((uv.x - 0.22 + uv.y * 0.18 + (rayNoise - 0.5) * (0.035 + uEnergy * 0.028) + uSignedFlow * uEnergy * 0.018) * 25.0, 2.0));
  float shaftB = exp(-pow((uv.x - 0.52 + uv.y * 0.1 + (rayNoise2 - 0.5) * (0.045 + uEnergy * 0.032) + uSignedFlow * uEnergy * 0.012) * 33.0, 2.0));
  float shaftC = exp(-pow((uv.x - 0.78 + uv.y * 0.24 + (rayNoise - 0.5) * (0.035 + uEnergy * 0.026) + uSignedFlow * uEnergy * 0.02) * 28.0, 2.0));
  float shaftD = exp(-pow((uv.x - 0.36 + uv.y * 0.14 + sin(t * 0.19) * 0.016 + (rayNoise2 - 0.5) * 0.032) * 38.0, 2.0));
  float shaftE = exp(-pow((uv.x - 0.66 + uv.y * 0.21 - cos(t * 0.15) * 0.018 + (rayNoise - 0.5) * 0.036) * 35.0, 2.0));
  float rayPresence = sunZone + twilightZone * 0.38 + shallowTransition * 0.26;
  float rayFade = pow(max(uv.y, 0.0), 1.15) * rayPresence;
  float rayFlicker = 0.7 + 0.3 * noise(vec2(t * 0.08 + uFlowPhase * 0.05, uv.x * 2.0));
  rayFlicker *= 0.86 + 0.14 * sin((t + uFlowPhase * 0.4) * 0.31 + uv.x * 9.0);
  vec3 shallowRayColor = vec3(0.24, 0.68, 1.0);
  vec3 twilightRayColor = vec3(0.11, 0.42, 0.94);
  vec3 rayColor = mix(shallowRayColor, twilightRayColor, clamp(twilightZone + midnightZone, 0.0, 1.0));
  vec3 rays = rayColor * (shaftA * 0.95 + shaftB * 0.68 + shaftC * 0.54 + shaftD * 0.42 + shaftE * 0.36) * rayFade * rayFlicker * (1.36 + sunZone * 0.54 + shallowTransition * 0.34 + uEnergy * 0.24);
  rays += vec3(0.56, 0.88, 1.0) * (shaftD * 0.22 + shaftE * 0.18) * pow(max(uv.y, 0.0), 1.65) * (sunZone * 0.65 + shallowTransition * 0.45) * rayFlicker;

  // Eclipse signature: whale silhouette far overhead, its shadow column sweeping through the rays.
  float eclipse = uSigA.y;
  float whale = 0.0;
  float shadowColumn = 0.0;
  if (eclipse > 0.001) {
    float aspect = uResolution.x / uResolution.y;
    float span = 0.46 * min(1.0, aspect * 0.95);
    float cx = mix(aspect * 0.5 + span * 1.3, -aspect * 0.5 - span * 1.3, uSigA.x);
    float cy = 0.4;
    vec2 q = (p - vec2(cx, cy)) / span;
    float sway = sin(t * 1.6) * 0.06;
    q.y -= sway * q.x * q.x * step(0.0, q.x);
    float bx = clamp(q.x, -1.0, 0.92);
    float halfHeight = 0.17 * sqrt(max(0.0, 1.0 - pow((bx + 0.08) / 1.02, 2.0))) * mix(1.0, 0.3, smoothstep(-0.1, 0.92, bx));
    float body = smoothstep(0.04, -0.02, abs(q.y + 0.02 * q.x) - halfHeight) * smoothstep(1.0, 0.94, q.x) * smoothstep(-1.08, -0.98, q.x);
    float fx = q.x - 0.9;
    float fluke = smoothstep(0.03, -0.02, abs(q.y - sway * 1.6) - fx * 0.95) * smoothstep(0.0, 0.03, fx) * smoothstep(0.22, 0.17, fx);
    float fin = smoothstep(1.0, 0.7, length((q - vec2(-0.36, -0.17)) * vec2(4.2, 11.0)));
    whale = clamp(max(max(body, fluke), fin), 0.0, 1.0) * eclipse;
    float leanX = p.x - (cy - p.y) * 0.16 - cx;
    shadowColumn = smoothstep(span * 0.95, span * 0.3, abs(leanX)) * smoothstep(cy + 0.06, cy - 0.14, p.y) * eclipse;
  }
  rays *= 1.0 - shadowColumn * 0.85 - uBurst.z * 0.32;

  float causticTime = t * 0.42 + uFlowPhase * (0.34 + uEnergy * 0.62);
  float collapse = uSigA.z;
  float reform = uSigA.w;
  float reformDist = length(p * vec2(1.0, 1.1));
  float reforming = step(0.001, reform) * step(reform, 0.999);
  float reformMask = mix(1.0, smoothstep(reform * 1.5 + 0.02, reform * 1.5 - 0.16, reformDist), reforming);
  float reformRim = exp(-pow((reformDist - reform * 1.5) * 12.0, 2.0)) * (1.0 - reform) * reforming;
  float collapseCore = exp(-reformDist * 7.0) * collapse;
  float causticPresence = sunZone + twilightZone * 0.24 + shallowTransition * 0.42 + midnightTransition * 0.16 + passage * 0.1;
  causticPresence = causticPresence * (1.0 - collapse * 0.8) * reformMask + reformRim * 1.1 + collapseCore * 1.4;
  float caustics = 0.0;
  float causticLineC = 0.0;
  vec3 causticColor = mix(vec3(0.12, 0.5, 0.9), vec3(0.3, 0.34, 1.0), clamp(twilightZone + midnightZone, 0.0, 1.0));
  if (causticPresence > 0.01) {
  float causticMorph = shallowTransition + midnightTransition * 0.7 + passage * 0.32;
  float morphAngle = causticMorph * 0.55;
  vec2 causticP = mat2(cos(morphAngle), -sin(morphAngle), sin(morphAngle), cos(morphAngle)) * p * (1.0 + causticMorph * 0.38 + collapse * 2.4);
  float causticWarp = fbm3(causticP * (6.4 + uEnergy * 1.6 + causticMorph * 2.6) + vec2(causticTime * 0.105 + uSignedFlow * uEnergy * 0.34, -causticTime * 0.072)) * (1.1 + uEnergy * 0.52);
  float causticLineA = pow(1.0 - abs(sin((causticP.x * (16.5 + uEnergy * 4.0) + causticWarp) + causticTime * 1.12)), 16.0 - uEnergy * 5.0);
  float causticLineB = pow(1.0 - abs(sin((causticP.x * 0.52 + causticP.y * 0.85) * (20.0 + uEnergy * 5.0) - causticWarp - causticTime * 0.86)), 17.0 - uEnergy * 5.5);
  causticLineC = pow(1.0 - abs(sin((causticP.x * -0.34 + causticP.y * 1.08) * (27.0 + uEnergy * 6.0) + causticWarp * 1.45 + causticTime * 1.34)), 18.0 - uEnergy * 5.0);
  caustics = min(causticLineA + causticLineB + causticLineC * 0.72 + causticLineA * causticLineB * 0.7, 1.55) * causticPresence * (1.0 + uEnergy * 0.42);
  }
  water += causticColor * caustics * 0.12;
  water += vec3(0.54, 0.82, 1.0) * causticLineC * shallowTransition * 0.035;
  water += vec3(0.42, 0.46, 1.0) * reformRim * 0.16 + vec3(0.5, 0.86, 1.0) * collapseCore * 0.2;

  float shockRing = exp(-pow(shockD * 16.0, 2.0)) * uSigB.y;
  vec2 pw = p + p / max(length(p), 0.001) * shockRing * 0.045;

  float particles = particleLayer(pw, 22.0, 0.018, 1.25, 3.0, 0.78) * 0.36 * (1.0 + passage * 0.8);
  particles += particleLayer(pw, 34.0, 0.026, 1.85, 13.0, 0.72) * 0.28;
  particles += particleLayer(pw, 51.0, 0.038, 2.5, 29.0, 0.66) * 0.2;
  float snowPresence = sunZone * 0.18 + twilightZone + midnightZone * 0.34;
  float marineSnow = marineSnowLayer(pw, 13.0, 0.022, 1.9, 101.0, 0.42, 1.2) * 0.62;
  marineSnow += marineSnowLayer(pw, 21.0, 0.034, 2.8, 113.0, 0.36, 0.95) * 0.5;
  marineSnow += marineSnowLayer(pw, 33.0, 0.052, 3.8, 131.0, 0.31, 0.72) * 0.38;
  marineSnow *= snowPresence;
  float bioluminescence = 0.0;
  float microPlankton = 0.0;
  if (twilightZone + midnightZone > 0.001) {
    bioluminescence = bioluminescentLayer(pw, 15.0, 0.012, 2.15, 173.0, 0.78) * 0.9;
    bioluminescence += bioluminescentLayer(pw, 26.0, 0.019, 3.1, 197.0, 0.84) * 0.7;
    microPlankton = bioluminescentLayer(pw, 42.0, 0.014, 2.6, 251.0, 0.86) * 0.55;
  }
  bioluminescence *= twilightZone * (1.0 - midnightZone * 0.38) + midnightZone * 0.22;
  microPlankton *= twilightZone * 0.85 + midnightZone * 0.72 + midnightTransition * 0.45;
  float nearLife = nearLifeLayer(pw, 5.8, 0.009, 1.7, 229.0, 0.72);
  nearLife *= 0.14 + sunZone * 0.1 + twilightZone * 0.38 + midnightZone * 0.22 + uEnergy * 0.15 + passage * 0.24;
  float densitySheet = pow(max(0.0, sin((uv.y * 9.5 - descent * 15.0) + noise(vec2(uv.x * 3.0, descent * 5.0)) * 2.4)), 8.0);
  densitySheet *= 0.18 + shallowTransition * 0.34 + midnightTransition * 0.42 + twilightZone * 0.18;
  float passageSheet = pow(max(0.0, sin(uv.y * 13.0 - passagePhase * 11.0 + noise(vec2(uv.x * 2.4, passagePhase * 3.0)) * 1.8)), 10.0) * passage;
  // Zone boundaries rise past the descending camera; the water below the front is already re-graded.
  float sweepY = -0.18 + uFinale.z * 1.36;
  float gradeBand = exp(-pow((uv.y - sweepY) * 4.2, 2.0));
  float gradeBehind = 1.0 - smoothstep(sweepY - 0.16, sweepY + 0.08, uv.y);
  float zoneBloomRadius = length(p * vec2(0.88, 1.15));
  float shallowBloom = exp(-abs(zoneBloomRadius - (0.34 + shallowTransition * 0.18)) * 9.5) * shallowTransition;
  float midnightBloom = exp(-abs(zoneBloomRadius - (0.28 + midnightTransition * 0.22)) * 10.5) * midnightTransition;
  float thermoclineRibbon = exp(-pow((uv.y - (0.58 - shallowTransition * 0.14 + sin(uv.x * 5.0 + t * 0.4) * 0.025)) * 11.0, 2.0)) * (shallowTransition * 0.85 + midnightTransition * 0.65);
  water += vec3(0.5, 0.78, 1.0) * particles * (0.18 + rayFade * 0.68);
  water += vec3(0.58, 0.78, 0.96) * marineSnow * (0.14 + twilightZone * 0.3 + midnightZone * 0.1);
  water += vec3(0.12, 0.68, 1.0) * bioluminescence * 0.72;
  water += vec3(0.58, 0.88, 1.0) * bioluminescence * 0.3;
  water += vec3(0.32, 0.84, 1.0) * microPlankton * 0.54;
  water += vec3(0.42, 0.72, 1.0) * nearLife * (0.34 + midnightZone * 0.16);
  water += vec3(0.12, 0.38, 0.76) * densitySheet * 0.1;
  water += vec3(0.34, 0.78, 1.0) * shallowBloom * 0.22;
  water += vec3(0.18, 0.56, 1.0) * midnightBloom * 0.2;
  water += vec3(0.28, 0.72, 1.0) * thermoclineRibbon * 0.14;
  water += vec3(0.3, 0.66, 1.0) * passageSheet * (0.07 + sunZone * 0.04 + twilightZone * 0.03);
  water = mix(water, water * vec3(0.62, 0.8, 1.32) + vec3(0.004, 0.03, 0.09) * gradeBand, gradeBehind * shallowTransition * 0.55);
  water += vec3(0.16, 0.5, 1.0) * gradeBand * shallowTransition * 0.16;
  water *= 1.0 - gradeBehind * midnightTransition * 0.42;
  water += vec3(0.1, 0.42, 1.0) * gradeBand * midnightTransition * 0.13;
  float burst = uBurst.x;
  if (burst > 0.01) {
    float bubbles = bubbleLayer(pw, 6.5, uBurst.y, 311.0, burst) * 0.9;
    bubbles += bubbleLayer(pw, 12.0, uBurst.y * 0.62, 337.0, burst) * 0.55;
    bubbles += bubbleLayer(pw, 22.0, uBurst.y * 0.38, 359.0, burst) * 0.34;
    water += vec3(0.62, 0.88, 1.0) * bubbles * burst * (0.34 + sunZone * 0.14 + twilightZone * 0.05);
  }
  water *= 1.0 - shadowColumn * 0.4 - uBurst.z * 0.24;
  water += rays;
  water = mix(water, vec3(0.0012, 0.016, 0.042), whale * 0.88);

  float abyssCore = exp(-dot(p * vec2(1.05, 1.32), p * vec2(1.05, 1.32)) * 2.4);
  float abyssRing = exp(-abs(length(p * vec2(1.0, 1.28)) - 0.34) * 9.0);
  float instrumentBreath = 0.82 + 0.18 * sin(t * 1.17);
  water += vec3(0.05, 0.32, 0.78) * abyssCore * midnightZone * 0.34 * instrumentBreath;
  water += vec3(0.16, 0.58, 1.0) * abyssRing * midnightZone * 0.085;
  }

  float plunge = exp(-pow((t - 1.78) * 2.3, 2.0));
  float plume = 0.0;
  float bubbleColumn = 0.0;
  float reboundSpray = 0.0;
  if (plunge > 0.002) {
    float plumeNoise = fbm(vec2(p.x * 12.0, p.y * 8.0 + t * 1.4));
    plume = plunge * smoothstep(0.34, 0.82, plumeNoise) * exp(-abs(p.x) * 2.2) * exp(-abs(p.y + 0.04) * 1.35);
    bubbleColumn = particleLayer(vec2(p.x * 0.8, p.y + 0.12), 16.0, 0.12, 0.8, 47.0, 0.58) * plunge;
    reboundSpray = particleLayer(vec2(p.x * 1.35, p.y - plunge * 0.18), 29.0, 0.34, 0.5, 83.0, 0.72) * plunge;
  }
  float interference = pow(max(0.0, sin((r - front * 0.82) * 118.0) * sin((r - front * 0.54) * 74.0)), 2.0) * exp(-impactTime * 0.7) * exp(-r * 1.8);
  vec3 color = mix(surface, water, dive);
  color += vec3(0.62, 0.88, 1.0) * (plume * 0.48 + bubbleColumn * 0.55 + reboundSpray * 0.42);
  color += vec3(0.32, 0.74, 1.0) * interference * 0.18;
  color += vec3(0.06, 0.24, 0.5) * exp(-r * 3.6) * exp(-impactTime * 0.32) * 0.34;

  float crescendo = uFinale.x;
  vec2 convergenceP = p * vec2(1.0, 1.24);
  float convergenceDistance = length(convergenceP);
  float instrumentBloom = exp(-convergenceDistance * convergenceDistance * 3.4) * crescendo;
  float bloomRingA = exp(-abs(convergenceDistance - (0.22 + crescendo * 0.16)) * 10.5) * crescendo;
  float bloomRingB = exp(-abs(convergenceDistance - (0.38 + crescendo * 0.18)) * 13.0) * crescendo;
  float inrushMask = exp(-convergenceDistance * convergenceDistance * 2.15);
  float inrush = 0.0;
  if (crescendo > 0.001) inrush = nearLifeLayer(p * 1.35, 10.0, 0.036, 3.8, 277.0, 0.62) * crescendo * inrushMask;
  float handoffIris = uFinale.y;
  float radianceRing = exp(-abs(convergenceDistance - (0.08 + passagePhase * 0.95)) * 12.0) * passage;
  color += vec3(0.46, 0.82, 1.0) * exp(-convergenceDistance * convergenceDistance * 2.6) * uPulses.w * 0.2;
  color += vec3(0.3, 0.7, 1.0) * radianceRing * (0.05 + uPulses.w * 0.12);
  color += vec3(0.08, 0.36, 0.92) * instrumentBloom * 0.38;
  color += vec3(0.18, 0.62, 1.0) * bloomRingA * 0.2;
  color += vec3(0.56, 0.82, 1.0) * bloomRingB * 0.13;
  color += vec3(0.5, 0.78, 1.0) * inrush * 0.18;
  color += vec3(0.4, 0.74, 1.0) * handoffIris * exp(-convergenceDistance * 3.4) * 0.18;

  // Shockwave signature: inhale (light pulled to the centre) → ring with chromatic split + flood → settle.
  float inhale = uSigB.w;
  if (inhale > 0.001) {
    color *= 1.0 - inhale * 0.42 * (0.35 + 0.65 * smoothstep(0.05, 0.75, length(p)));
    color += vec3(0.28, 0.66, 1.0) * exp(-dot(p, p) * 16.0) * inhale * 0.42;
  }
  float shock = uSigB.y;
  if (shock > 0.001) {
    color.r += exp(-pow((shockD + 0.014) * 15.0, 2.0)) * shock * 0.34;
    color.g += exp(-pow(shockD * 15.0, 2.0)) * shock * 0.62;
    color.b += exp(-pow((shockD - 0.014) * 15.0, 2.0)) * shock * 0.9;
    color += vec3(0.08, 0.3, 0.72) * smoothstep(0.0, -0.45, shockD) * shock * 0.2;
  }
  color += vec3(0.36, 0.7, 1.0) * uSigB.z * (0.36 + 0.3 * exp(-dot(p, p) * 2.0));

  float pressureVignette = 1.0 - smoothstep(0.28, 1.32, length(p * vec2(0.76, 1.0)));
  float shadowFloor = mix(0.64, 0.36, midnightZone);
  float centerLift = mix(0.48, 0.66, midnightZone);
  color *= shadowFloor + pressureVignette * centerLift;
  color = mix(color, color * vec3(0.42, 0.72, 1.0), descent * 0.2 + midnightZone * 0.22);
  color += (hash(gl_FragCoord.xy + t) - 0.5) * 0.01;
  outColor = vec4(color, 1.0);
}
`;

const noiseSize = 256;
const maxCanvasDpr = 1;
const maxCanvasPixels = 1_300_000;
const minRenderScale = 0.6;

function makeNoiseLattice() {
  const lattice = new Uint8Array(noiseSize * noiseSize);
  let state = 0x9e3779b9;
  for (let index = 0; index < lattice.length; index += 1) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    lattice[index] = (state >>> 0) & 0xff;
  }
  return lattice;
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create ocean shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || 'Ocean shader compile failed';
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function OceanDepthCanvas({ onUnavailable, motionRef }: {
  onUnavailable(): void;
  motionRef: MutableRefObject<IntroMotionState>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let frame = 0;
    let resizeObserver: ResizeObserver | null = null;
    let gl: WebGL2RenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;
    let noiseTexture: WebGLTexture | null = null;
    let failed = false;

    function fail() {
      if (!failed) {
        failed = true;
        onUnavailable();
      }
    }

    try {
      gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('WebGL2 unavailable');
      // If a browser reset or a previous production cleanup left the reused
      // canvas context lost, restore it before compiling against it.
      if (gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.restoreContext();
      const vertex = compileShader(gl, gl.VERTEX_SHADER, oceanVertexShader);
      const fragment = compileShader(gl, gl.FRAGMENT_SHADER, oceanFragmentShader);
      program = gl.createProgram();
      if (!program) throw new Error('Unable to create ocean program');
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'Ocean program link failed');
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'position');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      gl.useProgram(program);
      noiseTexture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, noiseTexture);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, noiseSize, noiseSize, 0, gl.RED, gl.UNSIGNED_BYTE, makeNoiseLattice());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    } catch (error) {
      console.warn(error);
      fail();
      return;
    }

    const context = gl;
    const programInUse = program;
    const resolution = context.getUniformLocation(programInUse, 'uResolution');
    const timeUniform = context.getUniformLocation(programInUse, 'uTime');
    const progressUniform = context.getUniformLocation(programInUse, 'uProgress');
    const energyUniform = context.getUniformLocation(programInUse, 'uEnergy');
    const signedFlowUniform = context.getUniformLocation(programInUse, 'uSignedFlow');
    const flowPhaseUniform = context.getUniformLocation(programInUse, 'uFlowPhase');
    const zonesUniform = context.getUniformLocation(programInUse, 'uZones');
    const pulsesUniform = context.getUniformLocation(programInUse, 'uPulses');
    const finaleUniform = context.getUniformLocation(programInUse, 'uFinale');
    const sigAUniform = context.getUniformLocation(programInUse, 'uSigA');
    const sigBUniform = context.getUniformLocation(programInUse, 'uSigB');
    const burstUniform = context.getUniformLocation(programInUse, 'uBurst');
    context.uniform1i(context.getUniformLocation(programInUse, 'uNoise'), 0);
    const start = performance.now();
    const totalSeconds = introDurationMs / 1000;
    const choreo = createIntroChoreography();
    let lastRender = start;
    let flowPhase = 0;
    let cssWidth = canvas.clientWidth;
    let cssHeight = canvas.clientHeight;
    let pixelWidth = 0;
    let pixelHeight = 0;
    // Adaptive resolution: water is soft, text is DOM, so the backing store can drop
    // in steps when frames are sustained-slow without touching legibility.
    let renderScale = 1;
    let frameEma = 16.7;
    let slowFrames = 0;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      fail();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);

    function applySize() {
      if (!context || !canvas) return;
      const ratio = Math.min(window.devicePixelRatio || 1, maxCanvasDpr) * renderScale;
      let width = cssWidth * ratio;
      let height = cssHeight * ratio;
      const budget = maxCanvasPixels * renderScale * renderScale;
      if (width * height > budget) {
        const shrink = Math.sqrt(budget / (width * height));
        width *= shrink;
        height *= shrink;
      }
      const nextWidth = Math.max(2, Math.floor(width));
      const nextHeight = Math.max(2, Math.floor(height));
      if (nextWidth !== pixelWidth || nextHeight !== pixelHeight) {
        pixelWidth = nextWidth;
        pixelHeight = nextHeight;
        canvas.width = nextWidth;
        canvas.height = nextHeight;
        context.viewport(0, 0, nextWidth, nextHeight);
        context.uniform2f(resolution, nextWidth, nextHeight);
        canvas.dataset.renderScale = renderScale.toFixed(2);
      }
    }

    function render(now: number) {
      if (!context) return;
      const interval = now - lastRender;
      const elapsed = Math.min((now - start) / 1000, totalSeconds);
      // Animation is a pure function of elapsed time; dt only integrates the
      // input-driven flow phase, so a dropped frame never changes choreography.
      const dt = Math.max(0, Math.min(0.1, interval / 1000));
      lastRender = now;
      if (elapsed > 0.6 && renderScale > minRenderScale) {
        frameEma += (interval - frameEma) * (1 - Math.exp(-interval / 250));
        slowFrames = frameEma > 21 ? slowFrames + 1 : 0;
        if (slowFrames > 24) {
          renderScale = Math.max(minRenderScale, renderScale * 0.84);
          slowFrames = 0;
          frameEma = 16.7;
          applySize();
        }
      }
      const motion = motionRef.current;
      flowPhase += dt * (0.72 + motion.energy * 4.6);
      context.uniform1f(timeUniform, elapsed);
      context.uniform1f(progressUniform, elapsed / totalSeconds);
      context.uniform1f(energyUniform, motion.energy);
      context.uniform1f(signedFlowUniform, Math.max(-1, Math.min(1, motion.flowVelocity / 2.2)));
      context.uniform1f(flowPhaseUniform, flowPhase);
      introChoreographyInto(elapsed, choreo);
      context.uniform3f(zonesUniform, choreo.sun, choreo.twilight, choreo.midnight);
      context.uniform4f(pulsesUniform, Math.max(choreo.shallowPulse, choreo.shallowFlare), Math.max(choreo.midnightPulse, choreo.midnightFlare), choreo.passage, choreo.radiance);
      context.uniform4f(finaleUniform, choreo.crescendo, choreo.handoffIris, choreo.zoneSweep, choreo.passagePhase);
      context.uniform4f(sigAUniform, choreo.eclipsePath, choreo.eclipse, choreo.causticCollapse, choreo.causticReform);
      context.uniform4f(sigBUniform, choreo.shockRadius, choreo.shock, choreo.flood, choreo.inhale);
      context.uniform4f(burstUniform, choreo.burst, choreo.burstRise, choreo.eclipseDim, 0);
      context.drawArrays(context.TRIANGLES, 0, 3);
      if (elapsed < totalSeconds) frame = requestAnimationFrame(render);
    }

    // Size comes from the observer, never from per-frame layout reads.
    resizeObserver = new ResizeObserver((entries) => {
      const box = entries[entries.length - 1]?.contentRect;
      if (!box) return;
      cssWidth = box.width;
      cssHeight = box.height;
      applySize();
    });
    resizeObserver.observe(canvas);
    applySize();
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      if (context) {
        if (buffer) context.deleteBuffer(buffer);
        if (noiseTexture) context.deleteTexture(noiseTexture);
        if (programInUse) context.deleteProgram(programInUse);
        // In development StrictMode intentionally remounts this effect on the
        // same canvas; forcing loss there would make the remount race context
        // restoration. Programs and buffers are always deleted; the hard
        // context loss is reserved for production unmounts.
        if (!import.meta.env.DEV) context.getExtension('WEBGL_lose_context')?.loseContext();
      }
    };
  }, [onUnavailable]);

  return <canvas className="ocean-depth-canvas" ref={canvasRef} aria-hidden="true" />;
}

function projectFocusAt(seconds: number) {
  const index = introProjectStops.findIndex((stop) => seconds >= stop.start && seconds < stop.end);
  if (index >= 0) return index;
  if (seconds >= introProjectStops[0].start && seconds < introProjectStops.at(-1)!.end) return introProjectStops.length - 1;
  return -1;
}

function ProjectGlimpse({ project }: { project: ProjectContent }) {
  if (!project.visualAsset) {
    return <div className="intro-project-procedural"><ProjectArt project={project} /></div>;
  }
  const captureStyle = {
    '--capture-aspect': `${project.visualAsset.width} / ${project.visualAsset.height}`,
  } as CSSProperties;
  return (
    <div className="intro-project-capture" style={captureStyle}>
      <img src={project.visualAsset.src} width={project.visualAsset.width} height={project.visualAsset.height} alt="" loading="eager" decoding="async" />
      <span className="intro-capture-volume intro-capture-volume--sun" aria-hidden="true" />
      <span className="intro-capture-volume intro-capture-volume--twilight" aria-hidden="true" />
      <span className="intro-capture-volume intro-capture-volume--midnight" aria-hidden="true" />
      <span className="intro-capture-depthlines" aria-hidden="true" />
      <span className="intro-capture-shimmer" aria-hidden="true" />
      <span className="intro-project-capture__scan" aria-hidden="true" />
    </div>
  );
}

function ProjectDepthStop({ project, stopIndex, focusIndex }: {
  project: ProjectContent;
  stopIndex: number;
  focusIndex: number;
}) {
  const { copy, localize } = useLanguage();
  const stop = introProjectStops[stopIndex];
  const depthMeters = Math.round(((stop.start + stop.end) / 2) / (introDurationMs / 1000) * 860);
  return (
    <div className="intro-project-stop">
      <div className="intro-stop-lightfield" aria-hidden="true"><i /><i /><i /></div>
      <span className="intro-stop-caustics" aria-hidden="true" />
      <span className="intro-stop-particles intro-stop-particles--behind" aria-hidden="true" />
      <span className="intro-project-signature" aria-hidden="true"><i /><i /><i /><b /></span>
      <span className="intro-project-zonewash intro-project-zonewash--twilight" aria-hidden="true" />
      <span className="intro-project-zonewash intro-project-zonewash--midnight" aria-hidden="true" />
      <div className="intro-project-depth film-mono" aria-hidden="true">
        <span>{String(project.order).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}</span>
        <span>{copy.intro.depthStop} · {depthMeters}M</span>
      </div>
      <div className="intro-project-copy">
        <h3 data-text={project.name}><span>{project.name}</span></h3>
        <p>{localize(project.hook)}</p>
        <span className="intro-project-tech film-mono">{project.technologies.slice(0, 3).join(' / ')}</span>
        <p className="intro-project-chain film-mono">{project.machine.map((step) => localize(step.title)).join(' → ')}</p>
      </div>
      <div className="intro-project-artifact">
        <ProjectGlimpse project={project} />
        <span className="intro-project-glitch-chroma" aria-hidden="true" />
        <span className="intro-project-glimpse-label film-mono">{project.visualAsset ? copy.intro.glimpseReal : copy.intro.glimpseSimulated}</span>
      </div>
      <span className="intro-stop-particles intro-stop-particles--front" aria-hidden="true" />
      <ol className="intro-reel-index" aria-hidden="true">
        {projects.map((item, index) => (
          <li key={item.id} data-active={index === focusIndex || index === focusIndex - 1 ? '' : undefined} data-current={index === focusIndex ? '' : undefined}>{item.name}</li>
        ))}
      </ol>
    </div>
  );
}

export default function OrbitalIntroCanvas({ onComplete, onUnavailable }: {
  onComplete(): void;
  onUnavailable(): void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const motionRef = useRef<IntroMotionState>({ progress: 0, camera: -0.18, cameraRate: 0, inputVelocity: 0, flowVelocity: 0, energy: 0 });
  const nativeVelocityRef = useRef(0);
  const inputImpulseRef = useRef(0);
  const touchYRef = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const [projectFocus, setProjectFocus] = useState(-1);
  const { copy } = useLanguage();
  const scene = introScenes[active];

  useScrollCinematicEngine(['boot'], (frame) => {
    nativeVelocityRef.current = frame.velocity;
  });

  useEffect(() => {
    function addImpulse(delta: number) {
      inputImpulseRef.current = Math.max(-1.8, Math.min(1.8, inputImpulseRef.current + delta));
    }
    function handleWheel(event: WheelEvent) {
      addImpulse(Math.max(-0.42, Math.min(0.42, event.deltaY / 760)));
    }
    function handleTouchStart(event: TouchEvent) {
      touchYRef.current = event.touches[0]?.clientY ?? null;
    }
    function handleTouchMove(event: TouchEvent) {
      const nextY = event.touches[0]?.clientY;
      if (nextY == null) return;
      if (touchYRef.current != null) addImpulse(Math.max(-0.36, Math.min(0.36, (touchYRef.current - nextY) / 210)));
      touchYRef.current = nextY;
    }
    function handleTouchEnd() {
      touchYRef.current = null;
    }
    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, []);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const shell = element.closest<HTMLElement>('[data-cinematic-shell]');
    const panels = Array.from(element.querySelectorAll<HTMLElement>('[data-depth-panel]'));
    const depthReading = element.querySelector<HTMLElement>('[data-depth-reading]');
    const projectPanelIndexes = panels
      .map((panel, index) => (panel.hasAttribute('data-project-stop') ? index : -1))
      .filter((index) => index >= 0);
    const firstProjectPanel = projectPanelIndexes[0] ?? 0;
    const lastProjectPanel = projectPanelIndexes.at(-1) ?? 0;
    const start = performance.now();
    let index = 0;
    let focus = -1;
    let frame = 0;
    let lastTick = start;
    let renderedDepthMeters = -1;
    const reviewStart = introScenes.find(({ id }) => id === 'converge')!.start;
    let reviewing = false;
    const choreo = createIntroChoreography();
    const glitch = createIntroGlitchFrame();
    // Only touch inline styles when a value actually changes: every custom
    // property written on the intro root invalidates style for its subtree.
    const rootStyles = new Map<string, string>();
    const shellStyles = new Map<string, string>();
    const panelStyles = panels.map(() => new Map<string, string>());
    const write = (target: HTMLElement, cache: Map<string, string>, name: string, value: string) => {
      if (cache.get(name) === value) return;
      cache.set(name, value);
      target.style.setProperty(name, value);
    };
    const rateStep = 1 / 120;

    function tick(now: number) {
      if (!element) return;
      const elapsedMs = Math.min(introDurationMs, now - start);
      const elapsedSeconds = elapsedMs / 1000;
      if (!reviewing && elapsedSeconds >= reviewStart) {
        reviewing = true;
        shell?.setAttribute('data-intro-review', '');
      }
      const progress = elapsedMs / introDurationMs;
      const camera = introCameraAt(elapsedSeconds);
      const panelCamera = introCameraAt(introGlitchRepeatSecondsAt(elapsedSeconds));
      const dtSeconds = Math.max(0.001, Math.min(0.1, (now - lastTick) / 1000));
      // Analytic camera velocity: identical at 30, 60 or 144 Hz.
      const rateFrom = Math.max(0, elapsedSeconds - rateStep);
      const cameraRate = (introCameraAt(elapsedSeconds + rateStep) - introCameraAt(rateFrom)) / (elapsedSeconds + rateStep - rateFrom);
      lastTick = now;
      inputImpulseRef.current *= Math.exp(-dtSeconds * 3.65);
      if (Math.abs(inputImpulseRef.current) < 0.004) inputImpulseRef.current = 0;
      const inputVelocity = inputImpulseRef.current + nativeVelocityRef.current * 0.42;
      const flowVelocity = Math.max(-2.4, Math.min(2.4, cameraRate * 0.86 + inputVelocity));
      const energy = clamp01(Math.abs(flowVelocity) / 2.05);
      motionRef.current = { progress, camera, cameraRate, inputVelocity, flowVelocity, energy };
      const signedFlow = flowVelocity === 0 ? 0 : flowVelocity / Math.max(Math.abs(flowVelocity), 0.001);
      const currentY = Math.max(-18, Math.min(18, flowVelocity * 7.5));
      const currentTilt = Math.max(-2.2, Math.min(2.2, flowVelocity * 0.72));
      introChoreographyInto(elapsedSeconds, choreo);
      introGlitchFrameInto(elapsedSeconds, glitch);
      if ((element.dataset.introSignature ?? '') !== choreo.signature) element.dataset.introSignature = choreo.signature;
      const nextGlitchHit = glitch.hit?.id ?? '';
      if ((element.getAttribute('data-glitch-hit') ?? '') !== nextGlitchHit) {
        if (nextGlitchHit) element.setAttribute('data-glitch-hit', nextGlitchHit);
        else element.removeAttribute('data-glitch-hit');
      }
      write(element, rootStyles, '--glitch-stage-x', glitch.stageX.toFixed(2));
      write(element, rootStyles, '--glitch-stage-y', glitch.stageY.toFixed(2));
      write(element, rootStyles, '--glitch-slice-a', glitch.sliceA.toFixed(2));
      write(element, rootStyles, '--glitch-slice-b', glitch.sliceB.toFixed(2));
      write(element, rootStyles, '--glitch-slice-c', glitch.sliceC.toFixed(2));
      write(element, rootStyles, '--glitch-slice-alpha', glitch.sliceAlpha.toFixed(3));
      write(element, rootStyles, '--glitch-rgb-offset', glitch.rgbOffset.toFixed(2));
      write(element, rootStyles, '--glitch-rgb-alpha', glitch.rgbAlpha.toFixed(3));
      write(element, rootStyles, '--glitch-ghost-x', glitch.ghostX.toFixed(2));
      write(element, rootStyles, '--glitch-ghost-y', glitch.ghostY.toFixed(2));
      write(element, rootStyles, '--glitch-ghost-alpha', glitch.ghostAlpha.toFixed(3));
      write(element, rootStyles, '--glitch-flash', glitch.flash.toFixed(3));
      write(element, rootStyles, '--glitch-scan', glitch.scan.toFixed(3));
      write(element, rootStyles, '--glitch-repeat', glitch.repeat.toFixed(3));
      if (shell) {
        if ((shell.getAttribute('data-glitch-hit') ?? '') !== nextGlitchHit) {
          if (nextGlitchHit) shell.setAttribute('data-glitch-hit', nextGlitchHit);
          else shell.removeAttribute('data-glitch-hit');
        }
        write(shell, shellStyles, '--glitch-stage-x', glitch.stageX.toFixed(2));
        write(shell, shellStyles, '--glitch-stage-y', glitch.stageY.toFixed(2));
        write(shell, shellStyles, '--glitch-rgb-offset', glitch.rgbOffset.toFixed(2));
        write(shell, shellStyles, '--glitch-rgb-alpha', glitch.rgbAlpha.toFixed(3));
        write(shell, shellStyles, '--glitch-ghost-x', glitch.ghostX.toFixed(2));
        write(shell, shellStyles, '--glitch-ghost-y', glitch.ghostY.toFixed(2));
        write(shell, shellStyles, '--glitch-ghost-alpha', glitch.ghostAlpha.toFixed(3));
        write(shell, shellStyles, '--glitch-flash', glitch.flash.toFixed(3));
      }
      const { immersion, crescendo, handoffBloom } = choreo;
      const sunZone = choreo.sun;
      const twilightZone = choreo.twilight;
      const midnightZone = choreo.midnight;
      const shallowTransition = choreo.shallowPulse;
      const midnightTransition = choreo.midnightPulse;
      const zoneTransitionPulse = Math.max(shallowTransition, midnightTransition);
      const nextZone = midnightZone > 0.55 ? 'midnight-deep' : twilightZone > 0.42 ? 'twilight' : 'sunlit-shallows';
      if (element.getAttribute('data-depth-zone') !== nextZone) element.setAttribute('data-depth-zone', nextZone);
      const depthMeters = Math.round(progress * 860);
      if (depthReading && depthMeters !== renderedDepthMeters) {
        depthReading.textContent = `${depthMeters}M`;
        renderedDepthMeters = depthMeters;
      }
      write(element, rootStyles, '--intro-progress', String(progress));
      write(element, rootStyles, '--intro-depth-percent', `${(progress * 100).toFixed(2)}%`);
      write(element, rootStyles, '--intro-immersion', immersion.toFixed(3));
      write(element, rootStyles, '--zone-sunlight', sunZone.toFixed(3));
      write(element, rootStyles, '--zone-twilight', twilightZone.toFixed(3));
      write(element, rootStyles, '--zone-midnight', midnightZone.toFixed(3));
      write(element, rootStyles, '--intro-flow-energy', energy.toFixed(3));
      // Legacy depth-material layers read the shorter alias; keep it in sync without a second state source.
      write(element, rootStyles, '--intro-energy', energy.toFixed(3));
      write(element, rootStyles, '--intro-flow-signed', signedFlow.toFixed(3));
      write(element, rootStyles, '--intro-current-y', `${currentY.toFixed(2)}px`);
      write(element, rootStyles, '--intro-current-tilt', `${currentTilt.toFixed(2)}deg`);
      write(element, rootStyles, '--intro-streak-scale', (0.78 + energy * 1.9).toFixed(3));
      write(element, rootStyles, '--intro-gauge-energy', (1 + energy * 0.38).toFixed(3));
      write(element, rootStyles, '--intro-gauge-glow', `${(10 + energy * 18).toFixed(1)}px`);
      write(element, rootStyles, '--intro-gauge-y', `${(currentY * 0.18).toFixed(2)}px`);
      write(element, rootStyles, '--zone-transition-pulse', zoneTransitionPulse.toFixed(3));
      write(element, rootStyles, '--zone-shallow-pulse', shallowTransition.toFixed(3));
      write(element, rootStyles, '--zone-midnight-pulse', midnightTransition.toFixed(3));
      write(element, rootStyles, '--intro-crescendo', crescendo.toFixed(3));
      write(element, rootStyles, '--intro-handoff-bloom', handoffBloom.toFixed(3));
      write(element, rootStyles, '--intro-passage', choreo.passage.toFixed(3));
      write(element, rootStyles, '--intro-passage-phase', choreo.passagePhase.toFixed(3));
      write(element, rootStyles, '--intro-radiance', choreo.radiance.toFixed(3));
      write(element, rootStyles, '--zone-grade-sweep', choreo.zoneSweep.toFixed(3));
      write(element, rootStyles, '--zone-shallow-flare', choreo.shallowFlare.toFixed(3));
      write(element, rootStyles, '--zone-midnight-flare', choreo.midnightFlare.toFixed(3));
      write(element, rootStyles, '--strata-near', `${choreo.strataNear.toFixed(2)}vh`);
      write(element, rootStyles, '--strata-mid', `${choreo.strataMid.toFixed(2)}vh`);
      write(element, rootStyles, '--strata-far', `${choreo.strataFar.toFixed(2)}vh`);
      write(element, rootStyles, '--caustic-strength', (sunZone * 0.42 + twilightZone * 0.16 + shallowTransition * 0.18).toFixed(3));
      write(element, rootStyles, '--current-opacity', (0.08 + energy * 0.64 + twilightZone * 0.05).toFixed(3));
      element.toggleAttribute('data-intro-immersed', immersion > 0.72);
      element.toggleAttribute('data-intro-current', energy > 0.22);
      if (shell) write(shell, shellStyles, '--intro-immersion', immersion.toFixed(3));
      shell?.toggleAttribute('data-intro-immersed', immersion > 0.72);
      const instrumentIn = choreo.instrumentIn;
      const abyssGlow = choreo.abyssGlow;
      const instrumentOpacity = clamp01(Math.max(instrumentIn, abyssGlow * 0.28));
      write(element, rootStyles, '--instrument-opacity', instrumentOpacity.toFixed(3));
      write(element, rootStyles, '--instrument-scale', String((0.68 + instrumentIn * 0.32 + energy * 0.018).toFixed(3)));
      write(element, rootStyles, '--abyss-glow', abyssGlow.toFixed(3));
      const compositeGlitchPanel = glitch.hit?.anchor === 'project-stop' && glitch.hit.techniques.includes('rgb-split') && focus >= 0
        ? firstProjectPanel + focus
        : -1;
      const compositeGlitchVisibility = Math.max(glitch.rgbAlpha, glitch.ghostAlpha, glitch.repeat);
      const compositeGlitchOpacity = Math.min(0.84, compositeGlitchVisibility * 1.04);
      const compositeGlitchCopyLegibility = Math.min(0.72, compositeGlitchVisibility * 0.82);
      for (let panelIndex = 0; panelIndex < panels.length; panelIndex += 1) {
        const panel = panels[panelIndex];
        const z = panelIndex - panelCamera;
        const ahead = z >= 0;
        const distance = Math.abs(z);
        const clarity = clamp01(1 - distance);
        const y = z * 8.6;
        const zPx = ahead ? -z * 430 : Math.min(-z * 380, 330);
        const isProjectStop = panel.hasAttribute('data-project-stop');
        let opacity = clamp01(1 - distance * (isProjectStop ? 1.36 : 1.62));
        let copyLegibility = 1;
        if (isProjectStop) {
          const nearestProjectPanel = Math.max(firstProjectPanel, Math.min(lastProjectPanel, Math.round(panelCamera)));
          const isNearestProject = panelIndex === nearestProjectPanel;
          copyLegibility = isNearestProject ? 1 : 0;
          if (panelCamera >= firstProjectPanel - 0.15 && panelCamera <= lastProjectPanel + 0.15) {
            opacity = isNearestProject ? Math.max(opacity, 0.84 - Math.min(distance, 1) * 0.05) : Math.min(opacity, 0.1);
          }
          if (panelIndex === compositeGlitchPanel) {
            opacity = Math.max(opacity, compositeGlitchOpacity);
            copyLegibility = Math.max(copyLegibility, compositeGlitchCopyLegibility);
          }
        }
        // Depth haze only softens panels that are already fading; any panel bright enough to read stays crisp mid-glide.
        const rawBlur = Math.pow(Math.max(0, distance - 0.3), 1.45) * (ahead ? 6 : 9);
        const blur = isProjectStop ? 0 : Math.min(9, rawBlur);
        const brightness = ahead ? Math.max(isProjectStop ? 0.68 : 0.5, 1 - z * 0.18) : Math.max(0.68, 1 + z * 0.1);
        const layerMomentum = Math.max(-1.6, Math.min(1.6, flowVelocity));
        write(panel, panelStyles[panelIndex], 'opacity', opacity.toFixed(3));
        write(panel, panelStyles[panelIndex], '--stop-copy-opacity', copyLegibility.toFixed(2));
        write(panel, panelStyles[panelIndex], '--copy-drift', `${(-z * 1.24 - layerMomentum * 0.52).toFixed(2)}vh`);
        write(panel, panelStyles[panelIndex], '--copy-z', `${(68 + clarity * 46).toFixed(1)}px`);
        write(panel, panelStyles[panelIndex], '--artifact-drift', `${(z * 2.58 + layerMomentum * 1.42).toFixed(2)}vh`);
        write(panel, panelStyles[panelIndex], '--artifact-z', `${(-126 + clarity * 68).toFixed(1)}px`);
        write(panel, panelStyles[panelIndex], '--depth-drift', `${(z * 0.72 + layerMomentum * 0.38).toFixed(2)}vh`);
        write(panel, panelStyles[panelIndex], '--depth-z', `${(98 + clarity * 44).toFixed(1)}px`);
        write(panel, panelStyles[panelIndex], '--rail-drift', `${(z * 3.72 + layerMomentum * 0.98).toFixed(2)}vh`);
        write(panel, panelStyles[panelIndex], '--rail-z', `${(-68 + clarity * 32).toFixed(1)}px`);
        if (isProjectStop) {
          write(panel, panelStyles[panelIndex], '--copy-x', `${(-z * 0.92 - layerMomentum * 0.24).toFixed(2)}vw`);
          write(panel, panelStyles[panelIndex], '--artifact-x', `${(z * 1.64 + layerMomentum * 0.46).toFixed(2)}vw`);
          write(panel, panelStyles[panelIndex], '--depth-x', `${(-z * 0.46 - layerMomentum * 0.12).toFixed(2)}vw`);
          write(panel, panelStyles[panelIndex], '--rail-x', `${(z * 0.82 + layerMomentum * 0.18).toFixed(2)}vw`);
        }
        write(panel, panelStyles[panelIndex], '--artifact-blur', `${(depthBlurEase(clarity) * 2.2).toFixed(2)}px`);
        write(panel, panelStyles[panelIndex], '--stop-focus', clarity.toFixed(3));
        write(panel, panelStyles[panelIndex], '--stop-energy', energy.toFixed(3));
        write(panel, panelStyles[panelIndex], 'transform', `translate(-50%, -50%) translate3d(0, ${y.toFixed(2)}vh, ${zPx.toFixed(1)}px) rotateX(${(-z * 1.15).toFixed(2)}deg)`);
        write(panel, panelStyles[panelIndex], 'filter', isProjectStop ? `brightness(${brightness.toFixed(3)})` : `blur(${blur.toFixed(2)}px) brightness(${brightness.toFixed(3)})`);
        write(panel, panelStyles[panelIndex], 'visibility', 'visible');
        // Faint panels drop their backdrop blur, the costliest compositor effect.
        const far = opacity < 0.2;
        if (panel.hasAttribute('data-depth-far') !== far) panel.toggleAttribute('data-depth-far', far);
      }
      const next = introScenes.findIndex(({ end }) => elapsedMs < end * 1000);
      if (next !== -1 && next !== index) {
        setActive(next);
        index = next;
      }
      const nextFocus = projectFocusAt(elapsedSeconds);
      if (nextFocus !== focus) {
        focus = nextFocus;
        if (nextFocus >= 0) setProjectFocus(nextFocus);
      }
      if (elapsedMs < introDurationMs) frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    const timeout = window.setTimeout(() => {
      const detail: IntroCeremonyDetail = {
        ceremonyStartAt: performance.now(),
        durationSeconds: introCeremonyDurationSeconds,
      };
      window.dispatchEvent(new CustomEvent(introCeremonyEventName, { detail }));
      onComplete();
    }, introDurationMs);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
      shell?.style.removeProperty('--intro-immersion');
      shell?.removeAttribute('data-intro-immersed');
      shell?.removeAttribute('data-intro-review');
      shell?.removeAttribute('data-glitch-hit');
      if (shell) {
        for (const name of [
          '--glitch-stage-x', '--glitch-stage-y', '--glitch-rgb-offset', '--glitch-rgb-alpha',
          '--glitch-ghost-x', '--glitch-ghost-y', '--glitch-ghost-alpha', '--glitch-flash',
        ]) shell.style.removeProperty(name);
      }
    };
  }, [onComplete]);

  const projectStops = introProjectStops.map((stop, index) => ({
    stop,
    index,
    project: projects.find((project) => project.id === stop.projectId)!,
  }));

  return (
    <div ref={host} className="intro-cinema intro-cinema--ocean" data-intro-scene={scene.id} data-intro-cut={scene.cut}
      style={auroraColors} aria-hidden="true">
      <OceanDepthCanvas onUnavailable={onUnavailable} motionRef={motionRef} />
      <div className="intro-zone-backdrop" aria-hidden="true">
        <div className="intro-zone-light intro-zone-light--sun"><i /><i /><i /></div>
        <div className="intro-zone-light intro-zone-light--twilight"><i /><i /></div>
        <div className="intro-zone-light intro-zone-light--midnight"><i /></div>
      </div>
      <div className="intro-grade-sweep" aria-hidden="true"><i /><i /></div>
      <div className="intro-passage-strata" aria-hidden="true"><i /><i /><i /></div>
      <div className="intro-caustic-field" aria-hidden="true"><i /><i /></div>
      <div className="intro-velocity-shimmer" aria-hidden="true"><i /><i /></div>
      <div className="intro-current-streaks" aria-hidden="true">
        {currentStreaks.map((streak, index) => <i key={index} style={introStreakStyle(streak)} />)}
      </div>
      <div className="intro-zone-particulates" aria-hidden="true">
        <div className="intro-fine-silt">{fineSiltMotes.map((mote, index) => <i key={index} style={introMoteStyle(mote)} />)}</div>
        <div className="intro-marine-snow">{marineSnowMotes.map((mote, index) => <i key={index} style={introMoteStyle(mote)} />)}</div>
        <div className="intro-bioluminescence">{bioluminescentMotes.map((mote, index) => <i key={index} style={introMoteStyle(mote)} />)}</div>
        <div className="intro-abyss-motes">{abyssMotes.map((mote, index) => <i key={index} style={introMoteStyle(mote)} />)}</div>
      </div>
      <div className="intro-density-waves" aria-hidden="true">
        {densityWaves.map((wave, index) => <i key={index} style={introDensityWaveStyle(wave)} />)}
      </div>
      <div className="intro-near-field" aria-hidden="true">
        {nearCameraMotes.map((mote, index) => <i key={index} style={introNearMoteStyle(mote)} />)}
      </div>
      <div className="intro-zone-transition" aria-hidden="true"><i /><i /></div>
      <div className="intro-passage-surge" aria-hidden="true">
        {passageSurge.map((streak, index) => <i key={index} style={introStreakStyle(streak)} />)}
      </div>
      <div className="intro-lamp-field" aria-hidden="true"><i /><i /><i /></div>
      <div className="intro-plankton" aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <i key={index} />)}</div>
      <div className="intro-depth-gauge film-mono" aria-hidden="true">
        <span data-depth-reading>0M</span>
        <div>
          <i className="intro-depth-gauge__fill" />
          {Array.from({ length: 9 }, (_, index) => <i key={index} className="intro-depth-gauge__tick" style={{ '--tick-position': `${((index + 1) * 10).toFixed(0)}%` } as CSSProperties} />)}
          <b className="intro-depth-gauge__dot" />
          <em className="intro-depth-gauge__zone intro-depth-gauge__zone--twilight" /><em className="intro-depth-gauge__zone intro-depth-gauge__zone--midnight" />
        </div>
        <span>860M</span>
      </div>
      <div className="intro-instrument">
        <Suspense fallback={null}><CinematicSignal variant="blueprint" onUnavailable={onUnavailable} /></Suspense>
      </div>
      <div className="intro-depth-stage">
        <section className="intro-depth-panel" data-depth-panel data-panel="water-drop">
          <div className="water-opening"><div className="water-drop" /><div className="water-impact-bloom" /></div>
        </section>
        <section className="intro-depth-panel" data-depth-panel data-panel="boot-signal">
          <div className="intro-signal"><i /><span className="film-mono">{copy.intro.signalReceived}</span><strong>{copy.intro.signalOpenTop}<br /><em>{copy.intro.signalOpenBottom}</em></strong></div>
        </section>
        <section className="intro-depth-panel" data-depth-panel data-panel="orbital-blueprint">
          <div className="intro-blueprint"><h3>{copy.intro.blueprintTitleTop}<br />{copy.intro.blueprintTitleBottom}</h3></div>
        </section>
        {projectStops.map(({ project, index }) => (
          <section key={project.id} className="intro-depth-panel intro-depth-panel--project" data-depth-panel data-panel={`project-${project.id}`} data-project-stop={project.id} data-material={project.material} data-focus={index === projectFocus ? '' : undefined}>
            <ProjectDepthStop project={project} stopIndex={index} focusIndex={projectFocus} />
          </section>
        ))}
        <section className="intro-depth-panel" data-depth-panel data-panel="automation-flow">
          <div className="intro-flow">
            <h3>{copy.intro.flowTitleTop}<br />{copy.intro.flowTitleBottom}</h3>
            <div className="intro-flow-lines" aria-hidden="true">{projects.map((project) => <i key={project.id} />)}</div>
            <AutomationSteps />
          </div>
        </section>
        <section className="intro-depth-panel" data-depth-panel data-panel="system-index">
          <div className="intro-ledger">
            <h3>{copy.intro.ledgerTitleTop} <span>{copy.intro.ledgerTitleBottom}</span></h3>
            <ol>{projects.map((project) => <li key={project.id}>
              <span className="film-mono">{String(project.order).padStart(2, '0')}</span>
              <strong>{project.name}</strong><span>{project.technologies[0]}</span>
            </li>)}</ol>
          </div>
        </section>
        <section className="intro-depth-panel" data-depth-panel data-panel="converge">
          <div className="intro-convergence">
            <div className="intro-crescendo" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>
            <div className="intro-beacons">{projects.map((project) => <i key={project.id} />)}</div>
            <div className="intro-lockframe" />
            <strong>DANIEL<em>.</em></strong>
          </div>
        </section>
        <section className="intro-depth-panel" data-depth-panel data-panel="handoff">
          <div className="intro-handoff">
            <div className="intro-handoff-bloom" aria-hidden="true"><i /><i /></div>
            <strong>DANIEL<em>.</em></strong>
            <span>{copy.hero.roleTop}<br />{copy.hero.roleBottom}</span>
            <div className="intro-handoff-scan" />
          </div>
        </section>
      </div>
      <div className="intro-glitch-layer" aria-hidden="true">
        <i className="intro-glitch-echo intro-glitch-echo--a" />
        <i className="intro-glitch-echo intro-glitch-echo--b" />
        <i className="intro-glitch-slice intro-glitch-slice--a" />
        <i className="intro-glitch-slice intro-glitch-slice--b" />
        <i className="intro-glitch-slice intro-glitch-slice--c" />
        <i className="intro-glitch-scan" />
        <i className="intro-glitch-flash" />
      </div>
      <div className="intro-cut" />
      <div className="intro-burst"><i /><i /></div>
    </div>
  );
}
