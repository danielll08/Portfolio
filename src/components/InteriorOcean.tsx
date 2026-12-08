import { useCallback, useRef } from 'react';
import type { CSSProperties } from 'react';
import { useScrollCinematicEngine } from './scroll-engine';
import type { ScrollEngineFrame } from './scroll-engine';
import { clamp01, cssNumber, cssPx, sceneSpeed, sceneVelocity, setSceneVars, waterFloat } from './interior-scroll-choreography';
import '../styles/interior-ocean.css';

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
const embers = motes(22, 11.2);
const oceanChapterIds = ['hero', 'project-index', 'project-feature', 'automation', 'systems', 'contact'] as const;
const oceanDepthStops = [0.16, 0.31, 0.47, 0.62, 0.78, 0.94] as const;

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

/**
 * The post-intro room tone: the same ocean, held back far enough that copy and
 * controls stay dominant. Scroll depth now also changes pressure haze, ray
 * falloff, marine-snow density and bioluminescent lift so the interior reads
 * as one continuous body of water rather than a static backdrop.
 */
export function InteriorOcean() {
  const rootRef = useRef<HTMLDivElement | null>(null);

  const handleOceanFrame = useCallback((frame: ScrollEngineFrame) => {
    const root = rootRef.current;
    if (!root) return;

    let weightTotal = 0;
    let weightedDepth = 0;
    oceanChapterIds.forEach((id, index) => {
      const chapter = frame.chapters[id];
      if (!chapter) return;
      const weight = Math.max(0.001, chapter.focus * chapter.focus + chapter.clarity * 0.18);
      const chapterDepth = oceanDepthStops[index] + chapter.progress * 0.055;
      weightedDepth += chapterDepth * weight;
      weightTotal += weight;
    });

    const scrollRange = Math.max(1, document.documentElement.scrollHeight - frame.viewportHeight);
    const globalDepth = clamp01(frame.scrollY / scrollRange);
    const chapterDepth = weightTotal > 0 ? weightedDepth / weightTotal : globalDepth;
    const depth = waterFloat(clamp01(chapterDepth * 0.78 + globalDepth * 0.22));
    const velocity = sceneVelocity(frame, 1.9);
    const speed = sceneSpeed(frame, 1.9);
    const rayLight = clamp01(0.9 - depth * 0.58 + speed * 0.1);
    const causticLight = clamp01(0.5 - depth * 0.36 + speed * 0.06);
    const snowDensity = clamp01(0.48 + depth * 0.52 + speed * 0.1);
    const biolumeDensity = clamp01(0.16 + depth * 0.78 + speed * 0.14);
    const hazeDensity = clamp01(0.26 + depth * 0.56);
    const currentEnergy = clamp01(0.3 + speed * 0.58 + depth * 0.24);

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
      '--ocean-current-shift': cssPx(velocity * 30),
      '--ocean-current-shift-inverse': cssPx(velocity * -30),
      '--ocean-ray-shift': cssPx(velocity * -13),
      '--ocean-snow-shift': cssPx(velocity * 19),
      '--ocean-falloff': cssNumber(clamp01(0.34 + depth * 0.62)),
      '--ocean-ray-scale': cssNumber(1.06 - depth * 0.12, 4),
      '--ocean-haze-blur': cssPx(depth * 3.4),
      '--ocean-snow-scale': cssNumber(0.9 + depth * 0.32, 4),
      '--ocean-depth-gradient': cssNumber(clamp01(0.18 + depth * 0.82)),
    });
  }, []);

  useScrollCinematicEngine(oceanChapterIds, handleOceanFrame);

  return (
    <div className="interior-ocean" ref={rootRef} aria-hidden="true">
      <div className="interior-ocean__depth" />
      <div className="interior-ocean__pressure" />
      <div className="interior-ocean__falloff"><i /><i /></div>
      <div className="interior-ocean__rays"><i /><i /><i /></div>
      <div className="interior-ocean__caustics"><i /><i /></div>
      <div className="interior-ocean__current"><i /><i /><i /></div>
      <div className="interior-ocean__snow">{snow.map((mote, index) => <i key={index} style={moteStyle(mote)} />)}</div>
      <div className="interior-ocean__biolume">{embers.map((mote, index) => <i key={index} style={moteStyle(mote)} />)}</div>
    </div>
  );
}
