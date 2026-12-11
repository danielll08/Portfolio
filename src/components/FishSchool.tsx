import { useCallback, useEffect, useRef } from 'react';
import { introCeremonyDurationSeconds, introCeremonyEventName } from './intro-timeline';
import type { IntroCeremonyDetail } from './intro-timeline';
import { useScrollCinematicEngine } from './scroll-engine';
import type { ScrollEngineFrame } from './scroll-engine';
import '../styles/fish-school.css';

interface Point {
  x: number;
  y: number;
}

interface MutableRect {
  left: number;
  top: number;
  width: number;
  height: number;
  valid: boolean;
}

interface OriginNode extends MutableRect {
  cx: number;
  cy: number;
}

interface PathSample extends Point {
  dx: number;
  dy: number;
  distance: number;
}

interface Boid {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  fx: number;
  fy: number;
  heading: number;
  bank: number;
  roll: number;
  rollTarget: number;
  seed: number;
  originIndex: number;
  originU: number;
  originV: number;
  releaseDelay: number;
  release: number;
  lane: number;
  trail: number;
  size: number;
  depth: number;
  birth: number;
  fadeAt: number;
  alpha: number;
  targetAlpha: number;
  arrivalMix: number;
  arrivalU: number;
  arrivalV: number;
  arrivalZone: number;
  wagOffset: number;
  pathTx: number;
  pathTy: number;
}

interface SpriteSet {
  near: HTMLCanvasElement[];
  far: HTMLCanvasElement[];
  width: number;
  height: number;
}

type CeremonyPhase = 'dormant' | 'gather' | 'handoff' | 'swim' | 'arrival' | 'complete';

const TAU = Math.PI * 2;
const MAX_BOIDS = 128;
const SPRITE_FRAME_COUNT = 15;
const SPRITE_WIDTH = 128;
const SPRITE_HEIGHT = 64;
const ceremonyScrollChapters = ['hero', 'blueprint'] as const;

const fishPalette = {
  near: '#b9e8ff',
  far: '#66b7f0',
  glow: '#78ccff',
  spine: '#eff9ff',
  fin: '#9edcff',
} as const;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function clamp01(value: number) {
  return clamp(value, 0, 1);
}

function smooth01(value: number) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

function massGlide(value: number) {
  const x = clamp01(value);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function unit(index: number, salt: number) {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function positiveModulo(value: number, divisor: number) {
  return ((value % divisor) + divisor) % divisor;
}

function angleDelta(target: number, current: number) {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

function rgba(hex: string, alpha: number) {
  const value = Number.parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function createRect(): MutableRect {
  return { left: 0, top: 0, width: 0, height: 0, valid: false };
}

function copyRect(target: MutableRect, rect: DOMRect) {
  target.left = rect.left;
  target.top = rect.top;
  target.width = rect.width;
  target.height = rect.height;
  target.valid = rect.width > 4 && rect.height > 4;
}

function traceFishBody(ctx: CanvasRenderingContext2D, bend: number) {
  ctx.beginPath();
  ctx.moveTo(35, bend * 0.16);
  ctx.bezierCurveTo(28, -9.8, 7, -15.4, -17, -7.2 + bend);
  ctx.bezierCurveTo(-24.5, -3.1 + bend * 0.42, -24.5, 3.1 + bend * 0.42, -17, 7.2 + bend);
  ctx.bezierCurveTo(7, 15.4, 28, 9.8, 35, bend * 0.16);
  ctx.closePath();
}

function traceTailFin(ctx: CanvasRenderingContext2D, rootY: number, tailY: number) {
  ctx.beginPath();
  ctx.moveTo(-16, rootY);
  ctx.quadraticCurveTo(-28, -10 + tailY * 0.36, -43, -12.5 + tailY);
  ctx.quadraticCurveTo(-34, -1 + tailY * 0.62, -43, 12.5 + tailY);
  ctx.quadraticCurveTo(-28, 10 + tailY * 0.36, -16, rootY);
  ctx.closePath();
}

function createFishFrame(phase: number, near: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_WIDTH;
  canvas.height = SPRITE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const wag = Math.sin(phase);
  const tailY = wag * 9.4;
  const bend = Math.sin(phase - 0.78) * 3.1;
  const rootY = bend * 0.72;
  const bodyAlpha = near ? 0.9 : 0.6;
  const glowAlpha = near ? 0.26 : 0.15;

  ctx.translate(SPRITE_WIDTH / 2, SPRITE_HEIGHT / 2);

  // The wake is part of the sprite, so animation cost does not grow with fish count.
  const wake = ctx.createLinearGradient(-51, 0, -9, 0);
  wake.addColorStop(0, rgba(fishPalette.glow, 0));
  wake.addColorStop(0.52, rgba(fishPalette.glow, near ? 0.18 : 0.1));
  wake.addColorStop(1, rgba(fishPalette.spine, near ? 0.2 : 0.11));
  ctx.lineCap = 'round';
  ctx.strokeStyle = wake;
  ctx.lineWidth = near ? 5.4 : 4.2;
  ctx.beginPath();
  ctx.moveTo(-13, rootY);
  ctx.quadraticCurveTo(-29, tailY * 0.55, -51, tailY);
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = rgba(fishPalette.glow, near ? 0.72 : 0.42);
  ctx.shadowBlur = near ? 13 : 9;
  ctx.fillStyle = rgba(fishPalette.glow, glowAlpha);
  traceTailFin(ctx, rootY, tailY);
  ctx.fill();
  traceFishBody(ctx, bend);
  ctx.fill();
  ctx.restore();

  const tailGradient = ctx.createLinearGradient(-43, tailY, -15, rootY);
  tailGradient.addColorStop(0, rgba(fishPalette.far, bodyAlpha * 0.68));
  tailGradient.addColorStop(0.62, rgba(fishPalette.fin, bodyAlpha * 0.9));
  tailGradient.addColorStop(1, rgba(fishPalette.near, bodyAlpha * 0.86));
  ctx.fillStyle = tailGradient;
  traceTailFin(ctx, rootY, tailY);
  ctx.fill();

  const bodyGradient = ctx.createLinearGradient(-22, -10, 36, 9);
  bodyGradient.addColorStop(0, rgba(fishPalette.far, bodyAlpha * 0.74));
  bodyGradient.addColorStop(0.42, rgba(fishPalette.near, bodyAlpha));
  bodyGradient.addColorStop(0.78, rgba(fishPalette.spine, bodyAlpha * 0.92));
  bodyGradient.addColorStop(1, rgba(fishPalette.near, bodyAlpha * 0.82));
  ctx.fillStyle = bodyGradient;
  traceFishBody(ctx, bend);
  ctx.fill();

  // Dorsal and ventral fins are small transparent planes rather than outline clutter.
  ctx.fillStyle = rgba(fishPalette.fin, bodyAlpha * 0.54);
  ctx.beginPath();
  ctx.moveTo(5, -10.3 + bend * 0.34);
  ctx.quadraticCurveTo(-5, -17.5 + bend * 0.5, -13, -7.2 + bend * 0.72);
  ctx.quadraticCurveTo(-4, -9.4 + bend * 0.45, 5, -10.3 + bend * 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(3, 10.2 + bend * 0.28);
  ctx.quadraticCurveTo(-5, 15.4 + bend * 0.45, -10, 7.4 + bend * 0.65);
  ctx.quadraticCurveTo(-1, 9.3 + bend * 0.45, 3, 10.2 + bend * 0.28);
  ctx.fill();

  const spine = ctx.createLinearGradient(-18, 0, 29, 0);
  spine.addColorStop(0, rgba(fishPalette.spine, 0));
  spine.addColorStop(0.35, rgba(fishPalette.spine, near ? 0.48 : 0.27));
  spine.addColorStop(1, rgba(fishPalette.spine, near ? 0.72 : 0.4));
  ctx.strokeStyle = spine;
  ctx.lineWidth = near ? 1.35 : 1;
  ctx.beginPath();
  ctx.moveTo(28, -0.8 + bend * 0.12);
  ctx.quadraticCurveTo(5, -3.4 + bend * 0.52, -17, rootY);
  ctx.stroke();

  // A dark pupil is baked into the sprite. The additive pass makes it subtle;
  // the largest fish receive one extra crisp pupil at render time.
  ctx.fillStyle = 'rgba(1, 10, 18, 0.88)';
  ctx.beginPath();
  ctx.arc(22.5, -3.2 + bend * 0.14, near ? 2 : 1.55, 0, TAU);
  ctx.fill();
  ctx.fillStyle = rgba(fishPalette.spine, near ? 0.82 : 0.42);
  ctx.beginPath();
  ctx.arc(23.1, -3.8 + bend * 0.14, 0.55, 0, TAU);
  ctx.fill();

  return canvas;
}

function createFishSprites(): SpriteSet {
  const near: HTMLCanvasElement[] = [];
  const far: HTMLCanvasElement[] = [];
  for (let frame = 0; frame < SPRITE_FRAME_COUNT; frame += 1) {
    const phase = (frame / SPRITE_FRAME_COUNT) * TAU;
    near.push(createFishFrame(phase, true));
    far.push(createFishFrame(phase, false));
  }
  return { near, far, width: SPRITE_WIDTH, height: SPRITE_HEIGHT };
}

class CubicSwimPath {
  readonly samples: PathSample[] = [];
  length = 1;

  configure(start: Point, end: Point, width: number, height: number) {
    const narrow = width < 720;
    // A forward arc rather than a closed loop: rise out of the convergence,
    // pour down through the middle-right water column, then lift into the hero
    // instrument. Keeping control x progressive avoids the cusp-like U-turns
    // that made the retired boundary morph feel mechanical.
    const forwardSpan = end.x - start.x;
    const c1 = {
      x: clamp(start.x + forwardSpan * 0.34, width * 0.08, width * 1.04),
      y: clamp(start.y - height * (narrow ? 0.24 : 0.21), height * 0.07, height * 0.74),
    };
    const c2 = {
      x: clamp(start.x + forwardSpan * 0.78, width * 0.1, width * 1.1),
      y: clamp(start.y + height * (narrow ? 0.27 : 0.24), height * 0.18, height * 0.88),
    };
    const target = {
      x: clamp(end.x, width * 0.16, width * 0.84),
      y: clamp(end.y, height * 0.18, height * 0.8),
    };

    this.samples.length = 0;
    let distance = 0;
    let previousX = start.x;
    let previousY = start.y;
    const steps = 168;
    for (let index = 0; index <= steps; index += 1) {
      const t = index / steps;
      const mt = 1 - t;
      const mt2 = mt * mt;
      const t2 = t * t;
      const x = mt2 * mt * start.x + 3 * mt2 * t * c1.x + 3 * mt * t2 * c2.x + t2 * t * target.x;
      const y = mt2 * mt * start.y + 3 * mt2 * t * c1.y + 3 * mt * t2 * c2.y + t2 * t * target.y;
      const dx = 3 * mt2 * (c1.x - start.x) + 6 * mt * t * (c2.x - c1.x) + 3 * t2 * (target.x - c2.x);
      const dy = 3 * mt2 * (c1.y - start.y) + 6 * mt * t * (c2.y - c1.y) + 3 * t2 * (target.y - c2.y);
      if (index > 0) distance += Math.hypot(x - previousX, y - previousY);
      this.samples.push({ x, y, dx, dy, distance });
      previousX = x;
      previousY = y;
    }
    this.length = Math.max(1, distance);
  }

  sampleAtDistance(distance: number, out: PathSample) {
    const samples = this.samples;
    if (samples.length === 0) return out;
    const target = clamp(distance, 0, this.length);
    let low = 0;
    let high = samples.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (samples[middle].distance < target) low = middle + 1;
      else high = middle;
    }
    const right = samples[Math.max(1, low)];
    const left = samples[Math.max(0, low - 1)];
    const span = Math.max(0.0001, right.distance - left.distance);
    const t = clamp01((target - left.distance) / span);
    out.x = lerp(left.x, right.x, t);
    out.y = lerp(left.y, right.y, t);
    out.dx = lerp(left.dx, right.dx, t);
    out.dy = lerp(left.dy, right.dy, t);
    out.distance = target;
    return out;
  }
}

/**
 * The single grand fish metamorphosis.
 *
 * Boundary morphs were removed deliberately. This controller keeps the boid
 * engine architecture but reserves it for one ceremony: six intro project
 * artifacts release fish during convergence, the intro hands off underneath
 * them, and the merged school swims into the hero. Motion is hybrid: the
 * ceremony is autonomous once triggered, while scroll velocity behaves like a
 * current in the water. It is never position-scrubbed, so scrolling backward
 * cannot make the creatures rewind or snap.
 */
class FishSchoolController {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly sprites: SpriteSet;
  private readonly boids: Boid[] = [];
  private readonly path = new CubicSwimPath();
  private readonly pathSample: PathSample = { x: 0, y: 0, dx: 1, dy: 0, distance: 0 };
  private readonly desired: Point = { x: 0, y: 0 };
  private readonly originScratch: Point = { x: 0, y: 0 };
  private readonly arrivalScratch: Point = { x: 0, y: 0 };
  private origins: OriginNode[] = [];
  private originCenter: Point = { x: 0, y: 0 };
  private heroTitle = createRect();
  private heroInstrument = createRect();
  private heroCaption = createRect();
  private heroFocus: Point = { x: 0, y: 0 };
  private running = false;
  private raf = 0;
  private lastTime = 0;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private scrollVelocity = 0;
  private grandCount = 88;
  private qualityScale = 1;
  private averageCost = 0;
  private costSamples = 0;
  private visibleCount = 0;
  private centroidX = 0;
  private centroidY = 0;
  private schoolSpread = 0;
  private bankPeak = 0;
  private statsAt = 0;
  private ceremonyActive = false;
  private ceremonyStartAt = 0;
  private ceremonyTime = 0;
  private duration = introCeremonyDurationSeconds;
  private phase: CeremonyPhase = 'dormant';
  private booting = false;
  private interiorNotified = false;
  private heroMeasureTimers: number[] = [];
  private anchorScrollY = 0;
  private anchorMeasuredAt = 0;
  private readonly frameLoopBound: (now: number) => void;
  private readonly resizeBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.sprites = createFishSprites();

    for (let index = 0; index < MAX_BOIDS; index += 1) {
      const seed = unit(index + 1, 3.1);
      // Correlate birth order loosely with array order. The school still breaks
      // lockstep through the random terms, but when adaptive quality lowers the
      // active count it removes mostly later/unborn fish instead of visibly
      // deleting early swimmers from the middle of the ceremony.
      const birthOrder = index / Math.max(1, MAX_BOIDS - 1);
      const birth = 0.04 + birthOrder * 0.26 + unit(index + 1, 29.1) * 0.18;
      // Birth leads release. A fish may still be fading in when it starts to
      // swim, but it never leaves its artifact before becoming visible there.
      const releaseDelay = birth + 0.08 + unit(index + 1, 11.3) * 0.22;
      this.boids.push({
        x: 0,
        y: 0,
        px: 0,
        py: 0,
        vx: 0,
        vy: 0,
        fx: 0,
        fy: 0,
        heading: 0,
        bank: 0,
        roll: 0,
        rollTarget: 0,
        seed,
        originIndex: index % 6,
        originU: unit(index + 1, 5.7),
        originV: unit(index + 1, 8.9),
        releaseDelay,
        release: 0,
        lane: (unit(index + 1, 13.8) * 2 - 1) * (0.34 + unit(index + 1, 14.6) * 0.66),
        trail: 10 + Math.pow(unit(index + 1, 17.2), 1.24) * 218,
        size: 19.4 + unit(index + 1, 19.4) * 10.4,
        depth: 0.76 + unit(index + 1, 23.6) * 0.5,
        birth,
        fadeAt: 4.5 + unit(index + 1, 31.7) * 0.44,
        alpha: 0,
        targetAlpha: 0,
        arrivalMix: 0,
        arrivalU: unit(index + 1, 37.4),
        arrivalV: unit(index + 1, 41.2),
        arrivalZone: Math.floor(unit(index + 1, 43.9) * 3),
        wagOffset: unit(index + 1, 47.1) * SPRITE_FRAME_COUNT,
        pathTx: 1,
        pathTy: 0,
      });
    }

    this.frameLoopBound = (now) => this.frameLoop(now);
    this.resizeBound = () => {
      this.resize();
      if (this.ceremonyActive) {
        // A resize invalidates the viewport, but rewriting the cubic underneath
        // the school would be a harsher visible snap than finishing the short
        // ceremony on the existing current. Future ceremonies use the new size.
        this.wake();
      }
    };
  }

  start() {
    if (!this.ctx || this.running) return;
    this.running = true;
    this.resize();
    window.addEventListener('resize', this.resizeBound);
    this.canvas.dataset.fishSchool = 'ready';
    this.canvas.dataset.fishRenderMode = 'pre-rendered-sprite-boids';
    this.canvas.dataset.fishActive = '';
    this.canvas.dataset.fishProgress = '0.000';
    this.canvas.dataset.fishVisible = '0';
    this.canvas.dataset.fishCostMs = '0.00';
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    window.removeEventListener('resize', this.resizeBound);
    this.clearHeroMeasureTimers();
    this.ctx?.clearRect(0, 0, this.width, this.height);
    delete this.canvas.dataset.fishActive;
    delete this.canvas.dataset.fishProgress;
    delete this.canvas.dataset.fishVisible;
    delete this.canvas.dataset.fishCostMs;
    delete this.canvas.dataset.fishPhase;
    delete this.canvas.dataset.fishCount;
    delete this.canvas.dataset.fishRenderMode;
    delete this.canvas.dataset.fishSchool;
    delete this.canvas.dataset.fishInterior;
    delete this.canvas.dataset.fishRunning;
  }

  setBooting(booting: boolean) {
    // Replaying the intro is a new ceremony. Skipping or completing simply lets
    // any already-born school finish; importantly, a skip before convergence
    // never creates a forced ceremony in front of the interior.
    const wasBooting = this.booting;
    this.booting = booting;
    if (booting && this.ceremonyActive) this.cancelCeremony();
    if (wasBooting && !booting && this.ceremonyActive && !this.interiorNotified) {
      this.interiorNotified = true;
      this.canvas.dataset.fishInterior = 'arriving';
      // A skip may reveal the hero earlier than the natural intro-end timeout.
      // Measure at the real reveal moment rather than relying only on the
      // deterministic clock scheduled when the ceremony began.
      this.clearHeroMeasureTimers();
      this.measureHeroAnchors();
      this.heroMeasureTimers.push(
        window.setTimeout(() => this.measureHeroAnchors(), 180),
        window.setTimeout(() => this.measureHeroAnchors(), 520),
      );
    }
  }

  handleEngineFrame(frame: ScrollEngineFrame) {
    this.scrollVelocity = frame.velocity;
    if (frame.reducedMotion && this.ceremonyActive) this.cancelCeremony();
  }

  beginCeremony(detail: IntroCeremonyDetail) {
    if (!this.running || !this.ctx) return;
    if (this.ceremonyActive && Math.abs(detail.ceremonyStartAt - this.ceremonyStartAt) < 16) return;
    this.clearHeroMeasureTimers();
    this.ceremonyActive = true;
    this.ceremonyStartAt = detail.ceremonyStartAt;
    this.ceremonyTime = 0;
    this.duration = detail.durationSeconds || introCeremonyDurationSeconds;
    this.phase = 'gather';
    this.lastTime = 0;
    this.interiorNotified = false;
    delete this.canvas.dataset.fishInterior;
    this.averageCost = 0;
    this.costSamples = 0;
    this.visibleCount = 0;
    this.captureOrigins();
    this.canvas.dataset.fishRunning = 'running';
    // Keep the master path stable from birth. Hero rectangles are measured at
    // the real reveal, more than two seconds before arrival; using their
    // off-screen/boot-time transforms here would only bake parallax error into
    // the cubic and then require a corrective snap later.
    this.heroFocus = this.fallbackHeroFocus();
    this.configurePath(this.heroFocus);
    this.placeBoidsAtOrigins();
    this.wake();
  }

  private placeBoidsAtOrigins() {
    const count = this.targetCount();
    for (let index = 0; index < MAX_BOIDS; index += 1) {
      const boid = this.boids[index];
      boid.alpha = 0;
      boid.targetAlpha = 0;
      boid.release = 0;
      boid.arrivalMix = 0;
      boid.bank = 0;
      boid.roll = 0;
      boid.rollTarget = 0;
      boid.fx = 0;
      boid.fy = 0;
      if (index >= count) continue;

      this.originPointFor(boid, 0, 0, this.originScratch);
      boid.x = this.originScratch.x;
      boid.y = this.originScratch.y;
      boid.px = boid.x;
      boid.py = boid.y;

      const inwardX = this.originCenter.x - boid.x;
      const inwardY = this.originCenter.y - boid.y;
      const inwardLength = Math.hypot(inwardX, inwardY) || 1;
      const direction = boid.seed > 0.5 ? 1 : -1;
      const tangentX = (-inwardY / inwardLength) * direction;
      const tangentY = (inwardX / inwardLength) * direction;
      // A barely-moving luminous suspension at birth: enough tangential motion
      // to read alive, but no instant dart before the release wave reaches it.
      const speed = 7 + boid.seed * 11;
      boid.vx = (inwardX / inwardLength) * speed * 0.22 + tangentX * speed;
      boid.vy = (inwardY / inwardLength) * speed * 0.22 + tangentY * speed;
      boid.heading = Math.atan2(boid.vy, boid.vx);
      boid.rollTarget = Math.cos(boid.heading) < 0 ? Math.PI : 0;
      boid.roll = boid.rollTarget;
      boid.pathTx = Math.cos(boid.heading);
      boid.pathTy = Math.sin(boid.heading);
    }
  }

  private cancelCeremony() {
    this.ceremonyActive = false;
    this.phase = 'dormant';
    this.visibleCount = 0;
    for (const boid of this.boids) {
      boid.alpha = 0;
      boid.targetAlpha = 0;
    }
    this.clearHeroMeasureTimers();
    delete this.canvas.dataset.fishInterior;
    delete this.canvas.dataset.fishRunning;
    this.canvas.dataset.fishActive = '';
    this.canvas.dataset.fishPhase = 'dormant';
    this.canvas.dataset.fishProgress = '0.000';
    this.canvas.dataset.fishVisible = '0';
    this.ctx?.clearRect(0, 0, this.width, this.height);
  }

  private resize() {
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    const mobile = this.width < 720;
    this.dpr = Math.min(mobile ? 1.2 : 1.45, Math.max(1, window.devicePixelRatio || 1));
    const pixelWidth = Math.max(1, Math.round(this.width * this.dpr));
    const pixelHeight = Math.max(1, Math.round(this.height * this.dpr));
    if (this.canvas.width !== pixelWidth) this.canvas.width = pixelWidth;
    if (this.canvas.height !== pixelHeight) this.canvas.height = pixelHeight;
    this.ctx?.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const cores = navigator.hardwareConcurrency ?? 4;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    const weak = cores <= 4 || memory <= 2;
    // Grand scale, still bounded: clearly denser than the retired 58-fish
    // boundary morph on desktop, but sprite rendering keeps the frame cost low.
    this.grandCount = mobile ? 52 : weak ? 72 : this.width > 1680 ? 108 : 94;
  }

  private wake() {
    if (this.running && !this.raf) {
      this.lastTime = 0;
      this.raf = requestAnimationFrame(this.frameLoopBound);
    }
  }

  private clearHeroMeasureTimers() {
    for (const timer of this.heroMeasureTimers) window.clearTimeout(timer);
    this.heroMeasureTimers.length = 0;
  }

  private captureOrigins() {
    const nodes = [...document.querySelectorAll<HTMLElement>('[data-intro-origin]')];
    const origins: OriginNode[] = [];
    for (const node of nodes.slice(0, 6)) {
      const rect = node.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4) {
        origins.push({
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          valid: true,
          cx: rect.left + rect.width / 2,
          cy: rect.top + rect.height / 2,
        });
      }
    }

    const wordmark = document.querySelector<HTMLElement>('.intro-convergence strong')?.getBoundingClientRect();
    const wordmarkCenter = wordmark && wordmark.width > 4
      ? { x: wordmark.left + wordmark.width / 2, y: wordmark.top + wordmark.height / 2 }
      : { x: this.width * 0.5, y: this.height * 0.5 };

    if (origins.length === 0) {
      for (let index = 0; index < 6; index += 1) {
        const angle = -Math.PI * 0.82 + index * (TAU / 6);
        const rx = Math.min(this.width * 0.32, 430);
        const ry = Math.min(this.height * 0.24, 190);
        const cx = wordmarkCenter.x + Math.cos(angle) * rx;
        const cy = wordmarkCenter.y + Math.sin(angle) * ry;
        origins.push({ left: cx - 42, top: cy - 28, width: 84, height: 56, valid: true, cx, cy });
      }
    }

    this.origins = origins;
    let x = 0;
    let y = 0;
    for (const origin of origins) {
      x += origin.cx;
      y += origin.cy;
    }
    const average = origins.length > 0 ? { x: x / origins.length, y: y / origins.length } : wordmarkCenter;
    // The school is born from the constellation but gathers at the Daniel core,
    // not at the arithmetic middle of the outer ring.
    this.originCenter = {
      x: clamp(lerp(average.x, wordmarkCenter.x, 0.72), this.width * 0.22, this.width * 0.78),
      y: clamp(lerp(average.y, wordmarkCenter.y, 0.72), this.height * 0.2, this.height * 0.78),
    };
  }

  private fallbackHeroFocus(): Point {
    // The hero instrument lives in the right-hand water column on desktop.
    // Aim the stable master cubic there from birth; on phones it is centered
    // higher in the hero, so the target moves upward rather than pulling the
    // school toward an off-canvas or below-the-fold phantom focus.
    return {
      x: this.width * (this.width < 720 ? 0.56 : 0.7),
      y: this.height * (this.width < 720 ? 0.36 : 0.5),
    };
  }

  private measureHeroAnchors() {
    if (!this.ceremonyActive) return;
    this.anchorScrollY = window.scrollY;
    this.anchorMeasuredAt = performance.now();
    const title = document.querySelector<HTMLElement>('.film-chapter--hero .daniel-wordmark');
    const instrument = document.querySelector<HTMLElement>('.film-chapter--hero .hero-instrument-stage');
    const caption = document.querySelector<HTMLElement>('.film-chapter--hero .film-hero-caption');
    if (title) copyRect(this.heroTitle, title.getBoundingClientRect());
    if (instrument) copyRect(this.heroInstrument, instrument.getBoundingClientRect());
    if (caption) copyRect(this.heroCaption, caption.getBoundingClientRect());

    const fallback = this.fallbackHeroFocus();
    let x = fallback.x;
    let y = fallback.y;
    let weightedX = 0;
    let weightedY = 0;
    let weight = 0;
    if (this.heroTitle.valid) {
      weightedX += (this.heroTitle.left + this.heroTitle.width * 0.52) * 0.38;
      weightedY += (this.heroTitle.top + this.heroTitle.height * 0.5) * 0.38;
      weight += 0.38;
    }
    if (this.heroInstrument.valid) {
      weightedX += (this.heroInstrument.left + this.heroInstrument.width * 0.5) * 0.62;
      weightedY += (this.heroInstrument.top + this.heroInstrument.height * 0.5) * 0.62;
      weight += 0.62;
    }
    if (weight > 0) {
      x = weightedX / weight;
      y = weightedY / weight;
    }
    this.heroFocus = {
      x: clamp(x, this.width * 0.22, this.width * 0.78),
      y: clamp(y, this.height * 0.24, this.height * 0.74),
    };
    // The swim path itself is configured once at birth. Later measurements only
    // refine the arrival windows; rewriting the cubic underneath a moving
    // school would read as another hard, mechanical correction.
  }

  private configurePath(end: Point) {
    this.heroFocus = { ...end };
    this.path.configure(this.originCenter, end, this.width, this.height);
  }

  private originPointFor(boid: Boid, time: number, release: number, out: Point) {
    const origin = this.origins[boid.originIndex % Math.max(1, this.origins.length)];
    if (!origin) {
      out.x = this.originCenter.x;
      out.y = this.originCenter.y;
      return out;
    }
    // The DOM artifacts shrink and brighten as they dissolve. Pull the fish
    // origin cloud inward on the same beat so the creature mass appears to be
    // the artifact's condensed light, not a separate particle layer beside it.
    const dissolution = smooth01((time - 0.02) / 0.72);
    const contraction = 1 - dissolution * 0.56;
    const spreadX = (boid.originU - 0.5) * origin.width * 0.72 * contraction;
    const spreadY = (boid.originV - 0.5) * origin.height * 0.58 * contraction;
    const swirlRadius = (4 + boid.seed * 10) * (0.35 + release * 0.65 + dissolution * 0.18);
    const swirlAngle = boid.seed * TAU + time * (1.7 + boid.seed * 0.9) + boid.originIndex * 0.8;
    out.x = origin.cx + spreadX + Math.cos(swirlAngle) * swirlRadius;
    out.y = origin.cy + spreadY + Math.sin(swirlAngle) * swirlRadius * 0.72;
    return out;
  }

  private rectPointFor(boid: Boid, rect: MutableRect, fallback: Point, out: Point) {
    if (!rect.valid) {
      out.x = fallback.x + (boid.arrivalU - 0.5) * this.width * 0.18;
      out.y = fallback.y + (boid.arrivalV - 0.5) * this.height * 0.18;
      return out;
    }
    const xMargin = Math.min(rect.width * 0.1, 36);
    const yMargin = Math.min(rect.height * 0.18, 34);
    out.x = rect.left + xMargin + boid.arrivalU * Math.max(1, rect.width - xMargin * 2);
    out.y = rect.top + yMargin + boid.arrivalV * Math.max(1, rect.height - yMargin * 2);
    return out;
  }

  private arrivalPointFor(boid: Boid, out: Point) {
    // Spatial continuity matters more than an even lottery. Leaders are already
    // deep in the instrument side of the hero, so they condense there; trailing
    // fish are still crossing the copy field and dissolve through the wordmark
    // or caption instead of making a mechanical U-turn across the screen.
    const leaderness = 1 - clamp01((boid.trail - 10) / 218);
    const rect = leaderness > 0.68
      ? this.heroInstrument
      : boid.arrivalZone === 0
        ? this.heroCaption
        : this.heroTitle;
    return this.rectPointFor(boid, rect, this.heroFocus, out);
  }

  private headDistanceAt(time: number) {
    // Zero velocity and zero acceleration at both ends of the swim. The gather
    // hold is intentional: fish peel out of the project nodes before the whole
    // school commits to the cross-viewport current.
    const swim = massGlide((time - 1.28) / 2.82);
    return this.path.length * swim;
  }

  private formationPoint(boid: Boid, time: number, out: Point) {
    const headDistance = this.headDistanceAt(time);
    const swimT = clamp01((time - 1.12) / 3.02);
    const stream = Math.sin(Math.PI * swimT);
    const release = smooth01((time - boid.releaseDelay) / 0.98);
    boid.release = release;

    const trailScale = 0.24 + 0.76 * smooth01((time - 1.18) / 0.82);
    const targetDistance = Math.max(0, headDistance - boid.trail * trailScale);
    this.path.sampleAtDistance(targetDistance, this.pathSample);
    let tx = this.pathSample.dx;
    let ty = this.pathSample.dy;
    const tangentLength = Math.hypot(tx, ty) || 1;
    tx /= tangentLength;
    ty /= tangentLength;
    boid.pathTx = tx;
    boid.pathTy = ty;

    const laneWidth = (this.width < 720 ? 35 : 58) * (0.6 + stream * 0.5);
    const cascade = Math.sin(targetDistance * 0.018 - time * 2.35 + boid.seed * 0.9) * 7.5 * stream;
    const weave = Math.sin(time * (0.78 + boid.seed * 0.52) + boid.seed * TAU + targetDistance * 0.006) * 9.5 * (0.35 + stream * 0.65);
    const lateral = boid.lane * laneWidth + weave + cascade;
    const longitudinal = Math.sin(time * (0.64 + boid.seed * 0.3) + boid.seed * 5.2) * 5.2 * stream;
    let x = this.pathSample.x + tx * longitudinal - ty * lateral;
    let y = this.pathSample.y + ty * longitudinal + tx * lateral;

    const releasePoint = this.originPointFor(boid, time, release, this.originScratch);
    x = lerp(releasePoint.x, x, release);
    y = lerp(releasePoint.y, y, release);

    const arrivalMix = smooth01((time - (4.02 + boid.arrivalV * 0.18)) / 0.84);
    boid.arrivalMix = arrivalMix;
    if (arrivalMix > 0.001) {
      this.arrivalPointFor(boid, this.arrivalScratch);
      // Leaders are already near the instrument and may fully condense into it.
      // Trailing fish get a weaker grip so they fade through the nearest copy
      // light instead of reversing hundreds of pixels back into the wordmark.
      const leaderness = 1 - clamp01((boid.trail - 10) / 218);
      const arrivalGrip = 0.72 + leaderness * 0.21;
      x = lerp(x, this.arrivalScratch.x, arrivalMix * arrivalGrip);
      y = lerp(y, this.arrivalScratch.y, arrivalMix * arrivalGrip);
    }

    out.x = x;
    out.y = y;
    return out;
  }

  private alphaFor(boid: Boid, time: number) {
    const appear = smooth01((time - boid.birth) / 0.34);
    const vanish = 1 - smooth01((time - boid.fadeAt) / 0.66);
    return clamp01(Math.min(appear, vanish));
  }

  private targetCount() {
    return Math.min(MAX_BOIDS, Math.max(24, Math.floor(this.grandCount * this.qualityScale)));
  }

  private step(dt: number, time: number) {
    const count = this.targetCount();
    const swimT = clamp01((time - 1.12) / 3.02);
    const stream = Math.sin(Math.PI * swimT);
    const scrollCurrent = clamp(this.scrollVelocity, -1.25, 1.25);

    for (let index = 0; index < count; index += 1) {
      const boid = this.boids[index];
      boid.targetAlpha = this.alphaFor(boid, time);
      boid.alpha += (boid.targetAlpha - boid.alpha) * Math.min(1, dt * 10.5);
      if (boid.alpha < 0.003 && boid.targetAlpha <= 0) boid.alpha = 0;
    }
    for (let index = count; index < MAX_BOIDS; index += 1) {
      const boid = this.boids[index];
      boid.targetAlpha = 0;
      boid.alpha = Math.max(0, boid.alpha - dt * 2.8);
    }

    const separationRadius = this.width < 720 ? 20 : 27;
    const alignmentRadius = this.width < 720 ? 58 : 76;
    const cohesionRadius = this.width < 720 ? 82 : 108;
    const separation2 = separationRadius * separationRadius;
    const alignment2 = alignmentRadius * alignmentRadius;
    const cohesion2 = cohesionRadius * cohesionRadius;

    for (let index = 0; index < count; index += 1) {
      const boid = this.boids[index];
      let sepX = 0;
      let sepY = 0;
      let alignX = 0;
      let alignY = 0;
      let cohX = 0;
      let cohY = 0;
      let alignCount = 0;
      let cohesionCount = 0;

      if (boid.alpha > 0.025 || boid.targetAlpha > 0.025) {
        for (let otherIndex = 0; otherIndex < count; otherIndex += 1) {
          if (otherIndex === index) continue;
          const other = this.boids[otherIndex];
          if (other.alpha < 0.025 && other.targetAlpha < 0.025) continue;
          const dx = boid.x - other.x;
          const dy = boid.y - other.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 0.0001 || dist2 > cohesion2) continue;
          const dist = Math.sqrt(dist2);
          if (dist2 < separation2) {
            const weight = (1 - dist / separationRadius) / Math.max(3.5, dist);
            sepX += dx * weight;
            sepY += dy * weight;
          }
          if (dist2 < alignment2) {
            alignX += other.vx;
            alignY += other.vy;
            alignCount += 1;
          }
          cohX += other.x;
          cohY += other.y;
          cohesionCount += 1;
        }
      }

      this.formationPoint(boid, time, this.desired);
      const arrivalPull = boid.arrivalMix;
      const originHold = 1 - boid.release;
      const spring = 2.05 + arrivalPull * 2.35 + originHold * 1.15 + (1 - stream) * 0.32;
      let fx = (this.desired.x - boid.x) * spring;
      let fy = (this.desired.y - boid.y) * spring;

      // Neighbor forces are present but deliberately gentle. Strong alignment
      // was the main source of the old "particles rotating in lockstep" feel.
      fx += sepX * 168;
      fy += sepY * 168;
      if (alignCount > 0) {
        fx += (alignX / alignCount - boid.vx) * 0.24;
        fy += (alignY / alignCount - boid.vy) * 0.24;
      }
      if (cohesionCount > 0) {
        fx += (cohX / cohesionCount - boid.x) * 0.045;
        fy += (cohY / cohesionCount - boid.y) * 0.045;
      }

      // Broad water currents plus a scroll-current influence. Scroll changes
      // the water around the autonomous ceremony; it never owns the timeline.
      fx += Math.sin(boid.y * 0.0105 + time * 1.08 + boid.seed * 8.4) * 17;
      fy += Math.cos(boid.x * 0.0082 - time * 0.86 + boid.seed * 6.7) * 14;
      fx += boid.pathTx * scrollCurrent * 30;
      fy += boid.pathTy * scrollCurrent * 30 + scrollCurrent * 9;

      const cruiseFloor = 42 + stream * 72;
      const speedBefore = Math.hypot(boid.vx, boid.vy);
      // Muscle thrust fades in after release and fades out for arrival rather
      // than switching on at a threshold; even acceleration should have mass.
      const cruiseGate = smooth01((boid.release - 0.35) / 0.28) * (1 - smooth01((boid.arrivalMix - 0.42) / 0.2));
      if (speedBefore < cruiseFloor && cruiseGate > 0.001) {
        const urge = (cruiseFloor - speedBefore) * 1.6 * cruiseGate;
        fx += boid.pathTx * urge;
        fy += boid.pathTy * urge;
      }

      const margin = 130;
      if (boid.x < -margin) fx += (-margin - boid.x) * 1.15;
      if (boid.x > this.width + margin) fx -= (boid.x - this.width - margin) * 1.15;
      if (boid.y < -margin) fy += (-margin - boid.y) * 1.15;
      if (boid.y > this.height + margin) fy -= (boid.y - this.height - margin) * 1.15;

      const acceleration = Math.hypot(fx, fy);
      const maxAcceleration = 430 + boid.depth * 170 + stream * 90;
      if (acceleration > maxAcceleration) {
        fx = (fx / acceleration) * maxAcceleration;
        fy = (fy / acceleration) * maxAcceleration;
      }
      boid.fx = fx;
      boid.fy = fy;
    }

    for (let index = 0; index < count; index += 1) {
      const boid = this.boids[index];
      boid.vx += boid.fx * dt;
      boid.vy += boid.fy * dt;
      const damping = Math.exp(-dt * (1.38 + boid.arrivalMix * 0.82));
      boid.vx *= damping;
      boid.vy *= damping;

      const speed = Math.hypot(boid.vx, boid.vy);
      const maxSpeed = (142 + stream * 178 - boid.arrivalMix * 72) * (0.82 + boid.depth * 0.28);
      if (speed > maxSpeed && speed > 0.001) {
        // Soft speed ceiling: excess velocity drains exponentially instead of
        // being clamped away in one frame, removing the old hard snap.
        const adjusted = maxSpeed + (speed - maxSpeed) * Math.exp(-dt * 9.5);
        boid.vx *= adjusted / speed;
        boid.vy *= adjusted / speed;
      }

      boid.px = boid.x;
      boid.py = boid.y;
      boid.x += boid.vx * dt;
      boid.y += boid.vy * dt;

      if (Math.hypot(boid.vx, boid.vy) > 3.5) {
        const desiredHeading = Math.atan2(boid.vy, boid.vx);
        const delta = angleDelta(desiredHeading, boid.heading);
        // Turn-rate limit + banking. The body follows velocity with mass, so a
        // school-wide curve cascades through trailing fish instead of rotating
        // every sprite in lockstep.
        const maxTurn = (2.25 + Math.hypot(boid.vx, boid.vy) / 155) * dt;
        const appliedTurn = clamp(delta, -maxTurn, maxTurn);
        boid.heading += appliedTurn;
        const bankTarget = clamp(delta * 1.55, -1, 1);
        boid.bank += (bankTarget - boid.bank) * Math.min(1, dt * 4.8);
      } else {
        boid.bank += (0 - boid.bank) * Math.min(1, dt * 3.2);
      }

      // Direction-aware body roll. A side-view fish cannot simply rotate 180°
      // without becoming upside-down; instead it rolls through its thin edge
      // and re-emerges mirrored. Hysteresis prevents flutter when one fish is
      // momentarily vertical in the current.
      const forwardness = Math.cos(boid.heading);
      if (forwardness < -0.22) boid.rollTarget = Math.PI;
      else if (forwardness > 0.22) boid.rollTarget = 0;
      const rollTarget = clamp(boid.rollTarget + Math.abs(boid.bank) * 0.24, 0, Math.PI);
      boid.roll += (rollTarget - boid.roll) * Math.min(1, dt * 2.65);
    }
  }

  private writeStat(attribute: string, value: string) {
    if (this.canvas.getAttribute(attribute) !== value) this.canvas.setAttribute(attribute, value);
  }

  private render(time: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    let visible = 0;
    const count = this.targetCount();
    const viewportScale = this.width < 720 ? 0.74 : this.width < 1100 ? 0.88 : 1.06;

    // Lightweight diagnostics for the verification probe: continuity of the
    // centroid and spread is a much better smoothness signal than a lone fish
    // count, yet costs only one pass over already-hot boid memory.
    let alphaMass = 0;
    let centroidX = 0;
    let centroidY = 0;
    let bankPeak = 0;
    for (let index = 0; index < count; index += 1) {
      const boid = this.boids[index];
      if (boid.alpha <= 0.008) continue;
      alphaMass += boid.alpha;
      centroidX += boid.x * boid.alpha;
      centroidY += boid.y * boid.alpha;
      bankPeak = Math.max(bankPeak, Math.abs(boid.bank));
    }
    if (alphaMass > 0.001) {
      centroidX /= alphaMass;
      centroidY /= alphaMass;
      let spread = 0;
      for (let index = 0; index < count; index += 1) {
        const boid = this.boids[index];
        if (boid.alpha <= 0.008) continue;
        spread += Math.hypot(boid.x - centroidX, boid.y - centroidY) * boid.alpha;
      }
      this.centroidX = centroidX;
      this.centroidY = centroidY;
      this.schoolSpread = spread / alphaMass;
      this.bankPeak = bankPeak;
    }

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1;

    // Far layer first, near layer second. Within each layer no sorting is
    // needed because the fish are luminous and intentionally overlapping.
    for (let pass = 0; pass < 2; pass += 1) {
      const nearPass = pass === 1;
      for (let index = 0; index < count; index += 1) {
        const boid = this.boids[index];
        const near = boid.depth > 1.0;
        if (near !== nearPass) continue;
        const alpha = boid.alpha * (near ? 0.88 : 0.58);
        if (alpha < 0.008) continue;
        if (boid.x < -100 || boid.x > this.width + 100 || boid.y < -100 || boid.y > this.height + 100) continue;
        visible += 1;

        const length = boid.size * boid.depth * viewportScale;
        const speed = Math.hypot(boid.vx, boid.vy);
        const speedRatio = clamp01(speed / 300);
        const wagFrequency = 1.08 + speedRatio * 1.42 + boid.seed * 0.24;
        const wagCycle = time * wagFrequency * SPRITE_FRAME_COUNT + boid.wagOffset;
        const frameIndex = Math.floor(positiveModulo(wagCycle, SPRITE_FRAME_COUNT));
        const sprite = (near ? this.sprites.near : this.sprites.far)[frameIndex];
        const drawWidth = length * 1.46;
        const drawHeight = length * 0.78;
        const bankSquash = 1 - Math.abs(boid.bank) * 0.24;
        const rawRollScale = Math.cos(boid.roll);
        const rollScale = Math.abs(rawRollScale) < 0.08 ? (rawRollScale < 0 ? -0.08 : 0.08) : rawRollScale;
        const undulationRoll = Math.sin(time * (1.85 + boid.seed * 0.8) + boid.seed * 9.1) * 0.022;
        const angle = boid.heading + undulationRoll + boid.bank * 0.11;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const scaleX = drawWidth / this.sprites.width;
        const scaleY = (drawHeight / this.sprites.height) * bankSquash * rollScale;

        ctx.globalAlpha = alpha;
        ctx.setTransform(
          this.dpr * cos * scaleX,
          this.dpr * sin * scaleX,
          -this.dpr * sin * scaleY,
          this.dpr * cos * scaleY,
          this.dpr * boid.x,
          this.dpr * boid.y,
        );
        ctx.drawImage(sprite, -this.sprites.width / 2, -this.sprites.height / 2);
      }
    }

    // Crisp pupils only on the near layer. This tiny source-over pass keeps the
    // creatures readable without paying a second shadow/blur layer per fish.
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#010b14';
    for (let index = 0; index < count; index += 1) {
      const boid = this.boids[index];
      if (boid.depth <= 1.04 || boid.alpha < 0.12) continue;
      if (boid.x < -80 || boid.x > this.width + 80 || boid.y < -80 || boid.y > this.height + 80) continue;
      const length = boid.size * boid.depth * viewportScale;
      if (length < 18) continue;
      const angle = boid.heading + boid.bank * 0.11;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const rollScale = Math.cos(boid.roll);
      const eyeLX = length * 0.245;
      const eyeLY = -length * 0.052 * (rollScale < 0 ? -1 : 1);
      const eyeX = boid.x + cos * eyeLX - sin * eyeLY;
      const eyeY = boid.y + sin * eyeLX + cos * eyeLY;
      ctx.globalAlpha = boid.alpha * 0.62 * clamp01(Math.abs(rollScale) * 1.8);
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, Math.max(0.55, length * 0.033), 0, TAU);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.visibleCount = visible;
  }

  private frameLoop(nowMs: number) {
    this.raf = 0;
    if (!this.running || !this.ctx || !this.ceremonyActive) return;
    const frameStart = performance.now();
    // Advance by accumulated frame time, then catch up gently toward the real
    // ceremony clock. On a normal 30–144 Hz display the two clocks are the
    // same. During a shader-compile or scroll-compositor hitch the school
    // continues from its last pose in slow motion instead of teleporting down
    // the path, while the proportional catch-up below keeps the artifact
    // dissolve and hero handoff from drifting permanently out of sync. The
    // first frame may seek to the wall clock: no fish were visible before it,
    // so that seek cannot create a visible snap.
    const wallTime = Math.max(0, (nowMs - this.ceremonyStartAt) / 1000);
    const firstFrame = !this.lastTime;
    const dt = firstFrame ? 1 / 60 : clamp((nowMs - this.lastTime) / 1000, 0.001, 0.04);
    this.lastTime = nowMs;
    if (firstFrame) {
      this.ceremonyTime = Math.min(wallTime, this.duration);
    } else {
      this.ceremonyTime += dt;
      const lag = wallTime - this.ceremonyTime;
      if (lag > 0.012) this.ceremonyTime += Math.min(lag * dt * 1.4, dt * 0.45);
    }
    const time = this.ceremonyTime;

    // If the viewer scrolls while the autonomous school is crossing the hero,
    // the scroll-choreographed anchor elements move with the room. Refresh the
    // arrival windows at a low cadence; the master cubic stays fixed, so this
    // is a target refinement rather than a path rewrite beneath the fish.
    if (
      this.interiorNotified
      && time > 1.35
      && Math.abs(window.scrollY - this.anchorScrollY) > 3
      && frameStart - this.anchorMeasuredAt > 180
    ) {
      this.measureHeroAnchors();
    }

    this.step(dt, time);
    this.render(time);

    const cost = performance.now() - frameStart;
    this.averageCost = this.averageCost * 0.88 + cost * 0.12;
    this.costSamples += 1;
    if (this.costSamples >= 40) {
      if (this.averageCost > 4.05 && this.qualityScale > 0.64) this.qualityScale = Math.max(0.64, this.qualityScale - 0.12);
      this.costSamples = 0;
    }

    const nextPhase = time < 1.24 ? 'gather' : time < 2.02 ? 'handoff' : time < 4.08 ? 'swim' : time < this.duration ? 'arrival' : 'complete';
    if (nextPhase !== this.phase) {
      this.phase = nextPhase;
      // Phase changes drive the hero's answer in CSS. Publish them immediately
      // rather than letting the ordinary telemetry throttle delay the arrival
      // pulse by up to a quarter of its one-second life.
      this.statsAt = 0;
    }
    if (nowMs - this.statsAt > 240) {
      this.statsAt = nowMs;
      this.writeStat('data-fish-active', this.phase === 'complete' ? '' : 'grand-handoff');
      this.writeStat('data-fish-phase', this.phase);
      this.writeStat('data-fish-progress', clamp01(time / this.duration).toFixed(3));
      this.writeStat('data-fish-visible', String(this.visibleCount));
      this.writeStat('data-fish-count', String(this.targetCount()));
      this.writeStat('data-fish-cost-ms', this.averageCost.toFixed(2));
      this.writeStat('data-fish-centroid-x', this.centroidX.toFixed(1));
      this.writeStat('data-fish-centroid-y', this.centroidY.toFixed(1));
      this.writeStat('data-fish-spread', this.schoolSpread.toFixed(1));
      this.writeStat('data-fish-bank-peak', this.bankPeak.toFixed(2));
    }

    if (time < this.duration + 0.28 || this.visibleCount > 0) {
      this.raf = requestAnimationFrame(this.frameLoopBound);
    } else {
      this.cancelCeremony();
      this.canvas.dataset.fishPhase = 'complete';
      this.canvas.dataset.fishProgress = '1.000';
      this.canvas.dataset.fishVisible = '0';
      this.canvas.dataset.fishCostMs = this.averageCost.toFixed(2);
    }
  }
}

export function FishSchool({ booting }: { booting: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<FishSchoolController | null>(null);

  const handleFrame = useCallback((frame: ScrollEngineFrame) => {
    controllerRef.current?.handleEngineFrame(frame);
  }, []);

  useScrollCinematicEngine(ceremonyScrollChapters, handleFrame);

  useEffect(() => {
    const canvas = canvasRef.current;
    const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    if (!canvas || motionQuery.matches) return;
    const controller = new FishSchoolController(canvas);
    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) controller.stop();
    };
    controllerRef.current = controller;
    controller.start();
    motionQuery.addEventListener('change', handleMotionChange);
    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      controllerRef.current = null;
      controller.stop();
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setBooting(booting);
  }, [booting]);

  useEffect(() => {
    function handleCeremony(event: Event) {
      const detail = (event as CustomEvent<IntroCeremonyDetail>).detail;
      if (!detail || !Number.isFinite(detail.ceremonyStartAt)) return;
      controllerRef.current?.beginCeremony(detail);
    }
    window.addEventListener(introCeremonyEventName, handleCeremony);
    return () => window.removeEventListener(introCeremonyEventName, handleCeremony);
  }, []);

  return <canvas ref={canvasRef} className="fish-school-canvas" aria-hidden="true" data-fish-school-canvas />;
}
