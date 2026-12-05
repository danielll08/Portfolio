#!/usr/bin/env node
/*
 * Production end-to-end checks for the cinematic Portfolio redesign.
 * Serves evidence from the real build through headless Chromium/CDP.
 * Prerequisite: npm run preview -- --port 4173
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  attempt,
  clickSelector,
  clickText,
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
const appUrl = process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:4173/Portfolio/';

fs.mkdirSync(evidenceDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

const expectedProjects = [
  { id: 'control-desk', order: 1, name: 'Control Desk', shortName: 'Control Desk' },
  { id: 'duosync', order: 2, name: 'DuoSync', shortName: 'DuoSync' },
  { id: 'reel-desk', order: 3, name: 'Reel Desk', shortName: 'Reel Desk' },
  { id: 'ielts-tutor', order: 4, name: 'IELTS Tutor', shortName: 'IELTS Tutor' },
  { id: 'lexinote', order: 5, name: 'LexiNote', shortName: 'LexiNote' },
  { id: 'dynamic-taskbar', order: 6, name: 'Dynamic Taskbar', shortName: 'Dynamic Taskbar' },
];

const domSnapshotExpression = String.raw`(() => {
  const text = (selector) => document.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
  const ignoredOverflow = (element) => element.closest('.wayfinding-scroll, .static-nav, .machine-panel-body, .museum-label');
  const offenders = [...document.querySelectorAll('body *')]
    .filter((element) => {
      if (ignoredOverflow(element)) return false;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      return rect.right > window.innerWidth + 1 || rect.left < -1;
    })
    .slice(0, 10)
    .map((element) => {
      const rect = element.getBoundingClientRect();
      return {
        tag: element.tagName.toLowerCase(),
        className: typeof element.className === 'string' ? element.className : '',
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
      };
    });
  const smallTargets = [...document.querySelectorAll('button, a')]
    .filter((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44);
    })
    .map((element) => ({
      text: element.textContent?.replace(/\s+/g, ' ').trim().slice(0, 70) ?? '',
      width: Math.round(element.getBoundingClientRect().width),
      height: Math.round(element.getBoundingClientRect().height),
    }));
  const gallery = document.querySelector('.atrium-stage');
  const galleryRect = gallery?.getBoundingClientRect();
  const archiveRect = document.querySelector('.system-archive')?.getBoundingClientRect();
  const aboutRect = document.querySelector('.about-closing')?.getBoundingClientRect();
  return {
    title: document.title,
    h1Count: document.querySelectorAll('h1').length,
    h1: text('h1'),
    entryTitle: text('.museum-label.is-entry h2'),
    roomTitle: text('.museum-label.is-room h2'),
    machineOpen: Boolean(document.querySelector('.machine-panel')),
    machineTitle: text('.machine-panel-header h2'),
    machineHeading: text('.machine-panel-body h3'),
    staticMode: Boolean(document.querySelector('.static-exhibition')),
    canvasCount: document.querySelectorAll('canvas').length,
    canvasAriaLabel: document.querySelector('canvas')?.getAttribute('aria-label') ?? null,
    activeNav: document.querySelector('.wayfinding-button.is-active')?.dataset.projectId ?? null,
    activeAriaCurrent: document.querySelector('.wayfinding-button[aria-current="page"]')?.dataset.projectId ?? null,
    navCount: document.querySelectorAll('.wayfinding-button').length,
    hud: [...document.querySelectorAll('.atrium-hud span')].map((element) => element.textContent.replace(/\s+/g, ' ').trim()),
    stepStates: [...document.querySelectorAll('.machine-step-button')].map((button) => button.textContent.replace(/\s+/g, ' ').trim()),
    archiveVisibleInViewport: Boolean(archiveRect && archiveRect.bottom > 0 && archiveRect.top < window.innerHeight),
    archiveTitle: text('.system-archive__title'),
    archiveRows: document.querySelectorAll('.archive-row').length,
    archiveRowNames: [...document.querySelectorAll('.archive-row__name')].map((element) => element.textContent.trim()),
    selectedArchiveRow: [...document.querySelectorAll('.archive-row')].findIndex((row) => row.getAttribute('aria-selected') === 'true'),
    archiveDetailTitle: text('.system-archive__detail h3'),
    archiveInAtriumCount: document.querySelectorAll('.archive-row__location').length,
    staticProjectCount: document.querySelectorAll('.static-project').length,
    staticStepCount: document.querySelectorAll('.static-machine-steps > li').length,
    visualizationNoteCount: [...document.querySelectorAll('.visualization-note')].filter((element) => element.textContent.includes('Mô phỏng')).length,
    scroll: {
      y: Math.round(window.scrollY),
      innerWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      innerHeight: window.innerHeight,
      documentHeight: document.documentElement.scrollHeight,
      xOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
      offenders,
    },
    metrics: {
      stageTop: galleryRect ? Math.round(galleryRect.top + window.scrollY) : null,
      stageBottom: galleryRect ? Math.round(galleryRect.bottom + window.scrollY) : null,
      stageHeight: galleryRect ? Math.round(galleryRect.height) : null,
      scrollableRunway: galleryRect ? Math.round(Math.max(galleryRect.height - window.innerHeight, 1)) : null,
      archiveTop: archiveRect ? Math.round(archiveRect.top + window.scrollY) : null,
      archiveBottom: archiveRect ? Math.round(archiveRect.bottom + window.scrollY) : null,
      aboutTop: aboutRect ? Math.round(aboutRect.top + window.scrollY) : null,
    },
    smallTargets,
  };
})()`;

const machineStepExpression = String.raw`(() => {
  const buttons = [...document.querySelectorAll('.machine-step-button')];
  const cards = [...document.querySelectorAll('.flow-card')].map((card) => ({
    label: card.querySelector('span')?.textContent?.trim() ?? '',
    value: card.querySelector('strong')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
  }));
  return {
    open: Boolean(document.querySelector('.machine-panel')),
    title: document.querySelector('.machine-panel-header h2')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
    heading: document.querySelector('.machine-panel-body h3')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
    body: document.querySelector('.machine-panel-body > p')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
    activeStep: buttons.findIndex((button) => button.classList.contains('is-active')),
    stepCount: buttons.length,
    buttonTexts: buttons.map((button) => button.textContent.replace(/\s+/g, ' ').trim()),
    cards,
    note: document.querySelector('.machine-panel .visualization-note')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
    previousDisabled: [...document.querySelectorAll('.machine-controls button')].find((button) => button.textContent.includes('Bước trước'))?.disabled ?? null,
    nextDisabled: [...document.querySelectorAll('.machine-controls button')].find((button) => button.textContent.includes('Bước tiếp theo'))?.disabled ?? null,
  };
})()`;

const machineFlowVisibilityExpression = String.raw`(() => {
  const body = document.querySelector('.machine-panel-body');
  if (!body) return null;
  const bodyRect = body.getBoundingClientRect();
  const cards = [...document.querySelectorAll('.machine-flow .flow-card')].map((card) => {
    const rect = card.getBoundingClientRect();
    return {
      label: card.querySelector('span')?.textContent?.trim() ?? '',
      top: Math.round(rect.top),
      bottom: Math.round(rect.bottom),
      left: Math.round(rect.left),
      right: Math.round(rect.right),
    };
  });
  return {
    bodyTop: Math.round(bodyRect.top),
    bodyBottom: Math.round(bodyRect.bottom),
    scrollHeight: body.scrollHeight,
    clientHeight: body.clientHeight,
    cards,
    allCardsVisible: cards.length === 3 && cards.every((card) => card.top >= bodyRect.top - 1 && card.bottom <= bodyRect.bottom + 1),
  };
})()`;

const colorSnapshotExpression = String.raw`(() => {
  const colorOf = (selector, property) => {
    const element = document.querySelector(selector);
    return element ? getComputedStyle(element)[property] : null;
  };
  return {
    bodyBackground: getComputedStyle(document.body).backgroundColor,
    bodyText: getComputedStyle(document.body).color,
    museumSurface: colorOf('.museum-label', 'backgroundColor'),
    secondaryText: colorOf('.museum-positioning, .project-summary, .static-copy > p', 'color'),
    mutedText: colorOf('.visualization-note, .scene-help', 'color'),
    accentText: colorOf('.museum-owner', 'color'),
    primaryButtonBackground: colorOf('.primary-action', 'backgroundColor'),
    primaryButtonText: colorOf('.primary-action', 'color'),
    fontFamily: getComputedStyle(document.body).fontFamily,
  };
})()`;

async function snapshot(cdp) {
  return evaluate(cdp, domSnapshotExpression);
}

async function machineStepState(cdp) {
  return evaluate(cdp, machineStepExpression);
}

async function machineFlowVisibility(cdp) {
  return evaluate(cdp, machineFlowVisibilityExpression);
}

function parseCssColor(color) {
  const rgbMatch = /rgba?\((\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)(?:,\s*([\d.]+))?\)/.exec(color ?? '');
  if (rgbMatch) {
    return { r: Number(rgbMatch[1]), g: Number(rgbMatch[2]), b: Number(rgbMatch[3]), alpha: rgbMatch[4] === undefined ? 1 : Number(rgbMatch[4]) };
  }
  const colorMatch = /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/.exec(color ?? '');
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
  const bodyContrast = measuredContrast(colors.bodyText, colors.bodyBackground, colors.bodyBackground);
  const surface = colors.museumSurface ?? colors.bodyBackground;
  const secondaryContrast = measuredContrast(colors.secondaryText, surface, colors.bodyBackground);
  const mutedContrast = measuredContrast(colors.mutedText, surface, colors.bodyBackground);
  const accentContrast = measuredContrast(colors.accentText, surface, colors.bodyBackground);
  const primaryContrast = measuredContrast(colors.primaryButtonText, colors.primaryButtonBackground, colors.bodyBackground);
  const ratios = { bodyContrast, secondaryContrast, mutedContrast, accentContrast, primaryContrast };
  const measuredPairs = {
    bodyContrast: [colors.bodyText, colors.bodyBackground],
    secondaryContrast: [colors.secondaryText, surface],
    mutedContrast: [colors.mutedText, surface],
    accentContrast: [colors.accentText, surface],
    primaryContrast: [colors.primaryButtonText, colors.primaryButtonBackground],
  };
  for (const [name, ratio] of Object.entries(ratios)) {
    const [foreground, background] = measuredPairs[name];
    if (ratio === null) {
      if (foreground && background) problems.push(`${name} could not be measured`);
    } else if (ratio < 4.5) {
      problems.push(`${name} ${ratio}`);
    }
  }
  return { ok: problems.length === 0, problems, ratios };
}

async function scrollToY(cdp, y, waitMs = 550) {
  await evaluate(cdp, `window.scrollTo({ top: ${Math.round(y)}, behavior: 'instant' }), undefined`);
  await sleep(waitMs);
}

async function scrollSettled(cdp, waitMs = 500) {
  const first = await evaluate(cdp, 'Math.round(window.scrollY)');
  await sleep(waitMs);
  const second = await evaluate(cdp, 'Math.round(window.scrollY)');
  return { first, second, delta: second - first, settled: first === second };
}

async function projectTargetScroll(cdp, projectIndex) {
  const snap = await snapshot(cdp);
  const metrics = snap.metrics;
  return metrics.stageTop + metrics.scrollableRunway * ((projectIndex + 1) / expectedProjects.length);
}

async function scrollToProject(cdp, projectIndex, timeout = 5000) {
  const project = expectedProjects[projectIndex];
  const target = await projectTargetScroll(cdp, projectIndex);
  await scrollToY(cdp, target, 180);
  await waitFor(
    cdp,
    `document.querySelector('.wayfinding-button.is-active')?.dataset.projectId === ${JSON.stringify(project.id)}`,
    `active room ${project.id}`,
    timeout,
  );
  await sleep(450);
  return snapshot(cdp);
}

async function closeMachineWithButton(cdp) {
  await clickSelector(cdp, '.machine-panel .icon-button', 0, { scrollIntoView: false });
  await waitFor(cdp, '!document.querySelector(".machine-panel")', 'machine panel closed', 3000);
}

async function openMachineFromMuseum(cdp, expectedName) {
  await clickText(cdp, 'Xem cách hoạt động', 'button', { scrollIntoView: false });
  await waitFor(cdp, 'Boolean(document.querySelector(".machine-panel"))', `machine panel for ${expectedName}`, 4000);
  await sleep(280);
  const state = await machineStepState(cdp);
  if (!state.title?.includes(expectedName)) throw new Error(`expected machine title for ${expectedName}, got ${state.title}`);
  return state;
}

function assertMachineStateVocabulary(state, stepIndex) {
  const missingFlow = state.cards.length !== 3 || state.cards.some((card) => !card.label || !card.value);
  if (missingFlow) throw new Error(`missing input/process/output cards: ${JSON.stringify(state.cards)}`);
  if (state.cards[0].label !== 'Đầu vào' || state.cards[1].label !== 'Xử lý' || state.cards[2].label !== 'Kết quả') {
    throw new Error(`unexpected flow vocabulary: ${JSON.stringify(state.cards.map((card) => card.label))}`);
  }
  const joined = state.buttonTexts.join(' | ');
  for (const required of ['Hiện tại', stepIndex === 0 ? 'Đang chờ' : 'Đã xong']) {
    if (!joined.includes(required)) throw new Error(`missing exact state vocabulary “${required}” in ${joined}`);
  }
  if (!state.note?.includes('Mô phỏng') || !state.note?.includes('không phải dữ liệu vận hành thật')) {
    throw new Error(`visualization note missing or unclear: ${state.note}`);
  }
}

async function capture(screenshots, cdp, label) {
  const filePath = path.join(evidenceDir, `${label}.png`);
  await screenshot(cdp, filePath);
  screenshots.push(path.relative(rootDir, filePath));
}

async function testInitialViewport(cdp, results, info, screenshots, label) {
  const initial = info.initial;
  await attempt(results, `${label}:initial-opening`, async () => {
    if (initial.staticMode) throw new Error('normal viewport rendered the static fallback instead of the 3D atrium');
    if (initial.canvasCount !== 1) throw new Error(`expected one WebGL canvas, got ${initial.canvasCount}`);
    if (initial.canvasAriaLabel !== 'Bản đồ console 3D các hệ thống phần mềm của Đặng Tuấn Kiệt') {
      throw new Error(`canvas accessible name mismatch: ${initial.canvasAriaLabel}`);
    }
    if (initial.h1Count !== 1 || initial.h1 !== 'Đặng Tuấn Kiệt — sáu hệ thống phần mềm đang vận hành') {
      throw new Error(`expected one stable document h1, got ${initial.h1Count}: ${initial.h1}`);
    }
    if (!initial.entryTitle?.includes('Kiệt xây những cỗ máy phần mềm')) {
      throw new Error(`opening title missing: ${initial.entryTitle}`);
    }
    if (initial.navCount !== 6) throw new Error(`expected 6 wayfinding rooms, got ${initial.navCount}`);
    if (initial.activeNav !== 'control-desk' || initial.activeAriaCurrent !== 'control-desk') {
      throw new Error(`initial wayfinding state mismatch: active=${initial.activeNav}, aria=${initial.activeAriaCurrent}`);
    }
    if (!initial.hud.includes('0%')) throw new Error(`initial HUD does not start at 0%: ${JSON.stringify(initial.hud)}`);
    if (initial.scroll.xOverflow > 0) throw new Error(`horizontal overflow ${initial.scroll.xOverflow}px; offenders ${JSON.stringify(initial.scroll.offenders)}`);
    if (initial.smallTargets.length > 0) throw new Error(`touch targets below 44px: ${JSON.stringify(initial.smallTargets)}`);
    return { entryTitle: initial.entryTitle, hud: initial.hud, canvasAriaLabel: initial.canvasAriaLabel };
  });

  await attempt(results, `${label}:color-contrast`, async () => {
    if (!info.colorAnalysis.ok) throw new Error(info.colorAnalysis.problems.join('; '));
    return { colors: info.colors, ratios: info.colorAnalysis.ratios };
  });

  await capture(screenshots, cdp, `${label}-01-opening`);

  await attempt(results, `${label}:enter-button-opens-first-room`, async () => {
    await clickText(cdp, 'Bắt đầu đi qua hệ thống', 'button', { scrollIntoView: false });
    await waitFor(cdp, 'document.querySelector(".museum-label.is-room h2")?.textContent === "Control Desk"', 'entered Control Desk room', 4000);
    await sleep(500);
    const snap = await snapshot(cdp);
    const target = await projectTargetScroll(cdp, 0);
    if (snap.roomTitle !== 'Control Desk' || snap.activeNav !== 'control-desk') {
      throw new Error(`enter button expected Control Desk room/nav, got ${snap.roomTitle}/${snap.activeNav}`);
    }
    if (Math.abs(snap.scroll.y - target) > 36) throw new Error(`enter button landed at y=${snap.scroll.y}, expected first room near ${target}`);
    if (!snap.hud.includes('01 · Control Desk') || !snap.hud.includes('17%')) throw new Error(`entered HUD wrong: ${JSON.stringify(snap.hud)}`);
    await capture(screenshots, cdp, `${label}-02-entered-control`);
    return { target, actualY: snap.scroll.y, hud: snap.hud };
  });
}

async function testScrollJourney(cdp, results, info, screenshots, label, mobile) {
  await attempt(results, `${label}:scroll-input-moves-journey`, async () => {
    await scrollToY(cdp, 0, 650);
    const before = await snapshot(cdp);
    if (mobile) {
      await scrollToY(cdp, Math.round(before.metrics.scrollableRunway * 0.36), 850);
    } else {
      for (let index = 0; index < 6; index += 1) {
        await dispatchWheel(cdp, { x: Math.round(info.width * 0.5), y: Math.round(info.height * 0.52), deltaY: 520 });
        await sleep(190);
      }
      await sleep(550);
    }
    const after = await snapshot(cdp);
    if (after.scroll.y <= before.scroll.y + 300) throw new Error(`scroll input barely moved: before=${before.scroll.y}, after=${after.scroll.y}`);
    if (!after.roomTitle) throw new Error(`scrolling did not enter a project room: ${JSON.stringify(after)}`);
    if (after.hud.length < 3 || after.hud[2] === '0%') throw new Error(`HUD progress did not update after scrolling: ${JSON.stringify(after.hud)}`);
    return { beforeY: before.scroll.y, afterY: after.scroll.y, roomTitle: after.roomTitle, hud: after.hud, input: mobile ? 'programmatic mobile scroll' : 'six CDP mouse-wheel events' };
  });

  await attempt(results, `${label}:six-room-scroll-journey`, async () => {
    const seen = [];
    for (let index = 0; index < expectedProjects.length; index += 1) {
      const project = expectedProjects[index];
      const snap = await scrollToProject(cdp, index);
      seen.push({ id: project.id, scrollY: snap.scroll.y, roomTitle: snap.roomTitle, activeNav: snap.activeNav, hud: snap.hud });
      if (snap.roomTitle !== project.name) throw new Error(`${project.id}: expected room title ${project.name}, got ${snap.roomTitle}`);
      if (snap.activeNav !== project.id || snap.activeAriaCurrent !== project.id) {
        throw new Error(`${project.id}: wayfinding active/aria mismatch ${snap.activeNav}/${snap.activeAriaCurrent}`);
      }
      const expectedOrder = `${String(project.order).padStart(2, '0')} · ${project.shortName}`;
      if (!snap.hud.includes(expectedOrder)) throw new Error(`${project.id}: HUD lacks “${expectedOrder}”: ${JSON.stringify(snap.hud)}`);
      if (snap.scroll.xOverflow > 0) throw new Error(`${project.id}: horizontal overflow ${snap.scroll.xOverflow}px`);
      if (!mobile || index === 0 || index === 2 || index === 5) await capture(screenshots, cdp, `${label}-room-${project.id}`);
    }
    return seen;
  });

  await attempt(results, `${label}:runway-to-archive-and-about-transition`, async () => {
    const end = await scrollToProject(cdp, expectedProjects.length - 1);
    const archiveTarget = end.metrics.archiveTop + 24;
    await scrollToY(cdp, archiveTarget, 900);
    const archiveSnap = await snapshot(cdp);
    if (!archiveSnap.archiveVisibleInViewport) throw new Error(`archive not visible after runway end at y=${archiveSnap.scroll.y}`);
    if (!archiveSnap.archiveTitle?.includes('Chỉ mục')) throw new Error(`archive title missing: ${archiveSnap.archiveTitle}`);
    const settledAtArchive = await scrollSettled(cdp, 550);
    if (!settledAtArchive.settled) throw new Error(`archive transition kept drifting/scroll-back by ${settledAtArchive.delta}px`);
    await capture(screenshots, cdp, `${label}-05-archive-transition`);

    await evaluate(cdp, 'document.querySelector(".about-closing")?.scrollIntoView({ block: "start", behavior: "instant" }), undefined');
    await sleep(750);
    const about = await evaluate(cdp, String.raw`(() => ({
      visible: Boolean(document.querySelector('.about-closing')),
      name: document.querySelector('.about-statement h2')?.textContent?.trim() ?? null,
      links: [...document.querySelectorAll('.contact-links a')].map((link) => ({ text: link.textContent.trim(), href: link.href })),
    }))()`);
    if (!about.visible || about.name !== 'Đặng Tuấn Kiệt') throw new Error(`about section missing or wrong name: ${JSON.stringify(about)}`);
    const mail = about.links.find((link) => link.href.startsWith('mailto:'));
    const github = about.links.find((link) => link.text.includes('GitHub'));
    const cv = about.links.find((link) => link.text.includes('CV'));
    if (!mail?.href.includes('dangtuankiet1121008@gmail.com')) throw new Error(`wrong email link ${JSON.stringify(mail)}`);
    if (github?.href !== 'https://github.com/danielll08') throw new Error(`wrong GitHub link ${JSON.stringify(github)}`);
    if (!cv?.href.includes('/Portfolio/assets/cv-dang-tuan-kiet.pdf')) throw new Error(`wrong CV link ${JSON.stringify(cv)}`);
    const settledAtAbout = await scrollSettled(cdp, 450);
    if (!settledAtAbout.settled) throw new Error(`about transition kept drifting/scroll-back by ${settledAtAbout.delta}px`);
    await capture(screenshots, cdp, `${label}-06-about`);
    return { archiveY: archiveSnap.scroll.y, archiveTitle: archiveSnap.archiveTitle, about };
  });
}

async function testDetailedMachineMode(cdp, results, screenshots, label) {
  await attempt(results, `${label}:machine-vocabulary-steps-and-keyboard`, async () => {
    await scrollToProject(cdp, 0);
    if (await evaluate(cdp, 'Boolean(document.querySelector(".machine-panel"))')) await closeMachineWithButton(cdp).catch(() => {});
    let state = await openMachineFromMuseum(cdp, 'Control Desk');
    assertMachineStateVocabulary(state, 0);
    if (state.activeStep !== 0) throw new Error(`machine did not open at step 0: ${state.activeStep}`);
    if (state.previousDisabled !== true || state.nextDisabled !== false) {
      throw new Error(`initial previous/next disabled state wrong: ${state.previousDisabled}/${state.nextDisabled}`);
    }
    const openingFocus = await focusSnapshot(cdp);
    if (openingFocus?.aria !== 'Đóng chế độ máy' || !openingFocus.inViewport) {
      throw new Error(`machine opening focus is not the visible close button: ${JSON.stringify(openingFocus)}`);
    }
    await capture(screenshots, cdp, `${label}-machine-control-step-1`);

    await pressKey(cdp, 'ArrowRight');
    await sleep(240);
    state = await machineStepState(cdp);
    if (state.activeStep !== 1) throw new Error(`ArrowRight did not advance machine step: ${state.activeStep}`);
    assertMachineStateVocabulary(state, 1);
    const roomAfterStepKey = await evaluate(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
    if (roomAfterStepKey !== 'control-desk') throw new Error(`machine ArrowRight changed room to ${roomAfterStepKey}`);

    await pressKey(cdp, 'ArrowLeft');
    await sleep(240);
    state = await machineStepState(cdp);
    if (state.activeStep !== 0) throw new Error(`ArrowLeft did not return machine step: ${state.activeStep}`);

    await clickText(cdp, 'Bước tiếp theo', '.machine-controls button', { scrollIntoView: false });
    await sleep(220);
    state = await machineStepState(cdp);
    if (state.activeStep !== 1) throw new Error(`next button did not advance to step 1: ${state.activeStep}`);
    await clickSelector(cdp, '.machine-step-button', 2, { scrollIntoView: false });
    await sleep(220);
    state = await machineStepState(cdp);
    if (state.activeStep !== 2) throw new Error(`step button did not select step 2: ${state.activeStep}`);
    if (state.nextDisabled !== true || state.previousDisabled !== false) {
      throw new Error(`last-step previous/next disabled state wrong: ${state.previousDisabled}/${state.nextDisabled}`);
    }
    assertMachineStateVocabulary(state, 2);
    await capture(screenshots, cdp, `${label}-machine-control-step-3`);

    const scrollBeforeEscape = await evaluate(cdp, 'Math.round(window.scrollY)');
    await pressKey(cdp, 'Escape');
    await waitFor(cdp, '!document.querySelector(".machine-panel")', 'Escape closes machine', 3000);
    await sleep(350);
    const afterEscape = await focusSnapshot(cdp);
    const scrollAfterEscape = afterEscape?.scrollY ?? await evaluate(cdp, 'Math.round(window.scrollY)');
    if (afterEscape?.text !== 'Xem cách hoạt động' || !afterEscape.inViewport) {
      throw new Error(`Escape focus did not restore to visible machine trigger: ${JSON.stringify(afterEscape)}`);
    }
    if (Math.abs(scrollAfterEscape - scrollBeforeEscape) > 3) {
      throw new Error(`Escape focus restoration moved scroll by ${scrollAfterEscape - scrollBeforeEscape}px`);
    }

    await pressKey(cdp, 'm');
    await waitFor(cdp, 'Boolean(document.querySelector(".machine-panel"))', 'M reopens machine', 3000);
    const keyboardOpenFocus = await focusSnapshot(cdp);
    if (keyboardOpenFocus?.outlineStyle !== 'solid') {
      throw new Error(`keyboard-opened machine close button lacks visible focus outline: ${JSON.stringify(keyboardOpenFocus)}`);
    }
    await pressKey(cdp, 'm');
    await waitFor(cdp, '!document.querySelector(".machine-panel")', 'M closes machine', 3000);
    return { openingFocus, afterEscape, keyboardOpenFocus };
  });

  await attempt(results, `${label}:machine-scroll-threshold`, async () => {
    await scrollToProject(cdp, 0);
    if (await evaluate(cdp, 'Boolean(document.querySelector(".machine-panel"))')) await closeMachineWithButton(cdp).catch(() => {});
    await openMachineFromMuseum(cdp, 'Control Desk');
    const anchor = await evaluate(cdp, 'Math.round(window.scrollY)');

    await evaluate(cdp, 'window.scrollBy({ top: 40, behavior: "instant" }), undefined');
    await sleep(650);
    let state = await snapshot(cdp);
    if (!state.machineOpen) throw new Error(`machine closed after only +40px incidental scroll from ${anchor} to ${state.scroll.y}`);

    await scrollToY(cdp, anchor, 420);
    await evaluate(cdp, 'window.scrollBy({ top: 120, behavior: "instant" }), undefined');
    await waitFor(cdp, '!document.querySelector(".machine-panel")', 'machine closes after deliberate +120px scroll', 2200);
    state = await snapshot(cdp);
    if (state.machineOpen) throw new Error('machine stayed open after deliberate +120px scroll');
    return { anchor, smallOffsetKeptOpen: 40, closeOffset: 120, finalY: state.scroll.y };
  });

  await attempt(results, `${label}:machine-far-scroll-close-no-scrollback`, async () => {
    await scrollToProject(cdp, 0);
    if (!(await evaluate(cdp, 'Boolean(document.querySelector(".machine-panel"))'))) {
      await openMachineFromMuseum(cdp, 'Control Desk');
    }
    const before = await snapshot(cdp);
    const target = Math.min(before.metrics.archiveTop + 280, before.scroll.documentHeight - before.scroll.innerHeight);
    await scrollToY(cdp, target, 950);
    const after = await snapshot(cdp);
    if (after.machineOpen) throw new Error('machine stayed open after a far scroll beyond the runway');
    const settled = await scrollSettled(cdp, 550);
    const focus = await focusSnapshot(cdp);
    await capture(screenshots, cdp, `${label}-machine-far-scroll-close`);
    if (!settled.settled) throw new Error(`far scroll close caused scroll drift/scroll-back by ${settled.delta}px`);
    if (Math.abs(after.scroll.y - target) > 12) throw new Error(`far scroll target jumped from ${target} to ${after.scroll.y}`);
    if (focus && focus.tag !== 'body' && !focus.inViewport) {
      throw new Error(`far scroll close left keyboard focus on an invisible control: ${JSON.stringify(focus)}`);
    }
    return { target, finalY: after.scroll.y, focus };
  });
}

async function auditAllMachines(cdp, results, screenshots, label, mobile) {
  for (const [index, project] of expectedProjects.entries()) {
    await attempt(results, `${label}:machine-audit:${project.id}`, async () => {
      if (await evaluate(cdp, 'Boolean(document.querySelector(".machine-panel"))')) await closeMachineWithButton(cdp).catch(() => {});
      await clickSelector(cdp, `.wayfinding-button[data-project-id="${project.id}"]`, 0, { scrollIntoView: true });
      await waitFor(cdp, `document.querySelector('.wayfinding-button.is-active')?.dataset.projectId === ${JSON.stringify(project.id)}`, `active nav ${project.id}`, 4000);
      await sleep(560);
      const room = await snapshot(cdp);
      if (room.roomTitle !== project.name) throw new Error(`navigating to ${project.id} showed ${room.roomTitle}`);
      let state = await openMachineFromMuseum(cdp, project.name);
      assertMachineStateVocabulary(state, 0);
      if (state.stepCount < 3) throw new Error(`${project.id} has only ${state.stepCount} machine steps`);
      if (mobile) {
        const flowVisibility = await machineFlowVisibility(cdp);
        if (!flowVisibility?.allCardsVisible) {
          throw new Error(`${project.id} initial mobile flow cards are not all visible: ${JSON.stringify(flowVisibility)}`);
        }
      }
      await capture(screenshots, cdp, `${label}-machine-${project.id}`);

      const states = [];
      for (let stepIndex = 0; stepIndex < state.stepCount; stepIndex += 1) {
        await clickSelector(cdp, '.machine-step-button', stepIndex, { scrollIntoView: false });
        await sleep(220);
        state = await machineStepState(cdp);
        if (state.activeStep !== stepIndex) throw new Error(`${project.id} step ${stepIndex + 1} did not become active`);
        if (!state.heading || !state.body) throw new Error(`${project.id} step ${stepIndex + 1} lacks heading/body`);
        assertMachineStateVocabulary(state, stepIndex);
        if (mobile) {
          const flowVisibility = await machineFlowVisibility(cdp);
          if (!flowVisibility?.allCardsVisible) {
            throw new Error(`${project.id} step ${stepIndex + 1} mobile flow cards are not all visible: ${JSON.stringify(flowVisibility)}`);
          }
        }
        states.push({ stepIndex, heading: state.heading, input: state.cards[0]?.value, process: state.cards[1]?.value, output: state.cards[2]?.value });
      }
      await closeMachineWithButton(cdp);
      return { project: project.id, steps: states, order: index + 1 };
    });
  }
}

async function moveMouseOnly(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
}

async function scrollArchiveIntoView(cdp) {
  await evaluate(cdp, 'document.querySelector(".system-archive")?.scrollIntoView({ block: "start", behavior: "instant" }), undefined');
  await sleep(950);
}

async function clickArchiveAction(cdp, text, width) {
  await moveMouseOnly(cdp, Math.max(4, width - 6), 8);
  await clickText(cdp, text, '.archive-action', { scrollIntoView: true });
}

async function testArchive(cdp, results, info, screenshots, label) {
  await attempt(results, `${label}:archive-rows-click-hover-keyboard`, async () => {
    await scrollArchiveIntoView(cdp);
    const initial = await snapshot(cdp);
    if (initial.archiveRows !== 6) throw new Error(`expected six archive rows, got ${initial.archiveRows}`);
    const missing = expectedProjects.filter((project) => !initial.archiveRowNames.includes(project.name)).map((project) => project.name);
    if (missing.length) throw new Error(`archive rows missing: ${missing.join(', ')}`);
    await capture(screenshots, cdp, `${label}-archive-index`);

    await clickSelector(cdp, '.archive-row', 3, { scrollIntoView: true });
    await sleep(350);
    let snap = await snapshot(cdp);
    if (snap.selectedArchiveRow !== 3 || snap.archiveDetailTitle !== 'IELTS Tutor') {
      throw new Error(`click selection expected IELTS Tutor row 3/detail, got row ${snap.selectedArchiveRow}/${snap.archiveDetailTitle}`);
    }

    await moveMouseOnly(cdp, Math.max(4, info.width - 6), 8);
    await evaluate(cdp, 'document.querySelectorAll(".archive-row")[4]?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" }), undefined');
    await sleep(350);
    const hoverRect = await evaluate(cdp, `(() => {
      const row = document.querySelectorAll('.archive-row')[4];
      if (!row) return null;
      const rect = row.getBoundingClientRect();
      return { x: rect.left + Math.min(rect.width - 8, 180), y: rect.top + Math.min(rect.height / 2, 30), bottom: rect.bottom, viewportHeight: window.innerHeight };
    })()`);
    if (!hoverRect) throw new Error('LexiNote archive row missing for hover');
    if (hoverRect.y < 0 || hoverRect.y > hoverRect.viewportHeight) throw new Error(`LexiNote archive row could not be scrolled into view for hover at y=${hoverRect.y}`);
    await moveMouseOnly(cdp, hoverRect.x, hoverRect.y);
    await sleep(350);
    snap = await snapshot(cdp);
    if (snap.selectedArchiveRow !== 4 || snap.archiveDetailTitle !== 'LexiNote') {
      throw new Error(`hover selection expected LexiNote row 4/detail, got row ${snap.selectedArchiveRow}/${snap.archiveDetailTitle}`);
    }

    await moveMouseOnly(cdp, Math.max(4, info.width - 6), 8);
    await evaluate(cdp, 'document.querySelectorAll(".archive-row")[0]?.focus(), undefined');
    await sleep(750);
    await pressKey(cdp, 'ArrowDown');
    await sleep(650);
    snap = await snapshot(cdp);
    if (snap.selectedArchiveRow !== 1 || snap.archiveDetailTitle !== 'DuoSync') {
      throw new Error(`ArrowDown keyboard selection expected DuoSync row 1/detail, got row ${snap.selectedArchiveRow}/${snap.archiveDetailTitle}`);
    }
    let focus = await focusSnapshot(cdp);
    if (!focus?.className.includes('archive-row') || focus.outlineStyle !== 'solid') {
      throw new Error(`archive keyboard focus missing visible outline: ${JSON.stringify(focus)}`);
    }
    await pressKey(cdp, 'End');
    await sleep(1500);
    snap = await snapshot(cdp);
    focus = await focusSnapshot(cdp);
    if (snap.selectedArchiveRow !== 5 || snap.archiveDetailTitle !== 'Dynamic Taskbar') {
      throw new Error(`End keyboard selection expected Dynamic Taskbar row 5/detail, got row ${snap.selectedArchiveRow}/${snap.archiveDetailTitle}`);
    }
    if (!focus?.className.includes('archive-row') || !focus.inViewport) {
      throw new Error(`archive End focus did not land on a visible row: ${JSON.stringify(focus)}`);
    }
    return { click: 'IELTS Tutor', hover: 'LexiNote', keyboard: ['ArrowDown DuoSync', 'End Dynamic Taskbar'] };
  });

  await attempt(results, `${label}:archive-inspect-action-returns-to-room`, async () => {
    await scrollArchiveIntoView(cdp);
    await clickSelector(cdp, '.archive-row', 3, { scrollIntoView: true });
    await sleep(300);
    await clickArchiveAction(cdp, 'Xem trong hành trình', info.width);
    await waitFor(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId === "ielts-tutor"', 'archive inspect activates IELTS room', 5000);
    await sleep(650);
    const snap = await snapshot(cdp);
    const target = await projectTargetScroll(cdp, 3);
    if (snap.roomTitle !== 'IELTS Tutor') throw new Error(`inspect action expected IELTS room, got ${snap.roomTitle}`);
    if (snap.machineOpen) throw new Error('inspect action unexpectedly opened machine mode');
    if (Math.abs(snap.scroll.y - target) > 36) throw new Error(`inspect action landed at y=${snap.scroll.y}, expected IELTS room near ${target}`);
    const focus = await focusSnapshot(cdp);
    await capture(screenshots, cdp, `${label}-archive-inspect-ielts`);
    if (!focus || focus.tag === 'body' || !focus.inViewport) {
      throw new Error(`archive inspect left keyboard focus missing or invisible after returning to the atrium: ${JSON.stringify(focus)}`);
    }
    const focusInsideGallery = await evaluate(cdp, 'document.querySelector(".atrium-stage")?.contains(document.activeElement) ?? false');
    if (!focusInsideGallery) throw new Error(`archive inspect did not move keyboard focus into the atrium: ${JSON.stringify(focus)}`);
    return { target, actualY: snap.scroll.y, focus };
  });

  await attempt(results, `${label}:archive-machine-action-opens-correct-machine`, async () => {
    await scrollArchiveIntoView(cdp);
    await clickSelector(cdp, '.archive-row', 4, { scrollIntoView: true });
    await sleep(300);
    await clickArchiveAction(cdp, 'Mở cách hoạt động', info.width);
    await waitFor(cdp, 'Boolean(document.querySelector(".machine-panel"))', 'archive machine opens', 5000);
    await sleep(1200);
    const state = await machineStepState(cdp);
    const snap = await snapshot(cdp);
    if (!state.title?.includes('LexiNote')) throw new Error(`expected LexiNote machine, got ${state.title}`);
    if (snap.activeNav !== 'lexinote') throw new Error(`archive machine activated wrong room: ${snap.activeNav}`);
    if (!snap.hud.includes('05 · LexiNote') || !snap.hud.includes('83%')) {
      throw new Error(`archive machine HUD did not settle on LexiNote/83%: ${JSON.stringify(snap.hud)}`);
    }
    assertMachineStateVocabulary(state, 0);
    const focus = await focusSnapshot(cdp);
    if (focus?.aria !== 'Đóng chế độ máy' || !focus.inViewport) {
      throw new Error(`archive machine focus is not the visible close button: ${JSON.stringify(focus)}`);
    }
    await capture(screenshots, cdp, `${label}-archive-machine-lexinote`);
    await closeMachineWithButton(cdp);
    return { machineTitle: state.title, hud: snap.hud, activeNav: snap.activeNav };
  });
}

async function testKeyboardAccessibility(cdp, results, info, screenshots, label) {
  await attempt(results, `${label}:keyboard-room-and-machine-control`, async () => {
    if (await evaluate(cdp, 'Boolean(document.querySelector(".machine-panel"))')) await closeMachineWithButton(cdp).catch(() => {});
    await scrollToProject(cdp, 0);
    await pressKey(cdp, 'ArrowRight');
    await waitFor(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId === "duosync"', 'ArrowRight selects DuoSync', 3500);
    await pressKey(cdp, 'ArrowLeft');
    await waitFor(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId === "control-desk"', 'ArrowLeft selects Control Desk', 3500);
    await pressKey(cdp, 'PageDown');
    await waitFor(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId === "duosync"', 'PageDown selects DuoSync', 3500);
    await pressKey(cdp, 'PageUp');
    await waitFor(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId === "control-desk"', 'PageUp selects Control Desk', 3500);

    await pressKey(cdp, 'm');
    await waitFor(cdp, 'Boolean(document.querySelector(".machine-panel"))', 'M opens machine', 3500);
    const focusOpen = await focusSnapshot(cdp);
    if (focusOpen?.aria !== 'Đóng chế độ máy' || focusOpen.outlineStyle !== 'solid') {
      throw new Error(`keyboard machine open focus/outline wrong: ${JSON.stringify(focusOpen)}`);
    }
    const beforeStep = await machineStepState(cdp);
    await pressKey(cdp, 'ArrowRight');
    await sleep(220);
    const afterStep = await machineStepState(cdp);
    if (afterStep.activeStep !== beforeStep.activeStep + 1) throw new Error(`machine ArrowRight moved ${beforeStep.activeStep} to ${afterStep.activeStep}`);
    const room = await evaluate(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
    if (room !== 'control-desk') throw new Error(`machine step key changed room to ${room}`);
    await pressKey(cdp, 'Escape');
    await waitFor(cdp, '!document.querySelector(".machine-panel")', 'Escape closes machine', 3000);
    const focusClose = await focusSnapshot(cdp);
    if (focusClose?.text !== 'Xem cách hoạt động' || !focusClose.inViewport) {
      throw new Error(`keyboard close did not restore visible trigger focus: ${JSON.stringify(focusClose)}`);
    }
    return { focusOpen, focusClose };
  });

  await attempt(results, `${label}:tab-exit-focus-safe`, async () => {
    await scrollToProject(cdp, 0);
    if (!(await evaluate(cdp, 'Boolean(document.querySelector(".machine-panel"))'))) {
      await pressKey(cdp, 'm');
      await waitFor(cdp, 'Boolean(document.querySelector(".machine-panel"))', 'machine open for tab test', 3500);
    }
    const startY = await evaluate(cdp, 'Math.round(window.scrollY)');
    const trail = [];
    for (let index = 0; index < 6; index += 1) {
      await pressKey(cdp, 'Tab');
      await sleep(150);
      trail.push(await focusSnapshot(cdp));
    }

    const machineControlTrail = trail.slice(0, 5).filter((item) => item && ['button', 'a'].includes(item.tag));
    if (machineControlTrail.length < 5) throw new Error(`too few machine controls in Tab trail: ${JSON.stringify(trail)}`);
    const withoutOutline = machineControlTrail.filter((item) => item.outlineStyle === 'none' || item.outlineWidth === '0px' || !item.inViewport);
    if (withoutOutline.length > 0) throw new Error(`machine keyboard focus lacks a visible in-viewport outline: ${JSON.stringify(withoutOutline)}`);

    await sleep(1500);
    const settledFocus = await focusSnapshot(cdp);
    const machineOpen = await evaluate(cdp, 'Boolean(document.querySelector(".machine-panel"))');
    if (!settledFocus || settledFocus.tag === 'body' || !settledFocus.inViewport) {
      await capture(screenshots, cdp, `${label}-machine-tab-focus-loss`);
      throw new Error(`Tabbing past the machine controls lost visible keyboard focus: ${JSON.stringify({ startY, trail, settledFocus, machineOpen })}`);
    }
    if (settledFocus.outlineStyle === 'none' || settledFocus.outlineWidth === '0px') {
      throw new Error(`settled keyboard focus lacks a visible outline after leaving machine controls: ${JSON.stringify(settledFocus)}`);
    }
    if (!machineOpen && settledFocus.scrollY < startY + 200) {
      throw new Error(`Tabbing out of machine mode was yanked back toward the atrium instead of continuing forward: ${JSON.stringify({ startY, settledFocus, trail })}`);
    }
    return { startY, machineOpen, settledFocus, trail };
  });

  await attempt(results, `${label}:gallery-keys-scoped-away-from-about`, async () => {
    if (await evaluate(cdp, 'Boolean(document.querySelector(".machine-panel"))')) await closeMachineWithButton(cdp).catch(() => {});
    await evaluate(cdp, 'document.querySelector(".about-closing")?.scrollIntoView({ block: "start", behavior: "instant" }), undefined');
    await sleep(750);
    const before = await snapshot(cdp);
    await pressKey(cdp, 'PageDown');
    await sleep(350);
    await pressKey(cdp, 'PageUp');
    await sleep(350);
    await pressKey(cdp, 'm');
    await sleep(350);
    const after = await snapshot(cdp);
    if (after.activeNav !== before.activeNav) throw new Error(`PageUp/PageDown in About changed active room ${before.activeNav} → ${after.activeNav}`);
    if (after.machineOpen) throw new Error('M opened machine mode while the visitor was in About');
    return { activeBefore: before.activeNav, activeAfter: after.activeNav, scrollBefore: before.scroll.y, scrollAfter: after.scroll.y };
  });
}

async function runInteractiveViewport({ label, width, height, mobile }) {
  const browser = await launchChromium({ name: label, tmpDir, width, height });
  const results = [];
  const screenshots = [];
  const info = { label, width, height, mobile, browserVersion: browser.browserVersion };
  const observations = createObservations(browser.cdp);

  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, width, height, mobile);
    await navigate(browser.cdp, appUrl);
    await waitFor(
      browser.cdp,
      'Boolean(document.querySelector("canvas") || document.querySelector(".static-exhibition"))',
      'canvas or static exhibition',
      mobile ? 12000 : 14000,
    );
    await sleep(1600);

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

    await testInitialViewport(browser.cdp, results, info, screenshots, label);
    await testScrollJourney(browser.cdp, results, info, screenshots, label, mobile);
    await testDetailedMachineMode(browser.cdp, results, screenshots, label);
    await auditAllMachines(browser.cdp, results, screenshots, label, mobile);
    await testArchive(browser.cdp, results, info, screenshots, label);
    await testKeyboardAccessibility(browser.cdp, results, info, screenshots, label);

    info.final = await snapshot(browser.cdp);
    await attempt(results, `${label}:final-responsive-regression`, async () => {
      if (info.final.scroll.xOverflow > 0) throw new Error(`horizontal overflow ${info.final.scroll.xOverflow}px; offenders ${JSON.stringify(info.final.scroll.offenders)}`);
      if (info.final.smallTargets.length > 0) throw new Error(`touch targets below 44px: ${JSON.stringify(info.final.smallTargets)}`);
      if (info.final.h1Count !== 1) throw new Error(`expected exactly one h1 at end, got ${info.final.h1Count}`);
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
    if (mode === 'low-power') {
      await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `try { Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, get: () => 2 }); } catch { Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { configurable: true, get: () => 2 }); }`,
      });
    }
    await navigate(browser.cdp, appUrl);
    await waitFor(browser.cdp, 'Boolean(document.querySelector(".static-exhibition") || document.querySelector("canvas"))', 'fallback or canvas', 10000);
    await sleep(900);

    info.snapshot = await snapshot(browser.cdp);
    info.environment = await evaluate(browser.cdp, `(() => ({
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      hardwareConcurrency: navigator.hardwareConcurrency,
      deviceMemory: navigator.deviceMemory ?? null,
      webgl: (() => { try { return Boolean(document.createElement('canvas').getContext('webgl')); } catch { return false; } })(),
    }))()`);
    info.colors = await evaluate(browser.cdp, colorSnapshotExpression);
    info.colorAnalysis = analyzeColors(info.colors);
    await capture(screenshots, browser.cdp, `${label}-01-static-top`);

    await attempt(results, `${label}:static-fallback-content`, async () => {
      const snap = info.snapshot;
      if (!snap.staticMode) throw new Error(`${mode} did not render StaticExhibition`);
      if (snap.canvasCount !== 0) throw new Error(`${mode} still rendered ${snap.canvasCount} canvases`);
      if (snap.staticProjectCount !== 6) throw new Error(`expected 6 static projects, got ${snap.staticProjectCount}`);
      if (snap.staticStepCount < 18) throw new Error(`expected all machine steps in DOM, got ${snap.staticStepCount}`);
      if (snap.visualizationNoteCount < 6) throw new Error(`expected visualization notes, got ${snap.visualizationNoteCount}`);
      if (snap.scroll.xOverflow > 0) throw new Error(`horizontal overflow ${snap.scroll.xOverflow}px; offenders ${JSON.stringify(snap.scroll.offenders)}`);
      if (snap.smallTargets.length > 0) throw new Error(`touch targets below 44px: ${JSON.stringify(snap.smallTargets)}`);
      if (!info.colorAnalysis.ok) throw new Error(info.colorAnalysis.problems.join('; '));
      return {
        projects: snap.staticProjectCount,
        machineSteps: snap.staticStepCount,
        visualizationNotes: snap.visualizationNoteCount,
        ratios: info.colorAnalysis.ratios,
      };
    });

    await attempt(results, `${label}:static-project-facts-and-safety`, async () => {
      const content = await evaluate(browser.cdp, String.raw`(() => {
        const text = document.body.innerText;
        return {
          projects: [...document.querySelectorAll('.static-project h2')].map((element) => element.textContent.trim()),
          hasPlaceholder: /lorem ipsum|placeholder|todo/i.test(text),
          hasPrivateWords: /token|secret|api key|private customer/i.test(text),
          invalidAnchors: [...document.querySelectorAll('.static-nav a')]
            .map((element) => element.getAttribute('href'))
            .filter((href) => !href || (href.startsWith('#') && !document.querySelector(href))),
          flowFacts: [...document.querySelectorAll('.static-io')].length,
        };
      })()`);
      const missing = expectedProjects.filter((project) => !content.projects.includes(project.name)).map((project) => project.name);
      if (missing.length) throw new Error(`missing projects ${missing.join(', ')}`);
      if (content.hasPlaceholder) throw new Error('placeholder text found');
      if (content.hasPrivateWords) throw new Error('private/secret-like wording found');
      if (content.invalidAnchors.length > 0) throw new Error(`broken static nav anchors: ${content.invalidAnchors.join(', ')}`);
      if (content.flowFacts < 18) throw new Error(`expected input/output facts for all static machine steps, got ${content.flowFacts}`);
      await evaluate(browser.cdp, 'document.querySelector(".static-project:nth-of-type(2)")?.scrollIntoView({ block: "start", behavior: "instant" }), undefined');
      await sleep(450);
      await capture(screenshots, browser.cdp, `${label}-02-static-project`);
      return content;
    });

    await attempt(results, `${label}:static-archive-remains-understandable`, async () => {
      await scrollArchiveIntoView(browser.cdp);
      let snap = await snapshot(browser.cdp);
      if (snap.archiveRows !== 6) throw new Error(`fallback archive expected six rows, got ${snap.archiveRows}`);
      if (!snap.archiveDetailTitle) throw new Error('fallback archive detail panel missing');
      await clickSelector(browser.cdp, '.archive-row', 1, { scrollIntoView: true });
      await sleep(350);
      snap = await snapshot(browser.cdp);
      if (snap.selectedArchiveRow !== 1 || snap.archiveDetailTitle !== 'DuoSync') {
        throw new Error(`fallback archive click expected DuoSync, got row ${snap.selectedArchiveRow}/${snap.archiveDetailTitle}`);
      }
      if (snap.scroll.xOverflow > 0) throw new Error(`fallback archive horizontal overflow ${snap.scroll.xOverflow}px`);
      await capture(screenshots, browser.cdp, `${label}-03-static-archive`);
      return { rows: snap.archiveRows, detail: snap.archiveDetailTitle };
    });

    await attempt(results, `${label}:fallback-archive-actions-not-dead`, async () => {
      const actionCount = await evaluate(browser.cdp, 'document.querySelectorAll(".archive-action").length');
      if (actionCount === 0) return { actions: 'not rendered in static fallback' };

      const exercise = async (text, screenshotLabel) => {
        await scrollArchiveIntoView(browser.cdp);
        await clickSelector(browser.cdp, '.archive-row', 1, { scrollIntoView: true });
        await sleep(300);
        await moveMouseOnly(browser.cdp, Math.max(4, width - 6), 8);
        await evaluate(browser.cdp, `(() => {
          const button = [...document.querySelectorAll('.archive-action')].find((candidate) => candidate.textContent.includes(${JSON.stringify(text)}));
          button?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        })(), undefined`);
        await sleep(500);
        const before = await snapshot(browser.cdp);
        await clickText(browser.cdp, text, '.archive-action', { scrollIntoView: false });
        await sleep(1100);
        const effect = await evaluate(browser.cdp, `(() => {
          const target = document.querySelector('#project-duosync');
          const rect = target?.getBoundingClientRect();
          return {
            scrollY: Math.round(window.scrollY),
            machineOpen: Boolean(document.querySelector('.machine-panel')),
            detail: document.querySelector('.system-archive__detail h3')?.textContent.trim() ?? null,
            targetVisible: Boolean(rect && rect.bottom >= 0 && rect.top <= window.innerHeight),
            targetTop: rect ? Math.round(rect.top) : null,
          };
        })()`);
        await capture(screenshots, browser.cdp, screenshotLabel);
        const visibleEffect = effect.machineOpen || Math.abs(effect.scrollY - before.scroll.y) > 120 || effect.targetVisible;
        if (!visibleEffect) {
          throw new Error(`fallback archive action “${text}” produced no visible effect: beforeY=${before.scroll.y}, after=${JSON.stringify(effect)}`);
        }
        return { text, beforeY: before.scroll.y, effect };
      };

      const inspect = await exercise('Xem trong hành trình', `${label}-04-static-inspect-action`);
      const machine = await exercise('Mở cách hoạt động', `${label}-05-static-machine-action`);
      return { inspect, machine };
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

async function testAssets(results) {
  await attempt(results, 'assets:github-cv-portrait-og-regression', async () => {
    const checks = [];
    const comparePairs = [
      { urlPath: 'assets/cv-dang-tuan-kiet.pdf', publicPath: 'public/assets/cv-dang-tuan-kiet.pdf', legacyPath: 'legacy/CV Professionnel Minimaliste Bleu.pdf', kind: 'cv' },
      { urlPath: 'assets/dang-tuan-kiet.jpg', publicPath: 'public/assets/dang-tuan-kiet.jpg', legacyPath: 'legacy/5.jpg', kind: 'portrait' },
    ];
    const hash = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
    for (const item of comparePairs) {
      const response = await fetch(new URL(item.urlPath, appUrl));
      if (!response.ok) throw new Error(`${item.kind} asset HTTP ${response.status}`);
      const served = Buffer.from(await response.arrayBuffer());
      const publicBytes = fs.readFileSync(path.join(rootDir, item.publicPath));
      const legacyBytes = fs.readFileSync(path.join(rootDir, item.legacyPath));
      const servedHash = hash(served);
      if (servedHash !== hash(publicBytes)) throw new Error(`${item.kind} served bytes differ from public asset`);
      if (hash(publicBytes) !== hash(legacyBytes)) throw new Error(`${item.kind} public asset is not byte-identical to the legacy source`);
      checks.push({ kind: item.kind, bytes: served.length, sha256: servedHash });
    }
    for (const asset of ['assets/og-cover.jpg', 'favicon.svg']) {
      const response = await fetch(new URL(asset, appUrl));
      if (!response.ok) throw new Error(`${asset} HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length < 100) throw new Error(`${asset} suspiciously small: ${bytes.length} bytes`);
      checks.push({ kind: asset, bytes: bytes.length });
    }
    return checks;
  });
}

async function main() {
  const startedAt = nowIso();
  const scenarios = [];

  scenarios.push(await runInteractiveViewport({ label: 'desktop-1440', width: 1440, height: 900, mobile: false }));
  scenarios.push(await runInteractiveViewport({ label: 'mobile-390', width: 390, height: 844, mobile: true }));
  scenarios.push(await runFallbackViewport({ label: 'reduced-desktop-1440', width: 1440, height: 900, mobile: false, mode: 'reduced-motion' }));
  scenarios.push(await runFallbackViewport({ label: 'reduced-mobile-390', width: 390, height: 844, mobile: true, mode: 'reduced-motion' }));
  scenarios.push(await runFallbackViewport({ label: 'nowebgl-desktop-1440', width: 1440, height: 900, mobile: false, mode: 'no-webgl' }));
  scenarios.push(await runFallbackViewport({ label: 'lowpower-desktop-1440', width: 1440, height: 900, mobile: false, mode: 'low-power' }));

  const assetResults = [];
  await testAssets(assetResults);

  const allResults = [...scenarios.flatMap((scenario) => scenario.results), ...assetResults];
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
