#!/usr/bin/env node
/*
 * Dependency-free end-to-end smoke test for the Portfolio atrium shell.
 * Uses real headless Chromium through the Chrome DevTools Protocol.
 *
 * Prerequisite: serve the production build, for example:
 *   npm run preview -- --port 4173
 * Then run:
 *   node tests/e2e/atrium-shell-cdp.mjs
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const e2eDir = path.dirname(__filename);
const rootDir = path.resolve(e2eDir, '../..');
const evidenceDir = path.join(rootDir, '.ui-gate');
const tmpDir = path.join(rootDir, '.tmp');
const reportPath = path.join(tmpDir, 'atrium-e2e-report.json');
const appUrl = process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:4173/Portfolio/';
const chromiumBin = process.env.CHROMIUM_BIN ?? '/usr/bin/chromium';

fs.mkdirSync(evidenceDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

if (typeof WebSocket !== 'function') {
  console.error('This test needs Node with a global WebSocket implementation (Node 22+).');
  process.exit(2);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function nowIso() {
  return new Date().toISOString();
}

function normalizeWsData(data) {
  if (typeof data === 'string') return data;
  if (data instanceof ArrayBuffer) return Buffer.from(data).toString('utf8');
  if (ArrayBuffer.isView(data)) return Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString('utf8');
  return String(data);
}

async function connectCdp(webSocketUrl) {
  const ws = new WebSocket(webSocketUrl);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out connecting to Chromium CDP')), 8000);
    ws.addEventListener('open', () => {
      clearTimeout(timer);
      resolve();
    }, { once: true });
    ws.addEventListener('error', (event) => {
      clearTimeout(timer);
      reject(new Error(`CDP WebSocket error: ${event.message ?? 'unknown'}`));
    }, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();

  ws.addEventListener('message', (event) => {
    let message;
    try {
      message = JSON.parse(normalizeWsData(event.data));
    } catch {
      return;
    }

    if (message.id) {
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      if (message.error) {
        request.reject(new Error(`${request.method}: ${message.error.message ?? JSON.stringify(message.error)}`));
      } else {
        request.resolve(message.result ?? {});
      }
      return;
    }

    const callbacks = listeners.get(message.method);
    if (callbacks) {
      for (const callback of [...callbacks]) callback(message.params ?? {});
    }
  });

  return {
    send(method, params = {}) {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject, method });
        ws.send(JSON.stringify({ id, method, params }));
      });
    },
    on(method, callback) {
      if (!listeners.has(method)) listeners.set(method, new Set());
      listeners.get(method).add(callback);
      return () => listeners.get(method)?.delete(callback);
    },
    close() {
      try {
        ws.close();
      } catch {
        // already closed
      }
    },
  };
}

async function launchChromium(name, extraArgs = []) {
  const port = 12000 + Math.floor(Math.random() * 20000);
  const profileDir = path.join(tmpDir, `chromium-profile-${name}-${process.pid}-${Date.now()}`);
  fs.mkdirSync(profileDir, { recursive: true });

  const args = [
    '--headless=new',
    '--no-sandbox',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-dev-shm-usage',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--metrics-recording-only',
    '--mute-audio',
    '--force-color-profile=srgb',
    '--window-size=1440,900',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    ...extraArgs,
    'about:blank',
  ];

  const child = spawn(chromiumBin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
    if (stderr.length > 20000) stderr = stderr.slice(-20000);
  });

  let version = null;
  const started = Date.now();
  while (Date.now() - started < 10000) {
    if (child.exitCode !== null) break;
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) {
        version = await response.json();
        break;
      }
    } catch {
      // Chromium is still starting.
    }
    await sleep(100);
  }

  if (!version) {
    child.kill('SIGKILL');
    throw new Error(`Chromium did not expose CDP. stderr tail: ${stderr.slice(-1200)}`);
  }

  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => response.json());
  const pageTarget = targets.find((target) => target.type === 'page');
  if (!pageTarget) throw new Error('Chromium did not expose a page target');
  const cdp = await connectCdp(pageTarget.webSocketDebuggerUrl);

  async function close() {
    cdp.close();
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      const terminated = await Promise.race([
        new Promise((resolve) => child.once('exit', () => resolve(true))),
        sleep(2500).then(() => false),
      ]);
      if (!terminated && child.exitCode === null) {
        child.kill('SIGKILL');
        await Promise.race([
          new Promise((resolve) => child.once('exit', () => resolve(true))),
          sleep(1000).then(() => false),
        ]);
      }
    }
    for (let attempt = 0; attempt < 6; attempt += 1) {
      try {
        await fs.promises.rm(profileDir, { recursive: true, force: true });
        break;
      } catch {
        if (attempt === 5) {
          console.warn(`Could not remove temporary Chromium profile ${profileDir}; leaving it for later cleanup`);
        } else {
          await sleep(250);
        }
      }
    }
  }

  return { cdp, close, stderr: () => stderr, browserVersion: version.Browser };
}

function createObservations(cdp) {
  const observations = {
    consoleErrors: [],
    consoleWarnings: [],
    exceptions: [],
    logEntries: [],
    networkFailures: [],
    httpErrors: [],
  };

  const stringifyRemote = (object) => {
    if (!object) return '';
    if (object.type === 'string') return object.value ?? '';
    return object.description ?? object.value ?? object.unserializableValue ?? object.type ?? '';
  };

  cdp.on('Runtime.consoleAPICalled', (event) => {
    const text = event.args.map(stringifyRemote).join(' ');
    const item = `${event.type}: ${text}`.slice(0, 1200);
    if (event.type === 'error') observations.consoleErrors.push(item);
    if (event.type === 'warning') observations.consoleWarnings.push(item);
  });
  cdp.on('Runtime.exceptionThrown', (event) => {
    const details = event.exceptionDetails;
    observations.exceptions.push((details.exception?.description ?? details.text ?? 'unknown exception').slice(0, 1600));
  });
  cdp.on('Log.entryAdded', (event) => {
    const entry = event.entry;
    const item = `${entry.level}/${entry.source}: ${entry.text}`.slice(0, 1200);
    observations.logEntries.push(item);
    if (entry.level === 'error') observations.consoleErrors.push(item);
  });
  cdp.on('Network.loadingFailed', (event) => {
    if (!event.canceled) observations.networkFailures.push(`${event.errorText ?? 'failed'} ${event.type ?? ''}`.trim());
  });
  cdp.on('Network.responseReceived', (event) => {
    if (event.response.status >= 400) {
      observations.httpErrors.push(`${event.response.status} ${event.response.url}`);
    }
  });

  return observations;
}

async function evaluate(cdp, expression) {
  const response = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true,
  });
  if (response.exceptionDetails) {
    const detail = response.exceptionDetails.exception?.description ?? response.exceptionDetails.text ?? 'evaluation failed';
    throw new Error(detail);
  }
  return response.result?.value;
}

async function waitFor(cdp, expression, label, timeout = 6000) {
  const started = Date.now();
  let lastError = null;
  while (Date.now() - started < timeout) {
    try {
      if (await evaluate(cdp, expression)) return true;
    } catch (error) {
      lastError = error;
    }
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${label}${lastError ? ` (${lastError.message})` : ''}`);
}

async function preparePage(cdp, observations) {
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Log.enable');
  observations.consoleErrors.length = 0;
  observations.consoleWarnings.length = 0;
  observations.exceptions.length = 0;
  observations.logEntries.length = 0;
  observations.networkFailures.length = 0;
  observations.httpErrors.length = 0;
}

async function navigate(cdp, url) {
  const loadPromise = new Promise((resolve) => {
    const off = cdp.on('Page.loadEventFired', () => {
      off();
      resolve();
    });
    setTimeout(() => {
      off();
      resolve();
    }, 10000);
  });
  await cdp.send('Page.navigate', { url });
  await loadPromise;
  await waitFor(cdp, 'document.readyState === "complete"', 'document complete', 8000);
}

async function setViewport(cdp, width, height, mobile) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
    screenWidth: width,
    screenHeight: height,
  });
}

async function screenshot(cdp, fileName) {
  const result = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: false,
    fromSurface: true,
  });
  const filePath = path.join(evidenceDir, fileName);
  fs.writeFileSync(filePath, Buffer.from(result.data, 'base64'));
  return path.relative(rootDir, filePath);
}

function rectExpression(selector, index = 0) {
  return `(() => {
    const elements = [...document.querySelectorAll(${JSON.stringify(selector)})];
    const element = elements[${index}];
    if (!element) return null;
    element.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
      text: element.textContent?.trim() ?? '',
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    };
  })()`;
}

async function clickPoint(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
}

async function clickSelector(cdp, selector, index = 0) {
  const rect = await evaluate(cdp, rectExpression(selector, index));
  if (!rect) throw new Error(`No element for selector ${selector}[${index}]`);
  if (rect.width < 1 || rect.height < 1) throw new Error(`Element has no visible box: ${selector}[${index}]`);
  if (rect.x < -2 || rect.x > rect.viewportWidth + 2 || rect.y < -2 || rect.y > rect.viewportHeight + 2) {
    throw new Error(`Element center is outside viewport at ${Math.round(rect.x)},${Math.round(rect.y)}: ${selector}[${index}]`);
  }
  await sleep(80);
  await clickPoint(cdp, rect.x, rect.y);
  return rect;
}

async function clickText(cdp, text, selector = 'button, a') {
  const expression = `(() => {
    const needle = ${JSON.stringify(text)};
    const element = [...document.querySelectorAll(${JSON.stringify(selector)})]
      .find((candidate) => (candidate.textContent ?? '').replace(/\\s+/g, ' ').trim().includes(needle));
    if (!element) return null;
    element.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height,
      text: element.textContent?.trim() ?? '',
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    };
  })()`;
  const rect = await evaluate(cdp, expression);
  if (!rect) throw new Error(`No clickable element containing text “${text}”`);
  if (rect.x < -2 || rect.x > rect.viewportWidth + 2 || rect.y < -2 || rect.y > rect.viewportHeight + 2) {
    throw new Error(`Text target “${text}” is outside viewport at ${Math.round(rect.x)},${Math.round(rect.y)}`);
  }
  await sleep(80);
  await clickPoint(cdp, rect.x, rect.y);
  return rect;
}

const keyMap = {
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37, nativeVirtualKeyCode: 37 },
  Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 },
  Escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 },
  Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 },
  PageDown: { key: 'PageDown', code: 'PageDown', windowsVirtualKeyCode: 34, nativeVirtualKeyCode: 34 },
  PageUp: { key: 'PageUp', code: 'PageUp', windowsVirtualKeyCode: 33, nativeVirtualKeyCode: 33 },
  m: { key: 'm', code: 'KeyM', windowsVirtualKeyCode: 77, nativeVirtualKeyCode: 77 },
};

async function pressKey(cdp, keyName) {
  const key = keyMap[keyName];
  if (!key) throw new Error(`No key mapping for ${keyName}`);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', ...key });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
}

function record(results, id, status, detail) {
  results.push({ id, status, detail, at: nowIso() });
}

async function attempt(results, id, fn) {
  try {
    const detail = await fn();
    record(results, id, 'pass', detail ?? 'ok');
    return true;
  } catch (error) {
    record(results, id, 'fail', error instanceof Error ? error.message : String(error));
    return false;
  }
}

function rgbToLuminance(rgb) {
  const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(rgb ?? '');
  if (!match) return null;
  const values = [Number(match[1]), Number(match[2]), Number(match[3])].map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
}

function contrastRatio(foreground, background) {
  const a = rgbToLuminance(foreground);
  const b = rgbToLuminance(background);
  if (a === null || b === null) return null;
  const light = Math.max(a, b);
  const dark = Math.min(a, b);
  return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100;
}

const domSnapshotExpression = `(() => {
  const text = (selector) => document.querySelector(selector)?.textContent?.replace(/\\s+/g, ' ').trim() ?? null;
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
      text: element.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 60) ?? '',
      width: Math.round(element.getBoundingClientRect().width),
      height: Math.round(element.getBoundingClientRect().height),
    }));
  return {
    title: document.title,
    h1: text('h1'),
    roomTitle: text('.museum-label.is-room h2'),
    machineTitle: text('.machine-panel-header h2'),
    staticMode: Boolean(document.querySelector('.static-exhibition')),
    canvasCount: document.querySelectorAll('canvas').length,
    canvasAriaLabel: document.querySelector('canvas')?.getAttribute('aria-label') ?? null,
    activeNav: document.querySelector('.wayfinding-button.is-active')?.dataset.projectId ?? null,
    activeAriaCurrent: document.querySelector('.wayfinding-button[aria-current="page"]')?.dataset.projectId ?? null,
    navCount: document.querySelectorAll('.wayfinding-button').length,
    staticProjectCount: document.querySelectorAll('.static-project').length,
    staticStepCount: document.querySelectorAll('.static-machine-steps > li').length,
    visualizationNoteCount: [...document.querySelectorAll('.visualization-note')].filter((element) => element.textContent.includes('Mô phỏng')).length,
    scroll: {
      innerWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      innerHeight: window.innerHeight,
      documentHeight: document.documentElement.scrollHeight,
      xOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
      offenders,
    },
    smallTargets,
  };
})()`;

async function snapshot(cdp) {
  return evaluate(cdp, domSnapshotExpression);
}

const layoutSnapshotExpression = `(() => {
  const rectFor = (selector) => {
    const element = document.querySelector(selector);
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      left: Math.round(rect.left),
      top: Math.round(rect.top),
      right: Math.round(rect.right),
      bottom: Math.round(rect.bottom),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  };
  const overlap = (a, b) => {
    if (!a || !b) return 0;
    const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return Math.round(width * height);
  };
  const nav = rectFor('.gallery-wayfinding');
  const museum = rectFor('.museum-label');
  const machine = rectFor('.machine-panel');
  const help = rectFor('.scene-help');
  return {
    viewport: { width: window.innerWidth, height: window.innerHeight },
    nav,
    museum,
    machine,
    help,
    overlaps: {
      navMuseum: overlap(nav, museum),
      navMachine: overlap(nav, machine),
      museumMachine: overlap(museum, machine),
      helpMuseum: overlap(help, museum),
      helpMachine: overlap(help, machine),
    },
  };
})()`;

async function layoutSnapshot(cdp) {
  return evaluate(cdp, layoutSnapshotExpression);
}

const colorSnapshotExpression = `(() => {
  const colorOf = (selector, property) => {
    const element = document.querySelector(selector);
    return element ? getComputedStyle(element)[property] : null;
  };
  const bodyBackground = getComputedStyle(document.body).backgroundColor;
  const measuredSurface = colorOf('.museum-label', 'backgroundColor') ?? bodyBackground;
  return {
    bodyBackground,
    bodyText: getComputedStyle(document.body).color,
    surface: measuredSurface,
    secondaryText: colorOf('.museum-positioning, .project-summary, .static-copy > p', 'color'),
    accentText: colorOf('.room-meta, .museum-owner', 'color'),
    primaryButtonBackground: colorOf('.primary-action', 'backgroundColor'),
    primaryButtonText: colorOf('.primary-action', 'color'),
    fontFamily: getComputedStyle(document.body).fontFamily,
  };
})()`;

function analyzeColors(colors) {
  if (!colors) return { ok: false, problems: ['no color snapshot'] };
  const problems = [];
  const bodyContrast = contrastRatio(colors.bodyText, colors.bodyBackground);
  const secondarySurface = colors.surface ?? colors.bodyBackground;
  const secondaryContrast = contrastRatio(colors.secondaryText, secondarySurface);
  const accentContrast = contrastRatio(colors.accentText, secondarySurface);
  const primaryContrast = contrastRatio(colors.primaryButtonText, colors.primaryButtonBackground);
  if (bodyContrast !== null && bodyContrast < 4.5) problems.push(`body contrast ${bodyContrast}`);
  if (secondaryContrast !== null && secondaryContrast < 4.5) problems.push(`secondary contrast ${secondaryContrast}`);
  if (accentContrast !== null && accentContrast < 4.5) problems.push(`accent contrast ${accentContrast}`);
  if (primaryContrast !== null && primaryContrast < 4.5) problems.push(`primary button contrast ${primaryContrast}`);
  return {
    ok: problems.length === 0,
    problems,
    ratios: { bodyContrast, secondaryContrast, accentContrast, primaryContrast },
  };
}

async function machineStepState(cdp) {
  return evaluate(cdp, `(() => {
    const buttons = [...document.querySelectorAll('.machine-step-button')];
    const cards = [...document.querySelectorAll('.flow-card')].map((card) => ({
      label: card.querySelector('span')?.textContent?.trim() ?? '',
      value: card.querySelector('strong')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
    }));
    return {
      open: Boolean(document.querySelector('.machine-panel')),
      heading: document.querySelector('.machine-panel-body h3')?.textContent?.replace(/\\s+/g, ' ').trim() ?? null,
      body: document.querySelector('.machine-panel-body p')?.textContent?.replace(/\\s+/g, ' ').trim() ?? null,
      activeStep: buttons.findIndex((button) => button.classList.contains('is-active')),
      stepCount: buttons.length,
      cards,
      note: document.querySelector('.machine-panel .visualization-note')?.textContent?.replace(/\\s+/g, ' ').trim() ?? null,
      focusLabel: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.replace(/\\s+/g, ' ').trim() ?? document.activeElement?.tagName ?? null,
      previousDisabled: [...document.querySelectorAll('.machine-controls button')].find((button) => button.textContent.includes('Bước trước'))?.disabled ?? null,
      nextDisabled: [...document.querySelectorAll('.machine-controls button')].find((button) => button.textContent.includes('Bước tiếp theo'))?.disabled ?? null,
    };
  })()`);
}

async function machineFlowVisibility(cdp) {
  return evaluate(cdp, `(() => {
    const body = document.querySelector('.machine-panel-body');
    if (!body) return null;
    const bodyRect = body.getBoundingClientRect();
    const cards = [...document.querySelectorAll('.machine-flow .flow-card')].map((card) => {
      const rect = card.getBoundingClientRect();
      return {
        label: card.querySelector('span')?.textContent?.trim() ?? '',
        top: Math.round(rect.top),
        bottom: Math.round(rect.bottom),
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
  })()`);
}

async function closeMachineWithButton(cdp) {
  await clickSelector(cdp, '.machine-panel .icon-button');
  await waitFor(cdp, '!document.querySelector(".machine-panel")', 'machine panel closed', 3000);
}

async function auditAllMachines(cdp, results, prefix, screenshots = []) {
  const projects = await evaluate(cdp, `[...document.querySelectorAll('.wayfinding-button')].map((button) => ({
    id: button.dataset.projectId,
    label: button.textContent.replace(/\\s+/g, ' ').trim(),
  }))`);

  for (const project of projects) {
    await attempt(results, `${prefix}:machine:${project.id}`, async () => {
      if (await evaluate(cdp, 'Boolean(document.querySelector(".machine-panel"))')) {
        await closeMachineWithButton(cdp).catch(() => {});
      }
      await clickSelector(cdp, `.wayfinding-button[data-project-id="${project.id}"]`);
      await sleep(650);
      screenshots.push(await screenshot(cdp, `${prefix}-room-${project.id}.png`));
      await clickText(cdp, 'Xem cách hoạt động');
      await waitFor(cdp, 'Boolean(document.querySelector(".machine-panel"))', `machine panel for ${project.id}`, 3500);
      const stepCount = await evaluate(cdp, 'document.querySelectorAll(".machine-step-button").length');
      if (stepCount < 3) throw new Error(`${project.id} has only ${stepCount} machine steps`);
      const states = [];
      for (let index = 0; index < stepCount; index += 1) {
        await clickSelector(cdp, '.machine-step-button', index);
        await sleep(260);
        screenshots.push(await screenshot(cdp, `${prefix}-machine-${project.id}-step-${index + 1}.png`));
        const state = await machineStepState(cdp);
        states.push({ index, heading: state.heading, input: state.cards[0]?.value, output: state.cards[2]?.value });
        if (state.activeStep !== index) throw new Error(`${project.id} step ${index + 1} did not become active`);
        if (!state.heading || !state.body) throw new Error(`${project.id} step ${index + 1} lacks heading/body`);
        if (!state.cards[0]?.value || !state.cards[1]?.value || !state.cards[2]?.value) {
          throw new Error(`${project.id} step ${index + 1} lacks input/process/output`);
        }
        if (!state.note?.includes('Mô phỏng')) throw new Error(`${project.id} step ${index + 1} lacks visualization note`);
        if (prefix === 'mobile-390') {
          const flowVisibility = await machineFlowVisibility(cdp);
          if (!flowVisibility?.allCardsVisible) {
            throw new Error(`${project.id} step ${index + 1} mobile flow cards are not all visible: ${JSON.stringify(flowVisibility)}`);
          }
        }
      }
      await closeMachineWithButton(cdp);
      return { project: project.id, steps: states };
    });
  }
}

async function testKeyboard(cdp, results, prefix, screenshots = []) {
  await attempt(results, `${prefix}:keyboard:arrow-navigation`, async () => {
    await pressKey(cdp, 'ArrowRight');
    await sleep(250);
    let active = await evaluate(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
    if (active !== 'duosync') throw new Error(`ArrowRight expected duosync, got ${active}`);
    await pressKey(cdp, 'ArrowLeft');
    await sleep(250);
    active = await evaluate(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
    if (active !== 'control-desk') throw new Error(`ArrowLeft expected control-desk, got ${active}`);
    await pressKey(cdp, 'ArrowLeft');
    await sleep(250);
    active = await evaluate(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
    if (active !== 'dynamic-taskbar') throw new Error(`wraparound previous expected dynamic-taskbar, got ${active}`);
    await pressKey(cdp, 'ArrowRight');
    await sleep(250);
    active = await evaluate(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
    if (active !== 'control-desk') throw new Error(`wraparound next expected control-desk, got ${active}`);
    return 'arrow next/previous and wraparound all select the expected room';
  });

  await attempt(results, `${prefix}:keyboard:page-navigation`, async () => {
    await pressKey(cdp, 'PageDown');
    await sleep(250);
    let active = await evaluate(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
    if (active !== 'duosync') throw new Error(`PageDown expected duosync, got ${active}`);
    await pressKey(cdp, 'PageUp');
    await sleep(250);
    active = await evaluate(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
    if (active !== 'control-desk') throw new Error(`PageUp expected control-desk, got ${active}`);
    return 'PageDown/PageUp change rooms';
  });

  await attempt(results, `${prefix}:keyboard:machine-open-close`, async () => {
    try {
      await clickText(cdp, 'Xem cách hoạt động');
      await waitFor(cdp, 'Boolean(document.querySelector(".machine-panel"))', 'machine open before keyboard test', 3500);
      const openedFocus = await machineStepState(cdp);
      if (!openedFocus.focusLabel?.includes('Đóng chế độ máy')) {
        throw new Error(`focus did not move to close button; focus is ${openedFocus.focusLabel}`);
      }

      await pressKey(cdp, 'Escape');
      await waitFor(cdp, '!document.querySelector(".machine-panel")', 'Escape closes machine', 3000);
      screenshots.push(await screenshot(cdp, `${prefix}-focus-after-escape.png`));
      const afterEscape = await evaluate(cdp, `(() => ({
        tag: document.activeElement?.tagName ?? null,
        text: document.activeElement?.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 160) ?? null,
        aria: document.activeElement?.getAttribute('aria-label') ?? null,
      }))()`);

      const focusRestoredToTrigger = afterEscape.tag === 'BUTTON' && Boolean(afterEscape.text?.includes('Xem cách hoạt động'));

      await pressKey(cdp, 'Enter');
      const enterOpened = await evaluate(cdp, 'Boolean(document.querySelector(".machine-panel"))');
      if (!enterOpened) throw new Error('Enter did not reopen machine mode');

      await clickSelector(cdp, '.machine-step-button', 0);
      await sleep(100);
      const roomBeforeStepKeys = await evaluate(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
      const stepBeforeKeys = await machineStepState(cdp);
      await pressKey(cdp, 'ArrowRight');
      await sleep(160);
      const stepAfterRight = await machineStepState(cdp);
      if (stepAfterRight.activeStep !== stepBeforeKeys.activeStep + 1) {
        throw new Error(`ArrowRight inside machine mode expected step ${stepBeforeKeys.activeStep + 1}, got ${stepAfterRight.activeStep}`);
      }
      await pressKey(cdp, 'ArrowLeft');
      await sleep(160);
      const stepAfterLeft = await machineStepState(cdp);
      if (stepAfterLeft.activeStep !== stepBeforeKeys.activeStep) {
        throw new Error(`ArrowLeft inside machine mode expected step ${stepBeforeKeys.activeStep}, got ${stepAfterLeft.activeStep}`);
      }
      const roomAfterStepKeys = await evaluate(cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
      if (roomAfterStepKeys !== roomBeforeStepKeys) {
        throw new Error(`machine step keys changed room from ${roomBeforeStepKeys} to ${roomAfterStepKeys}`);
      }

      await pressKey(cdp, 'm');
      await waitFor(cdp, '!document.querySelector(".machine-panel")', 'M closes machine', 3000);
      await pressKey(cdp, 'm');
      await waitFor(cdp, 'Boolean(document.querySelector(".machine-panel"))', 'M reopens machine', 3000);
      await closeMachineWithButton(cdp);
      if (!focusRestoredToTrigger) {
        throw new Error(
          `focus did not return to “Xem cách hoạt động” after Escape; focus was ${afterEscape.tag} ${afterEscape.text ?? afterEscape.aria ?? ''}`,
        );
      }
      return { closeFocusAfterEscape: afterEscape };
    } finally {
      if (await evaluate(cdp, 'Boolean(document.querySelector(".machine-panel"))')) {
        await closeMachineWithButton(cdp).catch(() => {});
      }
    }
  });

  await attempt(results, `${prefix}:keyboard:tab-focus-trail`, async () => {
    const trail = [];
    for (let index = 0; index < 12; index += 1) {
      await pressKey(cdp, 'Tab');
      await sleep(70);
      trail.push(await evaluate(cdp, `(() => {
        const element = document.activeElement;
        if (!element) return null;
        const style = getComputedStyle(element);
        return {
          tag: element.tagName.toLowerCase(),
          text: element.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 64) ?? '',
          aria: element.getAttribute('aria-label'),
          outlineWidth: style.outlineWidth,
          outlineStyle: style.outlineStyle,
          outlineColor: style.outlineColor,
        };
      })()`));
    }
    const focusable = trail.filter(Boolean).filter((item) => item.tag === 'button' || item.tag === 'a');
    if (focusable.length < 5) throw new Error(`too few keyboard-focusable controls in trail: ${JSON.stringify(trail)}`);
    const withoutOutline = focusable.filter((item) => item.outlineStyle === 'none' || item.outlineWidth === '0px');
    if (withoutOutline.length > 0) throw new Error(`focus lacks visible outline: ${JSON.stringify(withoutOutline)}`);
    return trail;
  });
}

async function runInteractiveViewport({ label, width, height, mobile }) {
  const browser = await launchChromium(label);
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
      mobile ? 10000 : 12000,
    );
    await sleep(1400);

    const initial = await snapshot(browser.cdp);
    info.initial = initial;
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

    await attempt(results, `${label}:first-viewport`, async () => {
      if (initial.staticMode) throw new Error('normal viewport rendered the static fallback instead of the 3D atrium');
      if (initial.canvasCount < 1) throw new Error('no canvas in first viewport');
      if (!initial.canvasAriaLabel?.includes('Phòng trưng bày 3D')) throw new Error(`canvas lacks its accessible 3D label: ${initial.canvasAriaLabel}`);
      if (!initial.h1?.includes('Phòng trưng bày')) throw new Error(`unexpected first-viewport h1: ${initial.h1}`);
      if (initial.navCount !== 6) throw new Error(`expected 6 nav rooms, got ${initial.navCount}`);
      if (initial.scroll.xOverflow > 0) throw new Error(`horizontal overflow ${initial.scroll.xOverflow}px; offenders ${JSON.stringify(initial.scroll.offenders)}`);
      if (initial.smallTargets.length > 0) throw new Error(`touch targets below 44px: ${JSON.stringify(initial.smallTargets)}`);
      return { h1: initial.h1, canvasCount: initial.canvasCount, navCount: initial.navCount };
    });

    await attempt(results, `${label}:colors`, async () => {
      if (!info.colorAnalysis.ok) throw new Error(info.colorAnalysis.problems.join('; '));
      return { colors: info.colors, ratios: info.colorAnalysis.ratios };
    });

    screenshots.push(await screenshot(browser.cdp, `${label}-01-initial.png`));

    const entered = await attempt(results, `${label}:enter-gallery`, async () => {
      await clickText(browser.cdp, 'Vào phòng trưng bày');
      await waitFor(browser.cdp, 'Boolean(document.querySelector(".museum-label.is-room"))', 'room label after entering', 4000);
      await sleep(900);
      const snap = await snapshot(browser.cdp);
      if (snap.roomTitle !== 'Control Desk') throw new Error(`expected first room Control Desk, got ${snap.roomTitle}`);
      return { roomTitle: snap.roomTitle, activeNav: snap.activeNav };
    });
    screenshots.push(await screenshot(browser.cdp, `${label}-02-entered-control.png`));

    if (entered) {
      await testKeyboard(browser.cdp, results, label, screenshots);

      await attempt(results, `${label}:wayfinding-click-navigation`, async () => {
        await clickSelector(browser.cdp, '.wayfinding-button[data-project-id="lexinote"]');
        await sleep(350);
        let snap = await snapshot(browser.cdp);
        if (snap.roomTitle !== 'LexiNote' || snap.activeNav !== 'lexinote') {
          throw new Error(`direct nav expected LexiNote, got title ${snap.roomTitle}, active ${snap.activeNav}`);
        }
        if (snap.activeAriaCurrent !== 'lexinote') throw new Error(`aria-current did not follow LexiNote: ${snap.activeAriaCurrent}`);
        await clickSelector(browser.cdp, '.wayfinding-step', 1);
        await sleep(350);
        snap = await snapshot(browser.cdp);
        if (snap.activeNav !== 'dynamic-taskbar') throw new Error(`next nav expected dynamic-taskbar, got ${snap.activeNav}`);
        await clickSelector(browser.cdp, '.wayfinding-step', 0);
        await sleep(350);
        snap = await snapshot(browser.cdp);
        if (snap.activeNav !== 'lexinote') throw new Error(`previous nav expected lexinote, got ${snap.activeNav}`);
        await clickSelector(browser.cdp, '.wayfinding-button[data-project-id="control-desk"]');
        await sleep(350);
        return 'direct project buttons, previous/next and aria-current all work';
      });

      await auditAllMachines(browser.cdp, results, label, screenshots);

      await attempt(results, `${label}:machine-visual-state`, async () => {
        if (await evaluate(browser.cdp, 'Boolean(document.querySelector(".machine-panel"))')) {
          await closeMachineWithButton(browser.cdp);
        }
        await clickText(browser.cdp, 'Xem cách hoạt động');
        await waitFor(browser.cdp, 'Boolean(document.querySelector(".machine-panel"))', 'machine panel screenshot state', 3500);
        await clickSelector(browser.cdp, '.machine-step-button', 1);
        await sleep(250);
        info.machineLayout = await layoutSnapshot(browser.cdp);
        screenshots.push(await screenshot(browser.cdp, `${label}-03-machine-step.png`));
        await closeMachineWithButton(browser.cdp);
        return info.machineLayout;
      });
    }

    info.layout = await layoutSnapshot(browser.cdp);

    await attempt(results, `${label}:layout-overlap`, async () => {
      const layout = info.layout;
      const machineLayout = info.machineLayout;
      const problems = [];
      for (const [key, value] of Object.entries(layout.overlaps)) {
        if (value > 0) problems.push(`${key} overlap ${value}px²`);
      }
      if (machineLayout) {
        for (const [key, value] of Object.entries(machineLayout.overlaps)) {
          if (value > 0) problems.push(`machine ${key} overlap ${value}px²`);
        }
      }
      if (problems.length > 0) throw new Error(problems.join('; '));
      return { layout, machineLayout };
    });

    if (!mobile) await attempt(results, `${label}:artifact-pointer-selection`, async () => {
      const before = await evaluate(browser.cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
      const hits = [];
      const xPositions = mobile ? [70, 150, 240, 320] : [420, 560, 700, 840, 980, 1120];
      const yPositions = mobile ? [145, 230, 315] : [170, 260, 350, 440, 540];
      outer: for (const y of yPositions) {
        for (const x of xPositions) {
          await clickPoint(browser.cdp, x, y);
          await sleep(100);
          const active = await evaluate(browser.cdp, 'document.querySelector(".wayfinding-button.is-active")?.dataset.projectId');
          if (active && active !== before) {
            hits.push({ x, y, active });
            break outer;
          }
        }
      }
      if (hits.length === 0) throw new Error(`no scanned canvas point changed selection from ${before}`);
      return { before, hit: hits[0] };
    });

    await attempt(results, `${label}:about-contact`, async () => {
      await evaluate(browser.cdp, 'document.querySelector(".about-closing")?.scrollIntoView({ block: "start", behavior: "instant" })');
      await sleep(250);
      const about = await evaluate(browser.cdp, `(() => ({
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
      screenshots.push(await screenshot(browser.cdp, `${label}-04-about.png`));
      return about;
    });

    const finalSnapshot = await snapshot(browser.cdp);
    info.final = finalSnapshot;
    await attempt(results, `${label}:final-responsive-state`, async () => {
      if (finalSnapshot.scroll.xOverflow > 0) throw new Error(`horizontal overflow ${finalSnapshot.scroll.xOverflow}px; offenders ${JSON.stringify(finalSnapshot.scroll.offenders)}`);
      if (finalSnapshot.smallTargets.length > 0) throw new Error(`touch targets below 44px: ${JSON.stringify(finalSnapshot.smallTargets)}`);
      return { overflow: finalSnapshot.scroll.xOverflow, smallTargets: finalSnapshot.smallTargets.length };
    });
  } catch (error) {
    record(results, `${label}:scenario-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1200);
    await browser.close();
  }

  return { info, results, screenshots };
}


async function runFallbackViewport({ label, width, height, mobile, mode }) {
  const extraArgs = mode === 'no-webgl' ? ['--disable-webgl', '--disable-webgl2'] : [];
  const browser = await launchChromium(label, extraArgs);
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
    await navigate(browser.cdp, appUrl);
    await waitFor(browser.cdp, 'Boolean(document.querySelector(".static-exhibition") || document.querySelector("canvas"))', 'fallback or canvas', 9000);
    await sleep(700);

    info.snapshot = await snapshot(browser.cdp);
    info.webglSupport = await evaluate(browser.cdp, `(() => {
      const canvas = document.createElement('canvas');
      let webgl2 = null;
      let webgl = null;
      try { webgl2 = Boolean(canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true })); } catch { webgl2 = false; }
      try { webgl = Boolean(canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true })); } catch { webgl = false; }
      return { webgl2, webgl, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches };
    })()`);
    info.colors = await evaluate(browser.cdp, colorSnapshotExpression);
    info.colorAnalysis = analyzeColors(info.colors);
    screenshots.push(await screenshot(browser.cdp, `${label}-01-top.png`));

    await attempt(results, `${label}:colors`, async () => {
      if (!info.colorAnalysis.ok) throw new Error(info.colorAnalysis.problems.join('; '));
      return { colors: info.colors, ratios: info.colorAnalysis.ratios };
    });

    await attempt(results, `${label}:static-fallback`, async () => {
      if (!info.snapshot.staticMode) throw new Error(`${mode} did not render StaticExhibition`);
      if (info.snapshot.canvasCount !== 0) throw new Error(`${mode} still rendered ${info.snapshot.canvasCount} canvases`);
      if (info.snapshot.staticProjectCount !== 6) throw new Error(`expected 6 static projects, got ${info.snapshot.staticProjectCount}`);
      if (info.snapshot.staticStepCount < 18) throw new Error(`expected all machine steps in DOM, got ${info.snapshot.staticStepCount}`);
      if (info.snapshot.visualizationNoteCount < 6) throw new Error(`expected visualization notes, got ${info.snapshot.visualizationNoteCount}`);
      if (info.snapshot.scroll.xOverflow > 0) throw new Error(`horizontal overflow ${info.snapshot.scroll.xOverflow}px; offenders ${JSON.stringify(info.snapshot.scroll.offenders)}`);
      if (info.snapshot.smallTargets.length > 0) throw new Error(`touch targets below 44px: ${JSON.stringify(info.snapshot.smallTargets)}`);
      return {
        projects: info.snapshot.staticProjectCount,
        machineSteps: info.snapshot.staticStepCount,
        visualizationNotes: info.snapshot.visualizationNoteCount,
      };
    });

    await attempt(results, `${label}:static-content-safety`, async () => {
      const content = await evaluate(browser.cdp, `(() => {
        const text = document.body.innerText;
        return {
          projects: [...document.querySelectorAll('.static-project h2')].map((element) => element.textContent.trim()),
          hasPlaceholder: /lorem ipsum|placeholder|todo/i.test(text),
          hasPrivateWords: /token|secret|api key|private customer/i.test(text),
          vietnameseSamples: [...document.querySelectorAll('.static-project .project-role')].slice(0, 3).map((element) => element.textContent.trim()),
          notes: [...document.querySelectorAll('.static-project .visualization-note')].map((element) => element.textContent.trim()),
          invalidAnchors: [...document.querySelectorAll('.static-nav a')]
            .map((element) => element.getAttribute('href'))
            .filter((href) => !href || (href.startsWith('#') && !document.querySelector(href))),
        };
      })()`);
      const expected = ['Control Desk', 'DuoSync', 'Reel Desk', 'IELTS Tutor', 'LexiNote', 'Dynamic Taskbar'];
      const missing = expected.filter((name) => !content.projects.includes(name));
      if (missing.length) throw new Error(`missing projects ${missing.join(', ')}`);
      if (content.hasPlaceholder) throw new Error('placeholder text found');
      if (content.hasPrivateWords) throw new Error('private/secret-like wording found');
      if (content.invalidAnchors.length > 0) throw new Error(`broken static nav anchors: ${content.invalidAnchors.join(', ')}`);
      if (!content.notes.every((note) => note.includes('Mô phỏng') && note.includes('không phải dữ liệu vận hành thật'))) {
        throw new Error(`visualization notes are not explicit: ${JSON.stringify(content.notes)}`);
      }
      return content;
    });

    await evaluate(browser.cdp, 'document.querySelector(".static-project:nth-of-type(2)")?.scrollIntoView({ block: "start", behavior: "instant" })');
    await sleep(250);
    screenshots.push(await screenshot(browser.cdp, `${label}-02-project.png`));
  } catch (error) {
    record(results, `${label}:scenario-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1200);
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

  const allResults = scenarios.flatMap((scenario) => scenario.results);
  const screenshots = scenarios.flatMap((scenario) => scenario.screenshots);
  const failures = allResults.filter((result) => result.status === 'fail');
  const passes = allResults.filter((result) => result.status === 'pass');
  const consoleErrors = scenarios.flatMap((scenario) => scenario.info.observations?.consoleErrors ?? []);
  const exceptions = scenarios.flatMap((scenario) => scenario.info.observations?.exceptions ?? []);
  const httpErrors = scenarios.flatMap((scenario) => scenario.info.observations?.httpErrors ?? []);

  const report = {
    startedAt,
    finishedAt: nowIso(),
    appUrl,
    chromiumBin,
    passCount: passes.length,
    failCount: failures.length,
    consoleErrorCount: consoleErrors.length,
    exceptionCount: exceptions.length,
    httpErrorCount: httpErrors.length,
    screenshots,
    results: allResults,
    failures,
    consoleErrors,
    exceptions,
    httpErrors,
    scenarios: scenarios.map((scenario) => scenario.info),
  };

  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({
    passCount: report.passCount,
    failCount: report.failCount,
    consoleErrorCount: report.consoleErrorCount,
    exceptionCount: report.exceptionCount,
    httpErrorCount: report.httpErrorCount,
    failures: report.failures,
    screenshots: report.screenshots,
    reportPath: path.relative(rootDir, reportPath),
  }, null, 2));

  process.exit(failures.length > 0 || consoleErrors.length > 0 || exceptions.length > 0 || httpErrors.length > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack : error);
  process.exit(2);
});
