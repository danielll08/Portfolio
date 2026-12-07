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
  cropLeft = 0,
  cropRight = 0,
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
  const xStart = Math.max(0, Math.min(a.width - 1, cropLeft));
  const xEnd = Math.max(xStart + 1, a.width - Math.max(0, cropRight));
  const xStep = Math.max(1, Math.floor(step));
  const yStep = xStep;
  let sampledPixels = 0;
  let changedPixels = 0;
  let deltaTotal = 0;

  for (let y = yStart; y < yEnd; y += yStep) {
    for (let x = xStart; x < xEnd; x += xStep) {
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
    cropLeft: xStart,
    cropRight: a.width - xEnd,
  };
}


function luminanceAt(png, x, y) {
  const index = (y * png.width + x) * png.channels;
  const r = png.pixels[index];
  const g = png.pixels[index + 1];
  const b = png.pixels[index + 2];
  return { r, g, b, lum: 0.2126 * r + 0.7152 * g + 0.0722 * b };
}

export function analyzePngBuffer(buffer, {
  label = 'PNG',
  crop = {},
  step = 2,
} = {}) {
  const png = decodePng(buffer, label);
  const xStart = Math.max(0, Math.floor(png.width * (crop.left ?? 0)));
  const xEnd = Math.min(png.width, Math.ceil(png.width * (1 - (crop.right ?? 0))));
  const yStart = Math.max(0, Math.floor(png.height * (crop.top ?? 0)));
  const yEnd = Math.min(png.height, Math.ceil(png.height * (1 - (crop.bottom ?? 0))));
  const sampleStep = Math.max(1, Math.floor(step));
  if (xEnd - xStart < 3 || yEnd - yStart < 3) throw new Error(`${label}: analysis crop is too small`);

  let sampledPixels = 0;
  let lumTotal = 0;
  let lumSquaredTotal = 0;
  let chromaTotal = 0;
  let chromaSquaredTotal = 0;
  let brightPixels = 0;
  let specularPixels = 0;
  let cyanSpecularPixels = 0;
  let edgePixels = 0;
  let edgeEnergyTotal = 0;
  const quantizedColors = new Set();

  for (let y = yStart; y < yEnd; y += sampleStep) {
    for (let x = xStart; x < xEnd; x += sampleStep) {
      const { r, g, b, lum } = luminanceAt(png, x, y);
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      sampledPixels += 1;
      lumTotal += lum;
      lumSquaredTotal += lum * lum;
      chromaTotal += chroma;
      chromaSquaredTotal += chroma * chroma;
      quantizedColors.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
      if (lum > 100) brightPixels += 1;
      if (lum > 135 && b > r + 10) specularPixels += 1;
      if (lum > 55 && b > 105 && b > r * 1.24 && g > r * 1.04) cyanSpecularPixels += 1;
      if (x + 1 < xEnd && y + 1 < yEnd) {
        const right = luminanceAt(png, x + 1, y).lum;
        const down = luminanceAt(png, x, y + 1).lum;
        const localEnergy = (Math.abs(lum - right) + Math.abs(lum - down)) / 2;
        edgeEnergyTotal += localEnergy;
        if (localEnergy >= 18) edgePixels += 1;
      }
    }
  }

  const meanLuma = sampledPixels ? lumTotal / sampledPixels : 0;
  const meanChroma = sampledPixels ? chromaTotal / sampledPixels : 0;
  return {
    width: png.width,
    height: png.height,
    crop: { xStart, xEnd, yStart, yEnd },
    step: sampleStep,
    sampledPixels,
    meanLuma: Math.round(meanLuma * 1000) / 1000,
    lumaStddev: Math.round(Math.sqrt(Math.max(0, lumSquaredTotal / sampledPixels - meanLuma * meanLuma)) * 1000) / 1000,
    meanChroma: Math.round(meanChroma * 1000) / 1000,
    chromaStddev: Math.round(Math.sqrt(Math.max(0, chromaSquaredTotal / sampledPixels - meanChroma * meanChroma)) * 1000) / 1000,
    quantizedColorCount: quantizedColors.size,
    brightPixelRatio: Math.round((brightPixels / sampledPixels) * 100000) / 100000,
    specularPixelRatio: Math.round((specularPixels / sampledPixels) * 100000) / 100000,
    cyanSpecularPixelRatio: Math.round((cyanSpecularPixels / sampledPixels) * 100000) / 100000,
    edgeDensity: Math.round((edgePixels / sampledPixels) * 100000) / 100000,
    meanEdgeEnergy: Math.round((edgeEnergyTotal / sampledPixels) * 1000) / 1000,
  };
}

export function analyzePngFile(filePath, options = {}) {
  return analyzePngBuffer(fs.readFileSync(filePath), { label: filePath, ...options });
}

export function comparePngFiles(pathA, pathB, options = {}) {
  return comparePngBuffers(fs.readFileSync(pathA), fs.readFileSync(pathB), {
    labelA: pathA,
    labelB: pathB,
    ...options,
  });
}
