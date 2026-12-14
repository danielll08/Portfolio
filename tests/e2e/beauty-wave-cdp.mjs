import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [sha, row] = process.argv.slice(2);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
assert.match(sha ?? '', /^[a-f0-9]{40}$/);
assert.equal(git('rev-parse', 'HEAD'), sha, 'wrong candidate');
const status = git('status', '--porcelain');
const statusLines = status.split('\n').filter(Boolean);
const generatedVerificationFiles = new Set([
  '?? node_modules',
  '?? node_modules/',
  '?? verification-input.txt',
  '?? verification-summary.json',
  '?? chromium-bin.txt',
  '?? chromium-version.txt',
  '?? beauty-wave-run.log',
  '?? intro-pacing-run.log',
  '?? preview.log',
  '?? preview-glitch.log',
  '?? beauty-wave-glitch-run.log',
]);
assert.ok(statusLines.every(line => generatedVerificationFiles.has(line)), `dirty candidate: ${status}`);
assert.match(row ?? '', /^[A-Za-z0-9][A-Za-z0-9._-]{0,40}$/, 'valid row label required');
const fromCandidate = file => import(pathToFileURL(path.resolve(file)).href);
const harnessRoot = path.dirname(fileURLToPath(import.meta.url));
const fromHarness = file => import(pathToFileURL(path.join(harnessRoot, file)).href);
const { preview } = await fromCandidate('node_modules/vite/dist/node/index.js');
const { createObservations, evaluate, launchChromium, navigate, preparePage, screenshot,
  setViewport, sleep, waitFor, pressKey, clickSelector } = await fromHarness('cdp-lib.mjs');
const viewports = [[390, 844], [1440, 900], [924, 2000], [1366, 768]];
const projects = ['Control Desk', 'DuoSync', 'Reel Desk', 'Tern', 'LexiNote', 'PaintCode Finder'];
const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const bundle = fs.readdirSync('dist/assets').filter(s => /\.(js|css)$/.test(s)).sort();
assert.ok(bundle.some(s => s.endsWith('.js')) && bundle.some(s => s.endsWith('.css')));
const output = path.resolve('.tmp/beauty-tester', `${sha.slice(0, 12)}-${row}-${Date.now()}`);
fs.mkdirSync(output, { recursive: true });
const report = {
  sourceSha: sha, row, command: process.argv.slice(1), harnessSha256: digest(process.argv[1]),
  buildFingerprint: Object.fromEntries(['dist/index.html', ...bundle.map(s => `dist/assets/${s}`)].map(p => [p, digest(p)])),
  paths: [], runs: [], exitCode: null,
};
const save = () => fs.writeFileSync(path.join(output, 'evidence.json'), JSON.stringify(report, null, 2));
const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: true } });
const url = `http://127.0.0.1:${server.httpServer.address().port}/Portfolio/`;
assert.equal(await (await fetch(url)).text(), fs.readFileSync('dist/index.html', 'utf8'));

// Use real GL calls, but allow a software renderer to enter the cinematic
// route on the VM. The separate no-WebGL profile does not use this adapter.
function enableCloudRenderer() {
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, options) {
    return original.call(this, type, type.includes('webgl') && options?.failIfMajorPerformanceCaveat
      ? { ...options, failIfMajorPerformanceCaveat: false } : options);
  };
  for (const prototype of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    const param = prototype.getParameter;
    prototype.getParameter = function (id) {
      const value = param.call(this, id);
      return typeof value === 'string' && /swiftshader|llvmpipe|softpipe|software|virgl|basic render/i.test(value)
        ? 'Cloud cinematic renderer' : value;
    };
  }
}

function snapshot() {
  const q = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const box = e => {
    if (!e) return null;
    const { x, y, width, height, bottom, right } = e.getBoundingClientRect();
    const css = getComputedStyle(e);
    return { x, y, width, height, bottom, right, color: css.color, bg: css.backgroundColor,
      opacity: css.opacity, filter: css.filter, outline: css.outlineStyle,
      text: e.textContent?.trim(), label: e.getAttribute('aria-label'), href: e.getAttribute('href') };
  };
  return {
    viewport: [innerWidth, innerHeight], overflow: document.documentElement.scrollWidth - innerWidth,
    scroll: [scrollY, document.documentElement.scrollHeight], chapter: q('[data-cinematic-shell]')?.dataset.activeChapter,
    language: document.documentElement.lang, top: box(q('[data-hud-top]')), bottom: box(q('[data-hud-bottom]')),
    counter: box(q('.film-hud-counter span')), daniel: box(q('#hero-title')),
    menuButton: box(q('[aria-controls="film-mobile-nav"]')), menu: box(q('#film-mobile-nav')),
    activeMenu: q('#film-mobile-nav [aria-current] strong')?.textContent,
    map: all('#hero .hero-map-link').map(box),
    hudControls: all('.film-hud :is(a,button)').map(box).filter(r => r.width && r.height),
    languageControl: all('[data-language-toggle] button').map(box), focused: box(document.activeElement),
    nav: all('.film-hud-nav a, #film-mobile-nav a').map(box),
    project: q('[data-project-feature-panel][data-active]')?.dataset.projectFeaturePanel,
    projectEditorial: q('#project-index')?.getAttribute('data-project-editorial') === 'redesigned'
      || !!q('#project-index [data-project-editorial="redesigned"]'),
    projectCards: all('#project-index [data-project-card]').map((element) => ({
      ...box(element), project: element.getAttribute('data-project-card'), focal: element.getAttribute('data-editorial-focus') === 'true',
    })),
    featureEvidenceHooks: !!q('[data-project-feature-panel][data-active] [data-feature-artifact-stage]')
      && !!q('[data-project-feature-panel][data-active] [data-feature-copy-region]'),
    featureStage: box(q('[data-project-feature-panel][data-active] [data-feature-artifact-stage]')),
    featureCopyRegion: box(q('[data-project-feature-panel][data-active] [data-feature-copy-region]')),
    featureTitle: box(q('[data-project-feature-panel][data-active] [data-motion-item="title"]')),
    featureAction: box(q('[data-project-feature-panel][data-active] [data-motion-item="action"]')),
    automationRedesigned: !!q('[data-automation-flow="redesigned"]'),
    automationPanel: q('[data-automation-system-panel][data-active]')?.dataset.automationSystemPanel,
    flowNodes: all('[data-automation-system-panel][data-active] [data-flow-node]').map((element) => ({
      ...box(element), kind: element.getAttribute('data-flow-node'),
    })),
    flowConnectors: all('[data-automation-system-panel][data-active] [data-flow-connector]').map(box),
    automationTabs: all('.automation-system-tabs button').map(box),
    contact: all('#contact a[href]').map(box),
    contactControls: all('#contact :is(a[href],button)').map(box),
    contactRedesigned: !!q('[data-contact-redesigned="signal-handshake"]'),
    contactStatement: box(q('#contact .about-statement')),
    contactHandshake: box(q('#contact .about-facts.contact-handshake')),
    contactEmail: box(q('[data-contact-channel="email"]')),
    contactCopy: box(q('[data-contact-action="copy-email"]')),
    contactGithub: box(q('[data-contact-channel="github"]')),
    contactFacts: box(q('[data-contact-facts]')),
    contactBackdrop: box(q('.contact-email-orbit')),
    staticRedesigned: !!q('[data-static-continuity="redesigned"]'),
    archive: {
      redesigned: !!q('.archive-row__ordinal'),
      rows: all('.archive-row').map((row) => {
        const rect = row.getBoundingClientRect();
        const main = row.querySelector('.archive-row__main')?.getBoundingClientRect();
        const meta = row.querySelector('.archive-row__meta')?.getBoundingClientRect();
        return {
          name: row.querySelector('.archive-row__name')?.textContent?.trim(),
          selected: row.getAttribute('aria-selected') === 'true',
          tabIndex: row.tabIndex,
          width: rect.width,
          height: rect.height,
          top: rect.top,
          bottom: rect.bottom,
          mainBottom: main?.bottom ?? null,
          metaBottom: meta?.bottom ?? null,
          technologies: [...row.querySelectorAll('.archive-row__tech')].map((item) => item.textContent?.trim()),
          stepCount: row.querySelector('.archive-row__stepcount')?.textContent?.trim(),
        };
      }),
      detail: box(q('.system-archive__detail')),
      detailTitle: q('.system-archive__detail h3')?.textContent?.trim(),
      detailText: q('.system-archive__detail')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 700),
      actions: all('.archive-detail__actions button').map(box),
    },
    fallback: all('.static-project').map(e => ({
      name: e.querySelector('h2')?.textContent, summary: e.querySelector('.static-summary')?.textContent,
      steps: e.querySelectorAll('.static-machine-steps li').length,
    })),
  };
}

async function run(width, height, mode) {
  const name = `${width}x${height}-${mode}`;
  const evidence = { name, checks: [], frames: {} };
  report.runs.push(evidence);
  const browser = await launchChromium({ name, width, height, tmpDir: output,
    extraArgs: ['--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  evidence.browser = browser.browserVersion;
  const { cdp } = browser;
  const obs = createObservations(cdp);
  const check = (name, ok, detail) => evidence.checks.push({ name, pass: !!ok, detail });
  async function frame(label) {
    await evaluate(cdp, 'document.fonts.ready.then(() => true)');
    const state = await evaluate(cdp, `(${snapshot})()`);
    evidence.frames[label] = state;
    check(`${label}: viewport`, state.viewport[0] === width && state.viewport[1] === height && state.overflow === 0, [state.viewport, state.overflow]);
    const filename = `${name}-${label}.png`;
    await screenshot(cdp, path.join(output, filename));
    report.paths.push(filename);
    return state;
  }
  const query = s => `document.querySelector(${JSON.stringify(s)})`;
  const menu = '[aria-controls="film-mobile-nav"]';
  const current = id => waitFor(cdp, `${query('[data-cinematic-shell]')}?.dataset.activeChapter === ${JSON.stringify(id)}`, id, 10000);
  const waitForScrollIdle = async () => {
    let previous = await evaluate(cdp, 'scrollY');
    let stable = 0;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await sleep(150);
      const next = await evaluate(cdp, 'scrollY');
      stable = Math.abs(next - previous) < 1 ? stable + 1 : 0;
      if (stable >= 2) return true;
      previous = next;
    }
    return false;
  };
  const waitForHeroMapGeometry = async () => {
    const probe = `(() => [...document.querySelectorAll('#hero .hero-map-link')].map((link) => {
      const rect = link.getBoundingClientRect();
      return [rect.left, rect.top, rect.width, rect.height].map((value) => value.toFixed(1)).join(':');
    }).join('|'))()`;
    let previous = await evaluate(cdp, probe);
    let stable = 0;
    for (let attempt = 0; attempt < 28; attempt += 1) {
      await sleep(150);
      const next = await evaluate(cdp, probe);
      stable = next === previous ? stable + 1 : 0;
      if (stable >= 2) return true;
      previous = next;
    }
    return false;
  };
  const archiveCheck = (label, state) => {
    const rows = state.archive?.rows ?? [];
    const selected = rows.filter(row => row.selected);
    const allProjects = projects.every(name => rows.some(row => row.name === name));
    if (!state.archive?.redesigned) {
      check(`${label}: legacy archive rows and selection remain available`, rows.length === projects.length && allProjects
        && selected.length === 1 && !!state.archive?.detailTitle, {
        rows: rows.map(row => [row.name, row.selected, row.tabIndex]), detailTitle: state.archive?.detailTitle,
      });
      return;
    }
    const rowShape = rows.every(row => row.width >= 240 && row.height >= 56
      && (row.mainBottom ?? 0) <= row.bottom + 2
      && (row.metaBottom ?? 0) <= row.bottom + 2);
    const compressedTechnologies = rows.every(row => row.technologies.length >= 3 && row.technologies.length <= 4);
    const detail = state.archive?.detail;
    const actions = state.archive?.actions ?? [];
    check(`${label}: archive rows complete, readable and roving-tabstop`, rows.length === projects.length && allProjects
      && selected.length === 1 && selected[0].tabIndex === 0 && rows.filter(row => row.tabIndex === -1).length === projects.length - 1
      && rowShape, rows);
    check(`${label}: archive rows compress technical noise`, compressedTechnologies, rows.map(row => [row.name, row.technologies]));
    check(`${label}: archive command detail and actions remain available`, !!detail && detail.width >= 200 && detail.height >= 180
      && !!state.archive?.detailTitle && !!selected.length && state.archive.detailTitle.includes(selected[0].name)
      && actions.length >= 2 && actions.every(action => action.width >= 44 && action.height >= 44), {
      detail, detailTitle: state.archive?.detailTitle, selected: selected[0]?.name, actions,
    });
  };
  const archiveGeometryProbe = `(() => [...document.querySelectorAll('.archive-row')].map((row) => {
    const rect = row.getBoundingClientRect();
    const meta = row.querySelector('.archive-row__meta')?.getBoundingClientRect();
    const main = row.querySelector('.archive-row__main')?.getBoundingClientRect();
    return [rect.height, meta ? meta.bottom - rect.bottom : 0, main ? main.bottom - rect.bottom : 0]
      .map((value) => value.toFixed(1)).join(':');
  }).join('|'))()`;
  const archiveRowsReadableProbe = `(() => {
    const rows = [...document.querySelectorAll('.archive-row')].map((row) => {
      const rect = row.getBoundingClientRect();
      const meta = row.querySelector('.archive-row__meta')?.getBoundingClientRect();
      const main = row.querySelector('.archive-row__main')?.getBoundingClientRect();
      return rect.width >= 240 && rect.height >= 56
        && (!main || main.bottom <= rect.bottom + 2)
        && (!meta || meta.bottom <= rect.bottom + 2);
    });
    return rows.length === ${projects.length} && rows.every(Boolean);
  })()`;
  const waitForArchiveGeometry = async () => {
    let previous = await evaluate(cdp, archiveGeometryProbe);
    for (let attempt = 0; attempt < 32; attempt += 1) {
      await sleep(250);
      if (await evaluate(cdp, archiveRowsReadableProbe)) return true;
      const next = await evaluate(cdp, archiveGeometryProbe);
      if (next === previous && attempt >= 12) return true;
      previous = next;
    }
    return false;
  };
  const rectCenter = rect => ({ cx: rect.x + rect.width / 2, cy: rect.y + rect.height / 2 });
  const rectOverlapArea = (a, b) => {
    const x = Math.min(a.right, b.right) - Math.max(a.x, b.x);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
    return x > 0 && y > 0 ? x * y : 0;
  };
  const parseCssRgb = (color) => {
    const match = /rgba?\(([^)]+)\)/.exec(color ?? '');
    if (match) {
      const parts = match[1].split(',').map(part => Number.parseFloat(part));
      return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
    }
    const wide = /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/.exec(color ?? '');
    if (wide) {
      return { r: Number.parseFloat(wide[1]) * 255, g: Number.parseFloat(wide[2]) * 255, b: Number.parseFloat(wide[3]) * 255, a: wide[4] ? Number.parseFloat(wide[4]) : 1 };
    }
    return null;
  };
  const relativeLuminance = ({ r, g, b }) => {
    const channel = (value) => {
      const c = value / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  };
  const contrastRatio = (foreground, background) => {
    const fg = parseCssRgb(foreground);
    const bg = parseCssRgb(background);
    if (!fg) return 0;
    const bgRgb = bg && bg.a >= 0.2 ? bg : { r: 2, g: 10, b: 18 };
    const light = Math.max(relativeLuminance(fg), relativeLuminance(bgRgb));
    const dark = Math.min(relativeLuminance(fg), relativeLuminance(bgRgb));
    return (light + 0.05) / (dark + 0.05);
  };
  const projectEditorialCheck = (label, state) => {
    if (!state.projectEditorial) return;
    const cards = state.projectCards ?? [];
    const ids = cards.map(card => card.project);
    const focal = cards.filter(card => card.focal);
    check(`${label}: editorial index keeps all six selectable projects`, cards.length === projects.length
      && new Set(ids).size === projects.length && projects.every(name => cards.some(card => card.text?.includes(name))), {
      count: cards.length, ids,
    });
    check(`${label}: editorial index has exactly one focal exhibit`, focal.length === 1, focal.map(card => card.project));
    check(`${label}: editorial cards remain tactile and horizontally contained`, cards.length === projects.length
      && cards.every(card => card.width >= 44 && card.height >= 44 && card.x >= -4 && card.right <= width + 4), cards);
    if (height >= 1500 && width >= 700) {
      const top = Math.min(...cards.map(card => card.y));
      const bottom = Math.max(...cards.map(card => card.bottom));
      const verticalCoverage = (bottom - top) / height;
      check(`${label}: tall desktop-mode editorial uses viewport height deliberately`, verticalCoverage >= 0.3, {
        top, bottom, span: bottom - top, viewportHeight: height, verticalCoverage,
      });
    }
    if (width >= 1000 || height >= 1200) {
      const areas = cards.map(card => card.width * card.height).sort((a, b) => a - b);
      const median = areas[Math.floor(areas.length / 2)] ?? 1;
      const focalArea = focal[0] ? focal[0].width * focal[0].height : 0;
      const widthShapes = new Set(cards.map(card => Math.round(card.width / 24)));
      const heightShapes = new Set(cards.map(card => Math.round(card.height / 24)));
      check(`${label}: editorial composition is visibly asymmetric`, focalArea >= median * 1.25
        && (widthShapes.size > 1 || heightShapes.size > 1), {
        focalProject: focal[0]?.project, focalArea, medianArea: median, widthShapes: [...widthShapes], heightShapes: [...heightShapes],
      });
    }
  };
  const featureEditorialCheck = (label, state) => {
    if (!state.projectEditorial) return;
    const stage = state.featureStage;
    const copy = state.featureCopyRegion;
    check(`${label}: feature redesign exposes artifact/copy evidence hooks`, state.featureEvidenceHooks === true, {
      hooks: state.featureEvidenceHooks, project: state.project,
    });
    if (!stage || !copy) return;
    const overlapX = Math.min(stage.right, copy.right) - Math.max(stage.x, copy.x);
    const overlapY = Math.min(stage.bottom, copy.bottom) - Math.max(stage.y, copy.y);
    check(`${label}: feature artifact and copy form a non-overlapping composition`, stage.width > 80 && stage.height > 80
      && copy.width > 120 && copy.height > 80 && (overlapX <= 4 || overlapY <= 4), {
      stage, copy, overlapX, overlapY,
    });
    check(`${label}: feature artifact is not clipped out of the reading aperture`, stage.x >= -4 && stage.right <= width + 4
      && stage.y >= state.top.bottom - 4 && stage.bottom <= state.bottom.y + 4, {
      stage, topBottom: state.top.bottom, chromeY: state.bottom.y,
    });
    if (width >= 1100) {
      check(`${label}: desktop feature uses substantial side-by-side artifact/copy masses`, stage.width >= width * 0.28 && copy.width >= width * 0.24, {
        stageWidth: stage.width, copyWidth: copy.width, viewportWidth: width,
      });
    }
    if (width < 700) {
      check(`${label}: mobile feature uses designed full-width stacked masses`, stage.width >= width * 0.72 && copy.width >= width * 0.72, {
        stageWidth: stage.width, copyWidth: copy.width, viewportWidth: width,
      });
    }
    const titleOpacity = Number.parseFloat(state.featureTitle?.opacity ?? '0');
    const actionOpacity = Number.parseFloat(state.featureAction?.opacity ?? '0');
    const actionContrast = state.featureAction ? contrastRatio(state.featureAction.color, state.featureAction.bg) : 0;
    check(`${label}: settled feature title and action are legible`, titleOpacity >= 0.82
      && actionOpacity >= 0.82 && actionContrast >= 4.5 && (state.featureAction?.text ?? '').trim().length >= 4, {
      title: state.featureTitle, action: state.featureAction, titleOpacity, actionOpacity, actionContrast,
    });
    check(`${label}: feature machine action remains visible and tactile`, !!state.featureAction
      && state.featureAction.width >= 44 && state.featureAction.height >= 44
      && state.featureAction.bottom <= state.bottom.y + 2, state.featureAction);
  };
  const automationFlowCheck = (label, state) => {
    if (!state.automationRedesigned) return;
    const nodes = state.flowNodes ?? [];
    const byKind = Object.fromEntries(nodes.map(node => [node.kind, node]));
    const required = ['input', 'process', 'output'];
    check(`${label}: automation flow exposes factual input/process/output stations`, nodes.length === 3
      && required.every(kind => byKind[kind] && byKind[kind].width >= 24 && byKind[kind].height >= 24)
      && required.every(kind => byKind[kind].right > 0 && byKind[kind].x < width), nodes);
    check(`${label}: automation flow exposes measurable directional connectors`, (state.flowConnectors ?? []).length >= 2
      && (state.flowConnectors ?? []).every(connector => connector.width >= 0.5 && connector.height >= 0.5
        && Math.max(connector.width, connector.height) >= 8), state.flowConnectors);
    if (!required.every(kind => byKind[kind])) return;
    let overlapFree = true;
    for (const a of required) for (const b of required) {
      if (a >= b) continue;
      if (rectOverlapArea(byKind[a], byKind[b]) > 16) overlapFree = false;
    }
    check(`${label}: automation stations do not collapse into each other`, overlapFree, nodes);
    const input = rectCenter(byKind.input);
    const process = rectCenter(byKind.process);
    const output = rectCenter(byKind.output);
    const dx = output.cx - input.cx;
    const dy = output.cy - input.cy;
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const axisSpan = horizontal ? Math.abs(dx) : Math.abs(dy);
    const processBetween = horizontal
      ? process.cx >= Math.min(input.cx, output.cx) - 4 && process.cx <= Math.max(input.cx, output.cx) + 4
      : process.cy >= Math.min(input.cy, output.cy) - 4 && process.cy <= Math.max(input.cy, output.cy) + 4;
    const minimumSpan = width < 700 ? 110 : 150;
    check(`${label}: automation flow direction is spatially ordered`, processBetween && axisSpan >= minimumSpan, {
      input, process, output, horizontal, axisSpan, minimumSpan,
    });
  };
  try {
    await preparePage(cdp, obs);
    await setViewport(cdp, width, height, width === 390);
    if (mode === 'reduced') await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    if (mode === 'no-webgl') await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `{
      const ctx = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(t, ...a) { return t.includes('webgl') ? null : ctx.call(this,t,...a) };
    }` });
    else await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${enableCloudRenderer})()` });
    const initialHash = mode === 'reduced' ? '#project-feature-tern' : mode === 'no-webgl' ? '#project-feature-duosync' : '';
    await navigate(cdp, `${url}${initialHash}`);
    if (mode !== 'cinematic') {
      await waitFor(cdp, `!!${query('.static-exhibition')}`, 'static exhibition');
      const staticOcclusionProbe = (scopeSelector = '') => `(() => {
        const scopeSelector = ${JSON.stringify(scopeSelector)};
        const nav = document.querySelector('.static-contact-continuity');
        if (!nav) return { pass: true, reason: 'no continuity control' };
        const navRect = nav.getBoundingClientRect();
        if (!navRect.width || !navRect.height) return { pass: true, reason: 'continuity control hidden' };
        const targets = [...document.querySelectorAll('.fallback-node, .static-machine-steps li, .archive-row, .archive-command')]
          .map((element) => {
            const rect = element.getBoundingClientRect();
            return { element, rect };
          })
          .filter(({ rect }) => rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < innerHeight)
          .filter(({ element }) => !scopeSelector || !!element.closest(scopeSelector));
        const overlaps = targets.map(({ element, rect }) => {
          const x = Math.min(navRect.right, rect.right) - Math.max(navRect.x, rect.x);
          const y = Math.min(navRect.bottom, rect.bottom) - Math.max(navRect.y, rect.y);
          const area = x > 0 && y > 0 ? x * y : 0;
          return {
            selector: element.className?.toString().trim().split(/\s+/).slice(0, 2).join('.'),
            area: Math.round(area), x, y,
            target: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, bottom: rect.bottom, right: rect.right },
          };
        }).filter((entry) => entry.area > 4);
        return {
          pass: overlaps.length === 0,
          overlapCount: overlaps.length,
          overlaps: overlaps.slice(0, 5),
          nav: { x: navRect.x, y: navRect.y, width: navRect.width, height: navRect.height, bottom: navRect.bottom, right: navRect.right },
        };
      })()`;
      const state = await frame('static');
      check('all six facts and machine steps', JSON.stringify(state.fallback.map(p => p.name)) === JSON.stringify(projects)
        && state.fallback.every(p => p.summary && p.steps >= 3), state.fallback);
      check('no cinematic/glitch overlay; contact available', await evaluate(cdp,
        `!${query('[data-cinematic-shell], [data-skip-intro]')} && !!${query('a[href^="mailto:"]')} && !!${query('a[href*="github.com/danielll08"]')}`));
      if (state.staticRedesigned) {
        const hashProject = mode === 'reduced' ? 'tern' : 'duosync';
        check('static continuity marks the redesigned fallback', await evaluate(cdp,
          `!!${query('[data-static-continuity="redesigned"]')}`));
        const hashLanding = await evaluate(cdp, `(() => {
          const canonical = document.querySelector('#project-${hashProject}');
          const alias = document.querySelector('#project-feature-${hashProject}');
          const target = canonical || alias;
          if (!target) return { pass: false, reason: 'missing target', hash: location.hash };
          const rect = target.getBoundingClientRect();
          const overlap = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0);
          const duplicateProjectIds = [...document.querySelectorAll('[id]')]
            .map((element) => element.id)
            .filter((id, index, ids) => id.startsWith('project') && ids.indexOf(id) !== index);
          return {
            pass: overlap > 120 && scrollY > 20 && duplicateProjectIds.length === 0,
            overlap, scrollY, top: rect.top, bottom: rect.bottom, hash: location.hash,
            usedAlias: !!alias && !canonical, duplicateProjectIds,
          };
        })()`);
        check('shared cinematic project hash lands on static project', hashLanding.pass, hashLanding);
        const staticChannels = await evaluate(cdp, `(() => {
          const channels = [...document.querySelectorAll('a[href^="mailto:"], a[href*="github.com/danielll08"]')]
            .map((element) => element.getBoundingClientRect())
            .filter((rect) => rect.width >= 44 && rect.height >= 44 && rect.bottom > 0 && rect.top < innerHeight);
          return { pass: channels.length >= 2, count: channels.length, channels };
        })()`);
        check('static contact channels are rendered and visible', staticChannels.pass, staticChannels);
        const hashOcclusion = await evaluate(cdp, staticOcclusionProbe(`#project-${hashProject}`));
        check('static continuity control does not occlude machine evidence at hash landing', hashOcclusion.pass, hashOcclusion);
      }
      await evaluate(cdp, `${query('#system-archive')}?.scrollIntoView({ block: 'start', behavior: 'instant' })`);
      await sleep(300);
      const archiveState = await frame('static-archive');
      archiveCheck('static-archive', archiveState);
      if (archiveState.staticRedesigned) {
        const archiveOcclusion = await evaluate(cdp, staticOcclusionProbe());
        check('static continuity control does not occlude archive evidence', archiveOcclusion.pass, archiveOcclusion);
      }
      return;
    }
    await waitFor(cdp, `!!${query('[data-cinematic-shell][data-booting]')} && !!${query('[data-skip-intro]')}`, 'cinematic intro with skip', 10000);
    await pressKey(cdp, 'Escape');
    await current('hero');
    await sleep(1000);
    const hero = await frame('hero-vi');
    check('name fits between HUDs', hero.daniel?.text === 'DANIEL.' && hero.daniel.y >= hero.top.bottom && hero.daniel.bottom <= hero.bottom.y, hero.daniel);
    check('all six stations', hero.map.length === 6 && hero.map.every(e => e.height >= 44 && e.width >= 44 && e.y >= hero.top.bottom - 1 && e.bottom <= hero.bottom.y + 1), hero.map);
    check('visible chapter name', !!hero.counter?.height && !!hero.counter.text, hero.counter);
    check('HUD hit areas', hero.hudControls.every(e => e.width >= 43.99 && e.height >= 43.99), hero.hudControls.filter(e => e.width < 43.99 || e.height < 43.99));
    await clickSelector(cdp, '[data-language-toggle] [lang="en"]');
    await waitFor(cdp, 'document.documentElement.lang === "en"', 'English');
    if (hero.menuButton?.width) {
      await clickSelector(cdp, menu);
      await waitFor(cdp, `${query(menu)}.getAttribute('aria-expanded') === 'true'`, 'open menu');
      await pressKey(cdp, 'ArrowDown');
      const open = await frame('menu-en');
      check('keyboard inside open menu', await evaluate(cdp, `!!document.activeElement.closest('#film-mobile-nav')`), open.focused);
      check('menu vocabulary, opacity and close label', open.activeMenu === open.counter.text && /^rgb\(/.test(open.menu.bg)
        && open.menu.opacity === '1' && /close/i.test(open.menuButton.label), [open.activeMenu, open.counter.text, open.menu.bg, open.menuButton]);
      await pressKey(cdp, 'Escape');
      check('Escape restores menu focus', await evaluate(cdp,
        `document.activeElement === ${query(menu)} && ${query(menu)}.getAttribute('aria-expanded') === 'false'`));
    }
    if (hero.menuButton?.width) await clickSelector(cdp, menu);
    await clickSelector(cdp, hero.menuButton?.width ? '#film-mobile-nav a[href="#project-index"]' : '.film-hud-nav a[href="#project-index"]');
    await current('project-index');
    await sleep(900);
    const projectIndex = await frame('project-index-en');
    projectEditorialCheck('project-index-en', projectIndex);
    if (projectIndex.projectEditorial) {
      await evaluate(cdp, `(() => {
        const chapter = ${query('#project-index')};
        if (!chapter) return false;
        const bottom = chapter.getBoundingClientRect().bottom + scrollY;
        window.scrollTo({ top: Math.max(0, bottom - innerHeight + 1), behavior: 'instant' });
        return true;
      })()`);
      await sleep(500);
      const projectIndexEnd = await frame('project-index-end-en');
      projectEditorialCheck('project-index-end-en', projectIndexEnd);
      check('project index end keeps exhibit visible', (projectIndexEnd.projectCards ?? []).some(card => card.bottom > projectIndexEnd.top.bottom && card.y < projectIndexEnd.bottom.y), {
        cards: projectIndexEnd.projectCards, chromeY: projectIndexEnd.bottom.y,
      });
    }
    await clickSelector(cdp, '.film-brand');
    await current('hero');
    await waitForScrollIdle();
    await waitFor(cdp, `(() => {
      const content = ${query('#hero')}?.querySelector('.film-chapter-inner');
      if (!content) return false;
      const inline = content.style.getPropertyValue('--descent-sink');
      const computed = getComputedStyle(content).translate;
      return inline === 'none' || computed === 'none' || computed === '0px' || computed === '0px 0px';
    })()`, 'hero depth settle', 12000);
    await waitForHeroMapGeometry();
    const heroMapHit = await evaluate(cdp, `(() => {
      const link = [...document.querySelectorAll('#hero .hero-map-link')][5];
      if (!link) return { pass: false, reason: 'missing-link' };
      const rect = link.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const hit = document.elementFromPoint(x, y);
      return {
        pass: !!hit?.closest('#hero .hero-map-link') && hit.closest('#hero .hero-map-link') === link,
        x, y,
        rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        hit: hit ? { tag: hit.tagName, className: hit.className?.baseVal ?? hit.className, text: hit.textContent?.trim().slice(0, 90) } : null,
      };
    })()`);
    check('hero map final station hit target is direct', heroMapHit.pass, heroMapHit);
    await clickSelector(cdp, '#hero .hero-map-link', 5, { scrollIntoView: false });
    await sleep(250);
    const projectHash = await evaluate(cdp, 'location.hash');
    check('hero map click commits PaintCode hash', projectHash === '#project-feature-paintcode-finder', { projectHash, heroMapHit });
    await current('project-feature');
    await sleep(900);
    const feature = await frame('last-station-en');
    check('last station lands on PaintCode', feature.project === 'paintcode-finder', feature.project);
    featureEditorialCheck('last-station-en', feature);
    await clickSelector(cdp, '.film-hud-action');
    await current('automation');
    await sleep(900);
    const automation = await frame('automation-en');
    automationFlowCheck('automation-en', automation);
    await clickSelector(cdp, '.automation-system-tabs button', 1);
    await sleep(600);
    const automationSecond = await frame('automation-second-en');
    automationFlowCheck('automation-second-en', automationSecond);
    if (automationSecond.automationRedesigned) {
      check('automation selection moves to second system', automationSecond.automationPanel === 'duosync', {
        panel: automationSecond.automationPanel,
      });
    }
    if (hero.menuButton?.width) await clickSelector(cdp, menu);
    await clickSelector(cdp, hero.menuButton?.width ? '#film-mobile-nav a[href="#systems"]' : '.film-hud-nav a[href="#systems"]');
    await current('systems');
    await sleep(900);
    await waitForArchiveGeometry();
    const systems = await frame('systems-en');
    archiveCheck('systems-en', systems);
    await clickSelector(cdp, '.archive-row', 1);
    await sleep(400);
    const selectedSystems = await frame('systems-selected-en');
    archiveCheck('systems-selected-en', selectedSystems);
    check('archive selection updates command detail', selectedSystems.archive.rows[1]?.selected === true
      && selectedSystems.archive.detailTitle?.includes('DuoSync'), {
      selected: selectedSystems.archive.rows.filter(row => row.selected).map(row => row.name),
      detailTitle: selectedSystems.archive.detailTitle,
    });
    await evaluate(cdp, `(() => {
      const chapter = ${query('#systems')};
      if (!chapter) return false;
      const bottom = chapter.getBoundingClientRect().bottom + scrollY;
      window.scrollTo({ top: Math.max(0, bottom - innerHeight + 1), behavior: 'instant' });
      return true;
    })()`);
    await sleep(500);
    const systemsEnd = await frame('systems-end-en');
    archiveCheck('systems-end-en', systemsEnd);
    const endRows = systemsEnd.archive.rows;
    const endDetail = systemsEnd.archive.detail;
    const bottomChromeY = systemsEnd.bottom?.y ?? height;
    if (systemsEnd.archive.redesigned) {
      check('archive end stop clears fixed bottom chrome', endRows.length === projects.length
        && Math.max(...endRows.map(row => row.bottom)) <= bottomChromeY - 2
        && !!endDetail && endDetail.bottom <= bottomChromeY - 2, {
        bottomChromeY,
        lastRowBottom: endRows.length ? Math.max(...endRows.map(row => row.bottom)) : null,
        detailBottom: endDetail?.bottom,
        scroll: systemsEnd.scroll,
      });
    } else {
      check('legacy archive end stop remains reachable', endRows.length === projects.length && !!endDetail, {
        rowCount: endRows.length, detailPresent: !!endDetail, scroll: systemsEnd.scroll,
      });
    }
    if (hero.menuButton?.width) await clickSelector(cdp, menu);
    await clickSelector(cdp, hero.menuButton?.width ? '#film-mobile-nav a[href="#contact"]' : '.film-hud-nav a[href="#contact"]');
    await current('contact');
    await sleep(900);
    const contact = await frame('contact-en');
    check('contact vocabulary', contact.counter.text.toLowerCase().includes('contact') && contact.activeMenu === contact.counter.text, [contact.counter.text, contact.activeMenu]);
    await evaluate(cdp, `(() => {
      const chapter = ${query('#contact')};
      if (!chapter) return false;
      const bottom = chapter.getBoundingClientRect().bottom + scrollY;
      window.scrollTo({ top: Math.max(0, bottom - innerHeight + 1), behavior: 'instant' });
      return true;
    })()`);
    await sleep(700);
    const contactEnd = await frame('contact-end-en');
    if (contact.contactRedesigned) {
      const endChannels = [contactEnd.contactEmail, contactEnd.contactCopy, contactEnd.contactGithub].filter(Boolean);
      const channelBottom = Math.max(...endChannels.map((entry) => entry.bottom));
      const factsBottom = contactEnd.contactFacts?.bottom ?? 0;
      const contentBottom = Math.max(channelBottom, factsBottom);
      check('contact signal-handshake channels visible and tactile at end', endChannels.length === 3
        && endChannels.every((entry) => entry.width >= 44 && entry.height >= 44 && entry.opacity !== '0' && entry.bottom > contactEnd.top.bottom && entry.y < contactEnd.bottom.y), endChannels);
      check('contact keeps email primary before GitHub', !!contactEnd.contactEmail && !!contactEnd.contactGithub
        && contactEnd.contactEmail.y <= contactEnd.contactGithub.y + 2, [contactEnd.contactEmail, contactEnd.contactGithub]);
      check('contact end stop clears bottom chrome', contentBottom <= contactEnd.bottom.y - 4, {
        contentBottom, chromeY: contactEnd.bottom.y, channels: endChannels, facts: contactEnd.contactFacts, scroll: contactEnd.scroll,
      });
      const lowerVoid = contactEnd.bottom.y - contentBottom;
      check('contact end keeps lower negative space bounded', lowerVoid <= Math.max(320, height * 0.36), {
        lowerVoid, maximum: Math.max(320, height * 0.36), contentBottom, chromeY: contactEnd.bottom.y, viewportHeight: height,
      });
      check('mobile contact starts before the lower void', height > 1000 || !contact.contactEmail || contact.contactEmail.y < height * 0.68, {
        emailY: contact.contactEmail?.y, viewportHeight: height,
      });
      if (width <= 980 && height >= 1000) {
        const internalGap = contactEnd.contactStatement && contactEnd.contactHandshake
          ? contactEnd.contactHandshake.y - contactEnd.contactStatement.bottom
          : null;
        const maximumGap = Math.max(96, height * 0.07);
        check('tall contact composition avoids internal void', internalGap !== null && internalGap >= 24 && internalGap <= maximumGap, {
          internalGap, maximumGap, statementBottom: contactEnd.contactStatement?.bottom, handshakeY: contactEnd.contactHandshake?.y, viewport: [width, height],
        });
      }
      check('giant email backdrop removed or subordinated', !contactEnd.contactBackdrop
        || Number.parseFloat(contactEnd.contactBackdrop.opacity) <= 0.22
        || contactEnd.contactBackdrop.height <= height * 0.28, contactEnd.contactBackdrop);
    }
  } catch (error) {
    check('completed probe', false, String(error));
    try { await frame('failure'); } catch { /* Browser crash is already a failure. */ }
  } finally {
    evidence.observations = obs;
    check('clean console/page/http', !obs.consoleErrors.length && !obs.exceptions.length && !obs.httpErrors.length,
      [...obs.consoleErrors, ...obs.exceptions, ...obs.httpErrors]);
    await browser.close();
    save();
    console.log(name, evidence.checks.filter(c => !c.pass).map(c => c.name));
  }
}

try {
  for (const [w, h] of viewports) await run(w, h, 'cinematic');
  for (const mode of ['reduced', 'no-webgl']) await run(390, 844, mode);
  report.exitCode = Number(report.runs.some(r => r.checks.some(c => !c.pass)));
} catch (error) {
  report.error = String(error);
  report.exitCode = 2;
} finally {
  save();
  await new Promise(resolve => server.httpServer.close(resolve));
}
console.log(output, 'exitCode', report.exitCode);
process.exitCode = report.exitCode;
