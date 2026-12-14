#!/usr/bin/env node
// Compact independent Glitch Reel probe. Runs from outside the candidate repo;
// cwd must be the exact candidate checkout and PORTFOLIO_URL its preview.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { launchChromium, createObservations, preparePage, evaluate, navigate, setViewport, screenshot, waitFor } from './cdp-lib.mjs';

const [sha, row] = process.argv.slice(2);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
assert.match(sha ?? '', /^[a-f0-9]{40}$/);
assert.match(row ?? '', /^[A-Za-z0-9][A-Za-z0-9._-]{0,40}$/, 'valid row label required');
assert.equal(git('rev-parse', 'HEAD'), sha, 'wrong candidate checkout');
const allowedNoise = /^(?:\?\? (?:node_modules\/|dist\/|verification-input\.txt|verification-summary\.json|chromium-bin\.txt|chromium-version\.txt|.*\.log|\.tmp\/))/;
const dirty = git('status', '--porcelain').split('\n').filter(Boolean).filter((line) => !allowedNoise.test(line));
assert.deepEqual(dirty, [], `dirty candidate checkout: ${dirty.join(', ')}`);

const hitMetadata = {
  'control-depth-impact': { project: 'control-desk', copy: 'Control Desk' },
  'duosync-frame-split': { project: 'duosync', copy: 'DuoSync', measurePresence: true },
  'reel-break-hard-cut': { project: 'tern', copy: 'Tern' },
  'paintcode-chroma-echo': { project: 'paintcode-finder', copy: 'PaintCode Finder', measurePresence: true },
  'automation-frame-flash': {},
  'convergence-chroma-assembly': {},
  'handoff-hard-release': {},
};
const sequenceSource = fs.readFileSync(path.resolve(process.cwd(), 'src/content/intro-sequence.ts'), 'utf8');
const hits = Object.entries(hitMetadata).map(([id, metadata]) => {
  const pattern = new RegExp(`id: '${id}',\\s*at: ([\\d.]+),\\s*durationMs: (\\d+),`);
  const match = pattern.exec(sequenceSource);
  assert(match, `intro glitch hit ${id} missing from candidate contract`);
  return { id, ...metadata, at: Number.parseFloat(match[1]) * 1000, duration: Number.parseInt(match[2], 10) };
}).sort((a, b) => a.at - b.at);
assert.equal(hits.length, Object.keys(hitMetadata).length, 'glitch hit contract incomplete');
const glitchVars = ['--glitch-stage-x', '--glitch-stage-y', '--glitch-slice-a', '--glitch-slice-b', '--glitch-slice-c', '--glitch-slice-alpha', '--glitch-rgb-offset', '--glitch-rgb-alpha', '--glitch-ghost-x', '--glitch-ghost-y', '--glitch-ghost-alpha', '--glitch-flash', '--glitch-scan', '--glitch-repeat'];
const appUrl = process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:4173/Portfolio/';
const output = path.resolve(process.cwd(), '.tmp/beauty-tester', `${sha.slice(0, 12)}-${row}-glitch`);
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(path.join(output, 'frames'), { recursive: true });

const forceCinematic = `{
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, options) {
    return original.call(this, type, type.includes('webgl') && options?.failIfMajorPerformanceCaveat ? { ...options, failIfMajorPerformanceCaveat: false } : options);
  };
  for (const prototype of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    const parameter = prototype.getParameter;
    prototype.getParameter = function(id) {
      const value = parameter.call(this, id);
      return typeof value === 'string' && /swiftshader|llvmpipe|softpipe|software|virgl|basic render/i.test(value) ? 'Cloud cinematic renderer' : value;
    };
  }
}`;

const controlledClock = `(() => {
  let now = 0;
  let nextTimer = 100000000;
  const timers = new Map();
  const nativeSetTimeout = window.setTimeout.bind(window);
  const nativeClearTimeout = window.clearTimeout.bind(window);
  const nativeRaf = window.requestAnimationFrame.bind(window);
  const runDue = () => {
    for (const [id, timer] of [...timers]) if (timer.at <= now) {
      timers.delete(id);
      try { timer.callback(...timer.args); } catch (error) { console.error('controlled timer failed', error); }
    }
  };
  Object.defineProperty(performance, 'now', { configurable: true, value: () => now });
  window.requestAnimationFrame = (callback) => nativeRaf(() => { runDue(); callback(now); });
  window.setTimeout = (callback, delay = 0, ...args) => {
    const ms = Number(delay) || 0;
    if (ms >= 1000) {
      const id = nextTimer++;
      timers.set(id, { at: now + ms, callback, args });
      return id;
    }
    return nativeSetTimeout(callback, delay, ...args);
  };
  window.clearTimeout = (id) => { if (!timers.delete(id)) nativeClearTimeout(id); };
  window.__advanceIntroTo = (target, step = 10) => new Promise((resolve) => {
    const tick = () => {
      if (now < target) {
        now = Math.min(target, now + step);
        runDue();
        nativeRaf(tick);
      } else nativeRaf(() => nativeRaf(resolve));
    };
    nativeRaf(tick);
  });
  window.__jumpIntroTo = (target) => new Promise((resolve) => {
    now = Math.max(now, target);
    runDue();
    nativeRaf(() => nativeRaf(resolve));
  });
  window.__introNow = () => now;
})();`;

const stateExpression = `(() => {
  const cinema = document.querySelector('.intro-cinema');
  if (!cinema) return null;
  const shell = document.querySelector('[data-cinematic-shell]');
  const css = getComputedStyle(cinema);
  const vars = Object.fromEntries(${JSON.stringify(glitchVars)}.map((name) => [name, Number.parseFloat(css.getPropertyValue(name)) || 0]));
  const focus = cinema.querySelector('[data-project-stop][data-focus]');
  const focusStyle = focus ? getComputedStyle(focus) : null;
  const focusRect = focus?.getBoundingClientRect();
  const copy = focus?.querySelector('.intro-project-copy');
  const visibleText = copy ? [...copy.querySelectorAll('h3,p,span')].map((element) => ({
    text: (element.textContent ?? '').replace(/\\s+/g, ' ').trim(),
    opacity: Number.parseFloat(getComputedStyle(element).opacity) || 0,
    blur: /blur\\(([-\\d.]+)px/.exec(getComputedStyle(element).filter)?.[1] ?? '0',
  })).filter((item) => item.text) : [];
  return {
    now: window.__introNow?.() ?? null,
    hit: cinema.getAttribute('data-glitch-hit') ?? null,
    shellHit: shell?.getAttribute('data-glitch-hit') ?? null,
    scene: cinema.dataset.introScene ?? null,
    zone: cinema.dataset.depthZone ?? null,
    focus: focus?.getAttribute('data-project-stop') ?? null,
    panel: focus && focusStyle && focusRect ? {
      opacity: Number.parseFloat(focusStyle.opacity) || 0,
      visibility: focusStyle.visibility,
      filter: focusStyle.filter,
      transform: focusStyle.transform,
      rect: { x: focusRect.x, y: focusRect.y, width: focusRect.width, height: focusRect.height, bottom: focusRect.bottom, right: focusRect.right },
      viewport: [innerWidth, innerHeight],
    } : null,
    copyText: (copy?.innerText ?? '').replace(/\\s+/g, ' ').trim().slice(0, 500),
    visibleText,
    vars,
    canvas: Boolean(cinema.querySelector('canvas.ocean-depth-canvas')),
  };
})()`;

const report = {
  sourceSha: sha,
  row,
  appUrl,
  harnessSha256: createHash('sha256').update(fs.readFileSync(process.argv[1])).digest('hex'),
  generatedAt: new Date().toISOString(),
  hits,
  viewports: [],
  exitCode: null,
};
const save = () => fs.writeFileSync(path.join(output, 'evidence.json'), JSON.stringify(report, null, 2));

async function jump(cdp, target) {
  await evaluate(cdp, `window.__jumpIntroTo(${target})`);
}
async function advance(cdp, target) {
  await evaluate(cdp, `window.__advanceIntroTo(${target}, 10)`);
}
async function sample(cdp, hit, label, target) {
  const state = await evaluate(cdp, stateExpression);
  return { hit: hit.id, label, targetMs: target, state };
}

async function runViewport(width, height) {
  const name = `${width}x${height}`;
  const result = { viewport: name, checks: [], samples: [], frames: [] };
  report.viewports.push(result);
  const check = (name, pass, detail) => result.checks.push({ name, pass: !!pass, detail });
  const browser = await launchChromium({ name: `glitch-${name}`, tmpDir: output, width, height, extraArgs: ['--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const observations = createObservations(browser.cdp);
  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, width, height, width < 720);
    await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: forceCinematic });
    await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: controlledClock });
    await navigate(browser.cdp, appUrl);
    await waitFor(browser.cdp, `Boolean(document.querySelector('.intro-cinema canvas.ocean-depth-canvas')) && typeof window.__jumpIntroTo === 'function'`, 'controlled cinematic intro', 12000);
    for (const hit of hits) {
      const end = hit.at + hit.duration;
      const points = [
        ['before', hit.at - 80],
        ['inside-40', hit.at + 40],
        ['mid', hit.at + hit.duration / 2],
        ['inside-end-20', end - 20],
        ['after', end + 80],
      ];
      if (hit.project) points.push(['settled', hit.at + 950]);
      const samples = [];
      for (const [label, target] of points) {
        if (target === hit.at - 80) await jump(browser.cdp, target);
        else await advance(browser.cdp, target);
        const item = await sample(browser.cdp, hit, label, target);
        samples.push(item);
        result.samples.push(item);
        if (label === 'mid' || label === 'after' || label === 'settled') {
          const file = path.join(output, 'frames', `${name}-${hit.id}-${label}.png`);
          await screenshot(browser.cdp, file);
          result.frames.push(path.relative(process.cwd(), file));
        }
      }
      const [before, inside40, mid, insideEnd, after] = samples.map((item) => item.state);
      const settled = samples.find((item) => item.label === 'settled')?.state ?? null;
      check(`${hit.id}: controlled canvas alive`, samples.every((item) => item.state?.canvas), samples.map((item) => item.state?.canvas));
      check(`${hit.id}: no hit before window`, before && !before.hit && !before.shellHit, before && { hit: before.hit, shellHit: before.shellHit, now: before.now });
      check(`${hit.id}: expected hit inside window`, [inside40, mid, insideEnd].every((state) => state?.hit === hit.id && state?.shellHit === hit.id), [inside40, mid, insideEnd].map((state) => state && { now: state.now, hit: state.hit, shellHit: state.shellHit }));
      const activeVars = [inside40, mid, insideEnd].map((state) => Object.entries(state?.vars ?? {}).filter(([, value]) => Math.abs(value) > 0.0001).map(([name, value]) => `${name}=${value}`));
      check(`${hit.id}: glitch variables active inside`, activeVars.every((names) => names.length > 0), activeVars);
      check(`${hit.id}: hit and variables clear after`, after && !after.hit && !after.shellHit && Object.values(after.vars).every((value) => Math.abs(value) < 0.0001), after && { hit: after.hit, shellHit: after.shellHit, vars: after.vars });
      if (hit.project) {
        const hitPanelOpacity = [inside40, mid, insideEnd].map((state) => state?.panel?.opacity ?? 0);
        if (hit.measurePresence) {
          check(`${hit.id}: intended incoming project panel is visibly present during hit`, hitPanelOpacity[0] >= 0.45
            && hitPanelOpacity[1] >= 0.65 && hitPanelOpacity[2] >= 0.35, {
            hitPanelOpacity,
            states: [inside40, mid, insideEnd].map((state) => state && { focus: state.focus, opacity: state.panel?.opacity, vars: state.vars }),
          });
        }
        const copyFound = settled && (settled.focus === hit.project || settled.copyText.includes(hit.copy));
        check(`${hit.id}: project copy identifiable after settle`, copyFound, settled && { focus: settled.focus, copyText: settled.copyText, visibleText: settled.visibleText });
        const rect = settled?.panel?.rect;
        const [viewportWidth, viewportHeight] = settled?.panel?.viewport ?? [width, height];
        const panelReadable = Boolean(settled && rect && settled.panel.opacity >= 0.75
          && rect.width >= (width < 720 ? 300 : 700) && rect.height >= 180
          && rect.right > viewportWidth * 0.2 && rect.x < viewportWidth * 0.8
          && rect.bottom > viewportHeight * 0.2 && rect.y < viewportHeight * 0.8);
        check(`${hit.id}: incoming project panel visibly settles readable`, panelReadable, settled && { focus: settled.focus, panel: settled.panel });
      }
    }
  } catch (error) {
    check('probe completed', false, String(error));
  } finally {
    check('clean console/page/http', !observations.consoleErrors.length && !observations.exceptions.length && !observations.httpErrors.length, { consoleErrors: observations.consoleErrors, exceptions: observations.exceptions, httpErrors: observations.httpErrors });
    result.observations = observations;
    await browser.close();
    save();
  }
}

try {
  for (const spec of (process.env.GLITCH_VIEWPORTS ?? '1440x900').split(',')) {
    const [width, height] = spec.split('x').map(Number);
    await runViewport(width, height);
  }
  report.exitCode = Number(report.viewports.some((viewport) => viewport.checks.some((check) => !check.pass)));
} catch (error) {
  report.error = String(error);
  report.exitCode = 2;
} finally {
  save();
}
console.log(output, 'exitCode', report.exitCode);
process.exitCode = report.exitCode;
