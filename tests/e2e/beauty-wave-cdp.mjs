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
    contact: all('#contact a[href]').map(box),
    contactControls: all('#contact :is(a[href],button)').map(box),
    contactRedesigned: !!q('[data-contact-redesigned="signal-handshake"]'),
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
      const state = await frame('static');
      check('all six facts and machine steps', JSON.stringify(state.fallback.map(p => p.name)) === JSON.stringify(projects)
        && state.fallback.every(p => p.summary && p.steps >= 3), state.fallback);
      check('no cinematic/glitch overlay; contact available', await evaluate(cdp,
        `!${query('[data-cinematic-shell], [data-skip-intro]')} && !!${query('a[href^="mailto:"]')} && !!${query('a[href*="github.com/danielll08"]')}`));
      if (state.staticRedesigned) {
        const hashProject = mode === 'reduced' ? 'tern' : 'duosync';
        check('static continuity marks the redesigned fallback', await evaluate(cdp,
          `!!${query('[data-static-continuity="redesigned"]')}`));
        check('shared cinematic project hash lands on static project', await evaluate(cdp, `(() => {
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
        })()`));
        check('static contact channels are rendered and visible', await evaluate(cdp, `(() => {
          const channels = [...document.querySelectorAll('a[href^="mailto:"], a[href*="github.com/danielll08"]')]
            .map((element) => element.getBoundingClientRect())
            .filter((rect) => rect.width >= 44 && rect.height >= 44 && rect.bottom > 0 && rect.top < innerHeight);
          return { pass: channels.length >= 2, count: channels.length, channels };
        })()`));
      }
      await evaluate(cdp, `${query('#system-archive')}?.scrollIntoView({ block: 'start', behavior: 'instant' })`);
      await sleep(300);
      const archiveState = await frame('static-archive');
      archiveCheck('static-archive', archiveState);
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
    await clickSelector(cdp, '#hero .hero-map-link', 5, { scrollIntoView: false });
    await current('project-feature');
    await sleep(500);
    const feature = await frame('last-station-en');
    check('last station lands on PaintCode', feature.project === 'paintcode-finder', feature.project);
    if (hero.menuButton?.width) await clickSelector(cdp, menu);
    await clickSelector(cdp, hero.menuButton?.width ? '#film-mobile-nav a[href="#systems"]' : '.film-hud-nav a[href="#systems"]');
    await current('systems');
    await sleep(900);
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
      check('mobile contact starts before the lower void', height > 1000 || !contact.contactEmail || contact.contactEmail.y < height * 0.68, {
        emailY: contact.contactEmail?.y, viewportHeight: height,
      });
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
