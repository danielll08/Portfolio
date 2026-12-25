import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/*
 * Deep Signal browser evidence harness.
 * Runs against an exact pushed candidate SHA, serves the built app, captures
 * 1440x900 / 390x844 / 924x2000 / 1366x768 frames and inspects interaction,
 * language, reduced-motion and no-WebGL states. Artifacts stay under
 * .tmp/beauty-tester so the existing exact-SHA verify workflow uploads them.
 */

const [sha, row] = process.argv.slice(2);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
assert.match(sha ?? '', /^[a-f0-9]{40}$/);
assert.equal(git('rev-parse', 'HEAD'), sha, 'wrong candidate');
const status = git('status', '--porcelain');
const generated = new Set([
  '?? node_modules', '?? node_modules/',
  '?? verification-input.txt', '?? verification-summary.json',
  '?? chromium-bin.txt', '?? chromium-version.txt',
  '?? beauty-wave-run.log', '?? preview.log',
]);
const dirty = status.split('\n').filter(Boolean).filter((line) => !generated.has(line));
assert.deepEqual(dirty, [], `dirty candidate: ${dirty.join(', ')}`);
assert.match(row ?? '', /^[A-Za-z0-9][A-Za-z0-9._-]{0,40}$/, 'valid row label required');

const fromCandidate = (file) => import(pathToFileURL(path.resolve(file)).href);
const harnessRoot = path.dirname(fileURLToPath(import.meta.url));
const fromHarness = (file) => import(pathToFileURL(path.join(harnessRoot, file)).href);
const { preview } = await fromCandidate('node_modules/vite/dist/node/index.js');
const {
  clickSelector, createObservations, evaluate, launchChromium, navigate, preparePage,
  pressKey, screenshot, setViewport, sleep, waitFor,
} = await fromHarness('cdp-lib.mjs');

const digest = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const bundle = fs.readdirSync('dist/assets').filter((name) => /\.(js|css)$/.test(name)).sort();
assert.ok(bundle.some((name) => name.endsWith('.js')) && bundle.some((name) => name.endsWith('.css')));
const stamp = `${sha.slice(0, 12)}-${row}-${Date.now()}`;
const output = path.resolve('.tmp/beauty-tester', stamp);
fs.mkdirSync(output, { recursive: true });

const report = {
  sourceSha: sha,
  row,
  command: process.argv.slice(1),
  harnessSha256: digest(process.argv[1]),
  buildFingerprint: Object.fromEntries(
    ['dist/index.html', ...bundle.map((name) => `dist/assets/${name}`)].map((file) => [file, digest(file)]),
  ),
  startedAt: new Date().toISOString(),
  checks: [],
  screenshots: [],
  runs: [],
  errors: [],
  exitCode: null,
};
const save = () => fs.writeFileSync(path.join(output, 'evidence.json'), `${JSON.stringify(report, null, 2)}\n`);
const check = (id, pass, detail) => {
  report.checks.push({ id, status: pass ? 'pass' : 'fail', detail });
  if (!pass) report.errors.push(`${id}: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
};
save();

const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: true } });
const port = server.httpServer.address().port;
const baseUrl = `http://127.0.0.1:${port}/Portfolio/`;

const viewports = [
  { width: 1440, height: 900, mobile: false, label: '1440x900' },
  { width: 390, height: 844, mobile: true, label: '390x844' },
  { width: 924, height: 2000, mobile: true, label: '924x2000' },
  { width: 1366, height: 768, mobile: false, label: '1366x768' },
];

const args = [
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--disable-gpu-sandbox',
];

async function capture(cdp, viewport, name) {
  const file = path.join(output, `${viewport.label}-${name}.png`);
  await screenshot(cdp, file);
  report.screenshots.push(path.relative(process.cwd(), file));
  return file;
}

const inspectExpression = `(() => {
  const vw = document.documentElement.clientWidth;
  const visible = (el) => {
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };
  const clippedByAncestor = (el) => {
    let parent = el.parentElement;
    while (parent && parent !== document.body) {
      const style = getComputedStyle(parent);
      if (/(hidden|clip|auto|scroll)/.test(style.overflowX)) {
        const rect = parent.getBoundingClientRect();
        if (rect.left >= -2 && rect.right <= vw + 2) return true;
      }
      parent = parent.parentElement;
    }
    return false;
  };
  const offscreen = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!(el instanceof HTMLElement) && !(el instanceof SVGElement)) continue;
    if (el.closest('[hidden], .skip-link, .sr-only') || !visible(el)) continue;
    const rect = el.getBoundingClientRect();
    if ((rect.right > vw + 2 || rect.left < -2) && !clippedByAncestor(el)) {
      offscreen.push({ tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 70), left: Math.round(rect.left), right: Math.round(rect.right) });
    }
  }
  const keySelectors = ['#hero-title', '.hero-role', '.hero-text', '.button-row', '.rack-frame', '.section-title', '.contact-title', '.contact-email'];
  const keys = keySelectors.map((selector) => {
    const el = document.querySelector(selector);
    if (!el || !visible(el)) return { selector, present: false };
    const rect = el.getBoundingClientRect();
    return { selector, present: true, left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width), height: Math.round(rect.height), top: Math.round(rect.top) };
  });
  const images = [...document.querySelectorAll('.capture-image img')].map((img) => ({
    src: img.getAttribute('src'), complete: img.complete, naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight,
    renderedWidth: Math.round(img.getBoundingClientRect().width), renderedHeight: Math.round(img.getBoundingClientRect().height),
  }));
  const sections = ['top', 'work', 'flow', 'principles', 'contact'].map((id) => ({ id, present: !!document.getElementById(id) }));
  const targets = [...document.querySelectorAll('a[href], button, summary')]
    .filter((el) => !el.closest('[hidden], .skip-link, .sr-only') && visible(el))
    .map((el) => {
      const rect = el.getBoundingClientRect();
      return { tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 60), text: (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 40), width: Math.round(rect.width), height: Math.round(rect.height) };
    });
  return {
    title: document.title,
    lang: document.documentElement.lang,
    viewport: [innerWidth, innerHeight],
    vw,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    bodyScrollWidth: document.body.scrollWidth,
    overflows: [document.documentElement, document.body, document.querySelector('main'), ...document.querySelectorAll('section, .shell')]
      .filter(Boolean)
      .map((el) => ({ tag: el.tagName.toLowerCase(), id: el.id, cls: String(el.className || '').slice(0, 50), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }))
      .filter((item) => item.scrollWidth > item.clientWidth + 1),
    offscreen: offscreen.slice(0, 20),
    keys,
    images,
    sections,
    h1: document.querySelector('h1')?.textContent?.trim(),
    projectCases: document.querySelectorAll('.project-case').length,
    flowCases: document.querySelectorAll('.flow-case').length,
    stations: document.querySelectorAll('.flow-station').length,
    ledgerRows: document.querySelectorAll('.ledger-table tbody tr').length,
    canvases: document.querySelectorAll('.hero-scene canvas').length,
    sceneNodes: document.querySelectorAll('.hero-scene').length,
    rackChannels: document.querySelectorAll('.signal-channel').length,
    fonts: document.fonts?.status,
    mainOverflow: document.querySelector('main')?.scrollWidth - document.querySelector('main')?.clientWidth,
    targets,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
})()`;

const contrastExpression = `(() => {
  const parse = (value) => {
    const match = /rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/.exec(value || '');
    if (!match) return null;
    return [Number(match[1]), Number(match[2]), Number(match[3]), match[4] === undefined ? 1 : Number(match[4])];
  };
  const blend = (fg, bg) => [0, 1, 2].map((i) => Math.round(fg[i] * fg[3] + bg[i] * (1 - fg[3])));
  const luminance = (rgb) => {
    const c = rgb.slice(0, 3).map((v) => {
      const x = v / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (fg, bg) => {
    const a = luminance(fg), b = luminance(bg);
    return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100;
  };
  const background = (el) => {
    const layers = [];
    let node = el;
    while (node) {
      const s = getComputedStyle(node);
      const color = parse(s.backgroundColor);
      if (color && color[3] > 0) {
        layers.push(color);
        if (color[3] >= 1) break;
      }
      node = node.parentElement;
    }
    let base = [7, 18, 30];
    for (let i = layers.length - 1; i >= 0; i -= 1) base = blend(layers[i], base);
    return base;
  };
  const selectors = ['.hero-role', '.hero-text', '.hero-meta', '.button--primary', '.button--quiet', '.channel-name', '.channel-state', '.section-lede', '.project-role', '.project-summary', '.project-hook', '.flow-station-body', '.flow-note', '.sim-chip', '.ledger-table td', '.principle-copy p', '.contact-note', '.contact-email', '.copy-button', '.github-link strong', '.footer-bottom p', '.footer-top'];
  return selectors.map((selector) => {
    const el = [...document.querySelectorAll(selector)].find((candidate) => {
      const s = getComputedStyle(candidate);
      return s.display !== 'none' && s.visibility !== 'hidden' && candidate.getBoundingClientRect().width > 0;
    });
    if (!el) return { selector, present: false };
    const style = getComputedStyle(el);
    const fg = parse(style.color);
    if (!fg) return { selector, present: true, ratio: null };
    const bg = background(el);
    const blended = fg[3] < 1 ? blend(fg, bg) : fg;
    const px = parseFloat(style.fontSize);
    const weight = Number(style.fontWeight) || 400;
    const large = px >= 24 || (px >= 18.66 && weight >= 700);
    return { selector, present: true, px: Math.round(px * 10) / 10, large, ratio: ratio(blended, bg), color: style.color, bg: 'rgb(' + bg.join(',') + ')' };
  });
})()`;

async function scrollToSection(cdp, selector) {
  await evaluate(cdp, `(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    const y = el.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
    return true;
  })()`);
  await sleep(650);
}

async function runViewport(viewport) {
  report.runs.push({ viewport: viewport.label, stages: [] });
  const run = report.runs[report.runs.length - 1];
  const browser = await launchChromium({
    name: `deep-signal-${viewport.label}`,
    tmpDir: output,
    width: viewport.width,
    height: viewport.height,
    extraArgs: args,
  });
  const { cdp } = browser;
  const observations = createObservations(cdp);
  const prefix = `viewport-${viewport.label}`;
  try {
    await preparePage(cdp, observations);
    await setViewport(cdp, viewport.width, viewport.height, viewport.mobile);
    await navigate(cdp, baseUrl);
    await waitFor(cdp, 'document.querySelector("#hero-title")?.textContent?.includes("DANIEL")', 'hero title', 10000);
    await waitFor(cdp, 'document.fonts ? document.fonts.status === "loaded" : true', 'fonts', 5000).catch(() => {});
    await sleep(1500);

    const initial = await evaluate(cdp, inspectExpression);
    run.initial = initial;
    check(`${prefix}-structure`, initial.h1?.includes('DANIEL')
      && initial.projectCases === 6 && initial.flowCases === 6 && initial.stations === 18
      && initial.ledgerRows === 6 && initial.rackChannels === 6
      && initial.sections.every((section) => section.present),
      { h1: initial.h1, projects: initial.projectCases, flows: initial.flowCases, stations: initial.stations, ledger: initial.ledgerRows, rack: initial.rackChannels });
    check(`${prefix}-no-horizontal-overflow`,
      initial.scrollWidth <= initial.vw + 1 && initial.bodyScrollWidth <= initial.vw + 1
      && initial.overflows.length === 0 && initial.offscreen.length === 0,
      { scrollWidth: initial.scrollWidth, vw: initial.vw, body: initial.bodyScrollWidth, overflows: initial.overflows, offscreen: initial.offscreen });
    check(`${prefix}-key-content-in-viewport`, initial.keys.every((key) => key.present && key.left >= -1 && key.right <= initial.vw + 1),
      initial.keys.filter((key) => !key.present || key.left < -1 || key.right > initial.vw + 1));
    check(`${prefix}-3d-scene-mounted`, initial.canvases === 1,
      { canvases: initial.canvases, sceneNodes: initial.sceneNodes });

    const contrast = await evaluate(cdp, contrastExpression);
    run.contrast = contrast;
    const contrastFailures = contrast.filter((item) => item.present && item.ratio !== null && item.ratio < (item.large ? 3 : 4.5));
    check(`${prefix}-contrast-aa`, contrastFailures.length === 0, contrastFailures);

    if (viewport.width <= 900) {
      const tooSmall = initial.targets.filter((target) => target.width < 40 || target.height < 40);
      check(`${prefix}-touch-targets-40`, tooSmall.length === 0, tooSmall.slice(0, 12));
    }

    await capture(cdp, viewport, '01-hero');

    // Hover/tap detail: the CSS signal rack responds to a mouse pointer.
    if (!viewport.mobile) {
      const rack = await evaluate(cdp, `(() => {
        const el = document.querySelector('.rack-frame');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width * 0.62, y: r.top + r.height * 0.35 };
      })()`);
      if (rack) {
        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rack.x, y: rack.y });
        await sleep(180);
        const moved = await evaluate(cdp, `getComputedStyle(document.querySelector('.rack-frame')).getPropertyValue('--rack-rot-y').trim()`);
        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 });
        await sleep(120);
        check(`${prefix}-rack-hover-detail`, moved !== '' && moved !== '0deg', { moved });
      }
    }

    // Language switch round-trip.
    await clickSelector(cdp, '.lang-switch button[lang="en"]', 0, { scrollIntoView: false });
    await sleep(280);
    const en = await evaluate(cdp, `({
      lang: document.documentElement.lang,
      title: document.title,
      nav: [...document.querySelectorAll('.desktop-nav a, .mobile-menu-nav a')].map((a) => a.textContent.trim()),
      role: document.querySelector('.hero-role')?.textContent?.trim(),
      flowEyebrow: document.querySelector('#flow .eyebrow')?.textContent?.replace(/\\s+/g, ' ').trim(),
    })`);
    run.localeEn = en;
    check(`${prefix}-english-switch`, en.lang === 'en' && en.title.includes('Portfolio') && en.role?.includes('signal map') && en.flowEyebrow?.includes('Automation systems'),
      en);
    await capture(cdp, viewport, '02-hero-en');
    await clickSelector(cdp, '.lang-switch button[lang="vi"]', 0, { scrollIntoView: false });
    await sleep(260);
    const vi = await evaluate(cdp, `({
      lang: document.documentElement.lang,
      title: document.title,
      role: document.querySelector('.hero-role')?.textContent?.trim(),
      flowEyebrow: document.querySelector('#flow .eyebrow')?.textContent?.replace(/\\s+/g, ' ').trim(),
    })`);
    run.localeVi = vi;
    check(`${prefix}-vietnamese-default`, vi.lang === 'vi' && vi.title.includes('Đặng Tuấn Kiệt') && vi.role?.includes('bản đồ tín hiệu') && vi.flowEyebrow?.includes('Hệ thống tự động'),
      vi);

    // Primary CTA scrolls into work.
    await clickSelector(cdp, '.button--primary', 0, { scrollIntoView: false });
    await sleep(1150);
    const afterCta = await evaluate(cdp, `({ hash: location.hash, y: Math.round(scrollY), active: document.querySelector('.desktop-nav a[aria-current="location"], .mobile-menu-nav a[aria-current="location"]')?.textContent?.trim() ?? null })`);
    run.cta = afterCta;
    check(`${prefix}-primary-cta-navigates`, afterCta.hash === '#work' && afterCta.y > 180, afterCta);

    // Section frames.
    await scrollToSection(cdp, '#work');
    await capture(cdp, viewport, '03-work-index');
    await scrollToSection(cdp, '#project-control-desk');
    await sleep(300);
    await capture(cdp, viewport, '04-project-control-desk');
    const detailsBefore = await evaluate(cdp, `document.querySelector('#project-control-desk .project-details')?.open ?? false`);
    await clickSelector(cdp, '#project-control-desk .project-details summary', 0, { scrollIntoView: true });
    await sleep(220);
    const detailsAfter = await evaluate(cdp, `({ open: document.querySelector('#project-control-desk .project-details')?.open ?? false, text: document.querySelector('#project-control-desk .project-details p')?.textContent?.length ?? 0 })`);
    check(`${prefix}-details-toggle`, detailsBefore === false && detailsAfter.open === true && detailsAfter.text > 40, detailsAfter);
    await scrollToSection(cdp, '#project-duosync');
    await capture(cdp, viewport, '05-project-duosync');
    await scrollToSection(cdp, '#project-reel-desk');
    await capture(cdp, viewport, '06-project-reel-desk');
    for (const id of ['tern', 'lexinote', 'paintcode-finder']) {
      await scrollToSection(cdp, `#project-${id}`);
    }
    await waitFor(cdp, `[...document.querySelectorAll('.capture-image img')].every((img) => img.complete && img.naturalWidth > 100 && img.naturalHeight > 100)`, 'all project captures', 6000).catch(() => {});
    const loadedCaptures = await evaluate(cdp, `[...document.querySelectorAll('.capture-image img')].map((img) => ({
      src: img.getAttribute('src'), complete: img.complete, naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight,
      renderedWidth: Math.round(img.getBoundingClientRect().width), renderedHeight: Math.round(img.getBoundingClientRect().height),
    }))`);
    run.captures = loadedCaptures;
    check(`${prefix}-captures-loaded`,
      loadedCaptures.length === 6 && loadedCaptures.every((img) => img.complete && img.naturalWidth > 100 && img.naturalHeight > 100 && img.renderedWidth > 100 && img.renderedHeight > 80),
      loadedCaptures);
    await scrollToSection(cdp, '#flow');
    await capture(cdp, viewport, '07-flow-intro');
    await scrollToSection(cdp, '#flow-control-desk');
    await sleep(250);
    await capture(cdp, viewport, '08-flow-control-desk');
    await scrollToSection(cdp, '.system-ledger');
    await sleep(250);
    await capture(cdp, viewport, '09-system-ledger');
    await scrollToSection(cdp, '#principles');
    await sleep(250);
    await capture(cdp, viewport, '10-principles');
    await scrollToSection(cdp, '#contact');
    await sleep(250);
    await capture(cdp, viewport, '11-contact');
    await evaluate(cdp, `window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })`);
    await sleep(500);
    await capture(cdp, viewport, '12-footer');

    // Mobile menu dialog behavior.
    if (viewport.width <= 900) {
      await evaluate(cdp, `window.scrollTo({ top: 0, behavior: 'instant' })`);
      await sleep(500);
      await capture(cdp, viewport, '13-menu-closed');
      await clickSelector(cdp, '.menu-button', 0, { scrollIntoView: false });
      await sleep(300);
      const open = await evaluate(cdp, `({
        expanded: document.querySelector('.menu-button')?.getAttribute('aria-expanded'),
        hidden: document.querySelector('#mobile-navigation')?.hasAttribute('hidden'),
        links: document.querySelectorAll('#mobile-navigation .mobile-menu-nav a[href]').length,
        emailLink: !!document.querySelector('#mobile-navigation .mobile-menu-foot a[href^="mailto:"]'),
        focusedNav: !!document.activeElement?.closest('.mobile-menu-nav'),
        bodyOverflow: document.body.style.overflow,
        focus: document.activeElement?.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 60),
        inside: !!document.activeElement?.closest('#mobile-navigation'),
      })`);
      check(`${prefix}-mobile-menu-open`, open.expanded === 'true' && open.hidden === false && open.links === 5 && open.emailLink && open.bodyOverflow === 'hidden' && open.inside && open.focusedNav,
        open);
      await capture(cdp, viewport, '14-menu-open');
      await pressKey(cdp, 'Escape');
      await sleep(300);
      const closed = await evaluate(cdp, `({
        expanded: document.querySelector('.menu-button')?.getAttribute('aria-expanded'),
        hidden: document.querySelector('#mobile-navigation')?.hasAttribute('hidden'),
        bodyOverflow: document.body.style.overflow,
        focusedMenuButton: document.activeElement?.classList?.contains('menu-button') ?? false,
      })`);
      check(`${prefix}-mobile-menu-escape-focus`, closed.expanded === 'false' && closed.hidden === true && closed.bodyOverflow === '' && closed.focusedMenuButton,
        closed);
    }

    await sleep(150);
    check(`${prefix}-no-runtime-errors`,
      observations.consoleErrors.length === 0 && observations.exceptions.length === 0 && observations.httpErrors.length === 0,
      { consoleErrors: observations.consoleErrors, exceptions: observations.exceptions, httpErrors: observations.httpErrors });
    run.observations = { ...observations };
    run.stages.push('desktop-and-mobile-pass');
  } catch (error) {
    report.errors.push(`${prefix}-exception: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
    check(`${prefix}-completed`, false, error instanceof Error ? error.message : String(error));
    run.observations = { ...observations };
    await capture(cdp, viewport, 'error-state').catch(() => {});
  } finally {
    await browser.close();
    save();
  }
}

async function runFallback(mode, viewport) {
  const label = `${mode}-${viewport.width}x${viewport.height}`;
  report.runs.push({ viewport: label, stages: [] });
  const browser = await launchChromium({
    name: `deep-signal-${label}`,
    tmpDir: output,
    width: viewport.width,
    height: viewport.height,
    extraArgs: args,
  });
  const { cdp } = browser;
  const observations = createObservations(cdp);
  try {
    await preparePage(cdp, observations);
    await setViewport(cdp, viewport.width, viewport.height, viewport.mobile);
    if (mode === 'reduced-motion') {
      await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    } else {
      await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `(() => {
          const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
            if (typeof type === 'string' && type.toLowerCase().includes('webgl')) return null;
            return original.call(this, type, ...rest);
          };
        })();`,
      });
    }
    await navigate(cdp, baseUrl);
    await waitFor(cdp, 'document.querySelector("#hero-title")?.textContent?.includes("DANIEL")', 'hero', 10000);
    await sleep(900);
    const state = await evaluate(cdp, `(() => {
      const canvas = document.querySelectorAll('.hero-scene canvas').length;
      const reveals = [...document.querySelectorAll('[data-reveal]')];
      const hiddenReveals = reveals.filter((el) => getComputedStyle(el).opacity === '0').length;
      const inViewHidden = reveals.filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < innerHeight && getComputedStyle(el).opacity === '0';
      }).length;
      const rack = document.querySelector('.rack-frame');
      const style = rack ? getComputedStyle(rack) : null;
      const rect = rack?.getBoundingClientRect();
      return {
        canvas,
        revealCount: reveals.length,
        hiddenReveals,
        inViewHidden,
        rackVisible: !!rack && rect.width > 200 && rect.height > 200,
        rackTransform: style?.transform ?? null,
        lang: document.documentElement.lang,
        scrollWidth: document.documentElement.scrollWidth,
        vw: document.documentElement.clientWidth,
        h1: document.querySelector('h1')?.textContent?.trim(),
        channels: document.querySelectorAll('.signal-channel').length,
        projects: document.querySelectorAll('.project-case').length,
        stations: document.querySelectorAll('.flow-station').length,
      };
    })()`);
    report.runs[report.runs.length - 1].state = state;
    check(`${label}-no-webgl-canvas`, state.canvas === 0, { canvas: state.canvas });
    check(`${label}-content-complete`, state.h1?.includes('DANIEL') && state.rackVisible && state.channels === 6 && state.projects === 6 && state.stations === 18 && state.inViewHidden === 0 && state.scrollWidth <= state.vw + 1, state);
    if (mode === 'reduced-motion') {
      check(`${label}-no-rack-tilt`, state.rackTransform === 'none', { transform: state.rackTransform });
      check(`${label}-all-reveals-visible`, state.hiddenReveals === 0, { hiddenReveals: state.hiddenReveals, revealCount: state.revealCount });
    }
    await capture(cdp, viewport, `fallback-${mode}-hero`);
    await scrollToSection(cdp, '#flow-control-desk');
    await capture(cdp, viewport, `fallback-${mode}-flow`);
    check(`${label}-no-runtime-errors`, observations.consoleErrors.length === 0 && observations.exceptions.length === 0 && observations.httpErrors.length === 0,
      { consoleErrors: observations.consoleErrors, exceptions: observations.exceptions, httpErrors: observations.httpErrors });
    report.runs[report.runs.length - 1].observations = { ...observations };
  } catch (error) {
    report.errors.push(`${label}-exception: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
    check(`${label}-completed`, false, error instanceof Error ? error.message : String(error));
  } finally {
    await browser.close();
    save();
  }
}

try {
  for (const viewport of viewports) await runViewport(viewport);
  await runFallback('reduced-motion', { width: 1440, height: 900, mobile: false, label: 'reduced-1440' });
  await runFallback('no-webgl', { width: 390, height: 844, mobile: true, label: 'nowebgl-390' });
} catch (error) {
  report.errors.push(`fatal: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
} finally {
  await new Promise((resolve) => server.httpServer.close(resolve));
}

report.finishedAt = new Date().toISOString();
report.exitCode = report.errors.length ? 1 : 0;
save();
const passed = report.checks.filter((item) => item.status === 'pass').length;
const failed = report.checks.filter((item) => item.status === 'fail').length;
console.log(JSON.stringify({ sourceSha: sha, checks: report.checks.length, passed, failed, screenshots: report.screenshots.length, output: path.relative(process.cwd(), output), exitCode: report.exitCode }, null, 2));
if (report.errors.length) {
  console.error(report.errors.join('\n'));
  process.exitCode = 1;
}
