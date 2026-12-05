import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import type { MaterialKey } from '../content/types';

export const projectMaterialColors: Record<MaterialKey, string> = {
  teal: '#63aa9f',
  moss: '#7f9b78',
  clay: '#c47d63',
  blue: '#6f9bb4',
  amber: '#c99a62',
  graphite: '#899492',
};

export const atriumPalette = {
  background: '#151d24',
  porcelain: '#e7e4da',
  floor: '#18222b',
  surface: '#202b34',
  mutedSurface: '#293741',
  text: '#e8e6df',
  secondaryText: '#a8b6b2',
  accent: '#79bdb0',
  accentInk: '#173f3c',
  amber: '#c8955f',
  hairline: '#354550',
  metal: '#59666f',
  darkMetal: '#2d3942',
  glass: '#6f8b94',
} as const;

function createBrushedAluminiumGrain() {
  const width = 64;
  const height = 64;
  const pixels = new Uint8Array(width * height * 4);
  let seed = 421;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };

  // Broad passes survive the mip levels on slim profiles; the finer lines
  // appear on larger parts. Both follow the U axis along the metal stock.
  for (let y = 0; y < height; y += 1) {
    const cross = y / height;
    const pass = 16 * Math.cos(2 * Math.PI * cross * 3) + 9 * Math.sin(2 * Math.PI * cross * 5);
    const line = 32 * (random() - 0.5);
    const phase = random() * 2 * Math.PI;
    for (let x = 0; x < width; x += 1) {
      const scratch = 7 * Math.cos(2 * Math.PI * x / width + phase);
      const offset = (y * width + x) * 4;
      pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = Math.round(203 + pass + line + scratch);
      pixels[offset + 3] = 255;
    }
  }

  const texture = new DataTexture(pixels, width, height);
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const aluminiumGrain = createBrushedAluminiumGrain();

export const brushedAluminium = {
  map: aluminiumGrain,
  roughnessMap: aluminiumGrain,
  roughness: 0.59,
  metalness: 0.42,
  anisotropy: 0.66,
} as const;

export const machineStepStates = {
  completed: { label: 'Đã xong', mark: '✓' },
  current: { label: 'Hiện tại', mark: '●' },
  waiting: { label: 'Đang chờ', mark: '○' },
} as const;

export function machineStepStatus(index: number, currentStep: number): keyof typeof machineStepStates {
  if (index < currentStep) return 'completed';
  return index === currentStep ? 'current' : 'waiting';
}
