import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import type { MaterialKey } from '../content/types';

export const projectMaterialColors: Record<MaterialKey, string> = {
  teal: '#55d7ff',
  moss: '#78e69c',
  clay: '#7aa7ff',
  blue: '#55d8b3',
  amber: '#d3f56d',
  graphite: '#91ecc0',
};

export const atriumPalette = {
  background: '#01040a',
  porcelain: '#75897b',
  floor: '#020704',
  surface: '#06101d',
  mutedSurface: '#24392d',
  text: '#eef5ff',
  secondaryText: '#aebcd0',
  accent: '#55d7ff',
  accentInk: '#02111a',
  amber: '#7aa7ff',
  hairline: '#173326',
  metal: '#6f8577',
  darkMetal: '#223329',
  glass: '#10281a',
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
  completed: { label: { vi: 'Đã xong', en: 'Done' }, mark: '✓' },
  current: { label: { vi: 'Hiện tại', en: 'Current' }, mark: '●' },
  waiting: { label: { vi: 'Đang chờ', en: 'Waiting' }, mark: '○' },
} as const;

export function machineStepStatus(index: number, currentStep: number): keyof typeof machineStepStates {
  if (index < currentStep) return 'completed';
  return index === currentStep ? 'current' : 'waiting';
}
