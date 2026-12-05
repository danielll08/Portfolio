export interface DecodedPng {
  width: number;
  height: number;
  channels: number;
  pixels: Uint8Array;
}

export interface PngComparison {
  comparable: boolean;
  reason?: string;
  diffRatio: number;
  meanDelta: number;
  changedPixels: number;
  sampledPixels: number;
  width?: number;
  height?: number;
  cropTop?: number;
  cropBottom?: number;
}

export function decodePng(buffer: Uint8Array, label?: string): DecodedPng;
export function comparePngBuffers(aBuffer: Uint8Array, bBuffer: Uint8Array, options?: {
  labelA?: string;
  labelB?: string;
  cropTop?: number;
  cropBottom?: number;
  step?: number;
  changedThreshold?: number;
}): PngComparison;
export function comparePngFiles(pathA: string, pathB: string, options?: {
  cropTop?: number;
  cropBottom?: number;
  step?: number;
  changedThreshold?: number;
}): PngComparison;
