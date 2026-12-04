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

export const brushedAluminium = {
  roughness: 0.36,
  metalness: 0.78,
  anisotropy: 0.72,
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
