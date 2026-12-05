#!/usr/bin/env node
/*
 * Production end-to-end checks for the close-reference cinematic Portfolio.
 * The suite is intentionally black-box at runtime but strict about the shared
 * DOM contract in src/content/cinematic.ts. It can target any production-like
 * URL through PORTFOLIO_URL; the default is the local Vite preview.
 *
 * Prerequisite: npm run preview -- --port 4173
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  attempt,
  clickPoint,
  clickSelector,
  contrastRatio,
  createObservations,
  dispatchWheel,
  evaluate,
  focusSnapshot,
  launchChromium,
  navigate,
  nowIso,
  preparePage,
  pressKey,
  record,
  screenshot,
  setViewport,
  sleep,
  waitFor,
} from './cdp-lib.mjs';

const __filename = fileURLToPath(import.meta.url);
const e2eDir = path.dirname(__filename);
const rootDir = path.resolve(e2eDir, '../..');
const tmpDir = path.join(rootDir, '.tmp');
const evidenceDir = path.join(tmpDir, 'cinematic-e2e-evidence');
const reportPath = path.join(tmpDir, 'cinematic-e2e-report.json');
const matrixPath = path.join(e2eDir, 'close-reference-test-matrix.md');
const appUrl = process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:4173/Portfolio/';

fs.mkdirSync(evidenceDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

const expectedChapters = [
  { id: 'boot', order: 1, totalOrderLabel: '01 / 08' },
  { id: 'blueprint', order: 2, totalOrderLabel: '02 / 08' },
  { id: 'hero', order: 3, totalOrderLabel: '03 / 08' },
  { id: 'project-index', order: 4, totalOrderLabel: '04 / 08' },
  { id: 'project-feature', order: 5, totalOrderLabel: '05 / 08' },
  { id: 'automation', order: 6, totalOrderLabel: '06 / 08' },
  { id: 'systems', order: 7, totalOrderLabel: '07 / 08' },
  { id: 'contact', order: 8, totalOrderLabel: '08 / 08' },
];

const expectedProjects = [
  { id: 'control-desk', order: 1, name: 'Control Desk', technologies: ['TypeScript', 'Node.js', 'SQLite', 'React', 'MCP'] },
  { id: 'duosync', order: 2, name: 'DuoSync', technologies: ['Next.js', 'React', 'TypeScript', 'AI agents', 'Tailscale'] },
  { id: 'reel-desk', order: 3, name: 'Reel Desk', technologies: ['Python', 'React', 'FFmpeg', 'YouTube API', 'TikTok API'] },
  { id: 'ielts-tutor', order: 4, name: 'IELTS Tutor', technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'] },
  { id: 'lexinote', order: 5, name: 'LexiNote', technologies: ['Electron', 'React', 'TypeScript', 'Markdown/JSON', 'TTS'] },
  { id: 'dynamic-taskbar', order: 6, name: 'Dynamic Taskbar', technologies: ['Quickshell', 'QML', 'Wayland', 'Omarchy'] },
];

function validateHarnessAgainstSourceContract() {
  const contractPath = path.join(rootDir, 'src/content/cinematic.ts');
  const source = fs.readFileSync(contractPath, 'utf8');
  const sourceIds = [...source.matchAll(/^\s+id: '([^']+)',$/gm)].map((match) => match[1]);
  const expectedIds = expectedChapters.map((chapter) => chapter.id);
  if (JSON.stringify(sourceIds) !== JSON.stringify(expectedIds)) {
    throw new Error(`Harness chapter contract is out of sync with src/content/cinematic.ts: source=${sourceIds.join(',')} harness=${expectedIds.join(',')}`);
  }
  for (const [key, selector] of Object.entries({
    shell: '[data-cinematic-shell]',
    chapter: '[data-cinematic-chapter]',
    hudTop: '[data-hud-top]',
    hudBottom: '[data-hud-bottom]',
    skipIntro: '[data-skip-intro]',
    projectCard: '[data-project-card]',
    projectFeature: '[data-project-feature]',
    automationFlow: '[data-automation-flow]',
    systemLedger: '[data-system-ledger]',
  })) {
    if (!source.includes(selector)) throw new Error(`Harness DOM contract ${key}=${selector} is missing from src/content/cinematic.ts`);
  }
}

validateHarnessAgainstSourceContract();

const domSnapshotExpression = String.raw`(() => {
  const norm = (value) => (value ?? '').replace(/\s+/g, ' ').trim();
  const number = (value) => Math.round(value * 100) / 100;
  const rectOf = (element) => {
    const rect = element.getBoundingClientRect();
    return {
      left: number(rect.left),
      top: number(rect.top),
      right: number(rect.right),
      bottom: number(rect.bottom),
      width: number(rect.width),
      height: number(rect.height),
      documentTop: number(rect.top + window.scrollY),
      documentBottom: number(rect.bottom + window.scrollY),
      area: number(rect.width * rect.height),
    };
  };
  const visibleEnough = (element, rect) => {
    const style = getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  };
  const viewportOverlap = (rect) => {
    if (rect.width === 0 || rect.height === 0) return 0;
    const overlap = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0)) *
      Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
    const visibleBox = Math.min(rect.width, window.innerWidth) * Math.min(rect.height, window.innerHeight);
    return number(overlap / Math.max(visibleBox, 1));
  };
  const chapterKeyOf = (element) => norm(element?.getAttribute('data-cinematic-chapter'));
  const chapterElements = [...document.querySelectorAll('[data-cinematic-chapter]')];
  const chapters = chapterElements.map((element, index) => {
    const rect = rectOf(element);
    const style = getComputedStyle(element);
    const overlap = viewportOverlap(rect);
    return {
      index,
      key: chapterKeyOf(element),
      id: element.id || null,
      text: norm(element.textContent).slice(0, 1400),
      ariaLabel: element.getAttribute('aria-label'),
      rect,
      overlap,
      layout: rect.width > 0 && rect.height > 0,
      visible: visibleEnough(element, rect) && overlap > 0,
      opacity: style.opacity,
      pointerEvents: style.pointerEvents,
      position: style.position,
      centerInViewport: rect.top <= window.innerHeight / 2 && rect.bottom >= window.innerHeight / 2,
    };
  });
  const activeChapter = chapters
    .filter((chapter) => chapter.layout && chapter.opacity !== '0')
    .sort((a, b) => b.overlap - a.overlap)[0] ?? null;
  const closestChapterKey = (element) => chapterKeyOf(element.closest('[data-cinematic-chapter]'));

  const hudSnapshot = (selector) => {
    const elements = [...document.querySelectorAll(selector)];
    const first = elements[0];
    const firstRect = first ? rectOf(first) : null;
    const visibleCount = elements.filter((element) => visibleEnough(element, rectOf(element))).length;
    const controlText = elements.map((element) => [
      norm(element.textContent),
      ...[...element.querySelectorAll('[aria-label], [title]')].map((child) => norm(child.getAttribute('aria-label') ?? child.getAttribute('title'))),
    ].join(' ')).join(' ');
    return {
      count: elements.length,
      visibleCount,
      text: norm(controlText).slice(0, 1200),
      first: first ? {
        ...firstRect,
        position: getComputedStyle(first).position,
        display: getComputedStyle(first).display,
        visibility: getComputedStyle(first).visibility,
        opacity: getComputedStyle(first).opacity,
        zIndex: getComputedStyle(first).zIndex,
        backgroundColor: getComputedStyle(first).backgroundColor,
        color: getComputedStyle(first).color,
      } : null,
    };
  };

  const elementSummary = (element, index) => {
    const rect = rectOf(element);
    const style = getComputedStyle(element);
    const className = typeof element.className === 'string' ? element.className : '';
    return {
      index,
      tag: element.tagName.toLowerCase(),
      text: norm(element.textContent).slice(0, 900),
      ariaLabel: element.getAttribute('aria-label'),
      chapterKey: closestChapterKey(element),
      rect,
      layout: rect.width > 0 && rect.height > 0,
      visible: visibleEnough(element, rect) && rect.bottom >= 0 && rect.top <= window.innerHeight,
      disabled: Boolean(element.disabled),
      tabIndex: element.tabIndex,
      role: element.getAttribute('role'),
      ariaSelected: element.getAttribute('aria-selected'),
      ariaExpanded: element.getAttribute('aria-expanded'),
      ariaCurrent: element.getAttribute('aria-current'),
      className: className.slice(0, 240),
      selected: element.getAttribute('aria-selected') === 'true' || element.getAttribute('data-active') === 'true' || /(?:^|\s)(is-active|active|selected|is-selected|open|is-open)(?:\s|$)/.test(className),
      focusable: element.matches('button, a[href], [tabindex]:not([tabindex="-1"])') || Boolean(element.querySelector('button, a[href], [tabindex]:not([tabindex="-1"])')),
      opacity: style.opacity,
    };
  };

  const fragmentSummary = (container) => {
    if (!container) return [];
    return [...container.querySelectorAll('*')]
      .map((element) => {
        const rect = rectOf(element);
        const text = norm(element.textContent);
        return {
          tag: element.tagName.toLowerCase(),
          text: text.slice(0, 180),
          textLength: text.length,
          x: number(rect.left + rect.width / 2),
          y: number(rect.top + rect.height / 2),
          width: rect.width,
          height: rect.height,
          visible: visibleEnough(element, rect),
        };
      })
      .filter((item) => item.textLength >= 2 && item.textLength <= 180 && item.width >= 3 && item.height >= 3)
      .sort((a, b) => a.textLength - b.textLength)
      .slice(0, 180);
  };

  const containerSummary = (selector) => {
    const elements = [...document.querySelectorAll(selector)];
    const first = elements[0];
    const firstRect = first ? rectOf(first) : null;
    const visible = Boolean(first && visibleEnough(first, firstRect) && viewportOverlap(firstRect) > 0);
    return {
      count: elements.length,
      visible,
      rect: firstRect,
      overlap: firstRect ? viewportOverlap(firstRect) : 0,
      text: first ? norm(first.textContent).slice(0, 5000) : '',
      visibleText: first ? norm(first.innerText).slice(0, 5000) : '',
      chapterKey: first ? closestChapterKey(first) : null,
      childElementCount: first ? first.querySelectorAll('*').length : 0,
      rowLikeCount: first ? first.querySelectorAll('li, article, tr, [role="row"], [data-system-row], .ledger-row, .system-row, .archive-row').length : 0,
      directChildCount: first ? [...first.children].filter((child) => norm(child.textContent).length > 0).length : 0,
      focusableCount: first ? first.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])').length : 0,
      selectionText: first ? [...first.querySelectorAll('[aria-selected="true"], .is-active, .active, .selected, [data-active="true"]')].map((element) => norm(element.textContent).slice(0, 240)).join(' | ') : '',
      fragments: fragmentSummary(first),
    };
  };

  const smallTargetElements = new Set();
  for (const element of document.querySelectorAll('button, [role="button"], [data-skip-intro], [data-project-card], nav a, [data-system-ledger] a, [data-system-ledger] button, [data-cinematic-chapter="contact"] a')) {
    smallTargetElements.add(element);
  }
  for (const card of document.querySelectorAll('[data-project-card]')) {
    for (const control of card.querySelectorAll('button, a[href], [role="button"]')) smallTargetElements.add(control);
  }
  const smallTargets = [...smallTargetElements]
    .filter((element) => {
      const rect = element.getBoundingClientRect();
      if (!visibleEnough(element, rectOf(element))) return false;
      const style = getComputedStyle(element);
      if (element.tagName.toLowerCase() === 'a' && style.display === 'inline') return false;
      if (element.disabled) return false;
      return rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44);
    })
    .slice(0, 16)
    .map((element) => ({
      tag: element.tagName.toLowerCase(),
      text: norm(element.textContent).slice(0, 90),
      ariaLabel: element.getAttribute('aria-label'),
      width: number(element.getBoundingClientRect().width),
      height: number(element.getBoundingClientRect().height),
      chapterKey: closestChapterKey(element),
    }));

  const offenders = [...document.querySelectorAll('body *')]
    .filter((element) => {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
      return rect.right > window.innerWidth + 1 || rect.left < -1;
    })
    .slice(0, 12)
    .map((element) => {
      const rect = element.getBoundingClientRect();
      return {
        tag: element.tagName.toLowerCase(),
        className: typeof element.className === 'string' ? element.className.slice(0, 120) : '',
        left: number(rect.left),
        right: number(rect.right),
        width: number(rect.width),
      };
    });

  const maxFontInChapter = (key) => {
    const chapter = chapterElements.find((element) => chapterKeyOf(element) === key);
    if (!chapter) return 0;
    return Math.max(0, ...[...chapter.querySelectorAll('h1, h2, h3, [role="heading"]')]
      .map((element) => Number.parseFloat(getComputedStyle(element).fontSize) || 0));
  };

  const projectFeatures = [...document.querySelectorAll('[data-project-feature]')].map((element, index) => {
    const summary = elementSummary(element, index);
    const visualCandidates = [...element.querySelectorAll('canvas, svg, img, picture, video, div, article, span')]
      .filter((child) => {
        const rect = child.getBoundingClientRect();
        if (rect.width * rect.height < 1200) return false;
        const text = norm(child.textContent);
        const textOnlyLeaf = child.children.length === 0 && text.length > 0;
        return !textOnlyLeaf;
      }).length;
    return { ...summary, visualCandidates };
  });

  const skipElements = [...document.querySelectorAll('[data-skip-intro]')];
  const skip = {
    count: skipElements.length,
    visibleCount: skipElements.filter((element) => {
      const rect = rectOf(element);
      return visibleEnough(element, rect) && rect.bottom >= 0 && rect.top <= window.innerHeight;
    }).length,
    disabledCount: skipElements.filter((element) => Boolean(element.disabled) || element.getAttribute('aria-disabled') === 'true').length,
    text: skipElements.map((element) => norm(element.textContent) || norm(element.getAttribute('aria-label'))).join(' | '),
  };

  const contactChapter = chapterElements.find((element) => chapterKeyOf(element) === 'contact');
  const contactRoot = contactChapter ?? document.querySelector('.about-closing') ?? document.body;
  const canvases = [...document.querySelectorAll('canvas')].map((element) => {
    const rect = rectOf(element);
    return {
      rect,
      visible: visibleEnough(element, rect) && rect.bottom >= 0 && rect.top <= window.innerHeight,
      ariaLabel: element.getAttribute('aria-label'),
    };
  });

  return {
    title: document.title,
    url: location.href,
    hash: location.hash,
    h1Count: document.querySelectorAll('h1').length,
    h1: norm(document.querySelector('h1')?.textContent),
    bodyText: norm(document.body.innerText).slice(0, 24000),
    shellCount: document.querySelectorAll('[data-cinematic-shell]').length,
    chapterCount: chapterElements.length,
    chapters,
    activeChapter,
    hudTop: hudSnapshot('[data-hud-top]'),
    hudBottom: hudSnapshot('[data-hud-bottom]'),
    skip,
    projectCards: [...document.querySelectorAll('[data-project-card]')].map(elementSummary).slice(0, 18),
    projectFeatures,
    automation: containerSummary('[data-automation-flow]'),
    ledger: containerSummary('[data-system-ledger]'),
    contactLinks: [...contactRoot.querySelectorAll('a')].map((link) => ({
      text: norm(link.textContent),
      href: link.href,
      target: link.target,
      ariaLabel: link.getAttribute('aria-label'),
    })),
    staticMode: Boolean(document.querySelector('.static-exhibition')),
    staticProjectCount: document.querySelectorAll('.static-project').length,
    staticStepCount: document.querySelectorAll('.static-machine-steps > li').length,
    staticIoCount: document.querySelectorAll('.static-io').length,
    portraitAssetCount: document.querySelectorAll('img[src*="dang-tuan-kiet"], source[srcset*="dang-tuan-kiet"]').length,
    visualizationNoteCount: [...document.querySelectorAll('.visualization-note')].filter((element) => /mô phỏng|visualization/i.test(element.textContent ?? '')).length,
    semanticArchiveCount: document.querySelectorAll('.system-archive').length,
    canvasCount: canvases.length,
    visibleCanvasCount: canvases.filter((canvas) => canvas.visible).length,
    canvasAriaLabel: canvases[0]?.ariaLabel ?? null,
    typography: {
      heroMaxFont: number(maxFontInChapter('hero')),
      featureMaxFont: number(maxFontInChapter('project-feature')),
      bodyFont: getComputedStyle(document.body).fontFamily,
    },
    scroll: {
      y: Math.round(window.scrollY),
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      clientWidth: document.documentElement.clientWidth,
      clientHeight: document.documentElement.clientHeight,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      documentHeight: document.documentElement.scrollHeight,
      xOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
      offenders,
    },
    smallTargets,
  };
})()`;

const colorSnapshotExpression = String.raw`(() => {
  const entries = [];
  const addElement = (element, label) => {
    if (!element) return;
    const style = getComputedStyle(element);
    for (const [property, value] of [
      ['color', style.color],
      ['backgroundColor', style.backgroundColor],
      ['borderTopColor', style.borderTopColor],
      ['outlineColor', style.outlineColor],
      ['boxShadow', style.boxShadow],
    ]) {
      if (value && value !== 'none') entries.push({ label, property, value });
    }
  };
  addElement(document.body, 'body');
  for (const hud of document.querySelectorAll('[data-hud-top], [data-hud-bottom]')) {
    addElement(hud, 'hud');
    [...hud.querySelectorAll('*')].slice(0, 40).forEach((element) => addElement(element, 'hud-child'));
  }
  const hero = document.querySelector('[data-cinematic-chapter="hero"]');
  addElement(hero?.querySelector('h1, h2, [role="heading"]'), 'hero-heading');
  return {
    bodyBackground: getComputedStyle(document.body).backgroundColor,
    bodyText: getComputedStyle(document.body).color,
    hudBackground: getComputedStyle(document.querySelector('[data-hud-top]') ?? document.body).backgroundColor,
    hudText: getComputedStyle(document.querySelector('[data-hud-top]') ?? document.body).color,
    entries: entries.slice(0, 180),
    hasHud: Boolean(document.querySelector('[data-hud-top], [data-hud-bottom]')),
    fontFamily: getComputedStyle(document.body).fontFamily,
  };
})()`;

async function snapshot(cdp) {
  return evaluate(cdp, domSnapshotExpression);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function parseCssColor(color) {
  if (!color) return null;
  if (color === 'transparent') return { r: 0, g: 0, b: 0, alpha: 0 };
  const rgbMatch = /rgba?\(([^)]+)\)/.exec(color);
  if (rgbMatch) {
    const parts = rgbMatch[1].trim().split(/[\s,\/]+/).filter(Boolean).map(Number);
    if (parts.length >= 3 && parts.slice(0, 3).every(Number.isFinite)) {
      return { r: parts[0], g: parts[1], b: parts[2], alpha: Number.isFinite(parts[3]) ? parts[3] : 1 };
    }
  }
  const colorMatch = /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/.exec(color);
  if (colorMatch) {
    return {
      r: Number(colorMatch[1]) * 255,
      g: Number(colorMatch[2]) * 255,
      b: Number(colorMatch[3]) * 255,
      alpha: colorMatch[4] === undefined ? 1 : Number(colorMatch[4]),
    };
  }
  return null;
}

function cssRgb({ r, g, b }) {
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

function compositeColor(foreground, background) {
  const alpha = Math.min(Math.max(foreground.alpha, 0), 1);
  return {
    r: foreground.r * alpha + background.r * (1 - alpha),
    g: foreground.g * alpha + background.g * (1 - alpha),
    b: foreground.b * alpha + background.b * (1 - alpha),
    alpha: 1,
  };
}

function measuredContrast(foregroundColor, backgroundColor, backdropColor) {
  const foreground = parseCssColor(foregroundColor);
  const background = parseCssColor(backgroundColor);
  const backdrop = parseCssColor(backdropColor);
  if (!foreground || !background) return null;
  const effectiveBackground = background.alpha < 1 && backdrop ? compositeColor(background, backdrop) : background;
  return contrastRatio(cssRgb(foreground), cssRgb(effectiveBackground));
}

function analyzeColors(colors) {
  const problems = [];
  const bodyBackground = parseCssColor(colors.bodyBackground);
  if (!bodyBackground) {
    problems.push(`body background could not be measured: ${colors.bodyBackground}`);
  } else if (Math.max(bodyBackground.r, bodyBackground.g, bodyBackground.b) > 36) {
    problems.push(`body background is not true-black cinematic space: ${colors.bodyBackground}`);
  }

  const bodyContrast = measuredContrast(colors.bodyText, colors.bodyBackground, colors.bodyBackground);
  const hudContrast = colors.hasHud ? measuredContrast(colors.hudText, colors.hudBackground, colors.bodyBackground) : null;
  if (bodyContrast === null) problems.push('body text contrast could not be measured');
  else if (bodyContrast < 4.5) problems.push(`body text contrast ${bodyContrast}`);
  if (colors.hasHud) {
    if (hudContrast === null) problems.push('HUD text contrast could not be measured');
    else if (hudContrast < 4.5) problems.push(`HUD text contrast ${hudContrast}`);

    const greenSignal = colors.entries.some((entry) => {
      const parsed = parseCssColor(entry.value);
      return parsed && parsed.alpha > 0.15 && parsed.g >= 90 && parsed.g > parsed.r * 1.15 && parsed.g > parsed.b * 1.04;
    });
    if (!greenSignal) problems.push('no green signal colour measured in HUD instrumentation');
  }

  return {
    ok: problems.length === 0,
    problems,
    ratios: { bodyContrast, hudContrast },
    bodyBackground: colors.bodyBackground,
  };
}

function chapterRegex(chapter) {
  return new RegExp(`${String(chapter.order).padStart(2, '0')}\\s*/\\s*08`);
}

function normalizeText(text) {
  return (text ?? '').replace(/\s+/g, ' ').trim();
}

function assertResponsiveSafety(snap) {
  if (snap.scroll.xOverflow > 0) {
    throw new Error(`horizontal overflow ${snap.scroll.xOverflow}px; offenders ${JSON.stringify(snap.scroll.offenders)}`);
  }
  if (snap.smallTargets.length > 0) {
    throw new Error(`critical targets below 44px: ${JSON.stringify(snap.smallTargets)}`);
  }
}

function assertEightChapterContract(snap) {
  assert(snap.shellCount === 1, `expected exactly one cinematic shell, got ${snap.shellCount}`);
  assert(snap.chapterCount === 8, `expected exactly eight cinematic chapters, got ${snap.chapterCount}`);
  const actualKeys = snap.chapters.map((chapter) => chapter.key);
  const expectedKeys = expectedChapters.map((chapter) => chapter.id);
  assert(
    JSON.stringify(actualKeys) === JSON.stringify(expectedKeys),
    `chapter IDs/order mismatch: expected ${expectedKeys.join(' → ')}, got ${actualKeys.join(' → ')}`,
  );
  for (const chapter of snap.chapters.slice(1)) {
    assert(chapter.layout, `chapter ${chapter.key} has no layout box`);
  }
  assert(snap.h1Count === 1, `expected one stable document h1, got ${snap.h1Count}`);
  assert(snap.h1.includes('Daniel') || snap.bodyText.includes('Daniel'), `owner identity missing from h1/body: ${snap.h1}`);
  assert(!/lorem ipsum|placeholder|todo/i.test(snap.bodyText), 'placeholder copy found');
  assert(!/token|secret|api key|private customer/i.test(snap.bodyText), 'secret/private-like wording found in public copy');
  assert(!/phonh\.io\.vn/i.test(snap.bodyText) && !/\bPhong\b/.test(snap.bodyText), 'reference identity or URL copied into public copy');
  assert(snap.portraitAssetCount === 0, `portrait asset still used in cinematic DOM: ${snap.portraitAssetCount}`);
}

function assertHudGeometry(snap, width, height, mobile) {
  assert(snap.hudTop.count >= 1 && snap.hudBottom.count >= 1, `HUD missing: top=${snap.hudTop.count}, bottom=${snap.hudBottom.count}`);
  assert(snap.hudTop.visibleCount >= 1 && snap.hudBottom.visibleCount >= 1, 'HUD exists but is not visible');
  for (const [name, hud] of [['top', snap.hudTop], ['bottom', snap.hudBottom]]) {
    const box = hud.first;
    assert(box, `${name} HUD has no first box`);
    assert(box.position === 'fixed', `${name} HUD position is ${box.position}, not fixed`);
    assert(Math.abs(box.left) <= 2, `${name} HUD is inset horizontally: left=${box.left}`);
    const layoutViewportWidth = snap.scroll.clientWidth || snap.scroll.innerWidth || width;
    assert(box.width >= layoutViewportWidth - 3, `${name} HUD width ${box.width} does not span layout viewport ${layoutViewportWidth}`);
    assert(box.opacity !== '0' && box.visibility !== 'hidden', `${name} HUD is transparent/hidden`);
    const minHeight = mobile ? 40 : 56;
    const maxHeight = mobile ? 72 : 92;
    assert(box.height >= minHeight && box.height <= maxHeight, `${name} HUD height ${box.height}px outside ${minHeight}-${maxHeight}px band`);
    if (name === 'top') assert(Math.abs(box.top) <= 2, `top HUD is ${box.top}px away from viewport top`);
    else assert(Math.abs(box.bottom - height) <= 2, `bottom HUD bottom ${box.bottom} does not meet viewport height ${height}`);
  }
}

function introProgressed(before, after) {
  const scrollMoved = after.scroll.y > before.scroll.y + 45;
  const activeMoved = after.activeChapter?.key && after.activeChapter.key !== 'boot' && after.activeChapter.key !== before.activeChapter?.key;
  const nonBootVisible = after.chapters.some((chapter) => ['blueprint', 'hero'].includes(chapter.key) && chapter.visible && chapter.overlap >= 0.18);
  const skipRetired = after.skip.visibleCount === 0 || after.skip.disabledCount >= after.skip.count;
  return { progressed: scrollMoved || Boolean(activeMoved) || (nonBootVisible && skipRetired), scrollMoved, activeMoved: Boolean(activeMoved), nonBootVisible, skipRetired };
}

function journeyMoved(before, after) {
  return after.scroll.y > before.scroll.y + 100 || (after.activeChapter?.key && after.activeChapter.key !== before.activeChapter?.key);
}

async function capture(screenshots, cdp, label) {
  const filePath = path.join(evidenceDir, `${label}.png`);
  await screenshot(cdp, filePath);
  screenshots.push(path.relative(rootDir, filePath));
}

async function waitForCinematicShell(cdp, timeout = 10000) {
  await waitFor(
    cdp,
    'document.querySelectorAll("[data-cinematic-shell]").length === 1 && document.querySelectorAll("[data-cinematic-chapter]").length >= 1',
    'cinematic shell and chapter contract',
    timeout,
  );
  await evaluate(cdp, 'document.fonts ? document.fonts.ready.then(() => true) : true').catch(() => false);
}

async function waitForCinematicOrStaticExperience(cdp, timeout = 10000) {
  await waitFor(
    cdp,
    '(document.querySelectorAll("[data-cinematic-shell]").length === 1 && document.querySelectorAll("[data-cinematic-chapter]").length >= 1) || Boolean(document.querySelector(".static-exhibition"))',
    'cinematic shell or static fallback experience',
    timeout,
  );
  await evaluate(cdp, 'document.fonts ? document.fonts.ready.then(() => true) : true').catch(() => false);
}

function chapterSelector(key) {
  return `[data-cinematic-chapter="${key}"]`;
}

function chapterVisibleExpression(key, threshold = 0.12) {
  return `(() => {
    const element = document.querySelector(${JSON.stringify(chapterSelector(key))});
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    const overlapPixels = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0)) *
      Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
    const possible = Math.min(rect.width, window.innerWidth) * Math.min(rect.height, window.innerHeight);
    const overlap = overlapPixels / Math.max(possible, 1);
    const centerVisible = rect.top <= window.innerHeight / 2 && rect.bottom >= window.innerHeight / 2;
    return overlap >= ${threshold} || centerVisible;
  })()`;
}

async function scrollToChapter(cdp, key) {
  const found = await evaluate(cdp, `(() => {
    const element = document.querySelector(${JSON.stringify(chapterSelector(key))});
    if (!element) return false;
    const block = element.getBoundingClientRect().height < window.innerHeight * 0.9 ? 'center' : 'start';
    element.scrollIntoView({ block, inline: 'nearest', behavior: 'instant' });
    return true;
  })()`);
  if (!found) throw new Error(`chapter ${key} is missing`);
  await waitFor(cdp, chapterVisibleExpression(key), `chapter ${key} visible`, 4500);
  await sleep(350);
  return snapshot(cdp);
}

function selectorVisibleExpression(selector, threshold = 0.1) {
  return `(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    const overlapPixels = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0)) *
      Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
    const possible = Math.min(rect.width, window.innerWidth) * Math.min(rect.height, window.innerHeight);
    const overlap = overlapPixels / Math.max(possible, 1);
    const centerVisible = rect.top <= window.innerHeight / 2 && rect.bottom >= window.innerHeight / 2;
    return overlap >= ${threshold} || centerVisible;
  })()`;
}

async function scrollSelectorIntoView(cdp, selector, label) {
  const found = await evaluate(cdp, `(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) return false;
    element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    return true;
  })()`);
  if (!found) throw new Error(`${label} is missing for selector ${selector}`);
  await waitFor(cdp, selectorVisibleExpression(selector), `${label} visible`, 4500);
  await sleep(350);
  return snapshot(cdp);
}

async function testContractAndOpening(cdp, results, info, screenshots, label, width, height, mobile) {
  await attempt(results, `${label}:eight-chapter-dom-contract`, async () => {
    const snap = info.initial;
    assertEightChapterContract(snap);
    return { chapters: snap.chapters.map((chapter) => chapter.key), h1: snap.h1 };
  });

  await attempt(results, `${label}:fixed-cinematic-hud`, async () => {
    const snap = info.initial;
    assertHudGeometry(snap, width, height, mobile);
    const hudText = `${snap.hudTop.text} ${snap.hudBottom.text}`;
    assert(/\d{1,2}\s*:\s*\d{2}/.test(hudText), `HUD lacks a timer-like readout: ${hudText}`);
    assert(/(?:3d|webgl|canvas|motion)/i.test(hudText), `HUD lacks a 3D/motion status readout: ${hudText}`);
    assert(/(?:âm thanh|sound|audio|bỏ qua|skip)/i.test(hudText), `HUD lacks sound/skip instrumentation: ${hudText}`);
    return { top: snap.hudTop.first, bottom: snap.hudBottom.first, text: hudText };
  });

  await attempt(results, `${label}:cinematic-color-contrast`, async () => {
    if (!info.colorAnalysis.ok) throw new Error(info.colorAnalysis.problems.join('; '));
    return { colors: info.colors, ratios: info.colorAnalysis.ratios };
  });

  await attempt(results, `${label}:normal-path-has-3d-or-rich-visual-layer`, async () => {
    await waitFor(cdp, 'document.querySelectorAll("canvas").length > 0', 'normal-path WebGL canvas', 5000);
    const snap = await snapshot(cdp);
    if (snap.canvasCount < 1) {
      throw new Error(`normal cinematic path has no canvas/WebGL layer (visible=${snap.visibleCanvasCount}, total=${snap.canvasCount})`);
    }
    return { canvasCount: snap.canvasCount, visibleCanvasCount: snap.visibleCanvasCount, ariaLabel: snap.canvasAriaLabel };
  });

  await capture(screenshots, cdp, `${label}-01-boot-opening`);
}

async function testBootSkip(cdp, results, info, screenshots, label) {
  await attempt(results, `${label}:boot-skip-pointer-path`, async () => {
    const before = await snapshot(cdp);
    if (before.skip.visibleCount < 1) {
      throw new Error(`skip intro control is not visible in the boot path: count=${before.skip.count}, text=${before.skip.text}`);
    }
    await clickSelector(cdp, '[data-skip-intro]', 0, { scrollIntoView: false });
    await sleep(650);
    const afterClick = await snapshot(cdp);
    const focusAfterSkip = await focusSnapshot(cdp);
    if (focusAfterSkip && focusAfterSkip.tag !== 'body' && !focusAfterSkip.inViewport) {
      throw new Error(`skip activation immediately moved focus outside the viewport: ${JSON.stringify(focusAfterSkip)}`);
    }
    const beforeWheelY = afterClick.scroll.y;
    await dispatchWheel(cdp, { x: Math.round(info.width * 0.5), y: Math.round(info.height * 0.52), deltaY: 640 });
    await sleep(800);
    const after = await snapshot(cdp);
    const progress = introProgressed(afterClick, after);
    if (!progress.progressed) {
      throw new Error(`skip click did not unlock/progress the intro: beforeY=${beforeWheelY}, afterY=${after.scroll.y}, active=${after.activeChapter?.key}, progress=${JSON.stringify(progress)}`);
    }
    await capture(screenshots, cdp, `${label}-02-after-skip`);
    return { beforeY: beforeWheelY, afterY: after.scroll.y, activeChapter: after.activeChapter?.key, progress };
  });
}

async function testChapterJourney(cdp, results, info, screenshots, label, width, height, mobile) {
  const witnesses = {};
  for (const chapter of expectedChapters.slice(1)) {
    await attempt(results, `${label}:chapter-${chapter.id}`, async () => {
      const snap = await scrollToChapter(cdp, chapter.id);
      witnesses[chapter.id] = snap;
      const target = snap.chapters.find((item) => item.key === chapter.id);
      assert(target, `chapter ${chapter.id} missing after scroll`);
      assert(target.visible || target.centerInViewport, `chapter ${chapter.id} did not become materially visible: ${JSON.stringify(target.rect)} overlap=${target.overlap}`);
      const counterText = `${snap.hudTop.text} ${snap.hudBottom.text} ${target.text}`;
      assert(chapterRegex(chapter).test(counterText), `chapter ${chapter.id} lacks counter ${chapter.totalOrderLabel} in HUD or chapter text`);
      assertResponsiveSafety(snap);
      if (chapter.id === 'hero') {
        const minimumHeroFont = mobile ? 34 : 56;
        assert(snap.typography.heroMaxFont >= minimumHeroFont, `hero display font ${snap.typography.heroMaxFont}px below cinematic floor ${minimumHeroFont}px`);
      }
      if (chapter.id === 'blueprint') {
        assert(snap.visibleCanvasCount >= 1, `blueprint chapter has no visible canvas/WebGL layer (visible=${snap.visibleCanvasCount}, total=${snap.canvasCount})`);
      }
      await capture(screenshots, cdp, `${label}-chapter-${chapter.id}`);
      return { y: snap.scroll.y, active: snap.activeChapter?.key, overlap: target.overlap, counter: chapter.totalOrderLabel };
    });
  }

  await attempt(results, `${label}:hud-remains-pinned-across-journey`, async () => {
    const first = info.initial;
    const last = witnesses.contact ?? await scrollToChapter(cdp, 'contact');
    assertHudGeometry(last, width, height, mobile);
    const pairs = [
      ['top', first.hudTop.first, last.hudTop.first],
      ['bottom', first.hudBottom.first, last.hudBottom.first],
    ];
    for (const [name, before, after] of pairs) {
      assert(before && after, `${name} HUD missing in one witness`);
      assert(Math.abs(before.top - after.top) <= 2 && Math.abs(before.height - after.height) <= 2, `${name} HUD geometry drifted: ${JSON.stringify({ before, after })}`);
    }
    return {
      initialTop: first.hudTop.first,
      contactTop: last.hudTop.first,
      initialBottom: first.hudBottom.first,
      contactBottom: last.hudBottom.first,
    };
  });
}

function projectCardText(card) {
  return normalizeText(card?.text).toLowerCase();
}

async function scrollProjectCardIntoView(cdp, projectName) {
  const rect = await evaluate(cdp, `(() => {
    const needle = ${JSON.stringify(projectName.toLowerCase())};
    const card = [...document.querySelectorAll('[data-project-card]')]
      .find((element) => (element.textContent ?? '').replace(/\\s+/g, ' ').trim().toLowerCase().includes(needle) && element.getBoundingClientRect().width > 0);
    if (!card) return null;
    card.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const rect = card.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height,
      text: card.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    };
  })()`);
  if (!rect) throw new Error(`project card ${projectName} not found or not laid out`);
  if (rect.x < -2 || rect.x > rect.viewportWidth + 2 || rect.y < -2 || rect.y > rect.viewportHeight + 2) {
    throw new Error(`project card ${projectName} center outside viewport at ${Math.round(rect.x)},${Math.round(rect.y)}`);
  }
  await sleep(250);
  return rect;
}

function projectActivationEffect(before, after, projectName) {
  const effects = [];
  if (Math.abs(after.scroll.y - before.scroll.y) > 35) effects.push(`scroll ${before.scroll.y} → ${after.scroll.y}`);
  if (after.hash !== before.hash) effects.push(`hash ${before.hash || '(none)'} → ${after.hash || '(none)'}`);
  if (after.activeChapter?.key !== before.activeChapter?.key) effects.push(`chapter ${before.activeChapter?.key} → ${after.activeChapter?.key}`);
  const beforeFeatureText = before.projectFeatures.filter((feature) => feature.visible).map((feature) => feature.text).join(' ');
  const afterFeatureText = after.projectFeatures.filter((feature) => feature.visible).map((feature) => feature.text).join(' ');
  if (afterFeatureText.includes(projectName) && beforeFeatureText !== afterFeatureText) effects.push(`visible feature now names ${projectName}`);
  const beforeCard = before.projectCards.find((card) => projectCardText(card).includes(projectName.toLowerCase()));
  const afterCard = after.projectCards.find((card) => projectCardText(card).includes(projectName.toLowerCase()));
  if (!beforeCard?.selected && afterCard?.selected) effects.push('project card selected state changed');
  if (beforeCard?.ariaExpanded !== 'true' && afterCard?.ariaExpanded === 'true') effects.push('project card expanded');
  return { changed: effects.length > 0, effects };
}

async function testProjectIndexAndFeature(cdp, results, screenshots, label, mobile) {
  await attempt(results, `${label}:project-index-six-cards`, async () => {
    const snap = await scrollToChapter(cdp, 'project-index');
    const cards = snap.projectCards.filter((card) => card.layout && card.chapterKey === 'project-index');
    assert(cards.length === expectedProjects.length, `expected six laid-out project cards inside project-index, got ${cards.length} (DOM total ${snap.projectCards.length})`);
    const actualNames = cards.map((card) => expectedProjects.find((project) => projectCardText(card).includes(project.name.toLowerCase()))?.name ?? null);
    const expectedNames = expectedProjects.map((project) => project.name);
    assert(JSON.stringify(actualNames) === JSON.stringify(expectedNames), `project card order/name mismatch: expected ${expectedNames.join(' → ')}, got ${actualNames.join(' → ')}`);
    assertResponsiveSafety(snap);
    return { names: actualNames, count: cards.length, totalProjectCardAttributes: snap.projectCards.length };
  });

  await attempt(results, `${label}:project-feature-cinematic-scene`, async () => {
    const snap = await scrollToChapter(cdp, 'project-feature');
    const visibleFeatures = snap.projectFeatures.filter((feature) => feature.visible);
    assert(visibleFeatures.length >= 1, `no visible project feature scene: total=${snap.projectFeatures.length}`);
    const largest = visibleFeatures.reduce((best, feature) => feature.rect.area > (best?.rect.area ?? 0) ? feature : best, null);
    const viewportArea = snap.scroll.innerWidth * snap.scroll.innerHeight;
    assert(largest.rect.area / viewportArea >= 0.34, `largest visible project feature covers only ${Math.round(largest.rect.area / viewportArea * 100)}% of viewport`);
    assert(largest.visualCandidates >= 1, `project feature has no substantial non-text visual candidate`);
    const minimumFeatureFont = mobile ? 30 : 42;
    assert(snap.typography.featureMaxFont >= minimumFeatureFont, `project feature display font ${snap.typography.featureMaxFont}px below floor ${minimumFeatureFont}px`);
    assertResponsiveSafety(snap);
    await capture(screenshots, cdp, `${label}-project-feature-detail`);
    return { featureCount: snap.projectFeatures.length, areaRatio: largest.rect.area / viewportArea, visualCandidates: largest.visualCandidates, featureFont: snap.typography.featureMaxFont };
  });
}

async function testProjectInteractions(cdp, results, screenshots, label) {
  await attempt(results, `${label}:project-card-pointer-interaction`, async () => {
    await scrollToChapter(cdp, 'project-index');
    const rect = await scrollProjectCardIntoView(cdp, 'DuoSync');
    const before = await snapshot(cdp);
    await clickPoint(cdp, rect.x, rect.y);
    await sleep(850);
    const after = await snapshot(cdp);
    const effect = projectActivationEffect(before, after, 'DuoSync');
    if (!effect.changed) throw new Error(`clicking the DuoSync project card produced no visible effect: ${JSON.stringify({ beforeY: before.scroll.y, afterY: after.scroll.y, active: after.activeChapter?.key })}`);
    assertResponsiveSafety(after);
    await capture(screenshots, cdp, `${label}-project-card-duosync-activated`);
    return effect;
  });

  await attempt(results, `${label}:project-card-keyboard-interaction`, async () => {
    await scrollToChapter(cdp, 'project-index');
    const focusResult = await evaluate(cdp, `(() => {
      const needle = 'control desk';
      const card = [...document.querySelectorAll('[data-project-card]')]
        .find((element) => (element.textContent ?? '').replace(/\\s+/g, ' ').trim().toLowerCase().includes(needle) && element.getBoundingClientRect().width > 0);
      if (!card) return null;
      const target = card.matches('button, a[href], [tabindex]:not([tabindex="-1"])')
        ? card
        : card.querySelector('button, a[href], [tabindex]:not([tabindex="-1"])');
      if (!target) return { focused: false, reason: 'card has no focusable host or descendant' };
      target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      target.focus();
      const rect = target.getBoundingClientRect();
      return {
        focused: document.activeElement === target,
        tag: target.tagName.toLowerCase(),
        text: target.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 160) ?? '',
        tabIndex: target.tabIndex,
        inViewport: rect.bottom >= 0 && rect.top <= window.innerHeight,
      };
    })()`);
    if (!focusResult?.focused) throw new Error(`Control Desk project card is not keyboard focusable: ${JSON.stringify(focusResult)}`);
    await sleep(350);
    const before = await snapshot(cdp);
    await pressKey(cdp, 'Enter');
    await sleep(850);
    const after = await snapshot(cdp);
    const effect = projectActivationEffect(before, after, 'Control Desk');
    if (!effect.changed) throw new Error(`pressing Enter on the focused Control Desk card produced no visible effect: ${JSON.stringify(focusResult)}`);
    const focus = await focusSnapshot(cdp);
    if (focus && focus.tag !== 'body' && !focus.inViewport) throw new Error(`keyboard card activation left focus invisible: ${JSON.stringify(focus)}`);
    await capture(screenshots, cdp, `${label}-project-card-control-keyboard`);
    return { focusResult, effect };
  });
}

function findFlowFragment(fragments, kind) {
  const lowered = fragments.map((fragment) => ({ ...fragment, lower: fragment.text.toLowerCase() }));
  const matchers = {
    input: (text) => text.includes('đầu vào') || /(?:^|\s)(vào|input)(?:\s|$)/i.test(text),
    process: (text) => text.includes('xử lý') || text.includes('agent') || /(?:^|\s)(process|xử lí)(?:\s|$)/i.test(text),
    output: (text) => text.includes('kết quả') || text.includes('đầu ra') || /(?:^|\s)(ra|output)(?:\s|$)/i.test(text),
  };
  return lowered.filter((fragment) => matchers[kind](fragment.lower)).sort((a, b) => a.textLength - b.textLength)[0] ?? null;
}

async function testAutomationFlow(cdp, results, screenshots, label) {
  await attempt(results, `${label}:automation-flow-input-process-output`, async () => {
    const snap = await scrollToChapter(cdp, 'automation');
    const flow = snap.automation;
    assert(flow.count === 1, `expected one automation flow, got ${flow.count}`);
    assert(flow.visible, 'automation flow exists but is not visible after entering the automation chapter');
    assert(flow.chapterKey === 'automation', `automation flow is in chapter ${flow.chapterKey}, not automation`);
    const input = findFlowFragment(flow.fragments, 'input');
    const process = findFlowFragment(flow.fragments, 'process');
    const output = findFlowFragment(flow.fragments, 'output');
    const missing = [input ? null : 'input', process ? null : 'process', output ? null : 'output'].filter(Boolean);
    assert(missing.length === 0, `automation flow lacks ${missing.join('/')} vocabulary; shortest fragments=${JSON.stringify(flow.fragments.slice(0, 18))}`);
    const horizontal = input.x < process.x && process.x < output.x;
    const vertical = input.y < process.y && process.y < output.y;
    assert(horizontal || vertical, `automation nodes are not ordered input → process → output horizontally or vertically: ${JSON.stringify({ input, process, output })}`);
    const distinctSteps = new Set([input.text, process.text, output.text]).size;
    assert(distinctSteps >= 3 && flow.childElementCount >= 3, `automation flow lacks three distinguishable nodes/steps: children=${flow.childElementCount}`);
    assertResponsiveSafety(snap);
    await capture(screenshots, cdp, `${label}-automation-flow-detail`);
    return { input, process, output, direction: horizontal ? 'horizontal' : 'vertical' };
  });
}

async function scrollLedgerControlIntoView(cdp) {
  const rect = await evaluate(cdp, `(() => {
    const ledger = document.querySelector('[data-system-ledger]');
    if (!ledger) return null;
    const controls = [...ledger.querySelectorAll('button, a[href], [role="button"], [tabindex]:not([tabindex="-1"])')]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
      });
    const control = controls.find((element) => (element.textContent ?? '').includes('DuoSync') && element.getAttribute('aria-selected') !== 'true') ?? controls.find((element) => element.getAttribute('aria-selected') !== 'true') ?? controls[0];
    if (!control) return null;
    control.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const rect = control.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height,
      text: control.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 180) ?? '',
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    };
  })()`);
  if (!rect) throw new Error('system ledger has no visible focusable/clickable control');
  if (rect.x < -2 || rect.x > rect.viewportWidth + 2 || rect.y < -2 || rect.y > rect.viewportHeight + 2) {
    throw new Error(`ledger control center outside viewport at ${Math.round(rect.x)},${Math.round(rect.y)}`);
  }
  await sleep(250);
  return rect;
}

function ledgerEffect(before, after) {
  const effects = [];
  if (Math.abs(after.scroll.y - before.scroll.y) > 35) effects.push(`scroll ${before.scroll.y} → ${after.scroll.y}`);
  if (after.hash !== before.hash) effects.push(`hash ${before.hash || '(none)'} → ${after.hash || '(none)'}`);
  if (after.activeChapter?.key !== before.activeChapter?.key) effects.push(`chapter ${before.activeChapter?.key} → ${after.activeChapter?.key}`);
  if (after.ledger.visibleText !== before.ledger.visibleText) effects.push('visible ledger/detail text changed');
  if (after.ledger.selectionText !== before.ledger.selectionText) effects.push(`selection ${before.ledger.selectionText || '(none)'} → ${after.ledger.selectionText || '(none)'}`);
  return { changed: effects.length > 0, effects };
}

function validateContactLinks(links) {
  const mail = links.find((link) => link.href.startsWith('mailto:'));
  const github = links.find((link) => link.href.replace(/\/$/, '') === 'https://github.com/danielll08');
  const cv = links.find((link) => link.href.includes('/Portfolio/assets/cv-dang-tuan-kiet.pdf') || link.href.endsWith('/assets/cv-dang-tuan-kiet.pdf'));
  assert(mail?.href.includes('dangtuankiet1121008@gmail.com'), `wrong or missing email link: ${JSON.stringify(mail)}`);
  assert(github, `wrong or missing GitHub link: ${JSON.stringify(links)}`);
  assert(cv, `wrong or missing CV link: ${JSON.stringify(links)}`);
  return { mail, github, cv };
}

async function testSystemsAndContact(cdp, results, screenshots, label) {
  await attempt(results, `${label}:system-ledger-six-project-index`, async () => {
    const snap = await scrollToChapter(cdp, 'systems');
    const ledger = snap.ledger;
    assert(ledger.count === 1, `expected one system ledger, got ${ledger.count}`);
    assert(ledger.visible, 'system ledger exists but is not visible after entering systems chapter');
    assert(ledger.chapterKey === 'systems', `system ledger is in chapter ${ledger.chapterKey}, not systems`);
    const missingProjects = expectedProjects.filter((project) => !ledger.text.includes(project.name)).map((project) => project.name);
    assert(missingProjects.length === 0, `system ledger missing projects: ${missingProjects.join(', ')}`);
    const rowCount = Math.max(ledger.rowLikeCount, ledger.directChildCount);
    assert(rowCount >= 6, `system ledger has fewer than six row-like entries: rows=${ledger.rowLikeCount}, directChildren=${ledger.directChildCount}`);
    const missingTech = expectedProjects.filter((project) => !project.technologies.some((technology) => ledger.text.toLowerCase().includes(technology.toLowerCase()))).map((project) => project.name);
    assert(missingTech.length === 0, `system ledger lacks technology copy for: ${missingTech.join(', ')}`);
    assert(ledger.focusableCount >= 1, 'system ledger exposes no focusable controls');
    assertResponsiveSafety(snap);
    await capture(screenshots, cdp, `${label}-system-ledger-detail`);
    return { rowCount, focusableCount: ledger.focusableCount, projects: expectedProjects.map((project) => project.name) };
  });

  await attempt(results, `${label}:system-ledger-control-not-dead`, async () => {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 200 });
    await scrollToChapter(cdp, 'systems');
    const rect = await scrollLedgerControlIntoView(cdp);
    const before = await snapshot(cdp);
    await clickPoint(cdp, rect.x, rect.y);
    await sleep(850);
    const after = await snapshot(cdp);
    const effect = ledgerEffect(before, after);
    if (!effect.changed) throw new Error(`clicking ledger control “${rect.text}” produced no visible effect`);
    assertResponsiveSafety(after);
    await capture(screenshots, cdp, `${label}-system-ledger-activated`);
    return { control: rect.text, ...effect };
  });

  await attempt(results, `${label}:contact-close-factual-links`, async () => {
    const snap = await scrollToChapter(cdp, 'contact');
    const contact = snap.chapters.find((chapter) => chapter.key === 'contact');
    assert(contact?.visible || contact?.centerInViewport, 'contact chapter is not visible');
    assert(contact.text.includes('Daniel'), `contact chapter lacks owner identity: ${contact.text.slice(0, 240)}`);
    const links = snap.contactLinks;
    const { mail, github, cv } = validateContactLinks(links);
    assertResponsiveSafety(snap);
    await capture(screenshots, cdp, `${label}-contact-close`);
    return { links, mail: mail.href, github: github.href, cv: cv.href };
  });
}

function focusHasVisibleIndicator(item) {
  const outlineVisible = item.outlineStyle && item.outlineStyle !== 'none' && Number.parseFloat(item.outlineWidth) > 0;
  const shadowVisible = item.boxShadow && item.boxShadow !== 'none';
  return Boolean(outlineVisible || shadowVisible);
}

async function testKeyboardAccessibility(cdp, results, info, screenshots, label) {
  await navigate(cdp, appUrl);
  await waitForCinematicShell(cdp);
  await sleep(500);

  await attempt(results, `${label}:keyboard-skip-and-page-journey`, async () => {
    const initial = await snapshot(cdp);
    if (initial.skip.visibleCount < 1) throw new Error(`skip intro control is not visible after reload: count=${initial.skip.count}`);
    const focusResult = await evaluate(cdp, `(() => {
      const control = document.querySelector('[data-skip-intro]');
      if (!control) return null;
      control.focus();
      return {
        focused: document.activeElement === control,
        tag: control.tagName.toLowerCase(),
        tabIndex: control.tabIndex,
        text: control.textContent?.replace(/\\s+/g, ' ').trim() ?? control.getAttribute('aria-label'),
      };
    })()`);
    if (!focusResult?.focused) throw new Error(`skip control is not keyboard focusable: ${JSON.stringify(focusResult)}`);
    await pressKey(cdp, 'Enter');
    await sleep(650);
    const afterSkip = await snapshot(cdp);
    await pressKey(cdp, 'PageDown');
    await sleep(800);
    const afterPageDown = await snapshot(cdp);
    if (!journeyMoved(afterSkip, afterPageDown)) {
      throw new Error(`PageDown did not move the cinematic journey after keyboard skip: y ${afterSkip.scroll.y} → ${afterPageDown.scroll.y}, active ${afterSkip.activeChapter?.key} → ${afterPageDown.activeChapter?.key}`);
    }
    const focus = await focusSnapshot(cdp);
    if (focus && focus.tag !== 'body' && !focus.inViewport) throw new Error(`keyboard journey left focus invisible: ${JSON.stringify(focus)}`);
    await capture(screenshots, cdp, `${label}-keyboard-journey`);
    return { focusResult, afterSkipY: afterSkip.scroll.y, afterPageDownY: afterPageDown.scroll.y, active: afterPageDown.activeChapter?.key };
  });

  await attempt(results, `${label}:tab-trail-visible-focus`, async () => {
    const trail = [];
    for (let index = 0; index < 8; index += 1) {
      await pressKey(cdp, 'Tab');
      await sleep(140);
      trail.push(await focusSnapshot(cdp));
    }
    const controls = trail.filter((item) => item && ['button', 'a'].includes(item.tag) && item.inViewport);
    if (controls.length < 4) throw new Error(`fewer than four visible button/link Tab stops in trail: ${JSON.stringify(trail)}`);
    const withoutIndicator = controls.filter((item) => !focusHasVisibleIndicator(item));
    if (withoutIndicator.length > 0) throw new Error(`keyboard focus lacks visible outline/box-shadow: ${JSON.stringify(withoutIndicator)}`);
    return { controls: controls.length, trail };
  });
}

async function runInteractiveViewport({ label, width, height, mobile }) {
  const browser = await launchChromium({ name: label, tmpDir, width, height, extraArgs: ['--use-angle=gl'] });
  const results = [];
  const screenshots = [];
  const info = { label, width, height, mobile, browserVersion: browser.browserVersion };
  const observations = createObservations(browser.cdp);

  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, width, height, mobile);
    await navigate(browser.cdp, appUrl);
    await waitForCinematicShell(browser.cdp, mobile ? 11000 : 13000);
    await sleep(650);

    info.initial = await snapshot(browser.cdp);
    info.webglSupport = await evaluate(browser.cdp, `(() => {
      const canvas = document.createElement('canvas');
      let webgl2 = null;
      let webgl = null;
      try { webgl2 = Boolean(canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true })); } catch { webgl2 = false; }
      try { webgl = Boolean(canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true })); } catch { webgl = false; }
      return { webgl2, webgl, userAgent: navigator.userAgent, hardwareConcurrency: navigator.hardwareConcurrency, deviceMemory: navigator.deviceMemory ?? null };
    })()`);
    info.colors = await evaluate(browser.cdp, colorSnapshotExpression);
    info.colorAnalysis = analyzeColors(info.colors);

    await testContractAndOpening(browser.cdp, results, info, screenshots, label, width, height, mobile);
    await testBootSkip(browser.cdp, results, info, screenshots, label);
    await testChapterJourney(browser.cdp, results, info, screenshots, label, width, height, mobile);
    await testProjectIndexAndFeature(browser.cdp, results, screenshots, label, mobile);
    await testProjectInteractions(browser.cdp, results, screenshots, label);
    await testAutomationFlow(browser.cdp, results, screenshots, label);
    await testSystemsAndContact(browser.cdp, results, screenshots, label);
    await testKeyboardAccessibility(browser.cdp, results, info, screenshots, label);

    info.final = await snapshot(browser.cdp);
    await attempt(results, `${label}:final-responsive-regression`, async () => {
      assertResponsiveSafety(info.final);
      assertEightChapterContract(info.final);
      return { overflow: info.final.scroll.xOverflow, smallTargets: info.final.smallTargets.length, h1Count: info.final.h1Count };
    });
  } catch (error) {
    record(results, `${label}:scenario-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1400);
    await browser.close();
  }

  return { info, results, screenshots };
}

function noWebglInjection() {
  return `(() => {
    try {
      const original = HTMLCanvasElement.prototype.getContext;
      Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
        configurable: true,
        value: function getContext(type, ...args) {
          if (typeof type === 'string' && type.startsWith('webgl')) return null;
          return original.call(this, type, ...args);
        },
      });
    } catch (error) {
      console.error('test no-WebGL injection failed', error);
    }
  })()`;
}

async function dismissIntroIfPresent(cdp) {
  const snap = await snapshot(cdp);
  if (snap.skip.visibleCount > 0) {
    await clickSelector(cdp, '[data-skip-intro]', 0, { scrollIntoView: false }).catch(() => null);
    await sleep(450);
  }
  return snapshot(cdp);
}

function assertFallbackContent(snap, mode) {
  const problems = [];
  const check = (condition, message) => {
    if (!condition) problems.push(message);
  };

  check(snap.h1Count === 1, `${mode} fallback expected one stable document h1, got ${snap.h1Count}`);
  check(snap.bodyText.includes('Daniel'), `${mode} fallback missing owner identity`);
  check(!/lorem ipsum|placeholder|todo/i.test(snap.bodyText), `${mode} fallback contains placeholder copy`);
  check(!/token|secret|api key|private customer/i.test(snap.bodyText), `${mode} fallback contains secret/private-like wording`);
  check(!/phonh\.io\.vn/i.test(snap.bodyText) && !/\bPhong\b/.test(snap.bodyText), `${mode} fallback copies reference identity or URL`);
  check(snap.portraitAssetCount === 0, `${mode} fallback still uses portrait asset: ${snap.portraitAssetCount}`);

  const missingProjects = expectedProjects.filter((project) => !snap.bodyText.includes(project.name)).map((project) => project.name);
  check(missingProjects.length === 0, `${mode} fallback missing project facts: ${missingProjects.join(', ')}`);

  if (snap.shellCount === 1 && snap.chapterCount === 8) {
    try {
      assertEightChapterContract(snap);
    } catch (error) {
      problems.push(error instanceof Error ? error.message : String(error));
    }
    check(snap.automation.count === 1, `${mode} fallback missing automation flow contract`);
  } else {
    check(snap.staticMode, `${mode} did not delegate to a static/non-WebGL experience or an equivalent cinematic-contract fallback`);
    check(snap.staticProjectCount === expectedProjects.length, `${mode} static fallback expected six project panels, got ${snap.staticProjectCount}`);
    check(snap.staticStepCount >= 18, `${mode} static fallback expected at least 18 machine steps, got ${snap.staticStepCount}`);
    check(snap.staticIoCount >= 18, `${mode} static fallback expected input/process/output facts for every machine step, got ${snap.staticIoCount}`);
    check(snap.visualizationNoteCount >= expectedProjects.length, `${mode} static fallback expected visualization safety notes for every project, got ${snap.visualizationNoteCount}`);
  }

  check(snap.ledger.count === 1 || snap.semanticArchiveCount >= 1, `${mode} fallback missing system ledger/archive`);
  try {
    validateContactLinks(snap.contactLinks);
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  }
  if (mode === 'no-webgl') {
    check(snap.visibleCanvasCount === 0, `${mode} fallback still leaves ${snap.visibleCanvasCount} visible canvases`);
  }
  try {
    assertResponsiveSafety(snap);
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  }
  if (problems.length > 0) throw new Error(problems.join('; '));
}

async function runFallbackViewport({ label, width, height, mobile, mode }) {
  const extraArgs = mode === 'no-webgl' ? ['--disable-webgl', '--disable-webgl2'] : [];
  const browser = await launchChromium({ name: label, tmpDir, width, height, extraArgs });
  const results = [];
  const screenshots = [];
  const info = { label, width, height, mobile, mode, browserVersion: browser.browserVersion };
  const observations = createObservations(browser.cdp);

  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, width, height, mobile);
    if (mode === 'reduced-motion') {
      await browser.cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
      });
    }
    if (mode === 'no-webgl') {
      await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: noWebglInjection() });
    }

    await navigate(browser.cdp, appUrl);
    await waitForCinematicOrStaticExperience(browser.cdp, 10000);
    await sleep(650);
    info.initial = await dismissIntroIfPresent(browser.cdp);
    info.environment = await evaluate(browser.cdp, `(() => ({
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      hardwareConcurrency: navigator.hardwareConcurrency,
      deviceMemory: navigator.deviceMemory ?? null,
      webgl: (() => { try { return Boolean(document.createElement('canvas').getContext('webgl')); } catch { return false; } })(),
    }))()`);
    info.colors = await evaluate(browser.cdp, colorSnapshotExpression);
    info.colorAnalysis = analyzeColors(info.colors);

    await attempt(results, `${label}:fallback-content-parity`, async () => {
      if (mode === 'reduced-motion' && !info.environment.reducedMotion) throw new Error('prefers-reduced-motion emulation did not apply');
      if (mode === 'no-webgl' && info.environment.webgl) throw new Error('WebGL disabling did not apply');
      assertFallbackContent(info.initial, mode);
      if (!info.colorAnalysis.ok) throw new Error(info.colorAnalysis.problems.join('; '));
      return {
        reducedMotion: info.environment.reducedMotion,
        webgl: info.environment.webgl,
        chapters: info.initial.chapterCount,
        visibleCanvases: info.initial.visibleCanvasCount,
        ratios: info.colorAnalysis.ratios,
      };
    });
    await capture(screenshots, browser.cdp, `${label}-01-fallback-opening`);

    const usesChapterFallback = info.initial.shellCount === 1 && info.initial.chapterCount === 8;
    if (usesChapterFallback) {
      for (const key of ['hero', 'project-index', 'automation', 'systems', 'contact']) {
        await attempt(results, `${label}:fallback-chapter-${key}`, async () => {
          const snap = await scrollToChapter(browser.cdp, key);
          const target = snap.chapters.find((chapter) => chapter.key === key);
          assert(target?.visible || target?.centerInViewport, `${mode} fallback chapter ${key} is not visible`);
          assertResponsiveSafety(snap);
          await capture(screenshots, browser.cdp, `${label}-${key}`);
          return { y: snap.scroll.y, active: snap.activeChapter?.key, overflow: snap.scroll.xOverflow };
        });
      }
    } else {
      await attempt(results, `${label}:fallback-static-project-panel`, async () => {
        const snap = await scrollSelectorIntoView(browser.cdp, '#project-duosync, .static-project', 'static project panel');
        assertResponsiveSafety(snap);
        await capture(screenshots, browser.cdp, `${label}-static-project`);
        return { y: snap.scroll.y, projects: snap.staticProjectCount, steps: snap.staticStepCount };
      });
      await attempt(results, `${label}:fallback-static-system-ledger`, async () => {
        const snap = await scrollSelectorIntoView(browser.cdp, '[data-system-ledger], .system-archive', 'static system ledger');
        assertResponsiveSafety(snap);
        await capture(screenshots, browser.cdp, `${label}-static-ledger`);
        return { y: snap.scroll.y, ledgerContractCount: snap.ledger.count, semanticArchiveCount: snap.semanticArchiveCount };
      });
      await attempt(results, `${label}:fallback-static-contact-close`, async () => {
        const snap = await scrollSelectorIntoView(browser.cdp, '[data-cinematic-chapter="contact"], .about-closing', 'static contact close');
        assertResponsiveSafety(snap);
        await capture(screenshots, browser.cdp, `${label}-static-contact`);
        return { y: snap.scroll.y, contactLinks: snap.contactLinks.length };
      });
    }
  } catch (error) {
    record(results, `${label}:scenario-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1400);
    await browser.close();
  }

  return { info, results, screenshots };
}

async function main() {
  const startedAt = nowIso();
  const scenarios = [];

  scenarios.push(await runInteractiveViewport({ label: 'desktop-1440', width: 1440, height: 900, mobile: false }));
  scenarios.push(await runInteractiveViewport({ label: 'mobile-390', width: 390, height: 844, mobile: true }));
  scenarios.push(await runFallbackViewport({ label: 'reduced-desktop-1440', width: 1440, height: 900, mobile: false, mode: 'reduced-motion' }));
  scenarios.push(await runFallbackViewport({ label: 'reduced-mobile-390', width: 390, height: 844, mobile: true, mode: 'reduced-motion' }));
  scenarios.push(await runFallbackViewport({ label: 'nowebgl-desktop-1440', width: 1440, height: 900, mobile: false, mode: 'no-webgl' }));
  scenarios.push(await runFallbackViewport({ label: 'nowebgl-mobile-390', width: 390, height: 844, mobile: true, mode: 'no-webgl' }));

  const allResults = scenarios.flatMap((scenario) => scenario.results);
  const screenshots = scenarios.flatMap((scenario) => scenario.screenshots);
  const failures = allResults.filter((result) => result.status === 'fail');
  const passes = allResults.filter((result) => result.status === 'pass');
  const consoleErrors = scenarios.flatMap((scenario) => scenario.info.observations?.consoleErrors ?? []);
  const exceptions = scenarios.flatMap((scenario) => scenario.info.observations?.exceptions ?? []);
  const httpErrors = scenarios.flatMap((scenario) => scenario.info.observations?.httpErrors ?? []);
  const networkFailures = scenarios.flatMap((scenario) => scenario.info.observations?.networkFailures ?? []);

  const report = {
    startedAt,
    finishedAt: nowIso(),
    appUrl,
    matrixPath: path.relative(rootDir, matrixPath),
    passCount: passes.length,
    failCount: failures.length,
    consoleErrorCount: consoleErrors.length,
    exceptionCount: exceptions.length,
    httpErrorCount: httpErrors.length,
    networkFailureCount: networkFailures.length,
    screenshots,
    results: allResults,
    failures,
    consoleErrors,
    exceptions,
    httpErrors,
    networkFailures,
    scenarios: scenarios.map((scenario) => scenario.info),
  };

  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({
    passCount: report.passCount,
    failCount: report.failCount,
    consoleErrorCount: report.consoleErrorCount,
    exceptionCount: report.exceptionCount,
    httpErrorCount: report.httpErrorCount,
    networkFailureCount: report.networkFailureCount,
    failures: report.failures,
    screenshots: report.screenshots,
    reportPath: path.relative(rootDir, reportPath),
  }, null, 2));

  process.exit(failures.length > 0 || consoleErrors.length > 0 || exceptions.length > 0 || httpErrors.length > 0 || networkFailures.length > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack : error);
  process.exit(2);
});
