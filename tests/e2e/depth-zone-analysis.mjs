import fs from 'node:fs';
import path from 'node:path';
import { decodePng } from './png-lib.mjs';

function smooth01(value) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

// Mirrors src/components/intro-timeline.ts: each zone crossing is a 2s blend centred on
// the camera glide into Reel Desk (7.76s) and PaintCode Finder (12.26s) of the 17.8s intro.
const introSeconds = 17.8;
export function expectedDepthZoneWeights(progress) {
  const seconds = progress * introSeconds;
  const midnight = smooth01((seconds - 11.26) / 2);
  const sunlight = 1 - smooth01((seconds - 6.76) / 2);
  const twilight = smooth01((seconds - 6.76) / 2) * (1 - midnight);
  return {
    sunlight,
    twilight,
    midnight,
    abyssGlow: smooth01((seconds - 10.86) / 2.6),
  };
}

function pixelAt(png, x, y) {
  const xx = Math.max(0, Math.min(png.width - 1, x));
  const yy = Math.max(0, Math.min(png.height - 1, y));
  const index = (yy * png.width + xx) * png.channels;
  return [png.pixels[index], png.pixels[index + 1], png.pixels[index + 2]];
}

function luminance([r, g, b]) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function freshRegion() {
  return {
    count: 0, sumR: 0, sumG: 0, sumB: 0, sumLuma: 0, sumLuma2: 0, sumChroma: 0,
    azure: 0, cyan: 0, bright: 0, nearBlack: 0, dark24: 0, dark36: 0, specular: 0, edgePixels: 0, edgeEnergy: 0,
    speckles: 0, cyanSpeckles: 0, colors: new Set(), columns: new Map(),
  };
}

function finishRegion(region) {
  const count = Math.max(1, region.count);
  const meanR = region.sumR / count;
  const meanG = region.sumG / count;
  const meanB = region.sumB / count;
  const meanLuma = region.sumLuma / count;
  const columnMeans = [...region.columns.values()].filter((column) => column.count > 8).map((column) => column.luma / column.count);
  const columnMean = columnMeans.reduce((sum, value) => sum + value, 0) / Math.max(1, columnMeans.length);
  const columnStddev = Math.sqrt(columnMeans.reduce((sum, value) => sum + (value - columnMean) ** 2, 0) / Math.max(1, columnMeans.length));
  return {
    meanR: Math.round(meanR * 1000) / 1000,
    meanG: Math.round(meanG * 1000) / 1000,
    meanB: Math.round(meanB * 1000) / 1000,
    meanLuma: Math.round(meanLuma * 1000) / 1000,
    lumaStddev: Math.round(Math.sqrt(Math.max(0, region.sumLuma2 / count - meanLuma * meanLuma)) * 1000) / 1000,
    meanChroma: Math.round((region.sumChroma / count) * 1000) / 1000,
    blueExcess: Math.round((meanB - (meanR + meanG) / 2) * 1000) / 1000,
    azureRatio: Math.round((region.azure / count) * 100000) / 100000,
    cyanRatio: Math.round((region.cyan / count) * 100000) / 100000,
    brightPixelRatio: Math.round((region.bright / count) * 100000) / 100000,
    nearBlackRatio: Math.round((region.nearBlack / count) * 100000) / 100000,
    dark24Ratio: Math.round((region.dark24 / count) * 100000) / 100000,
    dark36Ratio: Math.round((region.dark36 / count) * 100000) / 100000,
    specularPixelRatio: Math.round((region.specular / count) * 100000) / 100000,
    edgeDensity: Math.round((region.edgePixels / count) * 100000) / 100000,
    meanEdgeEnergy: Math.round((region.edgeEnergy / count) * 1000) / 1000,
    speckleRatio: Math.round((region.speckles / count) * 100000) / 100000,
    cyanSpeckleRatio: Math.round((region.cyanSpeckles / count) * 100000) / 100000,
    quantizedColorCount: region.colors.size,
    columnContrast: Math.round((columnMean ? columnStddev / columnMean : 0) * 10000) / 10000,
  };
}

export function analyzeAtmospherePng(filePath) {
  const png = decodePng(fs.readFileSync(filePath), filePath);
  const regions = {
    outerWater: freshRegion(),
    perimeter: freshRegion(),
    top: freshRegion(),
    leftMid: freshRegion(),
    center: freshRegion(),
  };
  const membership = {
    outerWater: (nx, ny) => (ny > 0.04 && ny < 0.15 && nx > 0.04 && nx < 0.96) || (ny > 0.87 && ny < 0.96 && nx > 0.04 && nx < 0.86) || (nx > 0.01 && nx < 0.05 && ny > 0.15 && ny < 0.87),
    perimeter: (nx, ny) => nx < 0.12 || nx > 0.88 || ny < 0.14 || ny > 0.86,
    top: (nx, ny) => nx > 0.05 && nx < 0.95 && ny > 0.04 && ny < 0.36,
    leftMid: (nx, ny) => nx > 0.025 && nx < 0.24 && ny > 0.15 && ny < 0.85,
    center: (nx, ny) => nx > 0.34 && nx < 0.66 && ny > 0.26 && ny < 0.78,
  };
  const lumaAt = (x, y) => luminance(pixelAt(png, x, y));
  for (let y = 1; y < png.height - 1; y += 2) {
    const ny = y / png.height;
    for (let x = 1; x < png.width - 1; x += 2) {
      const nx = x / png.width;
      const [r, g, b] = pixelAt(png, x, y);
      const lum = luminance([r, g, b]);
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      const edge = (Math.abs(lum - lumaAt(x + 1, y)) + Math.abs(lum - lumaAt(x, y + 1))) / 2;
      const localMean = (lumaAt(x - 5, y) + lumaAt(x + 5, y) + lumaAt(x, y - 5) + lumaAt(x, y + 5)) / 4;
      const speckle = lum - localMean > 16 && lum > 42;
      const cyanSpeckle = lum - localMean > 13 && b > 82 && b > r * 1.22 && g > r * 1.02;
      for (const [name, matches] of Object.entries(membership)) {
        if (!matches(nx, ny)) continue;
        const region = regions[name];
        region.count += 1;
        region.sumR += r;
        region.sumG += g;
        region.sumB += b;
        region.sumLuma += lum;
        region.sumLuma2 += lum * lum;
        region.sumChroma += chroma;
        if (b > 70 && b > r * 1.45 && g > r * 1.08 && lum > 28) region.azure += 1;
        if (b > 115 && g > 70 && b > r * 1.25 && lum > 55) region.cyan += 1;
        if (lum > 145) region.bright += 1;
        if (lum < 12) region.nearBlack += 1;
        if (lum < 24) region.dark24 += 1;
        if (lum < 36) region.dark36 += 1;
        if (lum > 135 && b > r + 10) region.specular += 1;
        region.edgeEnergy += edge;
        if (edge >= 18) region.edgePixels += 1;
        if (speckle) region.speckles += 1;
        if (cyanSpeckle) region.cyanSpeckles += 1;
        region.colors.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
        const bin = Math.floor(x / 12);
        if (!region.columns.has(bin)) region.columns.set(bin, { luma: 0, count: 0 });
        const column = region.columns.get(bin);
        column.luma += lum;
        column.count += 1;
      }
    }
  }
  return Object.fromEntries(Object.entries(regions).map(([name, region]) => [name, finishRegion(region)]));
}

function median(values) {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function zoneBand(progress) {
  if (progress >= 0.18 && progress <= 0.245) return 'sunlit';
  if (progress >= 0.42 && progress <= 0.57) return 'twilight';
  if (progress >= 0.76 && progress <= 0.9) return 'midnight';
  return 'transition';
}

function summarizePixelBand(entries, band) {
  const selected = entries.filter((entry) => entry.band === band);
  const summary = { frameCount: selected.length, screenshots: selected.map((entry) => entry.screenshot) };
  for (const region of ['outerWater', 'perimeter', 'top', 'leftMid', 'center']) {
    summary[region] = {};
    for (const key of ['meanLuma', 'meanB', 'blueExcess', 'meanChroma', 'azureRatio', 'cyanRatio', 'nearBlackRatio', 'dark24Ratio', 'dark36Ratio', 'specularPixelRatio', 'edgeDensity', 'meanEdgeEnergy', 'speckleRatio', 'cyanSpeckleRatio', 'quantizedColorCount', 'columnContrast']) {
      summary[region][key] = median(selected.map((entry) => entry.metrics[region][key]));
    }
  }
  return summary;
}

function layerMedian(samples, selector) {
  return median(samples.map((sample) => selector(sample).opacity ?? 0));
}

export function analyzeIntroDepthZones(samples, { mobile, language, rootDir, introContract }) {
  const issues = [];
  const introSamples = samples.filter((sample) => sample.scene && sample.zone?.vars);
  if (introSamples.length < 16) {
    issues.push(`three-zone probe has too few instrumented dense frames: ${introSamples.length}`);
    return { issues, evidence: { instrumentedFrames: introSamples.length } };
  }

  for (const sample of introSamples) {
    const actual = sample.zone.vars;
    const expected = expectedDepthZoneWeights(sample.progress);
    const deltas = Object.fromEntries(['sunlight', 'twilight', 'midnight', 'abyssGlow'].map((key) => [key, Math.abs((actual[key] ?? 0) - expected[key])]));
    if (Object.values(deltas).some((delta) => delta > 0.035)) {
      issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms zone weights diverge from continuous contract: actual=${JSON.stringify(actual)} expected=${JSON.stringify(expected)}`);
    }
    const weightSum = actual.sunlight + actual.twilight + actual.midnight;
    if (weightSum < 0.985 || weightSum > 1.015) issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms zone weights do not form a continuous blend: sum=${weightSum}`);
  }

  for (let index = 1; index < introSamples.length; index += 1) {
    const before = introSamples[index - 1].zone.vars;
    const after = introSamples[index].zone.vars;
    const jumps = Object.fromEntries(['sunlight', 'twilight', 'midnight', 'abyssGlow', 'instrumentOpacity'].map((key) => [key, after[key] - before[key]]));
    if (Object.values(jumps).some((delta) => Math.abs(delta) > 0.31)) {
      issues.push(`zone atmosphere jumps like a hard cut near ${introSamples[index].scene}@${Math.round(introSamples[index].elapsedMs)}ms: ${JSON.stringify(jumps)}`);
    }
    if (after.sunlight > before.sunlight + 0.006 || after.midnight < before.midnight - 0.006 || after.abyssGlow < before.abyssGlow - 0.006) {
      issues.push(`zone escalation is not monotonic with depth near ${introSamples[index].scene}@${Math.round(introSamples[index].elapsedMs)}ms: before=${JSON.stringify(before)} after=${JSON.stringify(after)}`);
    }
  }

  const bands = {
    sunlit: introSamples.filter((sample) => sample.progress >= 0.18 && sample.progress <= 0.245),
    twilight: introSamples.filter((sample) => sample.progress >= 0.42 && sample.progress <= 0.57),
    midnight: introSamples.filter((sample) => sample.progress >= 0.76 && sample.progress <= 0.9),
  };
  if (bands.sunlit.length < 2) issues.push(`sunlit shallows lack dense representative frames: ${bands.sunlit.length}`);
  if (bands.twilight.length < 4) issues.push(`twilight band lacks dense representative frames: ${bands.twilight.length}`);
  if (bands.midnight.length < 3) issues.push(`midnight deep lacks dense representative frames: ${bands.midnight.length}`);

  if (bands.sunlit.length > 0) {
    if (median(bands.sunlit.map((sample) => sample.zone.vars.sunlight)) < 0.9 || layerMedian(bands.sunlit, (sample) => sample.zone.lights.sun) < 0.75) {
      issues.push(`sunlit shallows do not reach full sunlight weight/visibility: ${JSON.stringify(bands.sunlit.map((sample) => sample.zone.vars))}`);
    }
  }
  if (bands.twilight.length > 0) {
    const marine = bands.twilight[0].zone.particulates.marineSnow;
    const biolum = bands.twilight[0].zone.particulates.bioluminescence;
    if (median(bands.twilight.map((sample) => sample.zone.vars.twilight)) < 0.82 || layerMedian(bands.twilight, (sample) => sample.zone.lights.twilight) < 0.68) {
      issues.push(`twilight band does not reach its own atmospheric weight: ${JSON.stringify(bands.twilight.map((sample) => sample.zone.vars))}`);
    }
    if (marine.childCount < 30 || marine.animatedChildCount < marine.childCount * 0.8 || layerMedian(bands.twilight, (sample) => sample.zone.particulates.marineSnow) < 0.48) {
      issues.push(`marine-snow DOM atmosphere is missing/too sparse in twilight: ${JSON.stringify(marine)}`);
    }
    if (biolum.childCount < 18 || biolum.animatedChildCount < biolum.childCount * 0.8 || layerMedian(bands.twilight, (sample) => sample.zone.particulates.bioluminescence) < 0.62) {
      issues.push(`bioluminescent DOM atmosphere is missing/too sparse in twilight: ${JSON.stringify(biolum)}`);
    }
    if (median(bands.twilight.flatMap((sample) => [sample.zone.particulates.marineSnow.visibleChildCount, sample.zone.particulates.bioluminescence.visibleChildCount])) < 3) {
      issues.push(`animated marine snow/bioluminescent motes are not visibly sampled in twilight: ${JSON.stringify(bands.twilight.map((sample) => sample.zone.particulates))}`);
    }
  }
  if (bands.midnight.length > 0) {
    const abyss = bands.midnight[0].zone.particulates.abyssMotes;
    if (median(bands.midnight.map((sample) => sample.zone.vars.midnight)) < 0.82 || layerMedian(bands.midnight, (sample) => sample.zone.lights.midnight) < 0.68) {
      issues.push(`midnight deep does not reach its own atmospheric weight: ${JSON.stringify(bands.midnight.map((sample) => sample.zone.vars))}`);
    }
    if (median(bands.midnight.map((sample) => sample.zone.vars.abyssGlow)) < 0.72 || median(bands.midnight.map((sample) => sample.zone.vars.instrumentOpacity)) < 0.34) {
      issues.push(`orbital instrument is not escalated into the dominant abyssal light source: ${JSON.stringify(bands.midnight.map((sample) => sample.zone.vars))}`);
    }
    if (abyss.childCount < 12 || abyss.animatedChildCount < abyss.childCount * 0.8 || layerMedian(bands.midnight, (sample) => sample.zone.particulates.abyssMotes) < 0.28) {
      issues.push(`abyssal particulate/instrument haze missing in midnight deep: ${JSON.stringify(abyss)}`);
    }
  }

  const measured = [];
  for (const sample of introSamples) {
    const band = zoneBand(sample.progress);
    if (band === 'transition' || !sample.screenshot) continue;
    try {
      measured.push({
        band,
        scene: sample.scene,
        elapsedMs: Math.round(sample.elapsedMs),
        progress: sample.progress,
        screenshot: sample.screenshot,
        metrics: analyzeAtmospherePng(path.join(rootDir, sample.screenshot)),
      });
    } catch (error) {
      issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms atmosphere pixels could not be measured: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  const pixelBands = {
    sunlit: summarizePixelBand(measured, 'sunlit'),
    twilight: summarizePixelBand(measured, 'twilight'),
    midnight: summarizePixelBand(measured, 'midnight'),
  };
  if (pixelBands.sunlit.frameCount < 2 || pixelBands.twilight.frameCount < 4 || pixelBands.midnight.frameCount < 3) {
    issues.push(`zone pixel measurement coverage incomplete: sunlit=${pixelBands.sunlit.frameCount}, twilight=${pixelBands.twilight.frameCount}, midnight=${pixelBands.midnight.frameCount}`);
  } else {
    const sun = pixelBands.sunlit;
    const twilight = pixelBands.twilight;
    const midnight = pixelBands.midnight;
    if (!(sun.outerWater.meanLuma > 42 && sun.outerWater.meanLuma > twilight.outerWater.meanLuma * 1.42 && twilight.outerWater.meanLuma > midnight.outerWater.meanLuma * 1.08)) {
      issues.push(`depth luminance does not escalate sunlit→twilight→midnight: ${sun.outerWater.meanLuma} → ${twilight.outerWater.meanLuma} → ${midnight.outerWater.meanLuma}`);
    }
    if (!(sun.outerWater.azureRatio > 0.42 && sun.outerWater.azureRatio > twilight.outerWater.azureRatio * 1.55 && sun.outerWater.azureRatio > midnight.outerWater.azureRatio * 1.55)) {
      issues.push(`sunlit shallows are not measurably radiant azure rather than merely bright: ratios=${sun.outerWater.azureRatio}/${twilight.outerWater.azureRatio}/${midnight.outerWater.azureRatio}`);
    }
    if (!(sun.top.cyanRatio > twilight.top.cyanRatio * 1.7 && sun.top.specularPixelRatio > 0.02)) {
      issues.push(`sunlit god-ray/caustic pixel evidence is weak: top cyan ${sun.top.cyanRatio} vs twilight ${twilight.top.cyanRatio}, specular ${sun.top.specularPixelRatio}`);
    }
    const twilightSpeckle = Math.max(twilight.outerWater.cyanSpeckleRatio, twilight.perimeter.cyanSpeckleRatio, twilight.leftMid.cyanSpeckleRatio);
    const sunSpeckle = Math.max(sun.outerWater.cyanSpeckleRatio, sun.perimeter.cyanSpeckleRatio, sun.leftMid.cyanSpeckleRatio);
    if (!(twilightSpeckle > 0.004 && twilightSpeckle > sunSpeckle * 1.12)) {
      issues.push(`twilight marine-snow/bioluminescent pixel speckles are not measurably present: twilight=${twilightSpeckle}, sunlit=${sunSpeckle}`);
    }
    const midnightDarkRatio = Math.max(midnight.outerWater.nearBlackRatio, midnight.outerWater.dark24Ratio);
    const twilightDarkRatio = Math.max(twilight.outerWater.nearBlackRatio, twilight.outerWater.dark24Ratio);
    if (!(midnightDarkRatio > 0.08 && midnightDarkRatio > twilightDarkRatio + 0.035 && midnight.outerWater.meanLuma < 30)) {
      issues.push(`midnight deep is not measurably near-black in the ambient water: dark ratios midnight=${midnightDarkRatio}, twilight=${twilightDarkRatio}, meanLuma=${midnight.outerWater.meanLuma}`);
    }
    const midnightCenterBlueGain = midnight.center.meanB / Math.max(1, midnight.outerWater.meanB);
    const twilightCenterBlueGain = twilight.center.meanB / Math.max(1, twilight.outerWater.meanB);
    if (!(midnight.center.azureRatio > 0.24 && midnightCenterBlueGain > 1.45 && midnightCenterBlueGain > twilightCenterBlueGain * 1.12)) {
      issues.push(`midnight abyss is not measurably instrument-lit at the center rather than uniformly dark: azure=${midnight.center.azureRatio}, blueGain=${midnightCenterBlueGain}, twilightGain=${twilightCenterBlueGain}`);
    }
    const independentAtmosphereProofs = [
      sun.outerWater.azureRatio > twilight.outerWater.azureRatio * 1.55,
      twilightSpeckle > sunSpeckle * 1.12,
      midnight.center.azureRatio > twilight.center.azureRatio * 1.6,
      midnight.outerWater.quantizedColorCount !== sun.outerWater.quantizedColorCount || midnight.outerWater.edgeDensity !== sun.outerWater.edgeDensity,
    ].filter(Boolean).length;
    if (independentAtmosphereProofs < 3) {
      issues.push(`zones differ mostly by brightness rather than independent atmosphere: proofs=${independentAtmosphereProofs}/4, summary=${JSON.stringify({ sun: sun.outerWater, twilight: twilight.outerWater, midnight: midnight.outerWater })}`);
    }
  }

  return {
    issues,
    evidence: {
      language,
      mobile,
      instrumentedFrames: introSamples.length,
      zoneContract: introContract.depthZones,
      bandFrameCounts: Object.fromEntries(Object.entries(bands).map(([key, value]) => [key, value.length])),
      pixelBands,
      measuredFrames: measured.map((entry) => ({ band: entry.band, scene: entry.scene, elapsedMs: entry.elapsedMs, progress: entry.progress, screenshot: entry.screenshot })),
    },
  };
}
