import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import type { MaterialKey } from '../content/types';

export const projectMaterialColors: Record<MaterialKey, string> = {
  teal: '#28706b',
  moss: '#4f7354',
  clay: '#ad6048',
  blue: '#3f6f8f',
  amber: '#a96f2f',
  graphite: '#4e5250',
};

export const atriumPalette = {
  background: '#f7f4ed',
  porcelain: '#fbfaf6',
  floor: '#eee9de',
  surface: '#fffdf7',
  mutedSurface: '#e9efeb',
  text: '#171713',
  secondaryText: '#5e5d59',
  accent: '#1f5f5b',
  hairline: '#d9d6cc',
  metal: '#939d96',
  darkMetal: '#5f6b66',
  glass: '#dce9e5',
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
