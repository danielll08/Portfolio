import type { CSSProperties } from 'react';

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

const snow = motes(28, 4.7);
const embers = motes(14, 11.2);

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
 * controls stay dominant. Section intensity is driven from data-active-chapter.
 */
export function InteriorOcean() {
  return (
    <div className="interior-ocean" aria-hidden="true">
      <div className="interior-ocean__depth" />
      <div className="interior-ocean__rays"><i /><i /><i /></div>
      <div className="interior-ocean__caustics"><i /><i /></div>
      <div className="interior-ocean__snow">{snow.map((mote, index) => <i key={index} style={moteStyle(mote)} />)}</div>
      <div className="interior-ocean__biolume">{embers.map((mote, index) => <i key={index} style={moteStyle(mote)} />)}</div>
    </div>
  );
}
