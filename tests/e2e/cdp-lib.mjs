import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function nowIso() {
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

export async function launchChromium({ name, tmpDir, chromiumBin = process.env.CHROMIUM_BIN ?? '/usr/bin/chromium', extraArgs = [], width = 1440, height = 900 }) {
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
    `--window-size=${width},${height}`,
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    ...extraArgs,
    'about:blank',
  ];

  const child = spawn(chromiumBin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
    if (stderr.length > 24000) stderr = stderr.slice(-24000);
  });

  let version = null;
  const started = Date.now();
  while (Date.now() - started < 30000) {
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
    throw new Error(`Chromium did not expose CDP after ${Math.round((Date.now() - started) / 1000)}s (exitCode=${child.exitCode}). stderr tail: ${stderr.slice(-1400)}`);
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
        if (attempt < 5) await sleep(250);
      }
    }
  }

  return { cdp, close, stderr: () => stderr, browserVersion: version.Browser, chromiumBin };
}

export function createObservations(cdp) {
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
    const item = `${event.type}: ${text}`.slice(0, 1400);
    if (event.type === 'error') observations.consoleErrors.push(item);
    if (event.type === 'warning') observations.consoleWarnings.push(item);
  });
  cdp.on('Runtime.exceptionThrown', (event) => {
    const details = event.exceptionDetails;
    observations.exceptions.push((details.exception?.description ?? details.text ?? 'unknown exception').slice(0, 1800));
  });
  cdp.on('Log.entryAdded', (event) => {
    const entry = event.entry;
    const item = `${entry.level}/${entry.source}: ${entry.text}`.slice(0, 1400);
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

export async function preparePage(cdp, observations) {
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

export async function evaluate(cdp, expression) {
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

export async function waitFor(cdp, expression, label, timeout = 6000) {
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

export async function navigate(cdp, url) {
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

export async function setViewport(cdp, width, height, mobile) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
    screenWidth: width,
    screenHeight: height,
  });
}

export async function screenshot(cdp, filePath) {
  const result = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: false,
    fromSurface: true,
  });
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, Buffer.from(result.data, 'base64'));
  return filePath;
}

export function rectExpression(selector, index = 0, scrollIntoView = true) {
  return `(() => {
    const elements = [...document.querySelectorAll(${JSON.stringify(selector)})];
    const element = elements[${index}];
    if (!element) return null;
    if (${scrollIntoView ? 'true' : 'false'}) element.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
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

export async function clickPoint(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  // Real pointer input dwells briefly after moving before the press; this also
  // lets post-scroll compositor hit testing observe the same geometry the DOM probe measured.
  await sleep(60);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
}

export async function clickSelector(cdp, selector, index = 0, options = {}) {
  const rect = await evaluate(cdp, rectExpression(selector, index, options.scrollIntoView !== false));
  if (!rect) throw new Error(`No element for selector ${selector}[${index}]`);
  if (rect.width < 1 || rect.height < 1) throw new Error(`Element has no visible box: ${selector}[${index}]`);
  if (rect.x < -2 || rect.x > rect.viewportWidth + 2 || rect.y < -2 || rect.y > rect.viewportHeight + 2) {
    throw new Error(`Element center is outside viewport at ${Math.round(rect.x)},${Math.round(rect.y)}: ${selector}[${index}]`);
  }
  await sleep(80);
  await clickPoint(cdp, rect.x, rect.y);
  return rect;
}

export async function clickText(cdp, text, selector = 'button, a', options = {}) {
  const expression = `(() => {
    const needle = ${JSON.stringify(text)};
    const element = [...document.querySelectorAll(${JSON.stringify(selector)})]
      .find((candidate) => (candidate.textContent ?? '').replace(/\\s+/g, ' ').trim().includes(needle));
    if (!element) return null;
    if (${options.scrollIntoView === false ? 'false' : 'true'}) element.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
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
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40, nativeVirtualKeyCode: 40 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38, nativeVirtualKeyCode: 38 },
  Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: '\r' },
  Escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 },
  Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 },
  Home: { key: 'Home', code: 'Home', windowsVirtualKeyCode: 36, nativeVirtualKeyCode: 36 },
  End: { key: 'End', code: 'End', windowsVirtualKeyCode: 35, nativeVirtualKeyCode: 35 },
  PageDown: { key: 'PageDown', code: 'PageDown', windowsVirtualKeyCode: 34, nativeVirtualKeyCode: 34 },
  PageUp: { key: 'PageUp', code: 'PageUp', windowsVirtualKeyCode: 33, nativeVirtualKeyCode: 33 },
  m: { key: 'm', code: 'KeyM', windowsVirtualKeyCode: 77, nativeVirtualKeyCode: 77 },
  ' ': { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 },
};

export async function pressKey(cdp, keyName, modifiers = 0) {
  const key = keyMap[keyName];
  if (!key) throw new Error(`No key mapping for ${keyName}`);
  const { text, ...keyWithoutText } = key;
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', modifiers, ...keyWithoutText, ...(text ? { text } : {}) });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers, ...keyWithoutText });
}

export async function dispatchWheel(cdp, { x = 320, y = 320, deltaX = 0, deltaY = 240 }) {
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseWheel',
    x,
    y,
    deltaX,
    deltaY,
    pointerType: 'mouse',
  });
}

export function record(results, id, status, detail) {
  results.push({ id, status, detail, at: nowIso() });
}

export async function attempt(results, id, fn) {
  try {
    const detail = await fn();
    record(results, id, 'pass', detail ?? 'ok');
    return true;
  } catch (error) {
    record(results, id, 'fail', error instanceof Error ? error.message : String(error));
    return false;
  }
}

export function rgbToLuminance(rgb) {
  const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(rgb ?? '');
  if (!match) return null;
  const values = [Number(match[1]), Number(match[2]), Number(match[3])].map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
}

export function contrastRatio(foreground, background) {
  const a = rgbToLuminance(foreground);
  const b = rgbToLuminance(background);
  if (a === null || b === null) return null;
  const light = Math.max(a, b);
  const dark = Math.min(a, b);
  return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100;
}

export async function focusSnapshot(cdp) {
  return evaluate(cdp, `(() => {
    const element = document.activeElement;
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      tag: element.tagName.toLowerCase(),
      text: element.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 180) ?? '',
      aria: element.getAttribute('aria-label'),
      id: element.id || null,
      className: typeof element.className === 'string' ? element.className : '',
      rect: { left: Math.round(rect.left), top: Math.round(rect.top), right: Math.round(rect.right), bottom: Math.round(rect.bottom), width: Math.round(rect.width), height: Math.round(rect.height) },
      inViewport: rect.bottom >= 0 && rect.right >= 0 && rect.top <= window.innerHeight && rect.left <= window.innerWidth,
      outlineWidth: style.outlineWidth,
      outlineStyle: style.outlineStyle,
      outlineColor: style.outlineColor,
      boxShadow: style.boxShadow,
      scrollY: Math.round(window.scrollY),
    };
  })()`);
}
