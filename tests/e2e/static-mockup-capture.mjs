#!/usr/bin/env node
/*
 * Static mockup capture helper for design-option evidence.
 * Captures committed static HTML pages from a locally served exact commit.
 * Artifacts are written only to .tmp/mockup-capture.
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
const outDir = process.env.MOCKUP_OUT
  ? path.resolve(rootDir, process.env.MOCKUP_OUT)
  : path.join(rootDir, '.tmp', 'mockup-capture');

const baseUrl = new URL(process.env.MOCKUP_BASE_URL ?? 'http://127.0.0.1:4173/');
if (baseUrl.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(baseUrl.hostname)) {
  throw new Error(`MOCKUP_BASE_URL must be a local http URL, got ${baseUrl.href}`);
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

function parsePages(value) {
  const pages = value.split(',').map((item) => item.trim()).filter(Boolean);
  if (!pages.length) throw new Error('At least one mockup page is required');
  return [...new Set(pages)].map((page) => {
    if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*\.html$/.test(page) || page.includes('..') || page.startsWith('/')) {
      throw new Error(`Invalid mockup page path “${page}”`);
    }
    return page;
  });
}

const viewports = parseViewports(process.env.MOCKUP_VIEWPORTS ?? '1440x900,390x844');
const pages = parsePages(process.env.MOCKUP_PAGES ?? 'design-options/index.html');
const sourceSha = process.env.MOCKUP_SOURCE_SHA ?? null;
fs.mkdirSync(outDir, { recursive: true });

function labelForPage(page) {
  return page.replace(/\.html$/, '').replace(/[^A-Za-z0-9._-]+/g, '-');
}

const manifest = {
  baseUrl: baseUrl.href,
  sourceSha,
  requestedAt: nowIso(),
  viewports,
  pages,
  runs: [],
};

for (const viewport of viewports) {
  const viewportName = `${viewport.width}x${viewport.height}`;
  const browser = await launchChromium({
    name: `mockup-${viewportName}`,
    tmpDir: outDir,
    width: viewport.width,
    height: viewport.height,
  });
  const observations = createObservations(browser.cdp);
  const run = {
    viewport: viewportName,
    pages: [],
    errors: [],
    observations,
  };
  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, viewport.width, viewport.height, viewport.mobile);
    for (const page of pages) {
      const pageUrl = new URL(page, baseUrl).href;
      const label = `${labelForPage(page)}-${viewportName}`;
      const file = path.join(outDir, `${label}.png`);
      try {
        await navigate(browser.cdp, pageUrl);
        try {
          await waitFor(browser.cdp, 'document.fonts ? document.fonts.status === "loaded" : true', 'mockup fonts', 5000);
        } catch {
          // Font waiting is best-effort for static mockups; capture evidence anyway.
        }
        await sleep(700);
        await screenshot(browser.cdp, file);
        const meta = await evaluate(browser.cdp, `(() => ({
          title: document.title,
          lang: document.documentElement.lang,
          scrollWidth: document.documentElement.scrollWidth,
          scrollHeight: document.documentElement.scrollHeight,
          viewportWidth: innerWidth,
          viewportHeight: innerHeight,
          bodyText: document.body?.innerText?.replace(/\\s+/g, ' ').trim().slice(0, 500) ?? '',
        }))()`);
        run.pages.push({ page, url: pageUrl, file: path.relative(rootDir, file), meta });
      } catch (error) {
        run.errors.push(`${page}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } finally {
    run.browser = {
      version: browser.browserVersion,
      chromiumBin: browser.chromiumBin,
      stderrTail: browser.stderr().slice(-1200),
    };
    await browser.close();
  }
  manifest.runs.push(run);
}

manifest.finishedAt = nowIso();
fs.writeFileSync(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify({
  outDir: path.relative(rootDir, outDir),
  pages: manifest.runs.flatMap((run) => run.pages.map((page) => page.file)),
  errors: manifest.runs.flatMap((run) => run.errors),
}, null, 2));

if (manifest.runs.some((run) => run.errors.length) || manifest.runs.every((run) => run.pages.length === 0)) {
  process.exitCode = 1;
}
