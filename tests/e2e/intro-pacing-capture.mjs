// Measures the cinematic intro's pacing and transition choreography.
// Phase 1 (real clock): samples the camera every rAF and records total runtime,
// per-stop dwell, travel windows and skip-control availability.
// Phase 2 (controlled clock): captures a dense frame series every 0.5s of intro
// time with per-frame text legibility, then steps every 100ms through each
// travel window and each hold window to measure frame-to-frame pixel deltas.
// Usage: PACING_LABEL=after node tests/e2e/intro-pacing-capture.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChromium, createObservations, preparePage, evaluate, waitFor, setViewport, sleep } from './cdp-lib.mjs';
import { comparePngBuffers, decodePng } from './png-lib.mjs';

const rootDir = path.resolve(process.env.PACING_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'));
const label = process.env.PACING_LABEL ?? 'after';
const appUrl = process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:4173/Portfolio/';
const outRoot = path.join(rootDir, '.tmp', 'intro-pacing', label);
const viewports = (process.env.PACING_VIEWPORTS ?? '1568x729,390x844').split(',').map((item) => {
  const [width, height] = item.split('x').map(Number);
  return { width, height, mobile: width < 720, name: `${width}x${height}` };
});
const frameStepMs = Number(process.env.PACING_FRAME_STEP_MS ?? 500);
const deltaStepMs = Number(process.env.PACING_DELTA_STEP_MS ?? 100);
const tmpDir = path.join(rootDir, '.tmp');

const spoof = `
for (const proto of [window.WebGL2RenderingContext?.prototype, window.WebGLRenderingContext?.prototype]) {
  if (!proto) continue;
  const orig = proto.getParameter;
  proto.getParameter = function(p) {
    const out = orig.call(this, p);
    if (typeof out === 'string' && /swiftshader|llvmpipe|softpipe|software|basic render|virgl/i.test(out)) return 'NVIDIA GeForce RTX 4070';
    return out;
  };
}`;

const cameraReader = `
window.__pacingCamera = (cinema) => {
  const panel = cinema?.querySelector('[data-depth-panel]');
  const match = /translate3d\\(0(?:px)?,\\s*([-\\d.]+)vh/.exec(panel?.style.transform ?? '');
  return match ? -Number(match[1]) / 8.6 : null;
};`;

const realtimeSampler = `${cameraReader}
(() => {
  const data = { t0: null, end: null, samples: [] };
  window.__pacing = data;
  const observer = new MutationObserver(() => {
    if (data.t0 === null && document.querySelector('.intro-cinema')) data.t0 = performance.now();
  });
  observer.observe(document, { childList: true, subtree: true });
  const read = () => {
    const now = performance.now();
    const cinema = document.querySelector('.intro-cinema');
    if (!cinema && data.t0 !== null && data.end === null) data.end = now;
    if (cinema && data.t0 !== null) {
      const skip = document.querySelector('[data-skip-intro]');
      const style = skip ? getComputedStyle(skip) : null;
      const rect = skip?.getBoundingClientRect();
      const skipOk = Boolean(skip && rect.width >= 44 && rect.height >= 44 && style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0.7 && style.pointerEvents !== 'none');
      data.samples.push([Math.round((now - data.t0) * 10) / 10, window.__pacingCamera(cinema), cinema.dataset.introScene, cinema.dataset.depthZone, skipOk ? 1 : 0]);
    }
    if (data.end === null) requestAnimationFrame(read);
  };
  requestAnimationFrame(read);
})();`;

const controlledClock = `${cameraReader}
(() => {
  let controlledNow = 0;
  let nextTimerId = 100000000;
  const timers = new Map();
  const runDue = () => {
    for (const [id, timer] of [...timers.entries()]) {
      if (timer.at > controlledNow) continue;
      timers.delete(id);
      try { timer.callback(...timer.args); } catch (error) { console.error('controlled timer failed', error); }
    }
  };
  const nativeSetTimeout = window.setTimeout.bind(window);
  const nativeClearTimeout = window.clearTimeout.bind(window);
  const nativeRaf = window.requestAnimationFrame.bind(window);
  Object.defineProperty(performance, 'now', { configurable: true, value: () => controlledNow });
  window.requestAnimationFrame = (callback) => nativeRaf(() => { runDue(); callback(controlledNow); });
  window.setTimeout = (callback, delay = 0, ...args) => {
    const numeric = Number(delay) || 0;
    if (numeric >= 1000) {
      const id = nextTimerId++;
      timers.set(id, { at: controlledNow + numeric, callback, args });
      return id;
    }
    return nativeSetTimeout(callback, delay, ...args);
  };
  window.clearTimeout = (id) => { if (!timers.delete(id)) nativeClearTimeout(id); };
  // Advance in ~33ms increments, one per frame, so velocity-driven energy matches a real playback.
  window.__advanceIntroTo = (target, step = 33) => new Promise((resolve) => {
    const tickOnce = () => {
      if (controlledNow < target) {
        controlledNow = Math.min(target, controlledNow + step);
        runDue();
        nativeRaf(tickOnce);
      } else {
        nativeRaf(() => nativeRaf(resolve));
      }
    };
    nativeRaf(tickOnce);
  });
  window.__jumpIntroTo = (target) => new Promise((resolve) => {
    controlledNow = Math.max(controlledNow, target);
    runDue();
    nativeRaf(() => nativeRaf(resolve));
  });
  window.__introNow = () => controlledNow;
})();`;

const legibilityExpression = String.raw`(() => {
  const cinema = document.querySelector('.intro-cinema');
  if (!cinema) return null;
  const effectiveOpacity = (element) => {
    let opacity = 1;
    for (let node = element; node && node !== document.documentElement; node = node.parentElement) opacity *= Number.parseFloat(getComputedStyle(node).opacity) || 0;
    return opacity;
  };
  const totalBlur = (element) => {
    let blur = 0;
    for (let node = element; node && node !== cinema; node = node.parentElement) {
      const match = /blur\(([\d.]+)px\)/.exec(getComputedStyle(node).filter ?? '');
      if (match) blur += Number(match[1]);
    }
    return blur;
  };
  const items = [];
  for (const element of cinema.querySelectorAll('.intro-depth-stage h3, .intro-depth-stage strong, .intro-depth-stage p, .intro-depth-stage li, .intro-depth-stage span')) {
    if (element.matches('span') && element.querySelector('*')) continue;
    const text = (element.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (text.length < 2) continue;
    const rect = element.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4 || rect.bottom < 0 || rect.top > innerHeight || rect.right < 0 || rect.left > innerWidth) continue;
    const style = getComputedStyle(element);
    if (style.visibility === 'hidden' || style.display === 'none') continue;
    const opacity = effectiveOpacity(element);
    if (opacity < 0.12) continue;
    items.push({
      text: text.slice(0, 48),
      opacity: Math.round(opacity * 1000) / 1000,
      blur: Math.round(totalBlur(element) * 100) / 100,
      fontSize: Number.parseFloat(style.fontSize) || 0,
      rect: { x: Math.round(rect.left), y: Math.round(rect.top), w: Math.round(rect.width), h: Math.round(rect.height) },
      panel: element.closest('[data-panel]')?.getAttribute('data-panel') ?? null,
    });
  }
  const skip = document.querySelector('[data-skip-intro]');
  const skipRect = skip?.getBoundingClientRect();
  return {
    now: window.__introNow?.() ?? performance.now(),
    scene: cinema.dataset.introScene,
    zone: cinema.dataset.depthZone,
    camera: window.__pacingCamera(cinema),
    focus: cinema.querySelector('[data-project-stop][data-focus]')?.getAttribute('data-project-stop') ?? null,
    skip: Boolean(skip && skipRect.width >= 44 && Number(getComputedStyle(skip).opacity) > 0.7),
    text: items,
  };
})()`;

function lum(png, x, y) {
  const index = (y * png.width + x) * png.channels;
  return 0.2126 * png.pixels[index] + 0.7152 * png.pixels[index + 1] + 0.0722 * png.pixels[index + 2];
}

// Approximate contrast of crisp text against its local background from the frame pixels.
function textContrast(png, rect) {
  const values = [];
  const x0 = Math.max(0, rect.x);
  const y0 = Math.max(0, rect.y);
  const x1 = Math.min(png.width - 1, rect.x + rect.w);
  const y1 = Math.min(png.height - 1, rect.y + rect.h);
  for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) values.push(lum(png, x, y));
  if (values.length < 16) return null;
  values.sort((a, b) => a - b);
  const bg = values[Math.floor(values.length * 0.25)] / 255;
  const fg = values[Math.floor(values.length * 0.985)] / 255;
  const linear = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return Math.round(((linear(fg) + 0.05) / (linear(bg) + 0.05)) * 100) / 100;
}

function classifyLegibility(frame, png) {
  const crisp = [];
  const ghosts = [];
  const blurred = [];
  for (const item of frame.text) {
    if (item.opacity >= 0.55 && item.blur <= 0.6) {
      const contrast = item.fontSize >= 13 ? textContrast(png, item.rect) : null;
      crisp.push({ ...item, contrast });
    } else if (item.opacity >= 0.55) blurred.push(item);
    else ghosts.push(item);
  }
  const lowContrast = crisp.filter((item) => item.contrast !== null && item.contrast < 3);
  return {
    crispCount: crisp.length,
    blurredVisibleCount: blurred.length,
    ghostCount: ghosts.length,
    minContrast: crisp.reduce((min, item) => (item.contrast === null ? min : Math.min(min, item.contrast)), Infinity),
    lowContrast: lowContrast.map((item) => `${item.text}@${item.contrast}`),
    blurredVisible: blurred.map((item) => `${item.text}@blur${item.blur}`),
    ghosts: ghosts.map((item) => `${item.text}@${item.opacity}`),
    crispSample: crisp.slice(0, 4).map((item) => item.text),
  };
}

function analyzeTimeline(samples, totalMs) {
  const valid = samples.filter((sample) => sample[1] !== null);
  const holds = new Map();
  const near = new Map();
  const travels = [];
  let travelStart = null;
  for (let index = 1; index < valid.length; index += 1) {
    const [t, camera] = valid[index];
    const dt = t - valid[index - 1][0];
    const nearest = Math.round(camera);
    const offset = Math.abs(camera - nearest);
    if (offset < 0.05) holds.set(nearest, (holds.get(nearest) ?? 0) + dt);
    if (offset < 0.15) near.set(nearest, (near.get(nearest) ?? 0) + dt);
    const moving = offset >= 0.05;
    if (moving && travelStart === null) travelStart = valid[index - 1][0];
    if (!moving && travelStart !== null) {
      travels.push({ from: nearest - 1, to: nearest, startMs: Math.round(travelStart), endMs: Math.round(t), durationMs: Math.round(t - travelStart) });
      travelStart = null;
    }
  }
  const frameIntervals = valid.slice(1).map((sample, index) => sample[0] - valid[index][0]).sort((a, b) => a - b);
  return {
    totalMs: Math.round(totalMs),
    sampleCount: valid.length,
    medianFrameMs: Math.round(frameIntervals[Math.floor(frameIntervals.length / 2)] ?? 0),
    dwellMs: Object.fromEntries([...holds.entries()].sort((a, b) => a[0] - b[0]).map(([key, value]) => [key, Math.round(value)])),
    nearDwellMs: Object.fromEntries([...near.entries()].sort((a, b) => a[0] - b[0]).map(([key, value]) => [key, Math.round(value)])),
    travels,
    skipVisibleRatio: samples.length ? samples.filter((sample) => sample[4] === 1).length / samples.length : 0,
  };
}

async function openPage(viewport, initScripts) {
  const browser = await launchChromium({ name: `pacing-${label}-${viewport.name}`, tmpDir, width: viewport.width, height: viewport.height, extraArgs: ['--enable-unsafe-swiftshader'] });
  const observations = createObservations(browser.cdp);
  await preparePage(browser.cdp, observations);
  await setViewport(browser.cdp, viewport.width, viewport.height, viewport.mobile);
  for (const source of initScripts) await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source });
  return { browser, observations, cdp: browser.cdp };
}

async function realtimePhase(viewport) {
  const { browser, observations, cdp } = await openPage(viewport, [spoof, realtimeSampler]);
  try {
    await cdp.send('Page.navigate', { url: appUrl });
    await waitFor(cdp, `Boolean(document.querySelector('[data-cinematic-shell]')) && window.__pacing?.t0 !== null`, 'cinematic intro mounted', 12000);
    const shell = await evaluate(cdp, `({ shell: document.querySelector('[data-cinematic-shell]')?.getAttribute('data-cinematic-shell'), webgl: Boolean(document.querySelector('.intro-cinema canvas')) })`);
    if (!shell.webgl) throw new Error(`WebGL ocean canvas missing (static fallback captured): ${JSON.stringify(shell)}`);
    await waitFor(cdp, `window.__pacing.end !== null`, 'intro auto-completion', 60000);
    await sleep(600);
    const data = await evaluate(cdp, 'window.__pacing');
    const heroVisible = await evaluate(cdp, `Boolean(document.querySelector('#hero')) && !document.querySelector('.intro-cinema')`);
    const intervals = data.samples.slice(1).map((sample, index) => sample[0] - data.samples[index][0]).sort((a, b) => a - b);
    return {
      wallClockRuntimeMs: Math.round(data.end - data.t0),
      rafSamples: data.samples.length,
      medianRafMs: Math.round(intervals[Math.floor(intervals.length / 2)] ?? 0),
      skipVisibleRatio: data.samples.length ? data.samples.filter((sample) => sample[4] === 1).length / data.samples.length : 0,
      shell,
      heroVisibleAfterCompletion: heroVisible,
      observations: summarizeObservations(observations),
    };
  } finally {
    await browser.close();
  }
}

// Intro-clock timeline: the camera is sampled every 50ms of deterministic intro time.
async function timelinePhase(viewport) {
  const { browser, observations, cdp } = await openPage(viewport, [spoof, controlledClock]);
  try {
    await cdp.send('Page.navigate', { url: appUrl });
    await waitFor(cdp, `Boolean(document.querySelector('.intro-cinema')) && typeof window.__advanceIntroTo === 'function'`, 'controlled intro mounted', 12000);
    await waitFor(cdp, `Boolean(document.querySelector('.intro-cinema canvas.ocean-depth-canvas'))`, 'WebGL ocean canvas (not the static fallback)', 5000);
    const samples = [];
    let completedAtMs = null;
    for (let target = 0; target <= 40000; target += 50) {
      const sample = await evaluate(cdp, `window.__jumpIntroTo(${target}).then(() => {
        const cinema = document.querySelector('.intro-cinema');
        if (!cinema) return null;
        const skip = document.querySelector('[data-skip-intro]');
        const rect = skip?.getBoundingClientRect();
        return [${target}, window.__pacingCamera(cinema), cinema.dataset.introScene, cinema.dataset.depthZone, skip && rect.width >= 44 && Number(getComputedStyle(skip).opacity) > 0.7 ? 1 : 0, cinema.querySelector('[data-project-stop][data-focus]')?.getAttribute('data-project-stop') ?? null];
      })`);
      if (!sample) { completedAtMs = target; break; }
      samples.push(sample);
    }
    const timeline = analyzeTimeline(samples, completedAtMs ?? samples.at(-1)[0]);
    const sceneSpans = [];
    for (const sample of samples) {
      const last = sceneSpans.at(-1);
      if (!last || last.scene !== sample[2]) sceneSpans.push({ scene: sample[2], startMs: sample[0], endMs: sample[0] });
      else last.endMs = sample[0];
    }
    const focusSpans = [];
    for (const sample of samples) {
      if (!sample[5]) continue;
      const last = focusSpans.at(-1);
      if (!last || last.project !== sample[5] || sample[0] - last.endMs > 60) focusSpans.push({ project: sample[5], startMs: sample[0], endMs: sample[0] });
      else last.endMs = sample[0];
    }
    return { ...timeline, introClockRuntimeMs: completedAtMs, sceneSpans, focusSpans, samples, observations: summarizeObservations(observations) };
  } finally {
    await browser.close();
  }
}

function summarizeObservations(observations) {
  return {
    consoleErrors: observations.consoleErrors,
    exceptions: observations.exceptions,
    networkFailures: observations.networkFailures,
    httpErrors: observations.httpErrors,
  };
}

async function shoot(cdp, file) {
  const result = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, fromSurface: true });
  const buffer = Buffer.from(result.data, 'base64');
  fs.writeFileSync(file, buffer);
  return buffer;
}

async function controlledPhase(viewport, outDir, timeline, totalMs) {
  const { browser, observations, cdp } = await openPage(viewport, [spoof, controlledClock]);
  const framesDir = path.join(outDir, 'frames');
  const deltaDir = path.join(outDir, 'delta-frames');
  fs.mkdirSync(framesDir, { recursive: true });
  fs.mkdirSync(deltaDir, { recursive: true });
  try {
    await cdp.send('Page.navigate', { url: appUrl });
    await waitFor(cdp, `Boolean(document.querySelector('.intro-cinema')) && typeof window.__advanceIntroTo === 'function'`, 'controlled intro mounted', 12000);
    await waitFor(cdp, `Boolean(document.querySelector('.intro-cinema canvas.ocean-depth-canvas'))`, 'WebGL ocean canvas (not the static fallback)', 5000);
    await waitFor(cdp, `[...document.querySelectorAll('.intro-project-capture img')].every((image) => image.complete && image.naturalWidth > 0)`, 'captures loaded', 12000);
    const frames = [];
    for (let target = 0; target <= totalMs - 100; target += frameStepMs) {
      await evaluate(cdp, `window.__advanceIntroTo(${target}, 80)`);
      const frame = await evaluate(cdp, legibilityExpression);
      if (!frame) break;
      const file = path.join(framesDir, `t${String(target).padStart(5, '0')}-${frame.scene}.png`);
      const png = decodePng(await shoot(cdp, file));
      frames.push({ targetMs: target, file: path.relative(rootDir, file), scene: frame.scene, zone: frame.zone, camera: frame.camera === null ? null : Math.round(frame.camera * 1000) / 1000, focus: frame.focus, skip: frame.skip, legibility: classifyLegibility(frame, png) });
    }

    // Pixel-motion evidence. Fresh page so the clock walks forward monotonically.
    const windows = [];
    for (const travel of timeline.travels) windows.push({ kind: 'transition', label: `${travel.from}-to-${travel.to}`, startMs: travel.startMs, endMs: travel.endMs });
    const holdRanges = [];
    for (let index = 0; index < timeline.travels.length - 1; index += 1) {
      const a = timeline.travels[index].endMs;
      const b = timeline.travels[index + 1].startMs;
      if (b - a >= 300 && [3, 5, 8, 10].includes(timeline.travels[index].to)) holdRanges.push({ kind: 'hold', label: `hold-${timeline.travels[index].to}`, startMs: a, endMs: b });
    }
    windows.push(...holdRanges);
    windows.sort((a, b) => a.startMs - b.startMs);
    return { frames, windows, observations: summarizeObservations(observations), framesDir: path.relative(rootDir, framesDir), deltaDir };
  } finally {
    await browser.close();
  }
}

async function deltaPhase(viewport, outDir, windows, deltaDir) {
  const { browser, observations, cdp } = await openPage(viewport, [spoof, controlledClock]);
  const results = [];
  const legibilityIssues = [];
  try {
    await cdp.send('Page.navigate', { url: appUrl });
    await waitFor(cdp, `Boolean(document.querySelector('.intro-cinema')) && typeof window.__advanceIntroTo === 'function'`, 'controlled intro mounted', 12000);
    await waitFor(cdp, `Boolean(document.querySelector('.intro-cinema canvas.ocean-depth-canvas'))`, 'WebGL ocean canvas (not the static fallback)', 5000);
    await waitFor(cdp, `[...document.querySelectorAll('.intro-project-capture img')].every((image) => image.complete && image.naturalWidth > 0)`, 'captures loaded', 12000);
    for (const window of windows) {
      const steps = [];
      let previous = null;
      for (let target = window.startMs; target <= window.endMs; target += deltaStepMs) {
        await evaluate(cdp, `window.__advanceIntroTo(${target}, 80)`);
        // Freeze ambient infinite CSS loops for a clock-only measurement, then resume.
        const file = path.join(deltaDir, `${window.kind}-${window.label}-t${String(target).padStart(5, '0')}.png`);
        const buffer = await shoot(cdp, file);
        const legibility = classifyLegibility(await evaluate(cdp, legibilityExpression), buffer);
        if (legibility.blurredVisibleCount > 0 || legibility.lowContrast.length > 0) legibilityIssues.push({ targetMs: target, window: window.label, legibility });
        await evaluate(cdp, `(() => { const loops = document.getAnimations().filter((a) => a.effect?.getTiming?.().iterations === Infinity && a.playState === 'running'); loops.forEach((a) => a.pause()); window.__pausedLoops = loops; return loops.length; })()`);
        const frozenFile = file.replace('.png', '-clockonly.png');
        const frozen = await shoot(cdp, frozenFile);
        if (previous) {
          const live = comparePngBuffers(previous.buffer, buffer, { step: 4, changedThreshold: 10 });
          const clockOnly = comparePngBuffers(previous.frozen, frozen, { step: 4, changedThreshold: 10 });
          steps.push({ fromMs: previous.target, toMs: target, liveChangedRatio: round(live.diffRatio, 4), liveMeanDelta: round(live.meanDelta, 2), clockChangedRatio: round(clockOnly.diffRatio, 4), clockMeanDelta: round(clockOnly.meanDelta, 2) });
        }
        await evaluate(cdp, `(window.__pausedLoops ?? []).forEach((a) => a.play())`);
        if (previous && !keepDeltaFrame(previous.target, window)) { fs.rmSync(previous.file, { force: true }); fs.rmSync(previous.frozenFile, { force: true }); }
        previous = { target, buffer, frozen, file, frozenFile };
      }
      const live = steps.map((step) => step.liveChangedRatio);
      const clock = steps.map((step) => step.clockChangedRatio);
      results.push({
        ...window,
        steps,
        minLiveChangedRatio: round(Math.min(...live), 4),
        meanLiveChangedRatio: round(mean(live), 4),
        minClockChangedRatio: round(Math.min(...clock), 4),
        meanClockChangedRatio: round(mean(clock), 4),
        meanClockDelta: round(mean(steps.map((step) => step.clockMeanDelta)), 2),
        deadSteps: steps.filter((step) => step.clockChangedRatio < 0.01).length,
      });
    }
    return { windows: results, legibilityIssues, observations: summarizeObservations(observations) };
  } finally {
    await browser.close();
  }
}

function keepDeltaFrame(target, window) {
  const mid = window.startMs + Math.floor((window.endMs - window.startMs) / 2 / deltaStepMs) * deltaStepMs;
  return target === window.startMs || target === mid;
}

const round = (value, digits) => (Number.isFinite(value) ? Math.round(value * 10 ** digits) / 10 ** digits : value);
const mean = (values) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);

const report = { label, appUrl, generatedAt: new Date().toISOString(), viewports: {} };
for (const viewport of viewports) {
  const outDir = path.join(outRoot, viewport.name);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const realtime = await realtimePhase(viewport);
  const timeline = await timelinePhase(viewport);
  console.log(`[${label} ${viewport.name}] wall=${realtime.wallClockRuntimeMs}ms raf=${realtime.medianRafMs}ms introClock=${timeline.introClockRuntimeMs}ms travels=${timeline.travels.length} dwell=${JSON.stringify(timeline.dwellMs)}`);
  const controlled = await controlledPhase(viewport, outDir, timeline, timeline.introClockRuntimeMs);
  const deltas = await deltaPhase(viewport, outDir, controlled.windows, controlled.deltaDir);
  const { samples, ...timelineSummary } = timeline;
  fs.writeFileSync(path.join(outDir, 'timeline-samples.json'), JSON.stringify(samples));
  const frameIssues = controlled.frames.filter((frame) => frame.legibility.blurredVisibleCount > 0 || frame.legibility.lowContrast.length > 0 || !frame.skip);
  report.viewports[viewport.name] = {
    realtime,
    timeline: timelineSummary,
    frames: controlled.frames,
    frameIssues: frameIssues.map((frame) => ({ targetMs: frame.targetMs, scene: frame.scene, legibility: frame.legibility, skip: frame.skip })),
    framesDir: controlled.framesDir,
    deltaWindows: deltas.windows,
    transitionLegibilityIssues: deltas.legibilityIssues,
    observations: { realtime: realtime.observations, timeline: timeline.observations, controlled: controlled.observations, delta: deltas.observations },
  };
  const transitions = deltas.windows.filter((window) => window.kind === 'transition');
  const holds = deltas.windows.filter((window) => window.kind === 'hold');
  console.log(`[${label} ${viewport.name}] frames=${controlled.frames.length} frameIssues=${frameIssues.length} midTransitionLegibilityIssues=${deltas.legibilityIssues.length} transitionMeanClockChanged=${round(mean(transitions.map((w) => w.meanClockChangedRatio)), 4)} transitionMinClockChanged=${round(Math.min(...transitions.map((w) => w.minClockChangedRatio)), 4)} holdMeanClockChanged=${round(mean(holds.map((w) => w.meanClockChangedRatio)), 4)} deadSteps=${transitions.reduce((sum, w) => sum + w.deadSteps, 0)}`);
  fs.writeFileSync(path.join(outRoot, 'report.json'), JSON.stringify(report, null, 2));
}
console.log(`report: ${path.relative(rootDir, path.join(outRoot, 'report.json'))}`);
