#!/usr/bin/env node
/*
 * Read-only external reference capture helper.
 * Captures a small, explicit set of public-page screenshots and measurements for
 * design analysis. Artifacts are written only to .tmp/reference-capture and are
 * never part of the product bundle.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createObservations,
  evaluate,
  launchChromium,
  navigate,
  nowIso,
  preparePage,
  screenshot,
  setViewport,
  sleep,
  waitFor,
} from './cdp-lib.mjs';

const __filename = fileURLToPath(import.meta.url);
const e2eDir = path.dirname(__filename);
const rootDir = path.resolve(e2eDir, '../..');
const outDir = process.env.REFERENCE_OUT
  ? path.resolve(rootDir, process.env.REFERENCE_OUT)
  : path.join(rootDir, '.tmp', 'reference-capture');

const referenceUrl = process.env.REFERENCE_URL ?? 'https://phonh.io.vn/';
const viewportSpec = process.env.REFERENCE_VIEWPORTS ?? '1440x900,390x844';
const captureSpec = process.env.REFERENCE_CAPTURES ?? 'top,work-index,work-hover,project-detail,automation,about,contact,en-top';

function parseUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.hostname !== 'phonh.io.vn') {
    throw new Error(`REFERENCE_URL must be an https URL on phonh.io.vn, got ${value}`);
  }
  return url;
}

function parseViewports(value) {
  return value.split(',').map((item) => {
    const match = /^(\d{3,4})x(\d{3,4})$/.exec(item.trim());
    if (!match) throw new Error(`Invalid viewport “${item}”; expected WIDTHxHEIGHT`);
    const width = Number(match[1]);
    const height = Number(match[2]);
    if (width < 320 || width > 1920 || height < 480 || height > 1400) {
      throw new Error(`Viewport ${width}x${height} is outside the approved capture range`);
    }
    return { width, height, mobile: width < 700 };
  });
}

const allowedCaptures = new Set(['top', 'work-index', 'work-hover', 'project-detail', 'automation', 'about', 'contact', 'en-top']);
function parseCaptures(value) {
  const captures = value.split(',').map((item) => item.trim()).filter(Boolean);
  if (!captures.length) throw new Error('At least one capture point is required');
  for (const capture of captures) {
    if (!allowedCaptures.has(capture)) throw new Error(`Unknown capture point “${capture}”`);
  }
  return [...new Set(captures)];
}

const url = parseUrl(referenceUrl);
const viewports = parseViewports(viewportSpec);
const requestedCaptures = parseCaptures(captureSpec);
fs.mkdirSync(outDir, { recursive: true });

const sectionSelectors = {
  'work-index': '#work .work-index, #work',
  'project-detail': '#work .project, #work',
  automation: '#automation',
  about: '#about',
  contact: '#contact',
};

async function scrollCaptureTarget(cdp, selector) {
  const result = await evaluate(cdp, `(() => {
    const selector = ${JSON.stringify(selector)};
    const candidates = selector.split(',').map((part) => part.trim()).filter(Boolean);
    let element = null;
    let matchedSelector = null;
    for (const candidate of candidates) {
      const found = [...document.querySelectorAll(candidate)].find((item) => {
        const rect = item.getBoundingClientRect();
        return rect.width > 1 && rect.height > 1;
      });
      if (found) {
        element = found;
        matchedSelector = candidate;
        break;
      }
    }
    if (!element) return { found: false, selector };
    const rect = element.getBoundingClientRect();
    const header = document.querySelector('.top');
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    const target = Math.max(0, rect.top + window.scrollY - headerHeight - 12);
    window.scrollTo({ top: target, left: 0, behavior: 'instant' });
    return {
      found: true,
      selector,
      matchedSelector,
      target,
      before: { top: rect.top, height: rect.height, scrollY: window.scrollY },
    };
  })()`);
  await sleep(1500);
  return result;
}

async function capturePage(cdp, file) {
  await screenshot(cdp, file);
  return path.relative(rootDir, file);
}

async function collectMeasurements(cdp, viewport) {
  return evaluate(cdp, `(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const rootVars = ['--ink-0','--ink-1','--ink-2','--ink-3','--line','--line-strong','--paper','--paper-dim','--paper-faint','--accent','--accent-hi','--accent-deep','--accent-ink','--font-display','--font-text','--font-serif','--font-mono','--step-hero','--step-display','--step-h2','--step-h3','--step-lead','--step-body','--step-small','--step-label','--side','--maxw','--gutter','--section-y','--header-h','--ease-out','--ease-in-out','--ease-soft','--dur-1','--dur-2','--dur-3','--dur-4']
      .map((name) => [name, rootStyle.getPropertyValue(name).trim()]);
    const styleOf = (element) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        text: (element.textContent ?? '').replace(/\\s+/g, ' ').trim().slice(0, 180),
        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, top: rect.top, bottom: rect.bottom },
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        fontStretch: style.fontStretch,
        lineHeight: style.lineHeight,
        letterSpacing: style.letterSpacing,
        color: style.color,
        background: style.backgroundColor,
        borderColor: style.borderTopColor,
        padding: [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].join(' '),
        margin: [style.marginTop, style.marginRight, style.marginBottom, style.marginLeft].join(' '),
        display: style.display,
        position: style.position,
      };
    };
    const selectors = {
      body: 'body',
      header: '.top',
      nav: '.top nav',
      hero: '.hero',
      heroStage: '.hero-stage',
      heroTitle: '.hero h1',
      heroCopy: '.hero-copy',
      heroPrimaryButton: '.hero-actions .button',
      techBar: '.tech-bar',
      work: '#work',
      workTitle: '#work .work-title',
      workCount: '#work .work-count-no',
      indexHead: '#work .index-head',
      indexRow: '#work .index-row a',
      indexName: '#work .index-name',
      project: '#work .project',
      projectTitle: '#work .project-title',
      projectDescription: '#work .project-description',
      automation: '#automation',
      automationTitle: '#automation h2',
      automationCard: '#automation article, #automation .auto-item, #automation .auto-card',
      about: '#about',
      aboutTitle: '#about h2',
      principle: '#about article, #about .principle',
      contact: '#contact',
      contactTitle: '#contact h2',
      contactCta: '#contact .contact-cta',
      footer: '.bottom',
    };
    const elements = Object.fromEntries(Object.entries(selectors).map(([key, selector]) => [key, styleOf(document.querySelector(selector))]));
    const sections = [...document.querySelectorAll('main section, footer, .tech-bar')].map((element) => {
      const rect = element.getBoundingClientRect();
      return {
        tag: element.tagName.toLowerCase(),
        id: element.id || null,
        className: typeof element.className === 'string' ? element.className : '',
        top: rect.top + window.scrollY,
        height: rect.height,
      };
    });
    const resources = performance.getEntriesByType('resource').map((entry) => ({
      name: entry.name,
      initiatorType: entry.initiatorType,
      transferSize: entry.transferSize,
      encodedBodySize: entry.encodedBodySize,
      decodedBodySize: entry.decodedBodySize,
      duration: Math.round(entry.duration),
    })).sort((a, b) => (b.transferSize || 0) - (a.transferSize || 0)).slice(0, 80);
    const navigation = performance.getEntriesByType('navigation')[0];
    return {
      capturedAt: new Date().toISOString(),
      url: location.href,
      title: document.title,
      lang: document.documentElement.lang,
      viewport,
      scrollY: window.scrollY,
      scrollHeight: document.documentElement.scrollHeight,
      coreReady: window.__coreReady === true,
      htmlClasses: document.documentElement.className,
      htmlDataset: { ...document.documentElement.dataset },
      rootVars: Object.fromEntries(rootVars),
      elements,
      sections,
      headings: [...document.querySelectorAll('h1,h2,h3')].map((element) => ({ level: element.tagName.toLowerCase(), text: (element.textContent ?? '').replace(/\\s+/g, ' ').trim().slice(0, 180) })),
      counts: {
        links: document.querySelectorAll('a').length,
        buttons: document.querySelectorAll('button').length,
        images: document.querySelectorAll('img').length,
        canvas: document.querySelectorAll('canvas').length,
        details: document.querySelectorAll('details').length,
        headings: document.querySelectorAll('h1,h2,h3,h4,h5,h6').length,
      },
      accessibilityScan: {
        imagesMissingAlt: [...document.querySelectorAll('img')].filter((image) => !image.hasAttribute('alt')).length,
        buttonsWithoutNames: [...document.querySelectorAll('button')].filter((button) => !(button.textContent ?? '').trim() && !button.getAttribute('aria-label')).length,
        linksWithoutNames: [...document.querySelectorAll('a')].filter((link) => !(link.textContent ?? '').trim() && !link.getAttribute('aria-label')).length,
        landmarks: [...document.querySelectorAll('header,main,footer,nav,section')].length,
      },
      performance: {
        navigation: navigation ? {
          type: navigation.type,
          domContentLoaded: Math.round(navigation.domContentLoadedEventEnd),
          load: Math.round(navigation.loadEventEnd),
          transferSize: navigation.transferSize,
          encodedBodySize: navigation.encodedBodySize,
          decodedBodySize: navigation.decodedBodySize,
        } : null,
        resourceCount: performance.getEntriesByType('resource').length,
        resources,
      },
    };
  })()`);
}

async function moveToSelector(cdp, selector) {
  const rect = await evaluate(cdp, `(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) return null;
    element.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    const rect = element.getBoundingClientRect();
    return { x: rect.left + Math.min(rect.width * 0.72, rect.width - 8), y: rect.top + rect.height / 2, width: rect.width, height: rect.height, viewportWidth: innerWidth, viewportHeight: innerHeight };
  })()`);
  if (!rect) return { found: false, selector };
  await sleep(100);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y });
  await sleep(900);
  return { found: true, selector, rect };
}

async function clickSelectorDirect(cdp, selector) {
  const rect = await evaluate(cdp, `(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) return null;
    element.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width, height: rect.height };
  })()`);
  if (!rect) return { found: false, selector };
  await sleep(100);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y });
  await sleep(60);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', buttons: 1, clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(700);
  return { found: true, selector, rect };
}

const manifest = {
  referenceUrl: url.href,
  requestedAt: nowIso(),
  viewports,
  captures: requestedCaptures,
  runs: [],
  notes: [
    'Read-only design-analysis capture of a public reference page.',
    'Screenshots and measurements are evidence only; no reference copy, assets, colours or code may be reused verbatim in Portfolio.',
  ],
};

for (const viewport of viewports) {
  const name = `${viewport.width}x${viewport.height}`;
  const viewportDir = path.join(outDir, name);
  fs.mkdirSync(viewportDir, { recursive: true });
  const browser = await launchChromium({
    name: `reference-${name}`,
    tmpDir: outDir,
    width: viewport.width,
    height: viewport.height,
  });
  const observations = createObservations(browser.cdp);
  const run = {
    viewport: name,
    captures: [],
    skipped: [],
    errors: [],
    observations,
  };
  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, viewport.width, viewport.height, viewport.mobile);
    await navigate(browser.cdp, url.href);
    try {
      await waitFor(browser.cdp, 'window.__coreReady === true', 'reference core ready', 10000);
    } catch (error) {
      run.errors.push(`core-ready wait: ${error.message}`);
    }
    try {
      await waitFor(browser.cdp, 'document.documentElement.classList.contains("fx-intro-done") || !document.documentElement.classList.contains("fx-intro")', 'reference intro completion', 26000);
    } catch (error) {
      run.errors.push(`intro-completion wait: ${error.message}`);
    }
    try {
      await waitFor(browser.cdp, '!document.querySelector(".hero-canvas") || document.querySelector(".hero-canvas").classList.contains("painted") || getComputedStyle(document.querySelector(".hero-fallback")).opacity !== "0"', 'hero visual readiness', 9000);
    } catch (error) {
      run.errors.push(`hero-readiness wait: ${error.message}`);
    }
    await sleep(1000);

    const captureOne = async (label) => {
      const file = path.join(viewportDir, `${label}.png`);
      const relative = await capturePage(browser.cdp, file);
      run.captures.push({ label, file: relative });
    };

    if (requestedCaptures.includes('top')) {
      await evaluate(browser.cdp, 'window.scrollTo({top:0,left:0,behavior:"instant"}), true');
      await sleep(900);
      await captureOne('top');
    }

    run.measurements = await collectMeasurements(browser.cdp, { width: viewport.width, height: viewport.height, mobile: viewport.mobile });
    fs.writeFileSync(path.join(viewportDir, 'measurements.json'), `${JSON.stringify(run.measurements, null, 2)}\n`);

    for (const capture of requestedCaptures) {
      if (capture === 'top') continue;
      if (capture === 'work-hover') {
        if (viewport.mobile) {
          run.skipped.push({ capture, reason: 'hover capture is desktop-only' });
          continue;
        }
        await scrollCaptureTarget(browser.cdp, '#work .work-index, #work');
        const hover = await moveToSelector(browser.cdp, '#work .index-row a');
        if (!hover.found) {
          run.skipped.push({ capture, reason: 'index row not found' });
          continue;
        }
        await captureOne(capture);
        continue;
      }
      if (capture === 'project-detail') {
        await scrollCaptureTarget(browser.cdp, sectionSelectors[capture]);
        const opened = await clickSelectorDirect(browser.cdp, '#work .project summary');
        if (!opened.found) run.skipped.push({ capture, reason: 'project details summary not found; captured section state instead' });
        await captureOne(capture);
        continue;
      }
      if (capture === 'en-top') {
        await evaluate(browser.cdp, 'window.scrollTo({top:0,left:0,behavior:"instant"}), true');
        await sleep(400);
        const switched = await clickSelectorDirect(browser.cdp, '[data-lang-option="en"]');
        if (!switched.found) {
          run.skipped.push({ capture, reason: 'English language control not found' });
          continue;
        }
        await sleep(800);
        await captureOne(capture);
        continue;
      }
      const selector = sectionSelectors[capture];
      if (!selector) {
        run.skipped.push({ capture, reason: 'no capture selector registered' });
        continue;
      }
      const target = await scrollCaptureTarget(browser.cdp, selector);
      if (!target.found) {
        run.skipped.push({ capture, reason: `selector not found: ${selector}` });
        continue;
      }
      await captureOne(capture);
    }
  } catch (error) {
    run.errors.push(error instanceof Error ? error.message : String(error));
  } finally {
    run.browser = {
      version: browser.browserVersion,
      chromiumBin: browser.chromiumBin,
      stderrTail: browser.stderr().slice(-1600),
    };
    await browser.close();
  }
  fs.writeFileSync(path.join(viewportDir, 'observations.json'), `${JSON.stringify(observations, null, 2)}\n`);
  manifest.runs.push(run);
}

manifest.finishedAt = nowIso();
fs.writeFileSync(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify({ outDir: path.relative(rootDir, outDir), runs: manifest.runs.map((run) => ({ viewport: run.viewport, captures: run.captures.length, skipped: run.skipped.length, errors: run.errors })) }, null, 2));

if (manifest.runs.some((run) => run.errors.length || run.captures.length === 0)) {
  process.exitCode = 1;
}
