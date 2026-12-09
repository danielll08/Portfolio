// Measures effective text blur on each project depth-stop during real-clock playback.
// An in-page rAF recorder sums every blur() in the computed filter chain (element and
// ancestors up to the intro root) for the focal stop's title, identity, tech, chain and
// depth copy, and reports per stop: focus entry, camera settle, time blur reaches 0px
// and the residual blur during the readable hold.
// Usage: BLUR_LABEL=after node tests/e2e/intro-text-blur.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChromium, createObservations, preparePage, evaluate, waitFor, setViewport } from './cdp-lib.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const label = process.env.BLUR_LABEL ?? 'after';
const appUrl = process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:4173/Portfolio/';
const viewports = (process.env.BLUR_VIEWPORTS ?? '1568x729,390x844').split(',').map((item) => {
  const [width, height] = item.split('x').map(Number);
  return { width, height, mobile: width < 720, name: `${width}x${height}` };
});
const tmpDir = path.join(rootDir, '.tmp');
const outFile = path.join(tmpDir, 'intro-text-blur', `${label}.json`);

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

const recorder = `
(() => {
  const data = { t0: null, end: null, frames: [], scenes: [] };
  window.__blur = data;
  const textSelectors = ['.intro-project-copy h3', '.intro-project-copy p', '.intro-project-copy > span', '.intro-project-chain', '.intro-project-depth'];
  const blurOf = (filter) => {
    let sum = 0;
    for (const match of String(filter).matchAll(/blur\\(([-\\d.]+)px\\)/g)) sum += Number(match[1]);
    return sum;
  };
  const chainBlur = (element, root) => {
    let sum = 0;
    for (let node = element; node && node !== root.parentElement; node = node.parentElement) sum += blurOf(getComputedStyle(node).filter);
    return sum;
  };
  const read = () => {
    const now = performance.now();
    const cinema = document.querySelector('.intro-cinema');
    if (cinema && data.t0 === null) data.t0 = now;
    if (!cinema && data.t0 !== null && data.end === null) data.end = now - data.t0;
    if (cinema) {
      const t = Math.round((now - data.t0) * 10) / 10;
      const scene = cinema.dataset.introScene;
      if (data.scenes.at(-1)?.[1] !== scene) data.scenes.push([t, scene]);
      const panels = [...cinema.querySelectorAll('[data-depth-panel]')];
      const match = /translate3d\\(0(?:px)?,\\s*([-\\d.]+)vh/.exec(panels[0]?.style.transform ?? '');
      const camera = match ? -Number(match[1]) / 8.6 : null;
      const focal = cinema.querySelector('[data-project-stop][data-focus]');
      if (focal) {
        let blur = 0;
        let worst = '';
        for (const selector of textSelectors) {
          for (const element of focal.querySelectorAll(selector)) {
            const value = chainBlur(element, cinema);
            if (value > blur) { blur = value; worst = selector; }
          }
        }
        data.frames.push([t, focal.dataset.projectStop, panels.indexOf(focal), camera, Math.round(blur * 1000) / 1000, worst]);
      }
    }
    if (data.end === null) requestAnimationFrame(read);
  };
  requestAnimationFrame(read);
})();`;

function analyze(data) {
  const stops = [];
  for (const frame of data.frames) {
    let stop = stops.at(-1);
    if (!stop || stop.projectId !== frame[1]) {
      stop = { projectId: frame[1], panelIndex: frame[2], frames: [] };
      stops.push(stop);
    }
    stop.frames.push(frame);
  }
  return stops.map((stop) => {
    const focusAt = stop.frames[0][0];
    const focusEnd = stop.frames.at(-1)[0];
    const settled = stop.frames.find((frame) => frame[3] !== null && Math.abs(frame[3] - stop.panelIndex) < 0.02);
    const settleAt = settled ? settled[0] : null;
    const lastBlurred = [...stop.frames].reverse().find((frame) => frame[4] > 0.001);
    const firstSharpAfter = lastBlurred ? stop.frames.find((frame) => frame[0] > lastBlurred[0]) : stop.frames[0];
    const sharpAt = firstSharpAfter ? firstSharpAfter[0] : null;
    const hold = settleAt === null ? [] : stop.frames.filter((frame) => frame[0] >= settleAt);
    return {
      projectId: stop.projectId,
      focusAtMs: focusAt,
      settleAtMs: settleAt,
      focusEndMs: focusEnd,
      frames: stop.frames.length,
      maxTextBlurPx: Math.max(...stop.frames.map((frame) => frame[4])),
      worstSelector: stop.frames.reduce((best, frame) => (frame[4] > best[4] ? frame : best), stop.frames[0])[5] || null,
      textSharpAtMs: sharpAt,
      sharpAfterFocusMs: sharpAt === null ? null : Math.round(sharpAt - focusAt),
      sharpBeforeSettleMs: sharpAt === null || settleAt === null ? null : Math.round(settleAt - sharpAt),
      residualBlurDuringHoldPx: hold.length ? Math.max(...hold.map((frame) => frame[4])) : null,
      holdFrames: hold.length,
      holdMs: settleAt === null ? null : Math.round(focusEnd - settleAt),
    };
  });
}

const report = { label, generatedAt: new Date().toISOString(), viewports: {} };
for (const viewport of viewports) {
  const browser = await launchChromium({ name: `blur-${label}-${viewport.name}`, tmpDir, width: viewport.width, height: viewport.height, extraArgs: ['--enable-unsafe-swiftshader'] });
  const observations = createObservations(browser.cdp);
  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, viewport.width, viewport.height, viewport.mobile);
    await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: spoof });
    await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: recorder });
    await browser.cdp.send('Page.navigate', { url: appUrl });
    await waitFor(browser.cdp, `window.__blur?.t0 !== null && Boolean(document.querySelector('.intro-cinema canvas'))`, 'WebGL intro mounted', 12000);
    await waitFor(browser.cdp, 'window.__blur.end !== null', 'intro completion', 60000);
    const data = await evaluate(browser.cdp, 'window.__blur');
    const stops = analyze(data);
    report.viewports[viewport.name] = {
      runtimeMs: Math.round(data.end),
      scenes: data.scenes,
      stops,
      errors: observations.consoleErrors.length + observations.exceptions.length + observations.networkFailures.length,
    };
    console.log(viewport.name, `runtime=${Math.round(data.end)}ms`);
    for (const stop of stops) console.log(`  ${stop.projectId.padEnd(18)} focus=${stop.focusAtMs} settle=${stop.settleAtMs} sharp=${stop.textSharpAtMs} maxBlur=${stop.maxTextBlurPx}px(${stop.worstSelector}) holdResidual=${stop.residualBlurDuringHoldPx}px hold=${stop.holdMs}ms`);
    console.log('  scenes', JSON.stringify(data.scenes));
  } finally {
    await browser.close();
  }
}
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
console.log(outFile);
