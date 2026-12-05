import fs from 'node:fs';
import { inflateSync } from 'node:zlib';

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function paethPredictor(left, up, upperLeft) {
  const estimate = left + up - upperLeft;
  const leftDistance = Math.abs(estimate - left);
  const upDistance = Math.abs(estimate - up);
  const upperLeftDistance = Math.abs(estimate - upperLeft);
  if (leftDistance <= upDistance && leftDistance <= upperLeftDistance) return left;
  if (upDistance <= upperLeftDistance) return up;
  return upperLeft;
}

export function decodePng(buffer, label = 'PNG') {
  if (!Buffer.isBuffer(buffer)) throw new Error(`${label}: expected a Buffer`);
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(pngSignature)) {
    throw new Error(`${label}: missing PNG signature`);
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatChunks = [];

  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buffer.length) throw new Error(`${label}: truncated ${type} chunk`);
    const data = buffer.subarray(dataStart, dataEnd);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (!width || !height) throw new Error(`${label}: missing IHDR dimensions`);
  if (bitDepth !== 8) throw new Error(`${label}: unsupported bit depth ${bitDepth}`);
  if (![2, 6].includes(colorType)) throw new Error(`${label}: unsupported colour type ${colorType}`);
  if (interlace !== 0) throw new Error(`${label}: interlaced PNGs are not supported`);
  if (idatChunks.length === 0) throw new Error(`${label}: missing IDAT data`);

  const channels = colorType === 6 ? 4 : 3;
  const stride = width * channels;
  const compressed = Buffer.concat(idatChunks);
  const raw = inflateSync(compressed);
  const expectedLength = (stride + 1) * height;
  if (raw.length < expectedLength) {
    throw new Error(`${label}: inflated data too short (${raw.length} < ${expectedLength})`);
  }

  const pixels = Buffer.alloc(stride * height);
  let rawOffset = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[rawOffset];
    rawOffset += 1;
    const rowOffset = y * stride;
    const priorRowOffset = (y - 1) * stride;
    for (let x = 0; x < stride; x += 1) {
      const value = raw[rawOffset + x];
      const left = x >= channels ? pixels[rowOffset + x - channels] : 0;
      const up = y > 0 ? pixels[priorRowOffset + x] : 0;
      const upperLeft = y > 0 && x >= channels ? pixels[priorRowOffset + x - channels] : 0;
      let reconstructed;
      switch (filter) {
        case 0:
          reconstructed = value;
          break;
        case 1:
          reconstructed = value + left;
          break;
        case 2:
          reconstructed = value + up;
          break;
        case 3:
          reconstructed = value + Math.floor((left + up) / 2);
          break;
        case 4:
          reconstructed = value + paethPredictor(left, up, upperLeft);
          break;
        default:
          throw new Error(`${label}: unsupported PNG filter ${filter} on row ${y}`);
      }
      pixels[rowOffset + x] = reconstructed & 0xff;
    }
    rawOffset += stride;
  }

  return { width, height, channels, pixels };
}

function pixelDelta(a, b, x, y) {
  const aIndex = (y * a.width + x) * a.channels;
  const bIndex = (y * b.width + x) * b.channels;
  return (
    Math.abs(a.pixels[aIndex] - b.pixels[bIndex]) +
    Math.abs(a.pixels[aIndex + 1] - b.pixels[bIndex + 1]) +
    Math.abs(a.pixels[aIndex + 2] - b.pixels[bIndex + 2])
  ) / 3;
}

export function comparePngBuffers(aBuffer, bBuffer, {
  labelA = 'first PNG',
  labelB = 'second PNG',
  cropTop = 0,
  cropBottom = 0,
  step = 8,
  changedThreshold = 18,
} = {}) {
  const a = decodePng(aBuffer, labelA);
  const b = decodePng(bBuffer, labelB);
  if (a.width !== b.width || a.height !== b.height) {
    return {
      comparable: false,
      reason: `dimension mismatch ${a.width}x${a.height} vs ${b.width}x${b.height}`,
      diffRatio: 1,
      meanDelta: 255,
      changedPixels: 0,
      sampledPixels: 0,
    };
  }

  const yStart = Math.max(0, Math.min(a.height - 1, cropTop));
  const yEnd = Math.max(yStart + 1, a.height - Math.max(0, cropBottom));
  const xStep = Math.max(1, Math.floor(step));
  const yStep = xStep;
  let sampledPixels = 0;
  let changedPixels = 0;
  let deltaTotal = 0;

  for (let y = yStart; y < yEnd; y += yStep) {
    for (let x = 0; x < a.width; x += xStep) {
      const delta = pixelDelta(a, b, x, y);
      sampledPixels += 1;
      deltaTotal += delta;
      if (delta >= changedThreshold) changedPixels += 1;
    }
  }

  return {
    comparable: true,
    diffRatio: sampledPixels ? changedPixels / sampledPixels : 0,
    meanDelta: sampledPixels ? deltaTotal / sampledPixels : 0,
    changedPixels,
    sampledPixels,
    width: a.width,
    height: a.height,
    cropTop: yStart,
    cropBottom: a.height - yEnd,
  };
}

export function comparePngFiles(pathA, pathB, options = {}) {
  return comparePngBuffers(fs.readFileSync(pathA), fs.readFileSync(pathB), {
    labelA: pathA,
    labelB: pathB,
    ...options,
  });
}
