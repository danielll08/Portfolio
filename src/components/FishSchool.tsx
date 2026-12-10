import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { ProjectId } from '../content/types';
import { projectFeaturePanelId } from './CinematicProjects';
import { useScrollCinematicEngine } from './scroll-engine';
import type { ScrollEngineFrame } from './scroll-engine';
import '../styles/fish-school.css';

type BoundaryKind = 'morph' | 'sweep';

interface BoundaryDefinition {
  key: string;
  kind: BoundaryKind;
  outId: string;
  inId: string;
  index: number;
  startEdge: number;
  endEdge: number;
  outElement?: HTMLElement | null;
  inElement?: HTMLElement | null;
}

interface MutableRect {
  left: number;
  top: number;
  width: number;
  height: number;
  valid: boolean;
}

interface EndpointCache {
  artifact: MutableRect;
  title: MutableRect;
  panel: MutableRect;
  cx: number;
  cy: number;
}

interface AnchorSet {
  artifact: HTMLElement | null;
  title: HTMLElement | null;
  panel: HTMLElement | null;
}

interface PathSample {
  x: number;
  y: number;
  dx: number;
  dy: number;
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
  seed: number;
  originU: number;
  originV: number;
  originMix: number;
  trail: number;
  lateral: number;
  size: number;
  depth: number;
  birth: number;
  death: number;
  alpha: number;
  active: boolean;
}

const TAU = Math.PI * 2;
const MAX_BOIDS = 112;
const fishPalettes = [
  { near: '#aae3ff', far: '#72baf1', glow: '#78ccff', spine: '#eff9ff' },
  { near: '#98d9ff', far: '#64adee', glow: '#6fc8ff', spine: '#e9f7ff' },
  { near: '#7ec5f4', far: '#4c8ed4', glow: '#5caeea', spine: '#c8e8ff' },
] as const;
const lightChapterPairs: ReadonlyArray<readonly [string, string]> = [
  ['blueprint', 'hero'],
  ['hero', 'project-index'],
  ['project-index', 'project-feature'],
  ['project-feature', 'automation'],
  ['automation', 'systems'],
  ['systems', 'contact'],
];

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

function easeInOut(value: number) {
  return smooth01(value);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function unit(index: number, salt: number) {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function angleDelta(target: number, current: number) {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

function createRect(): MutableRect {
  return { left: 0, top: 0, width: 0, height: 0, valid: false };
}

function createEndpointCache(): EndpointCache {
  return {
    artifact: createRect(),
    title: createRect(),
    panel: createRect(),
    cx: 0,
    cy: 0,
  };
}

function copyRect(target: MutableRect, rect: DOMRect) {
  target.left = rect.left;
  target.top = rect.top;
  target.width = rect.width;
  target.height = rect.height;
  target.valid = rect.width > 4 && rect.height > 4;
}

/**
 * Scroll-hooked fish-school metamorphosis.
 *
 * The scroll engine owns boundary detection and supplies chapter/panel boxes.
 * This controller turns the boundary progress into a moving school target;
 * the fish themselves remain physical boids. That hybrid is deliberate: a
 * strictly integrated/scrubbed boid position feels rubbery and reverses like
 * a video wipe, while this model lets the user's scroll steer the school and
 * the creatures keep natural acceleration, turning, separation and tail-wag.
 */
class FishSchoolController {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly definitions: BoundaryDefinition[] = [];
  private readonly boids: Boid[] = [];
  private readonly sourceCache = createEndpointCache();
  private readonly targetCache = createEndpointCache();
  private readonly path: PathSample = { x: 0, y: 0, dx: 1, dy: 0 };
  private readonly formationScratch = { x: 0, y: 0 };
  private readonly invisibleScratch = { x: 0, y: 0 };
  private readonly rectScratch = { x: 0, y: 0 };
  private outAnchors: AnchorSet = { artifact: null, title: null, panel: null };
  private inAnchors: AnchorSet = { artifact: null, title: null, panel: null };
  private current: BoundaryDefinition | null = null;
  private targetProgress = 0;
  private activeInRange = false;
  private running = false;
  private raf = 0;
  private lastTime = 0;
  private time = 0;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private scrollVelocity = 0;
  private depthTone = 0.5;
  private fullCount = 72;
  private sweepCount = 20;
  private separationRadius = 24;
  private alignmentRadius = 72;
  private cohesionRadius = 96;
  private qualityScale = 1;
  private averageCost = 0;
  private costSamples = 0;
  private visibleCount = 0;
  private statsAt = 0;
  private readonly frameLoopBound: (now: number) => void;
  private readonly resizeBound: () => void;

  constructor(canvas: HTMLCanvasElement, projectIds: readonly ProjectId[]) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });

    for (let index = 0; index < projectIds.length - 1; index += 1) {
      const outId = projectFeaturePanelId(projectIds[index]);
      const inId = projectFeaturePanelId(projectIds[index + 1]);
      this.definitions.push({
        key: `morph-${projectIds[index]}-to-${projectIds[index + 1]}`,
        kind: 'morph',
        outId,
        inId,
        index,
        startEdge: 1.02,
        endEdge: 0.3,
      });
    }

    lightChapterPairs.forEach(([outId, inId], pairIndex) => {
      this.definitions.push({
        key: `sweep-${outId}-to-${inId}`,
        kind: 'sweep',
        outId,
        inId,
        index: pairIndex + 1,
        startEdge: 0.98,
        endEdge: 0.42,
      });
    });

    for (let index = 0; index < MAX_BOIDS; index += 1) {
      const seed = unit(index + 1, 3.1);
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
        seed,
        originU: unit(index + 1, 5.7),
        originV: unit(index + 1, 8.9),
        originMix: unit(index + 1, 11.3),
        trail: 8 + Math.pow(unit(index + 1, 13.8), 1.35) * 148,
        lateral: (unit(index + 1, 17.2) * 2 - 1) * 66,
        size: 14.6 + unit(index + 1, 19.4) * 7.2,
        depth: 0.74 + unit(index + 1, 23.6) * 0.48,
        birth: 0.025 + unit(index + 1, 29.1) * 0.18,
        death: 0.765 + unit(index + 1, 31.7) * 0.18,
        alpha: 0,
        active: false,
      });
    }

    this.frameLoopBound = (now) => this.frameLoop(now);
    this.resizeBound = () => {
      this.resize();
      this.wake();
    };
  }

  start() {
    if (!this.ctx || this.running) return;
    this.running = true;
    this.resize();
    window.addEventListener('resize', this.resizeBound);
    this.canvas.dataset.fishSchool = 'ready';
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    window.removeEventListener('resize', this.resizeBound);
    this.ctx?.clearRect(0, 0, this.width, this.height);
    delete this.canvas.dataset.fishActive;
    delete this.canvas.dataset.fishProgress;
    delete this.canvas.dataset.fishVisible;
    delete this.canvas.dataset.fishCostMs;
    delete this.canvas.dataset.fishSchool;
  }

  handleEngineFrame(frame: ScrollEngineFrame) {
    if (!this.running || !this.ctx) return;
    if (frame.reducedMotion) {
      this.current = null;
      this.activeInRange = false;
      this.targetProgress = 0;
      this.ctx.clearRect(0, 0, this.width, this.height);
      return;
    }

    this.scrollVelocity = frame.velocity;
    const scrollRange = Math.max(1, document.documentElement.scrollHeight - frame.viewportHeight);
    this.depthTone = clamp01(frame.scrollY / scrollRange);
    let bestDefinition: BoundaryDefinition | null = null;
    let bestProgress = 0;
    let bestPriority = -1;

    for (const definition of this.definitions) {
      const progress = this.measureDefinition(definition, frame);
      if (progress <= 0.0005 || progress >= 0.9995) continue;
      const envelope = Math.sin(Math.PI * progress);
      const priority = envelope * (definition.kind === 'morph' ? 2.4 : 1);
      if (priority > bestPriority) {
        bestPriority = priority;
        bestDefinition = definition;
        bestProgress = progress;
      }
    }

    if (bestDefinition) {
      if (!this.current || this.current.key !== bestDefinition.key) this.activate(bestDefinition, bestProgress);
      this.targetProgress = bestProgress;
      this.activeInRange = true;
    } else {
      this.activeInRange = false;
      if (this.current) this.targetProgress = this.measureDefinition(this.current, frame);
    }

    const openCurrent = Boolean(this.current) && this.targetProgress > 0.0005 && this.targetProgress < 0.9995;
    if (bestDefinition || openCurrent || this.visibleCount > 0) this.wake();
  }

  private measureDefinition(definition: BoundaryDefinition, frame: ScrollEngineFrame) {
    const outgoing = frame.chapters[definition.outId];
    const incoming = frame.chapters[definition.inId];
    if (!outgoing || !incoming) return 0;
    const viewport = Math.max(1, frame.viewportHeight);
    const gap = Math.max(0, incoming.top - outgoing.bottom);
    const span = Math.max(1, gap + (definition.startEdge - definition.endEdge) * viewport);
    return clamp01((viewport * definition.startEdge - outgoing.bottom) / span);
  }

  private activate(definition: BoundaryDefinition, initialProgress: number) {
    this.current = definition;
    this.targetProgress = initialProgress;
    if (definition.kind === 'morph') {
      definition.outElement = document.getElementById(definition.outId);
      definition.inElement = document.getElementById(definition.inId);
      this.outAnchors = this.resolveAnchors(definition.outElement);
      this.inAnchors = this.resolveAnchors(definition.inElement);
    }
    this.updateEndpointCaches();
    this.computePath(initialProgress);
    this.resetBoids(initialProgress);
  }

  private resolveAnchors(panel: HTMLElement | null): AnchorSet {
    if (!panel) return { artifact: null, title: null, panel: null };
    const artifact = panel.querySelector<HTMLElement>('[data-motion-item="artifact"] .artifact-realshot')
      ?? panel.querySelector<HTMLElement>('[data-motion-item="artifact"] .artifact-window')
      ?? panel.querySelector<HTMLElement>('[data-motion-item="artifact"]');
    const title = panel.querySelector<HTMLElement>('[data-motion-item="title"]');
    return { artifact, title, panel };
  }

  private resolveElementsIfNeeded() {
    const definition = this.current;
    if (!definition || definition.kind !== 'morph') return;
    if (!definition.outElement?.isConnected) definition.outElement = document.getElementById(definition.outId);
    if (!definition.inElement?.isConnected) definition.inElement = document.getElementById(definition.inId);
    if (!this.outAnchors.panel?.isConnected) this.outAnchors = this.resolveAnchors(definition.outElement);
    if (!this.inAnchors.panel?.isConnected) this.inAnchors = this.resolveAnchors(definition.inElement);
  }

  private resize() {
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    const mobile = this.width < 720;
    this.dpr = Math.min(mobile ? 1.25 : 1.5, Math.max(1, window.devicePixelRatio || 1));
    const pixelWidth = Math.max(1, Math.round(this.width * this.dpr));
    const pixelHeight = Math.max(1, Math.round(this.height * this.dpr));
    if (this.canvas.width !== pixelWidth) this.canvas.width = pixelWidth;
    if (this.canvas.height !== pixelHeight) this.canvas.height = pixelHeight;
    this.ctx?.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const cores = navigator.hardwareConcurrency ?? 4;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    const weak = cores <= 4 || memory <= 4;
    this.fullCount = mobile ? 28 : weak ? 48 : this.width > 1680 ? 66 : 58;
    this.sweepCount = mobile ? 10 : weak ? 14 : 18;
    this.separationRadius = mobile ? 22 : 30;
    this.alignmentRadius = mobile ? 60 : 78;
    this.cohesionRadius = mobile ? 82 : 110;
  }

  private wake() {
    if (this.running && !this.raf) {
      this.lastTime = 0;
      this.raf = requestAnimationFrame(this.frameLoopBound);
    }
  }

  private frameLoop(nowMs: number) {
    this.raf = 0;
    if (!this.running || !this.ctx) return;
    const frameStart = performance.now();
    const dt = this.lastTime ? clamp((nowMs - this.lastTime) / 1000, 0.008, 0.04) : 1 / 60;
    this.lastTime = nowMs;
    this.time += dt;

    if (this.current) {
      this.step(dt);
      this.render();
    } else {
      this.visibleCount = 0;
      this.ctx.clearRect(0, 0, this.width, this.height);
    }

    const cost = performance.now() - frameStart;
    this.averageCost = this.averageCost * 0.9 + cost * 0.1;
    this.costSamples += 1;
    if (this.costSamples >= 48) {
      if (this.averageCost > 4.6 && this.qualityScale > 0.55) this.qualityScale = Math.max(0.55, this.qualityScale - 0.15);
      this.costSamples = 0;
    }

    if (nowMs - this.statsAt > 300) {
      this.statsAt = nowMs;
      this.canvas.dataset.fishActive = this.current?.key ?? '';
      this.canvas.dataset.fishProgress = this.targetProgress.toFixed(3);
      this.canvas.dataset.fishVisible = String(this.visibleCount);
      this.canvas.dataset.fishCostMs = this.averageCost.toFixed(2);
    }

    const inOpenBoundary = this.targetProgress > 0.0005 && this.targetProgress < 0.9995;
    const shouldContinue = Boolean(this.current) && (this.activeInRange || inOpenBoundary || this.visibleCount > 0);
    if (shouldContinue) {
      this.raf = requestAnimationFrame(this.frameLoopBound);
    } else {
      this.ctx.clearRect(0, 0, this.width, this.height);
      this.lastTime = 0;
    }
  }

  private updateEndpointCaches() {
    const definition = this.current;
    if (!definition || definition.kind !== 'morph') return;
    this.resolveElementsIfNeeded();
    this.readEndpoint(this.outAnchors, this.sourceCache, false);
    this.readEndpoint(this.inAnchors, this.targetCache, true);
  }

  private readEndpoint(anchors: AnchorSet, cache: EndpointCache, arrival: boolean) {
    if (anchors.panel) copyRect(cache.panel, anchors.panel.getBoundingClientRect());
    else cache.panel.valid = false;
    if (anchors.artifact) copyRect(cache.artifact, anchors.artifact.getBoundingClientRect());
    else cache.artifact.valid = false;
    if (anchors.title) copyRect(cache.title, anchors.title.getBoundingClientRect());
    else cache.title.valid = false;

    const artifactWeight = cache.artifact.valid ? (arrival ? 0.74 : 0.68) : 0;
    const titleWeight = cache.title.valid ? (arrival ? 0.26 : 0.32) : 0;
    const weight = artifactWeight + titleWeight;
    let cx = cache.panel.left + cache.panel.width * 0.5;
    let cy = cache.panel.top + cache.panel.height * 0.42;
    if (weight > 0) {
      cx = 0;
      cy = 0;
      if (cache.artifact.valid) {
        cx += (cache.artifact.left + cache.artifact.width * 0.5) * artifactWeight;
        cy += (cache.artifact.top + cache.artifact.height * 0.5) * artifactWeight;
      }
      if (cache.title.valid) {
        cx += (cache.title.left + cache.title.width * 0.5) * titleWeight;
        cy += (cache.title.top + cache.title.height * 0.5) * titleWeight;
      }
      cx /= weight;
      cy /= weight;
    } else if (!cache.panel.valid) {
      cx = this.width * 0.5;
      cy = this.height * 0.5;
    }

    cache.cx = clamp(cx, this.width * 0.055, this.width * 0.945);
    cache.cy = clamp(cy, this.height * 0.09, this.height * 0.91);
  }

  private computePath(progress: number) {
    const definition = this.current;
    if (!definition) return;
    const t = easeInOut(clamp01(progress));
    const width = this.width;
    const height = this.height;
    let x0 = 0;
    let y0 = 0;
    let x1 = 0;
    let y1 = 0;
    let x2 = 0;
    let y2 = 0;
    let x3 = 0;
    let y3 = 0;

    if (definition.kind === 'morph') {
      x0 = this.sourceCache.cx;
      y0 = this.sourceCache.cy;
      x3 = this.targetCache.cx;
      y3 = this.targetCache.cy;
      const dx = x3 - x0;
      const dy = y3 - y0;
      const streamSign = Math.abs(dx) > width * 0.16 ? Math.sign(dx) || 1 : definition.index % 2 === 0 ? 1 : -1;
      x1 = x0 + dx * 0.22 + streamSign * width * 0.12;
      y1 = y0 + dy * 0.22 - height * 0.105;
      x2 = x0 + dx * 0.78 - streamSign * width * 0.12;
      y2 = y0 + dy * 0.78 + height * 0.085;
    } else {
      const direction = definition.index % 2 === 0 ? -1 : 1;
      const lane = definition.index % 3;
      x0 = direction > 0 ? -width * 0.14 : width * 1.14;
      x3 = direction > 0 ? width * 1.14 : -width * 0.14;
      y0 = height * (0.34 + lane * 0.072);
      y3 = height * (0.44 + lane * 0.052);
      x1 = lerp(x0, x3, 0.28);
      y1 = y0 - height * 0.12;
      x2 = lerp(x0, x3, 0.72);
      y2 = y3 + height * 0.1;
    }

    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    this.path.x = mt2 * mt * x0 + 3 * mt2 * t * x1 + 3 * mt * t2 * x2 + t2 * t * x3;
    this.path.y = mt2 * mt * y0 + 3 * mt2 * t * y1 + 3 * mt * t2 * y2 + t2 * t * y3;
    this.path.dx = 3 * mt2 * (x1 - x0) + 6 * mt * t * (x2 - x1) + 3 * t2 * (x3 - x2);
    this.path.dy = 3 * mt2 * (y1 - y0) + 6 * mt * t * (y2 - y1) + 3 * t2 * (y3 - y2);

    const midstream = Math.sin(Math.PI * clamp01(progress));
    this.path.y += Math.sin(this.time * 0.72 + definition.index * 1.83) * 7.5 * midstream;
  }

  private alphaFor(boid: Boid, progress: number, definition: BoundaryDefinition) {
    const birth = definition.kind === 'morph' ? boid.birth : 0.018 + boid.birth * 0.36;
    const death = definition.kind === 'morph' ? boid.death : 0.865 + (boid.death - 0.765) * 0.32;
    const appear = smooth01((progress - birth) / 0.085);
    const vanish = 1 - smooth01((progress - death) / 0.09);
    return clamp01(Math.min(appear, vanish)) * (definition.kind === 'morph' ? 1 : 0.58);
  }

  private resetBoids(progress: number) {
    const definition = this.current;
    if (!definition) return;
    const stream = Math.sin(Math.PI * clamp01(progress));
    let tx = this.path.dx;
    let ty = this.path.dy;
    const length = Math.hypot(tx, ty) || 1;
    tx /= length;
    ty /= length;

    for (const boid of this.boids) {
      boid.alpha = 0;
      boid.active = false;
      const alpha = this.alphaFor(boid, progress, definition);
      if (alpha <= 0.001) {
        this.placeInvisible(boid, progress);
      } else {
        const trailScale = 0.3 + 0.7 * stream;
        const lateralScale = 0.5 + 0.5 * stream;
        boid.x = this.path.x - tx * boid.trail * trailScale - ty * boid.lateral * lateralScale;
        boid.y = this.path.y - ty * boid.trail * trailScale + tx * boid.lateral * lateralScale;
        boid.vx = tx * 150;
        boid.vy = ty * 150;
      }
      boid.px = boid.x;
      boid.py = boid.y;
      boid.heading = Math.atan2(boid.vy, boid.vx);
    }
  }

  private rectPointFor(boid: Boid, cache: EndpointCache, arrival: boolean, out: { x: number; y: number }) {
    const preferArtifact = boid.originMix < (arrival ? 0.78 : 0.66);
    const preferred = preferArtifact ? cache.artifact : cache.title;
    const fallback = preferArtifact ? cache.title : cache.artifact;
    const rect = preferred.valid ? preferred : fallback.valid ? fallback : cache.panel;
    if (!rect.valid) {
      out.x = cache.cx;
      out.y = cache.cy;
      return;
    }
    const xMargin = Math.min(rect.width * 0.09, 34);
    const yMargin = Math.min(rect.height * 0.16, 30);
    out.x = rect.left + xMargin + boid.originU * Math.max(1, rect.width - xMargin * 2);
    out.y = rect.top + yMargin + boid.originV * Math.max(1, rect.height - yMargin * 2);
  }

  private setBoidToRectPoint(boid: Boid, cache: EndpointCache, arrival: boolean) {
    this.rectPointFor(boid, cache, arrival, this.rectScratch);
    boid.x = this.rectScratch.x;
    boid.y = this.rectScratch.y;
  }

  private formationPoint(boid: Boid, progress: number, time: number, out: { x: number; y: number }) {
    const definition = this.current;
    const stream = Math.sin(Math.PI * clamp01(progress));
    let tx = this.path.dx;
    let ty = this.path.dy;
    const length = Math.hypot(tx, ty) || 1;
    tx /= length;
    ty /= length;
    const trailScale = (definition?.kind === 'sweep' ? 0.48 : 0.3) + (definition?.kind === 'sweep' ? 0.82 : 0.7) * stream;
    const lateralScale = 0.48 + 0.52 * stream;
    const idle = Math.sin(time * 0.58 + (definition?.index ?? 0) * 1.7) * 16 * stream;
    const weave = Math.sin(time * (0.9 + boid.seed * 0.7) + boid.seed * TAU) * 10 * stream;
    out.x = this.path.x + tx * idle - tx * boid.trail * trailScale - ty * (boid.lateral * lateralScale + weave);
    out.y = this.path.y + ty * idle - ty * boid.trail * trailScale + tx * (boid.lateral * lateralScale + weave);

    if (definition?.kind === 'morph') {
      // The ends are the metamorphosis: fish are born inside the outgoing
      // artifact/title rectangles, peel away into the school, then are pulled
      // back into stable positions inside the incoming scene before fading.
      const sourceLock = 1 - smooth01((progress - boid.birth) / 0.16);
      if (sourceLock > 0.001) {
        this.rectPointFor(boid, this.sourceCache, false, this.rectScratch);
        out.x = lerp(out.x, this.rectScratch.x, sourceLock * 0.9);
        out.y = lerp(out.y, this.rectScratch.y, sourceLock * 0.9);
      }
      const arrivalLock = smooth01((progress - 0.7) / 0.18);
      if (arrivalLock > 0.001) {
        this.rectPointFor(boid, this.targetCache, true, this.rectScratch);
        out.x = lerp(out.x, this.rectScratch.x, arrivalLock * 0.86);
        out.y = lerp(out.y, this.rectScratch.y, arrivalLock * 0.86);
      }
    }
  }

  private placeInvisible(boid: Boid, progress: number) {
    const definition = this.current;
    if (!definition) return;
    if (definition.kind === 'morph' && progress < boid.birth + 0.018) {
      this.setBoidToRectPoint(boid, this.sourceCache, false);
    } else if (definition.kind === 'morph' && progress > boid.death - 0.018) {
      this.setBoidToRectPoint(boid, this.targetCache, true);
    } else {
      const point = this.invisibleScratch;
      this.formationPoint(boid, progress, this.time, point);
      boid.x = point.x;
      boid.y = point.y;
    }

    let tx = this.path.dx;
    let ty = this.path.dy;
    const length = Math.hypot(tx, ty) || 1;
    tx /= length;
    ty /= length;
    const speed = definition.kind === 'morph' ? 115 : 165;
    boid.vx = tx * speed;
    boid.vy = ty * speed;
    boid.px = boid.x;
    boid.py = boid.y;
    boid.heading = Math.atan2(ty, tx);
  }

  private step(dt: number) {
    const definition = this.current;
    if (!definition) return;
    this.updateEndpointCaches();
    this.computePath(this.targetProgress);

    const progress = this.targetProgress;
    const stream = Math.sin(Math.PI * clamp01(progress));
    const targetCount = Math.max(6, Math.floor((definition.kind === 'morph' ? this.fullCount : this.sweepCount) * this.qualityScale));
    const count = Math.min(MAX_BOIDS, targetCount);
    const desired = this.formationScratch;

    for (let index = 0; index < count; index += 1) {
      const boid = this.boids[index];
      const targetAlpha = this.alphaFor(boid, progress, definition);
      boid.alpha += (targetAlpha - boid.alpha) * Math.min(1, dt * 11.5);
      if (boid.alpha < 0.004) boid.alpha = 0;
      boid.active = boid.alpha > 0.004 || targetAlpha > 0.018;
      if (!boid.active) this.placeInvisible(boid, progress);
    }

    for (let index = count; index < MAX_BOIDS; index += 1) {
      this.boids[index].active = false;
      this.boids[index].alpha = 0;
    }

    const separation2 = this.separationRadius * this.separationRadius;
    const alignment2 = this.alignmentRadius * this.alignmentRadius;
    const cohesion2 = this.cohesionRadius * this.cohesionRadius;
    const arrivalPull = definition.kind === 'morph' ? smooth01((progress - 0.68) / 0.22) : 0;
    const scrollPush = clamp(this.scrollVelocity, -1.4, 1.4) * 42;

    for (let index = 0; index < count; index += 1) {
      const boid = this.boids[index];
      if (!boid.active) {
        boid.fx = 0;
        boid.fy = 0;
        continue;
      }

      let sepX = 0;
      let sepY = 0;
      let alignX = 0;
      let alignY = 0;
      let cohX = 0;
      let cohY = 0;
      let alignCount = 0;
      let cohesionCount = 0;

      for (let otherIndex = 0; otherIndex < count; otherIndex += 1) {
        if (otherIndex === index) continue;
        const other = this.boids[otherIndex];
        if (!other.active) continue;
        const dx = boid.x - other.x;
        const dy = boid.y - other.y;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < 0.0001 || dist2 > cohesion2) continue;
        const dist = Math.sqrt(dist2);
        if (dist2 < separation2) {
          const weight = (1 - dist / this.separationRadius) / Math.max(1, dist);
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

      this.formationPoint(boid, progress, this.time, desired);
      let fx = (desired.x - boid.x) * (1.34 + arrivalPull * 1.95 + (1 - stream) * 0.34);
      let fy = (desired.y - boid.y) * (1.34 + arrivalPull * 1.95 + (1 - stream) * 0.34);
      fx += sepX * 620;
      fy += sepY * 620;
      if (alignCount > 0) {
        fx += (alignX / alignCount - boid.vx) * 0.72;
        fy += (alignY / alignCount - boid.vy) * 0.72;
      }
      if (cohesionCount > 0) {
        fx += (cohX / cohesionCount - boid.x) * 0.19;
        fy += (cohY / cohesionCount - boid.y) * 0.19;
      }
      fx += Math.sin(boid.y * 0.011 + this.time * 1.32 + boid.seed * 9.1) * 34;
      fy += Math.cos(boid.x * 0.0085 - this.time * 0.92 + boid.seed * 7.4) * 22 + scrollPush;

      const margin = definition.kind === 'sweep' ? 170 : 120;
      if (boid.x < -margin) fx += (-margin - boid.x) * 2.6;
      if (boid.x > this.width + margin) fx -= (boid.x - this.width - margin) * 2.6;
      if (boid.y < -margin) fy += (-margin - boid.y) * 2.6;
      if (boid.y > this.height + margin) fy -= (boid.y - this.height - margin) * 2.6;

      boid.fx = fx;
      boid.fy = fy;
    }

    for (let index = 0; index < count; index += 1) {
      const boid = this.boids[index];
      if (!boid.active) continue;
      boid.vx += boid.fx * dt;
      boid.vy += boid.fy * dt;
      const damping = Math.pow(0.42, dt);
      boid.vx *= damping;
      boid.vy *= damping;

      const speed = Math.hypot(boid.vx, boid.vy);
      const baseMax = definition.kind === 'morph' ? 136 + 224 * stream : 176 + 142 * stream;
      const maxSpeed = baseMax * (0.78 + boid.depth * 0.34);
      const minSpeed = 18 + 38 * stream;
      if (speed > maxSpeed) {
        boid.vx = (boid.vx / speed) * maxSpeed;
        boid.vy = (boid.vy / speed) * maxSpeed;
      } else if (speed > 0.01 && speed < minSpeed) {
        boid.vx = (boid.vx / speed) * minSpeed;
        boid.vy = (boid.vy / speed) * minSpeed;
      }

      boid.px = boid.x;
      boid.py = boid.y;
      boid.x += boid.vx * dt;
      boid.y += boid.vy * dt;
      if (Math.hypot(boid.vx, boid.vy) > 4) {
        const desiredHeading = Math.atan2(boid.vy, boid.vx);
        boid.heading += angleDelta(desiredHeading, boid.heading) * Math.min(1, dt * 7.4);
      }
    }
  }

  private render() {
    const ctx = this.ctx;
    const definition = this.current;
    if (!ctx || !definition) return;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let visible = 0;
    const count = Math.min(MAX_BOIDS, Math.max(6, Math.floor((definition.kind === 'morph' ? this.fullCount : this.sweepCount) * this.qualityScale)));
    const viewportScale = this.width < 720 ? 0.76 : this.width < 1100 ? 0.88 : 1;
    const sizeScale = (definition.kind === 'morph' ? 1 : 0.82) * viewportScale;
    const palette = fishPalettes[this.depthTone < 0.42 ? 0 : this.depthTone < 0.68 ? 1 : 2];

    for (let index = 0; index < count; index += 1) {
      const boid = this.boids[index];
      const alpha = boid.alpha;
      if (alpha < 0.008) continue;
      if (boid.x < -90 || boid.x > this.width + 90 || boid.y < -90 || boid.y > this.height + 90) continue;
      visible += 1;

      const length = boid.size * boid.depth * sizeScale;
      const speed = Math.hypot(boid.vx, boid.vy);
      const speedRatio = clamp01(speed / 310);
      const wag = Math.sin(this.time * (7.1 + boid.seed * 3.6) + boid.seed * TAU) * length * 0.13;
      const headingJitter = Math.sin(this.time * (3.1 + boid.seed) + boid.seed * 11.7) * 0.035;
      const near = boid.depth > 0.94;

      ctx.save();
      ctx.translate(boid.x, boid.y);
      ctx.rotate(boid.heading + headingJitter);

      // A restrained deep-water rim keeps the silhouette legible when the
      // school crosses white display type; the luminous layers remain additive.
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = alpha * (near ? 0.28 : 0.17);
      ctx.strokeStyle = '#032943';
      ctx.lineWidth = Math.max(0.7, length * 0.105);
      ctx.beginPath();
      ctx.ellipse(-length * 0.02, 0, length * 0.72, length * 0.28, 0, 0, TAU);
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';

      ctx.globalAlpha = alpha * 0.12;
      ctx.strokeStyle = palette.glow;
      ctx.lineWidth = Math.max(0.55, length * 0.045);
      ctx.beginPath();
      ctx.moveTo(-length * 0.26, wag * 0.14);
      ctx.lineTo(-length * (0.58 + speedRatio * 0.82), wag * 0.42);
      ctx.stroke();

      ctx.globalAlpha = alpha * (near ? 0.14 : 0.085);
      ctx.fillStyle = near ? palette.glow : palette.far;
      ctx.beginPath();
      ctx.ellipse(-length * 0.04, 0, length * 0.78, length * 0.34, 0, 0, TAU);
      ctx.fill();

      ctx.globalAlpha = alpha * (near ? 0.68 : 0.5);
      ctx.fillStyle = near ? palette.near : palette.far;
      ctx.beginPath();
      ctx.moveTo(-length * 0.22, 0);
      ctx.quadraticCurveTo(-length * 0.42, -length * 0.18 + wag * 0.35, -length * 0.58, -length * 0.2 + wag);
      ctx.quadraticCurveTo(-length * 0.44, wag * 0.22, -length * 0.58, length * 0.2 + wag);
      ctx.quadraticCurveTo(-length * 0.42, length * 0.18 + wag * 0.35, -length * 0.22, 0);
      ctx.fill();

      ctx.globalAlpha = alpha * (near ? 0.88 : 0.66);
      ctx.fillStyle = near ? palette.near : palette.far;
      ctx.beginPath();
      ctx.moveTo(length * 0.54, 0);
      ctx.bezierCurveTo(length * 0.38, -length * 0.18, length * 0.05, -length * 0.22, -length * 0.27, -length * 0.1);
      ctx.bezierCurveTo(-length * 0.34, -length * 0.04, -length * 0.34, length * 0.04, -length * 0.27, length * 0.1);
      ctx.bezierCurveTo(length * 0.05, length * 0.22, length * 0.38, length * 0.18, length * 0.54, 0);
      ctx.fill();

      ctx.globalAlpha = alpha * (near ? 0.38 : 0.24);
      ctx.strokeStyle = palette.spine;
      ctx.lineWidth = Math.max(0.55, length * 0.04);
      ctx.beginPath();
      ctx.moveTo(length * 0.41, -length * 0.01);
      ctx.quadraticCurveTo(length * 0.05, -length * 0.06, -length * 0.22, wag * 0.08);
      ctx.stroke();

      if (length > 10.5) {
        // Additive light cannot paint a dark pupil, so the eye alone drops back
        // to source-over; it reads as a small interruption in the luminous body.
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = alpha * 0.52;
        ctx.fillStyle = '#02111a';
        ctx.beginPath();
        ctx.arc(length * 0.35, -length * 0.045, Math.max(0.45, length * 0.032), 0, TAU);
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
      }

      ctx.restore();
    }

    ctx.restore();
    this.visibleCount = visible;
  }
}

export function FishSchool({ projectIds }: { projectIds: readonly ProjectId[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<FishSchoolController | null>(null);
  const idsKey = projectIds.join('|');

  const engineIds = useMemo(() => {
    const ids = idsKey.split('|').filter(Boolean) as ProjectId[];
    return [...new Set([
      'blueprint',
      'hero',
      'project-index',
      'project-feature',
      'automation',
      'systems',
      'contact',
      ...ids.map((id) => projectFeaturePanelId(id)),
    ])];
  }, [idsKey]);

  const handleFrame = useCallback((frame: ScrollEngineFrame) => {
    controllerRef.current?.handleEngineFrame(frame);
  }, []);

  useScrollCinematicEngine(engineIds, handleFrame);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ids = idsKey.split('|').filter(Boolean) as ProjectId[];
    if (ids.length < 2) return;
    const controller = new FishSchoolController(canvas, ids);
    controllerRef.current = controller;
    controller.start();
    return () => {
      controllerRef.current = null;
      controller.stop();
    };
  }, [idsKey]);

  return <canvas ref={canvasRef} className="fish-school-canvas" aria-hidden="true" data-fish-school-canvas />;
}
