import { useCallback, useRef } from 'react';
import type { CSSProperties } from 'react';
import { useScrollCinematicEngine } from './scroll-engine';
import type { ScrollEngineFrame } from './scroll-engine';
import { clamp01, cssNumber, cssPx, depthDissolve, depthSeam, sceneSpeed, sceneVelocity, setSceneVars } from './interior-scroll-choreography';
import '../styles/interior-ocean.css';
import '../styles/scroll-depth.css';

function unit(index: number, salt: number) {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function motes(count: number, salt: number) {
  return Array.from({ length: count }, (_, index) => ({
    x: 2 + unit(index + 1, salt) * 96,
    y: 3 + unit(index + 1, salt + 2.1) * 94,
    size: 0.8 + unit(index + 1, salt + 4.2) * 2.15,
    alpha: 0.18 + unit(index + 1, salt + 6.3) * 0.42,
    duration: 12 + unit(index + 1, salt + 8.4) * 14,
    delay: -unit(index + 1, salt + 10.5) * 22,
    drift: -3 + unit(index + 1, salt + 12.6) * 6,
  }));
}

const snow = motes(44, 4.7);
const fineSilt = motes(32, 19.3);
const embers = motes(22, 11.2);
const bokeh = Array.from({ length: 12 }, (_, index) => ({
  x: 4 + unit(index + 1, 27.4) * 92,
  y: 6 + unit(index + 1, 29.8) * 88,
  size: 5.5 + unit(index + 1, 32.1) * 9.5,
  alpha: 0.14 + unit(index + 1, 34.7) * 0.28,
  duration: 16 + unit(index + 1, 37.2) * 14,
  delay: -unit(index + 1, 39.6) * 24,
  drift: -4.5 + unit(index + 1, 41.9) * 9,
  blur: 2.2 + unit(index + 1, 44.3) * 3.4,
}));
const majorChapters = ['blueprint', 'hero', 'project-index', 'automation', 'systems', 'contact'] as const;

function currentTexture(count: number, salt: number, fine: boolean) {
  return Array.from({ length: count }, (_, index) => {
    const x = 2 + unit(index, salt) * 96;
    const y = 2 + unit(index, salt + 1) * 96;
    const width = fine ? 0.8 : 1.6;
    const length = fine ? 6 + unit(index, salt + 2) * 7 : 15 + unit(index, salt + 2) * 27;
    const alpha = 0.28 + unit(index, salt + 3) * 0.56;
    return `radial-gradient(ellipse ${width}px ${length}px at ${x}% ${y}%, rgb(182 234 252 / ${alpha}), transparent)`;
  }).join(', ');
}

const foregroundCurrent = currentTexture(26, 29, false);
const fineCurrent = currentTexture(38, 40, true);
const driftPhase = (position: number, height: number) => ((position % height) + height) % height;

function moteStyle(mote: (typeof snow)[number]): CSSProperties {
  return {
    '--mote-x': `${mote.x}%`,
    '--mote-y': `${mote.y}%`,
    '--mote-size': `${mote.size}px`,
    '--mote-alpha': String(mote.alpha),
    '--mote-duration': `${mote.duration}s`,
    '--mote-delay': `${mote.delay}s`,
    '--mote-drift': `${mote.drift}vw`,
  } as CSSProperties;
}

function bokehStyle(mote: (typeof bokeh)[number]): CSSProperties {
  return {
    '--mote-x': `${mote.x}%`,
    '--mote-y': `${mote.y}%`,
    '--mote-size': `${mote.size}px`,
    '--mote-alpha': String(mote.alpha),
    '--mote-duration': `${mote.duration}s`,
    '--mote-delay': `${mote.delay}s`,
    '--mote-drift': `${mote.drift}vw`,
    '--mote-blur': `${mote.blur.toFixed(1)}px`,
  } as CSSProperties;
}

/**
 * The post-intro room tone: the same ocean, held back far enough that copy and
 * controls stay dominant. Scroll depth now also changes pressure haze, ray
 * falloff, marine-snow density and bioluminescent lift so the interior reads
 * as one continuous body of water rather than a static backdrop.
 */
export function InteriorOcean({ chapterIds }: { chapterIds: readonly string[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLDivElement>(null);
  const averageFrameMs = useRef(16.7);
  const previousScrollY = useRef<number>(undefined);
  const wasScrolling = useRef(false);
  const fineTextureVisible = useRef(true);
  const chapterContent = useRef(new Map<string, HTMLElement>());

  const handleOceanFrame = useCallback((frame: ScrollEngineFrame) => {
    const root = rootRef.current;
    const current = currentRef.current;
    if (!root || !current || frame.reducedMotion) return;

    const globalDepth = clamp01(frame.scrollY / (frame.scrollRange ?? 1));
    const depth = globalDepth ** 0.73;
    const seam = depthSeam(frame, chapterIds);
    const elapsed = frame.elapsed ?? 0;
    const scrolling = previousScrollY.current !== undefined && frame.scrollY !== previousScrollY.current;
    if (elapsed > 0 && scrolling && wasScrolling.current) {
      averageFrameMs.current += (Math.min(elapsed, 50) - averageFrameMs.current) * 0.12;
    }
    previousScrollY.current = frame.scrollY;
    wasScrolling.current = scrolling;
    const velocity = sceneVelocity(frame, 1.9);
    const speed = sceneSpeed(frame, 1.9);
    const rayLight = clamp01(0.92 - depth * 0.52 + speed * 0.14);
    const causticLight = clamp01(0.58 - depth * 0.32 + speed * 0.12);
    const snowDensity = clamp01(0.56 + depth * 0.44 + speed * 0.12);
    const biolumeDensity = clamp01(0.26 + depth * 0.72 + speed * 0.16);
    const hazeDensity = clamp01(0.28 + depth * 0.54);
    const currentEnergy = clamp01(0.36 + speed * 0.58 + depth * 0.22);
    const seamRush = seam.strength * (0.1 + speed * 0.9);
    const bloomOpacity = clamp01(seam.strength * 0.7 + speed * 0.14);
    const shimmerOpacity = clamp01(speed * 0.55 + seamRush * 0.25);
    const fineDetail = 1 - clamp01((averageFrameMs.current - 20) / 9);
    if (fineTextureVisible.current !== (fineDetail > 0.08)) {
      fineTextureVisible.current = fineDetail > 0.08;
      current.toggleAttribute('data-lite', !fineTextureVisible.current);
    }
    const height = frame.viewportHeight;
    const stretch = 1 + speed * 0.65;

    setSceneVars(current, {
      '--descent-shallows': cssNumber((1 - depth) ** 2),
      '--descent-pressure': cssNumber(depth),
      '--descent-speed': cssNumber(speed),
      '--descent-rush': cssNumber(seamRush),
      '--descent-fine': cssNumber(fineDetail),
      '--descent-seam': cssNumber(seam.strength),
      '--descent-band-y': cssPx(height * seam.position),
      '--descent-stretch': cssNumber(stretch, 4),
      '--descent-foreground-y': cssPx(-driftPhase(frame.scrollY * 1.7, height) * stretch),
      '--descent-fine-y': cssPx(-driftPhase(frame.scrollY * 0.96, height)),
    });

    for (const id of majorChapters) {
      const chapter = frame.chapters[id];
      if (!chapter || (chapter.bottom <= 0 || chapter.top >= height)) continue;
      let content = chapterContent.current.get(id);
      if (!content?.isConnected) {
        content = document.getElementById(id)?.querySelector<HTMLElement>('.film-chapter-inner') ?? undefined;
        if (content) chapterContent.current.set(id, content);
      }
      if (!content) continue;

      const { sink, haze } = depthDissolve(chapter);
      setSceneVars(content, {
        '--descent-sink': sink === 0 ? 'none' : `0 calc(${cssPx(sink)} * var(--descent-distance, 1))`,
        '--descent-content-opacity': cssNumber(1 - haze * 0.73),
        '--descent-content-blur': cssPx(haze * 2.4),
      });
    }

    setSceneVars(root, {
      '--ocean-depth': cssNumber(depth),
      '--ocean-velocity': cssNumber(velocity),
      '--ocean-speed': cssNumber(speed),
      '--ocean-rays-opacity': cssNumber(rayLight),
      '--ocean-caustics-opacity': cssNumber(causticLight),
      '--ocean-snow-opacity': cssNumber(snowDensity),
      '--ocean-biolume-opacity': cssNumber(biolumeDensity),
      '--ocean-haze-opacity': cssNumber(hazeDensity),
      '--ocean-pressure-opacity': cssNumber(clamp01(0.22 + depth * 0.66)),
      '--ocean-current-opacity': cssNumber(currentEnergy),
      '--ocean-current-shift': cssPx(velocity * 42),
      '--ocean-current-shift-inverse': cssPx(velocity * -42),
      '--ocean-ray-shift': cssPx(velocity * -22),
      '--ocean-snow-shift': cssPx(velocity * -36),
      '--ocean-silt-shift': cssPx(velocity * -18),
      '--ocean-bokeh-shift': cssPx(velocity * -52),
      '--ocean-falloff': cssNumber(clamp01(0.34 + depth * 0.62)),
      '--ocean-ray-scale': cssNumber(1.06 - depth * 0.12, 4),
      '--ocean-haze-blur': cssPx(depth * 3.4),
      '--ocean-snow-scale': cssNumber(0.9 + depth * 0.32, 4),
      '--ocean-depth-gradient': cssNumber(clamp01(0.18 + depth * 0.82)),
      '--ocean-zone-bloom': cssNumber(bloomOpacity),
      '--ocean-shimmer-opacity': cssNumber(shimmerOpacity),
    });
  }, [chapterIds]);

  useScrollCinematicEngine(chapterIds, handleOceanFrame, true);

  return (
    <>
      <div className="interior-ocean" ref={rootRef} aria-hidden="true">
        <div className="interior-ocean__depth" />
        <div className="interior-ocean__pressure" />
        <div className="interior-ocean__falloff"><i /><i /></div>
        <div className="interior-ocean__rays"><i /><i /><i /><i /><i /></div>
        <div className="interior-ocean__caustics"><i /><i /><i /></div>
        <div className="interior-ocean__bloom"><i /><i /></div>
        <div className="interior-ocean__current"><i /><i /><i /></div>
        <div className="interior-ocean__shimmer"><i /><i /></div>
        <div className="interior-ocean__silt">{fineSilt.map((mote, index) => <i key={index} style={moteStyle(mote)} />)}</div>
        <div className="interior-ocean__snow">{snow.map((mote, index) => <i key={index} style={moteStyle(mote)} />)}</div>
        <div className="interior-ocean__biolume">{embers.map((mote, index) => <i key={index} style={moteStyle(mote)} />)}</div>
        <div className="interior-ocean__bokeh">{bokeh.map((mote, index) => <i key={index} style={bokehStyle(mote)} />)}</div>
        <div className="interior-ocean__grain" />
      </div>
      <div className="scroll-depth" ref={currentRef} aria-hidden="true">
        <div className="scroll-depth__surface" />
        <div className="scroll-depth__pressure" />
        <div className="scroll-depth__veil" />
        <div className="scroll-depth__light" />
        <div className="scroll-depth__edge" />
        <div className="scroll-depth__foreground" style={{ backgroundImage: foregroundCurrent }} />
        <div className="scroll-depth__fine" style={{ backgroundImage: fineCurrent }} />
      </div>
    </>
  );
}
