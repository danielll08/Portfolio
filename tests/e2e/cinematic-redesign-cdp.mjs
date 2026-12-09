#!/usr/bin/env node
/*
 * Production end-to-end checks for the Aurora Orbital Cinema Portfolio.
 * The suite is intentionally black-box at runtime but strict about the shared
 * DOM contract in src/content/cinematic.ts. It can target any production-like
 * URL through PORTFOLIO_URL; the default is the local Vite preview.
 *
 * Prerequisite: npm run preview -- --port 4173
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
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
import { analyzePngFile, comparePngFiles } from './png-lib.mjs';
import { analyzeIntroDepthZones } from './depth-zone-analysis.mjs';
import { transformWithOxc } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const e2eDir = path.dirname(__filename);
const rootDir = path.resolve(e2eDir, '../..');
const tmpDir = path.join(rootDir, '.tmp');
const evidenceDir = path.join(tmpDir, 'cinematic-e2e-evidence');
const reportPath = path.join(tmpDir, 'cinematic-e2e-report.json');
const matrixPath = path.join(e2eDir, 'close-reference-test-matrix.md');
const appUrl = process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:4173/Portfolio/';
const baselineAppUrl = process.env.PORTFOLIO_BASELINE_URL ?? null;
const sourceRoot = process.env.PORTFOLIO_SOURCE_ROOT
  ? path.resolve(rootDir, process.env.PORTFOLIO_SOURCE_ROOT)
  : rootDir;
const expectedSourceSha = process.env.PORTFOLIO_EXPECTED_SHA ?? null;
const scenarioFilter = process.env.PORTFOLIO_SCENARIO_FILTER ?? 'all';
const scenarioFilters = new Set(scenarioFilter.split(',').map((item) => item.trim()).filter(Boolean));
const scenarioSelected = (name) => scenarioFilters.has('all') || scenarioFilters.has(name);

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
  { id: 'control-desk', order: 1, name: 'Control Desk', technologies: ['TypeScript', 'Node.js', 'SQLite', 'React', 'MCP'], visual: { type: 'capture', file: 'control-desk.webp', width: 1440, height: 900 } },
  { id: 'duosync', order: 2, name: 'DuoSync', technologies: ['Next.js', 'React', 'TypeScript', 'AI agents', 'Tailscale'], visual: { type: 'capture', file: 'duosync.webp', width: 1280, height: 950 } },
  { id: 'reel-desk', order: 3, name: 'Reel Desk', technologies: ['Python', 'React', 'FFmpeg', 'YouTube API', 'TikTok API'], visual: { type: 'capture', file: 'reel-desk.webp', width: 1440, height: 900 } },
  { id: 'tern', order: 4, name: 'Tern', technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'], visual: { type: 'capture', file: 'tern.webp', width: 1440, height: 900 } },
  { id: 'lexinote', order: 5, name: 'LexiNote', technologies: ['Electron', 'React', 'TypeScript', 'Markdown/JSON', 'TTS'], visual: { type: 'capture', file: 'lexinote.webp', width: 1440, height: 900 } },
  { id: 'paintcode-finder', order: 6, name: 'PaintCode Finder', technologies: ['Next.js', 'React', 'TypeScript', 'Stripe', 'Vercel'], visual: { type: 'capture', file: 'paintcode-finder.webp', width: 1440, height: 900 } },
];

const expectedIntroSceneIds = [
  'water-drop',
  'boot-signal',
  'orbital-blueprint',
  'project-reel-one',
  'project-reel-two',
  'automation-flow',
  'system-index',
  'converge',
  'handoff',
];

const auroraPaletteContract = {
  background: { hex: '#020f1c', r: 2, g: 15, b: 28 },
  pearl: { hex: '#f2f8ff', r: 242, g: 248, b: 255 },
  iceCyan: { hex: '#6fc8ff', r: 111, g: 200, b: 255 },
  steelBlue: { hex: '#8ab8ff', r: 138, g: 184, b: 255 },
};

function parseIntroContractSource(source) {
  const durationMatch = /export\s+const\s+introDurationMs\s*=\s*([\d_]+)\s*;/.exec(source);
  if (!durationMatch) throw new Error('src/content/intro-sequence.ts does not export introDurationMs');
  const durationMs = Number(durationMatch[1].replaceAll('_', ''));
  const scenePattern = /id:\s*'([^']+)',\s*titleVi:\s*'([^']+)',\s*titleEn:\s*'([^']+)',\s*start:\s*([\d.]+),\s*end:\s*([\d.]+),\s*cut:\s*'([^']+)'/g;
  const scenes = [...source.matchAll(scenePattern)].map((match) => ({
    id: match[1],
    titleVi: match[2],
    titleEn: match[3],
    start: Number(match[4]),
    end: Number(match[5]),
    cut: match[6],
  }));

  const paletteMatch = /export\s+const\s+auroraIntroPalette\s*=\s*\{([\s\S]*?)\}\s*as\s*const\s*;/.exec(source);
  const paletteEntries = paletteMatch
    ? [...paletteMatch[1].matchAll(/(\w+):\s*'(#[0-9a-fA-F]{6})'/g)].map((match) => ({ key: match[1], hex: match[2].toLowerCase() }))
    : [];
  const stopPattern = /\{\s*projectId:\s*'([^']+)',\s*sceneId:\s*'([^']+)',\s*start:\s*([\d.]+),\s*end:\s*([\d.]+)\s*\}/g;
  const projectStops = [...source.matchAll(stopPattern)].map((match) => ({
    projectId: match[1],
    sceneId: match[2],
    start: Number(match[3]),
    end: Number(match[4]),
  }));
  const zonePattern = /\{\s*id:\s*'(sunlit-shallows|twilight|midnight-deep)',\s*start:\s*([\d.]+),\s*end:\s*([\d.]+),\s*purpose:\s*'([^']+)',?\s*\}/g;
  const depthZones = [...source.matchAll(zonePattern)].map((match) => ({
    id: match[1],
    start: Number(match[2]),
    end: Number(match[3]),
    purpose: match[4],
  }));
  return { durationMs, scenes, paletteEntries, projectStops, depthZones };
}

function validateIntroContract(contract) {
  const ids = contract.scenes.map((scene) => scene.id);
  if (contract.scenes.length !== 9 || JSON.stringify(ids) !== JSON.stringify(expectedIntroSceneIds)) {
    throw new Error(`Aurora intro scene contract mismatch: expected ${expectedIntroSceneIds.join(' → ')}, got ${ids.join(' → ')}`);
  }
  if (contract.durationMs < 16_500 || contract.durationMs > 19_000) {
    throw new Error(`Aurora intro duration ${contract.durationMs}ms is outside the deliberate 17-18s contract band`);
  }
  if (contract.scenes[0]?.start !== 0) throw new Error('Aurora intro contract must start at 0s');
  for (let index = 0; index < contract.scenes.length; index += 1) {
    const scene = contract.scenes[index];
    if (!(scene.end > scene.start)) throw new Error(`Aurora intro scene ${scene.id} has a non-positive duration`);
    if (!['cut', 'flash', 'leak', 'iris'].includes(scene.cut)) throw new Error(`Aurora intro scene ${scene.id} has unknown cut ${scene.cut}`);
    const next = contract.scenes[index + 1];
    if (next && Math.abs(scene.end - next.start) > 0.001) {
      throw new Error(`Aurora intro scenes are not contiguous at ${scene.id} → ${next.id}`);
    }
  }
  const finalEndMs = contract.scenes.at(-1).end * 1000;
  if (Math.abs(finalEndMs - contract.durationMs) > 1) {
    throw new Error(`Aurora intro final scene ends at ${finalEndMs}ms, not introDurationMs ${contract.durationMs}ms`);
  }
  const palette = new Map(contract.paletteEntries.map((entry) => [entry.key, entry.hex]));
  const requiredPalette = {
    background: auroraPaletteContract.background.hex,
    text: auroraPaletteContract.pearl.hex,
    signal: auroraPaletteContract.iceCyan.hex,
    steel: auroraPaletteContract.steelBlue.hex,
  };
  for (const [key, hex] of Object.entries(requiredPalette)) {
    if (palette.get(key) !== hex) {
      throw new Error(`Aurora intro palette ${key} must be ${hex}, got ${palette.get(key) ?? 'missing'}`);
    }
  }

  const expectedStopIds = expectedProjects.map((project) => project.id);
  const actualStopIds = contract.projectStops.map((stop) => stop.projectId);
  if (contract.projectStops.length !== expectedProjects.length || JSON.stringify(actualStopIds) !== JSON.stringify(expectedStopIds)) {
    throw new Error(`Aurora depth-stop project contract mismatch: expected ${expectedStopIds.join(' → ')}, got ${actualStopIds.join(' → ') || 'none'}`);
  }
  const reelOne = contract.scenes.find((scene) => scene.id === 'project-reel-one');
  const reelTwo = contract.scenes.find((scene) => scene.id === 'project-reel-two');
  if (!reelOne || !reelTwo) throw new Error('Aurora depth-stop contract requires both project reel scenes');
  for (const [index, stop] of contract.projectStops.entries()) {
    const expectedSceneId = index < 3 ? 'project-reel-one' : 'project-reel-two';
    const scene = contract.scenes.find((item) => item.id === stop.sceneId);
    if (stop.sceneId !== expectedSceneId || !scene) {
      throw new Error(`depth stop ${stop.projectId} belongs to ${stop.sceneId}, expected ${expectedSceneId}`);
    }
    if (stop.start < scene.start - 0.001 || stop.end > scene.end + 0.001 || !(stop.end > stop.start)) {
      throw new Error(`depth stop ${stop.projectId} is outside its scene clock: ${JSON.stringify({ stop, scene })}`);
    }
    if (stop.end - stop.start < 1.3 || stop.end - stop.start > 2) {
      throw new Error(`depth stop ${stop.projectId} is too short/long for a readable focal moment: ${(stop.end - stop.start).toFixed(3)}s`);
    }
    const previous = contract.projectStops[index - 1];
    if (previous && Math.abs(stop.start - previous.end) > 0.002) {
      throw new Error(`depth stops are not contiguous at ${previous.projectId} → ${stop.projectId}`);
    }
  }
  if (Math.abs(contract.projectStops[0].start - reelOne.start) > 0.001 || Math.abs(contract.projectStops.at(-1).end - reelTwo.end) > 0.001) {
    throw new Error('depth stops must cover both legacy reel scenes exactly from first start to final end');
  }
  const expectedZoneIds = ['sunlit-shallows', 'twilight', 'midnight-deep'];
  const actualZoneIds = contract.depthZones.map((zone) => zone.id);
  if (contract.depthZones.length !== 3 || JSON.stringify(actualZoneIds) !== JSON.stringify(expectedZoneIds)) {
    throw new Error(`Aurora depth-zone contract mismatch: expected ${expectedZoneIds.join(' → ')}, got ${actualZoneIds.join(' → ') || 'none'}`);
  }
  for (const zone of contract.depthZones) {
    if (!(zone.start >= 0 && zone.end <= 1 && zone.end > zone.start)) {
      throw new Error(`depth zone ${zone.id} has invalid normalized range ${zone.start}→${zone.end}`);
    }
  }
  const [sunlitZone, twilightZone, midnightZone] = contract.depthZones;
  if (sunlitZone.start !== 0 || midnightZone.end !== 1) throw new Error('depth zones must cover the intro descent from surface to handoff');
  if (twilightZone.start >= sunlitZone.end || midnightZone.start >= twilightZone.end) {
    throw new Error(`depth zones must overlap continuously rather than cut: ${JSON.stringify(contract.depthZones)}`);
  }
  if (sunlitZone.end - twilightZone.start < 0.06 || twilightZone.end - midnightZone.start < 0.06) {
    throw new Error(`depth-zone crossfades are too short to be continuous environmental transitions: ${JSON.stringify(contract.depthZones)}`);
  }
  contract.depthPanelCount = contract.scenes.length - 2 + contract.projectStops.length;
  if (contract.depthPanelCount !== 13) {
    throw new Error(`depth-stop staging should produce 13 panels (9 scenes - 2 reel groups + 6 projects), got ${contract.depthPanelCount}`);
  }
}

function validateHarnessAgainstSourceContract() {
  const contractPath = path.join(sourceRoot, 'src/content/cinematic.ts');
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

  const introPath = path.join(sourceRoot, 'src/content/intro-sequence.ts');
  const introContract = parseIntroContractSource(fs.readFileSync(introPath, 'utf8'));
  validateIntroContract(introContract);
  const oceanSource = fs.readFileSync(path.join(sourceRoot, 'src/components/OrbitalIntroCanvas.tsx'), 'utf8');
  for (const token of ['specular', 'foam', 'caustics', 'particleLayer', 'shaftA', 'OceanDepthCanvas', 'loseContext', 'introProjectStops', 'data-project-stop', 'intro-project-depth', 'intro-project-copy', 'intro-project-artifact', 'ProjectGlimpse']) {
    if (!oceanSource.includes(token)) throw new Error(`ocean depth-stop shader/cleanup contract missing ${token}`);
  }
  for (const token of ['microFacet', 'glitter', 'reboundSpray', 'plume', 'interference']) {
    if (!oceanSource.includes(token)) throw new Error(`restored ocean water fidelity contract missing ${token}`);
  }
  for (const token of ['marineSnowLayer', 'bioluminescentLayer', 'marineSnowMotes', 'bioluminescentMotes', 'abyssMotes', '--zone-sunlight', '--zone-twilight', '--zone-midnight', '--abyss-glow', 'instrumentBreath', 'intro-zone-light--sun', 'intro-zone-light--twilight', 'intro-zone-light--midnight']) {
    if (!oceanSource.includes(token)) throw new Error(`three-zone ocean atmosphere runtime contract missing ${token}`);
  }
  const globalCssSource = fs.readFileSync(path.join(sourceRoot, 'src/styles/global.css'), 'utf8');
  const introCssSource = fs.readFileSync(path.join(sourceRoot, 'src/styles/intro.css'), 'utf8');
  for (const token of ['intro-zone-light--sun', 'intro-zone-light--twilight', 'intro-zone-light--midnight', 'intro-marine-snow', 'intro-bioluminescence', 'intro-abyss-motes', 'intro-marine-snow-drift', 'intro-bioluminescent-pulse', 'intro-abyss-mote-fall', '--zone-sunlight', '--zone-twilight', '--zone-midnight', '--abyss-glow']) {
    if (!introCssSource.includes(token)) throw new Error(`three-zone ocean atmosphere CSS contract missing ${token}`);
  }
  const interiorOceanSource = fs.readFileSync(path.join(sourceRoot, 'src/components/InteriorOcean.tsx'), 'utf8');
  for (const token of ['interior-ocean__rays', 'interior-ocean__caustics', 'interior-ocean__snow', 'interior-ocean__biolume', 'aria-hidden']) {
    if (!interiorOceanSource.includes(token)) throw new Error(`post-intro interior ocean runtime contract missing ${token}`);
  }
  const appSource = fs.readFileSync(path.join(sourceRoot, 'src/App.tsx'), 'utf8');
  if (!appSource.includes('<InteriorOcean />')) throw new Error('post-intro InteriorOcean is not mounted in the cinematic shell');
  const interiorMotionCssSource = ['global.css', 'hero.css', 'interior-ocean.css', 'automation.css']
    .map((file) => fs.readFileSync(path.join(sourceRoot, 'src/styles', file), 'utf8'))
    .join('\n');
  for (const token of ['interior-ray-breathe', 'interior-caustic-drift', 'interior-snow-drift', 'interior-biolume-pulse', '--pointer-x-percent', '--pointer-energy', 'automation-flow-cards__current', 'automation-packet-flow', 'automation-node__core', 'prefers-reduced-motion: reduce']) {
    if (!interiorMotionCssSource.includes(token)) throw new Error(`interior richness CSS contract missing ${token}`);
  }
  const pointerSource = fs.readFileSync(path.join(sourceRoot, 'src/components/usePointerChoreography.ts'), 'utf8');
  for (const token of ['--pointer-x-percent', '--pointer-y-percent', '--pointer-energy', 'finePointerQuery', 'reducedMotionQuery', 'removeProperty']) {
    if (!pointerSource.includes(token)) throw new Error(`pointer-reactive hero gating contract missing ${token}`);
  }
  const scrollMotionSource = fs.readFileSync(path.join(sourceRoot, 'src/components/useScrollSequence.ts'), 'utf8');
  for (const token of ['useScrollMotionSystem', '--motion-enter', '--motion-chain', '--motion-depth-scale', '--motion-panel-opacity', '--motion-panel-blur', '--motion-parallax', 'data-sequence-inview']) {
    if (!scrollMotionSource.includes(token)) throw new Error(`scroll surfacing motion contract missing ${token}`);
  }
  const projectsSource = fs.readFileSync(path.join(sourceRoot, 'src/content/projects.ts'), 'utf8');
  for (const project of expectedProjects.filter((item) => item.visual.type === 'capture')) {
    const assetPath = `assets/project-captures/${project.visual.file}`;
    if (!projectsSource.includes(assetPath)) throw new Error(`real-capture imagery contract missing ${assetPath} for ${project.id}`);
    if (!fs.existsSync(path.join(sourceRoot, 'public', assetPath))) throw new Error(`capture asset ${assetPath} is absent from the exact source tree`);
  }
  for (const project of expectedProjects) {
    const idIndex = projectsSource.indexOf(`id: '${project.id}'`);
    const assetIndex = projectsSource.indexOf(`assets/project-captures/${project.visual.file}`, idIndex);
    if (idIndex < 0 || assetIndex < 0 || assetIndex - idIndex > 15000) {
      throw new Error(`${project.id} is missing a real captured visualAsset in the restructured lineup`);
    }
  }
  const userVisibleSourceFiles = [
    'src/content/projects.ts',
    'src/content/intro-sequence.ts',
    'src/content/ui-copy.ts',
    'src/components/ProjectArt.tsx',
    'src/components/CinematicProjects.tsx',
    'src/components/AutomationObservatory.tsx',
    'src/components/SystemArchive.tsx',
    'src/components/StaticExhibition.tsx',
    'src/components/AboutClosing.tsx',
    'index.html',
    'scripts/generate-cv.mjs',
    'scripts/generate-og.mjs',
  ];
  const remnantPattern = /ielts-tutor|dynamic-taskbar|IELTS Tutor|Dynamic Taskbar/i;
  const remnantHits = userVisibleSourceFiles
    .filter((file) => remnantPattern.test(fs.readFileSync(path.join(sourceRoot, file), 'utf8')))
    .map((file) => file);
  if (remnantHits.length > 0) {
    throw new Error(`retired IELTS Tutor/Dynamic Taskbar lineup remnants remain in user-visible intro/panels/automation/archive/meta sources: ${remnantHits.join(', ')}`);
  }
  return introContract;
}


async function importTypeScriptDataModule(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  const transformed = await transformWithOxc(source, filePath, { loader: 'ts', target: 'es2022', sourcemap: false });
  return import(`data:text/javascript;base64,${Buffer.from(transformed.code, 'utf8').toString('base64')}`);
}

async function importArtifactInterfaceCopy(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  const start = source.indexOf('export const artifactInterfaceCopy =');
  const satisfies = source.indexOf('} satisfies Record<ProjectId, ArtifactInterfaceText>;', start);
  if (start < 0 || satisfies < 0) throw new Error('ProjectArt.tsx does not export a parseable artifactInterfaceCopy object');
  const open = source.indexOf('{', start);
  const literal = source.slice(open, satisfies + 1);
  const code = `function text(vi,en){return {vi,en}}\nconst artifactInterfaceCopy = ${literal};\nexport { artifactInterfaceCopy };`;
  return import(`data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`);
}

function flattenLocalizedPairs(value, pathSegments = [], output = []) {
  if (!value || typeof value !== 'object') return output;
  if (typeof value.vi === 'string' && typeof value.en === 'string') {
    output.push({ path: pathSegments.join('.'), vi: value.vi, en: value.en });
    return output;
  }
  for (const [key, child] of Object.entries(value)) flattenLocalizedPairs(child, [...pathSegments, key], output);
  return output;
}

function compareCopyShape(viValue, enValue, pathSegments, issues) {
  const label = pathSegments.join('.') || 'root';
  if (typeof viValue === 'string' || typeof enValue === 'string') {
    if (typeof viValue !== 'string' || typeof enValue !== 'string') issues.push(`${label}: type mismatch`);
    else if (!viValue.trim() || !enValue.trim()) issues.push(`${label}: empty localized copy`);
    return;
  }
  if (!viValue || !enValue || typeof viValue !== 'object' || typeof enValue !== 'object') {
    issues.push(`${label}: non-string structural mismatch`);
    return;
  }
  const viKeys = Object.keys(viValue).sort();
  const enKeys = Object.keys(enValue).sort();
  if (JSON.stringify(viKeys) !== JSON.stringify(enKeys)) {
    issues.push(`${label}: key mismatch vi-only=${viKeys.filter((key) => !enKeys.includes(key)).join(',') || 'none'} en-only=${enKeys.filter((key) => !viKeys.includes(key)).join(',') || 'none'}`);
    return;
  }
  for (const key of viKeys) compareCopyShape(viValue[key], enValue[key], [...pathSegments, key], issues);
}

function templateKeys(value) {
  return [...String(value).matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

function formatTemplate(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, key) => values[key] === undefined ? match : String(values[key]));
}

function localizedPairIssues(pairs) {
  const vietnameseChars = /[ăâđêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i;
  const issues = [];
  for (const pair of pairs) {
    if (!pair.vi.trim() || !pair.en.trim()) issues.push(`${pair.path}: empty localized string`);
    if (pair.vi === pair.en && pair.vi.length > 12) issues.push(`${pair.path}: VI copy is identical to EN copy ${JSON.stringify(pair.vi.slice(0, 100))}`);
    if (vietnameseChars.test(pair.en)) issues.push(`${pair.path}: Vietnamese characters leak into English copy ${JSON.stringify(pair.en.slice(0, 100))}`);
    if (!vietnameseChars.test(pair.vi) && pair.vi.length > 30 && pair.vi === pair.en) issues.push(`${pair.path}: long untranslated VI copy ${JSON.stringify(pair.vi.slice(0, 100))}`);
    if (/undefined|\[object Object\]|lorem ipsum|\bTODO\b/i.test(`${pair.vi} ${pair.en}`)) issues.push(`${pair.path}: unresolved/placeholder copy`);
  }
  return issues;
}

function factualCopyIssues(projectsSource, profileSource, uiCopySource) {
  const issues = [];
  const narrative = [];
  for (const project of projectsSource) {
    for (const [field, value] of Object.entries({ role: project.role, hook: project.hook, summary: project.summary, detail: project.detail, visualizationNote: project.visualizationNote })) {
      narrative.push({ path: `${project.id}.${field}`, text: `${value.vi}\n${value.en}` });
    }
    for (const step of project.machine) {
      narrative.push({ path: `${project.id}.machine.${step.id}`, text: `${step.title.vi}\n${step.title.en}\n${step.body.vi}\n${step.body.en}\n${step.input.vi}\n${step.input.en}\n${step.output.vi}\n${step.output.en}` });
    }
  }
  narrative.push({ path: 'profile.positioning', text: `${profileSource.positioning.vi}\n${profileSource.positioning.en}` });
  for (const pair of flattenLocalizedPairs(uiCopySource)) narrative.push({ path: `ui.${pair.path}`, text: `${pair.vi}\n${pair.en}` });
  const forbidden = [
    { name: 'percentage-or-multiplier-metric', pattern: /(?:\d+(?:[.,]\d+)?\s*%|\b\d+(?:[.,]\d+)?x\b)/i },
    { name: 'user-or-client-volume-claim', pattern: /\b\d+[\d,.]*\s*(?:users?|customers?|clients?|khách hàng|người dùng)\b/i },
    { name: 'unproven-improvement-metric', pattern: /(?:tăng|giảm|improved?|increased?|reduced?|faster|nhanh hơn)\s+(?:\d+(?:[.,]\d+)?\s*(?:%|x|lần)|by\s+\d)/i },
    { name: 'uptime-or-production-scale-claim', pattern: /(?:\d+(?:\.\d+)?\s*%\s*uptime|production\s+traffic|live\s+production\s+data|dữ liệu production thật)/i },
  ];
  for (const item of narrative) {
    for (const rule of forbidden) {
      if (rule.pattern.test(item.text)) issues.push(`${item.path}: possible invented metric/claim (${rule.name})`);
    }
    if (/phonh\.io\.vn/i.test(item.text)) issues.push(`${item.path}: copied reference URL`);
    if (/\bPhong\b/.test(item.text)) {
      const allowedCollaboration = item.path.startsWith('paintcode-finder.') && /cùng Phong|together with Phong/i.test(item.text);
      if (!allowedCollaboration) issues.push(`${item.path}: unsupported reference-identity mention`);
    }
  }
  return issues;
}

function normalizeCopyText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

async function loadContentContract() {
  const [{ uiCopy }, { projects: sourceProjects }, { profile: sourceProfile }, artifactModule] = await Promise.all([
    importTypeScriptDataModule(path.join(sourceRoot, 'src/content/ui-copy.ts')),
    importTypeScriptDataModule(path.join(sourceRoot, 'src/content/projects.ts')),
    importTypeScriptDataModule(path.join(sourceRoot, 'src/content/profile.ts')),
    importArtifactInterfaceCopy(path.join(sourceRoot, 'src/components/ProjectArt.tsx')),
  ]);
  const artifactInterfaceCopy = artifactModule.artifactInterfaceCopy;
  const issues = [];
  compareCopyShape(uiCopy.vi, uiCopy.en, ['uiCopy'], issues);
  for (const pair of flattenLocalizedPairs(uiCopy.vi, ['uiCopy', 'vi'])) {
    const counterpart = pair.path.replace(/^uiCopy\.vi\./, '').split('.').reduce((value, key) => value?.[key], uiCopy.en);
    if (JSON.stringify(templateKeys(pair.vi)) !== JSON.stringify(templateKeys(counterpart ?? ''))) {
      issues.push(`${pair.path}: template placeholder mismatch`);
    }
  }
  const projectIds = sourceProjects.map((project) => project.id);
  if (JSON.stringify(projectIds) !== JSON.stringify(expectedProjects.map((project) => project.id))) {
    issues.push(`project order mismatch: ${projectIds.join(',')}`);
  }
  for (const project of sourceProjects) {
    for (const field of ['role', 'hook', 'summary', 'detail', 'visualizationNote']) {
      if (!project[field]?.vi?.trim() || !project[field]?.en?.trim()) issues.push(`${project.id}.${field}: missing localized narrative`);
    }
    if (!Array.isArray(project.machine) || project.machine.length < 3) issues.push(`${project.id}: fewer than three machine steps`);
    if (!artifactInterfaceCopy[project.id]) issues.push(`${project.id}: artifact interface copy missing`);
  }
  const localizedPairs = [
    ...flattenLocalizedPairs(uiCopy, ['uiCopy']),
    ...flattenLocalizedPairs(sourceProjects, ['projects']),
    ...flattenLocalizedPairs(sourceProfile, ['profile']),
    ...flattenLocalizedPairs(artifactInterfaceCopy, ['artifactInterfaceCopy']),
  ];
  issues.push(...localizedPairIssues(localizedPairs));
  issues.push(...factualCopyIssues(sourceProjects, sourceProfile, uiCopy));

  const totalSteps = sourceProjects.reduce((total, project) => total + project.machine.length, 0);
  const formatOrder = (order) => String(order).padStart(2, '0');
  const expectations = {};
  for (const language of ['vi', 'en']) {
    const copy = uiCopy[language];
    const other = uiCopy[language === 'vi' ? 'en' : 'vi'];
    const heroStatement = normalizeCopyText(`${copy.hero.roleTop} ${copy.hero.roleBottom}`);
    const otherHeroStatement = normalizeCopyText(`${other.hero.roleTop} ${other.hero.roleBottom}`);
    expectations[language] = {
      lang: language,
      locale: copy.meta.locale,
      title: copy.meta.title,
      groupLabel: copy.language.label,
      useVietnamese: copy.language.useVietnamese,
      useEnglish: copy.language.useEnglish,
      descriptionNeedle: copy.meta.description,
      imageAltNeedle: copy.meta.imageAlt,
      copyNeedles: [heroStatement, copy.archive.lede, copy.contact.note],
      absentNeedles: [otherHeroStatement, other.archive.lede, other.contact.note],
      heroStatement,
      positioning: sourceProfile.positioning[language],
      archiveControlValue: copy.archive.controlValue,
      fallbackNote: formatTemplate(copy.fallback.note, { systems: formatOrder(sourceProjects.length), steps: totalSteps }),
      depthStopLabel: copy.intro.depthStop,
      glimpseReal: copy.intro.glimpseReal,
      glimpseSimulated: copy.intro.glimpseSimulated,
      ledgerTitle: normalizeCopyText(`${copy.intro.ledgerTitleTop} ${copy.intro.ledgerTitleBottom}`),
      signalOpenTop: copy.intro.signalOpenTop,
      signalOpenBottom: copy.intro.signalOpenBottom,
      projectSequenceHint: copy.projects.sequenceHint,
      automationSequenceHint: copy.automation.sequenceHint,
    };
  }
  return { uiCopy, projects: sourceProjects, profile: sourceProfile, artifactInterfaceCopy, localizedPairs, issues, expectations };
}

const contentContract = await loadContentContract();
const introContract = validateHarnessAgainstSourceContract();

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

  const transformScale = (transform) => {
    if (!transform || transform === 'none') return { x: 1, y: 1 };
    const parts = transform.slice(transform.indexOf('(') + 1, -1).split(',').map((part) => Number.parseFloat(part));
    if (transform.startsWith('matrix3d(') && parts.length >= 16) {
      return { x: Math.hypot(parts[0] || 1, parts[1] || 0) || 1, y: Math.hypot(parts[4] || 0, parts[5] || 1) || 1 };
    }
    if (transform.startsWith('matrix(') && parts.length >= 6) {
      return { x: Math.hypot(parts[0] || 1, parts[1] || 0) || 1, y: Math.hypot(parts[2] || 0, parts[3] || 1) || 1 };
    }
    return { x: 1, y: 1 };
  };
  const layoutTargetSize = (element) => {
    const rect = element.getBoundingClientRect();
    let scaleX = 1;
    let scaleY = 1;
    for (let current = element; current && current !== document.documentElement; current = current.parentElement) {
      const scale = transformScale(getComputedStyle(current).transform);
      scaleX *= scale.x;
      scaleY *= scale.y;
    }
    return {
      width: rect.width / Math.max(scaleX, 0.001),
      height: rect.height / Math.max(scaleY, 0.001),
      renderedWidth: rect.width,
      renderedHeight: rect.height,
      scaleX,
      scaleY,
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
      const size = layoutTargetSize(element);
      if (!visibleEnough(element, rectOf(element))) return false;
      const style = getComputedStyle(element);
      if (element.tagName.toLowerCase() === 'a' && style.display === 'inline') return false;
      if (element.disabled) return false;
      return size.width > 0 && size.height > 0 && (size.width < 43.75 || size.height < 43.75);
    })
    .slice(0, 16)
    .map((element) => ({
      tag: element.tagName.toLowerCase(),
      text: norm(element.textContent).slice(0, 90),
      ariaLabel: element.getAttribute('aria-label'),
      width: number(layoutTargetSize(element).width),
      height: number(layoutTargetSize(element).height),
      renderedWidth: number(layoutTargetSize(element).renderedWidth),
      renderedHeight: number(layoutTargetSize(element).renderedHeight),
      motionScale: number(Math.min(layoutTargetSize(element).scaleX, layoutTargetSize(element).scaleY)),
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

const richnessSnapshotExpression = String.raw`(() => {
  const norm = (value) => (value ?? '').replace(/\s+/g, ' ').trim();
  const number = (value) => Math.round(value * 100) / 100;
  const box = (element) => {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      text: norm(element.innerText ?? element.textContent),
      width: number(rect.width),
      height: number(rect.height),
      top: number(rect.top),
      bottom: number(rect.bottom),
      display: style.display,
      visibility: style.visibility,
      opacity: style.opacity,
      transform: style.transform,
      animationName: style.animationName,
      animationDuration: style.animationDuration,
    };
  };
  const visible = (element) => {
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  };

  const railButtons = [...document.querySelectorAll('.chapter-rail button')].map((element) => ({
    ...box(element),
    label: element.getAttribute('aria-label'),
    active: element.hasAttribute('data-active'),
    ariaCurrent: element.getAttribute('aria-current'),
  }));
  const rail = document.querySelector('.chapter-rail');
  const cursor = document.querySelector('.orbital-cursor');
  const cursorRing = document.querySelector('.orbital-cursor__ring');
  const cursorLabel = document.querySelector('.orbital-cursor__label');
  const heroBelt = document.querySelector('.hero-tech-belt');
  const heroLists = [...document.querySelectorAll('.hero-tech-track ul')];
  const firstHeroList = heroLists[0];
  const projectCards = [...document.querySelectorAll('.project-index-grid [data-project-card]')];
  const feature = document.querySelector('[data-project-feature-panel][data-active]') ?? document.querySelector('[data-project-feature-panel]');
  const automationTabs = [...document.querySelectorAll('.automation-system-tabs button')];
  const automationPanel = document.querySelector('[data-automation-system-panel][data-active]') ?? document.querySelector('[data-automation-system-panel]');
  const archiveRows = [...document.querySelectorAll('.archive-row')];
  const archiveDetail = document.querySelector('.system-archive__detail');
  const telemetry = document.querySelector('.archive-command__telemetry');
  const copyButton = document.querySelector('.contact-copy');
  const copyLive = document.querySelector('.contact-copy strong[aria-live="polite"]');
  const contactTimes = [...document.querySelectorAll('.about-facts dt')].map((element) => {
    const value = element.nextElementSibling;
    return { term: norm(element.textContent), value: norm(value?.textContent) };
  });

  return {
    hash: location.hash,
    pointerFine: matchMedia('(pointer: fine)').matches,
    pointerCoarse: matchMedia('(pointer: coarse)').matches,
    rail: {
      exists: Boolean(rail),
      display: rail ? getComputedStyle(rail).display : null,
      count: railButtons.length,
      visibleCount: railButtons.filter((item) => item.width > 0 && item.height > 0 && item.display !== 'none' && item.visibility !== 'hidden' && item.opacity !== '0').length,
      activeCount: railButtons.filter((item) => item.active).length,
      ariaCurrentCount: railButtons.filter((item) => item.ariaCurrent === 'location').length,
      buttons: railButtons,
    },
    cursor: {
      exists: Boolean(cursor),
      ariaHidden: cursor?.getAttribute('aria-hidden') ?? null,
      visible: cursor?.hasAttribute('data-visible') ?? false,
      active: cursor?.hasAttribute('data-active') ?? false,
      state: box(cursor),
      ring: box(cursorRing),
      labelText: norm(cursorLabel?.textContent),
      labelVisible: visible(cursorLabel),
    },
    heroSpectrum: {
      count: document.querySelectorAll('.hero-tech-belt').length,
      ariaLabel: heroBelt?.getAttribute('aria-label') ?? null,
      label: norm(document.querySelector('.hero-tech-label')?.textContent),
      listCount: heroLists.length,
      firstItemCount: firstHeroList?.querySelectorAll('li').length ?? 0,
      items: firstHeroList ? [...firstHeroList.querySelectorAll('li')].map((element) => norm(element.textContent)) : [],
      duplicateAriaHidden: heroLists[1]?.getAttribute('aria-hidden') ?? null,
      animationName: firstHeroList ? getComputedStyle(firstHeroList).animationName : null,
      animationDuration: firstHeroList ? Number.parseFloat(getComputedStyle(firstHeroList).animationDuration) : 0,
      trackOverflow: document.querySelector('.hero-tech-track') ? getComputedStyle(document.querySelector('.hero-tech-track')).overflowX : null,
    },
    projects: {
      cardCount: projectCards.length,
      artifactCount: projectCards.filter((card) => card.querySelector('.project-visual .artifact-window')).length,
      cursorCount: projectCards.filter((card) => card.hasAttribute('data-cursor')).length,
      detailedCount: projectCards.filter((card) => ['.project-index-role', '.project-index-tech', '.project-index-chain'].every((selector) => norm(card.querySelector(selector)?.textContent).length > 3)).length,
      featureArtifactCount: feature?.querySelectorAll('.project-visual .artifact-window').length ?? 0,
      featureMachineCount: feature?.querySelectorAll('.feature-machine-strip > li').length ?? 0,
      featureReadout: norm(feature?.querySelector('.feature-readout')?.textContent),
      featureCaption: norm(feature?.querySelector('.visual-caption')?.textContent),
      artifactScanAnimation: feature?.querySelector('.artifact-preview') ? getComputedStyle(feature.querySelector('.artifact-preview'), '::after').animationName : null,
      artifactPlotAnimation: feature?.querySelector('.artifact-plot') ? getComputedStyle(feature.querySelector('.artifact-plot')).animationName : null,
      artifactPulseCount: feature?.querySelectorAll('.artifact-timeline i, .artifact-preview--reading i').length ?? 0,
      realshotScanAnimation: feature?.querySelector('.artifact-realshot__scan') ? getComputedStyle(feature.querySelector('.artifact-realshot__scan')).animationName : null,
      realshotGlintCount: feature?.querySelectorAll('.artifact-realshot__glint').length ?? 0,
      realshotImageCount: feature?.querySelectorAll('.artifact-realshot img').length ?? 0,
    },
    automation: {
      tabCount: automationTabs.length,
      selectedIndex: automationTabs.findIndex((element) => element.getAttribute('aria-current') === 'location'),
      selectedCount: automationTabs.filter((element) => element.getAttribute('aria-current') === 'location').length,
      tabs: automationTabs.map((element) => ({ text: norm(element.textContent), ...box(element), ariaCurrent: element.getAttribute('aria-current'), tabIndex: element.tabIndex })),
      panelRole: automationPanel?.getAttribute('role') ?? null,
      panelLabelledBy: automationPanel?.getAttribute('aria-labelledby') ?? null,
      selectedName: norm(automationPanel?.querySelector('.automation-selected strong')?.textContent),
      flowNodeCount: automationPanel?.querySelectorAll('.automation-flow-cards .automation-node').length ?? 0,
      chainCount: automationPanel?.querySelectorAll('.automation-chain > li').length ?? 0,
      chainText: norm(automationPanel?.querySelector('.automation-chain')?.textContent),
      caption: norm(document.querySelector('.automation-diagram figcaption')?.textContent),
      nodeEnergyAnimation: automationPanel?.querySelector('.automation-node') ? getComputedStyle(automationPanel.querySelector('.automation-node')).animationName : null,
      nodeScanAnimation: automationPanel?.querySelector('.automation-node') ? getComputedStyle(automationPanel.querySelector('.automation-node'), '::after').animationName : null,
    },
    heroDepth: {
      chapterAnimation: document.querySelector('.film-chapter--hero') ? getComputedStyle(document.querySelector('.film-chapter--hero'), '::after').animationName : null,
      orbitFilter: document.querySelector('.hero-orbit, .film-hero-orbit') ? getComputedStyle(document.querySelector('.hero-orbit, .film-hero-orbit')).filter : null,
    },
    archive: {
      rowCount: archiveRows.length,
      stepmeterSegments: document.querySelectorAll('.archive-row__stepmeter i').length,
      detailTitle: norm(archiveDetail?.querySelector('h3')?.textContent),
      flowCount: document.querySelectorAll('.archive-command__flow > li').length,
      telemetryExists: Boolean(telemetry),
      telemetryText: norm(telemetry?.textContent),
      telemetryTechCount: telemetry?.querySelectorAll('ul li').length ?? 0,
      visualNote: norm(document.querySelector('.archive-command__visualnote')?.textContent),
      actions: [...document.querySelectorAll('.archive-detail__actions .archive-action')].map((element) => ({ text: norm(element.textContent), ...box(element) })),
    },
    contact: {
      linkCount: document.querySelectorAll('.contact-links a').length,
      copyButtonCount: document.querySelectorAll('.contact-copy').length,
      copyAriaLabel: copyButton?.getAttribute('aria-label') ?? null,
      copyLive: Boolean(copyLive),
      copyStatus: norm(copyLive?.textContent),
      timeValues: contactTimes,
      emailOrbitCount: document.querySelectorAll('.contact-email-orbit').length,
      emailOrbitCopies: document.querySelectorAll('.contact-email-orbit span').length,
      returnCount: document.querySelectorAll('.about-return').length,
    },
  };
})()`;

const colorSnapshotExpression = String.raw`(() => {
  const entries = [];
  const addEntry = (label, property, value) => {
    if (value && value !== 'none') entries.push({ label, property, value });
  };
  const addElement = (element, label) => {
    if (!element) return;
    const style = getComputedStyle(element);
    for (const [property, value] of [
      ['color', style.color],
      ['backgroundColor', style.backgroundColor],
      ['borderTopColor', style.borderTopColor],
      ['outlineColor', style.outlineColor],
      ['boxShadow', style.boxShadow],
    ]) addEntry(label, property, value);
  };
  const addCustomProperties = (element, label) => {
    if (!element) return;
    const style = getComputedStyle(element);
    for (const name of [
      '--bg', '--background', '--bg-deep', '--surface', '--surface-strong', '--surface-soft',
      '--text', '--text-secondary', '--text-muted', '--pearl',
      '--accent', '--accent-dim', '--signal', '--signal-dim', '--steel', '--steel-blue',
      '--ice', '--ice-cyan', '--hairline', '--hairline-strong', '--hairline-quiet',
    ]) {
      addEntry(label, name, style.getPropertyValue(name).trim());
    }
  };
  addCustomProperties(document.documentElement, 'root-custom-property');
  addElement(document.body, 'body');
  for (const hud of document.querySelectorAll('[data-hud-top], [data-hud-bottom]')) {
    addElement(hud, 'hud');
    [...hud.querySelectorAll('*')].slice(0, 44).forEach((element) => addElement(element, 'hud-child'));
  }
  const hero = document.querySelector('[data-cinematic-chapter="hero"]');
  addElement(hero?.querySelector('h1, h2, [role="heading"]'), 'hero-heading');
  const visualGroups = [
    ['boot-scene', '[data-cinematic-chapter="boot"] *', 72],
    ['project-card', '[data-project-card]', 12],
    ['project-card-child', '[data-project-card] *', 64],
    ['project-feature', '[data-project-feature], [data-project-feature] *', 72],
    ['automation-flow', '[data-automation-flow], [data-automation-flow] *', 52],
    ['system-ledger', '[data-system-ledger], [data-system-ledger] *', 52],
  ];
  for (const [label, selector, limit] of visualGroups) {
    [...document.querySelectorAll(selector)].slice(0, limit).forEach((element) => addElement(element, label));
  }
  return {
    bodyBackground: getComputedStyle(document.body).backgroundColor,
    bodyText: getComputedStyle(document.body).color,
    hudBackground: getComputedStyle(document.querySelector('[data-hud-top]') ?? document.body).backgroundColor,
    hudText: getComputedStyle(document.querySelector('[data-hud-top]') ?? document.body).color,
    entries: entries.slice(0, 360),
    hasHud: Boolean(document.querySelector('[data-hud-top], [data-hud-bottom]')),
    fontFamily: getComputedStyle(document.body).fontFamily,
  };
})()`;

const introSnapshotExpression = String.raw`(() => {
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
    };
  };
  const visibleEnough = (element, rect) => {
    const style = getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  };
  const overlapOf = (rect) => {
    if (!rect || rect.width === 0 || rect.height === 0) return 0;
    const overlap = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0)) *
      Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
    const visibleBox = Math.min(rect.width, window.innerWidth) * Math.min(rect.height, window.innerHeight);
    return number(overlap / Math.max(visibleBox, 1));
  };
  const chapterState = (key) => {
    const element = document.querySelector('[data-cinematic-chapter="' + key + '"]');
    if (!element) return null;
    const rect = rectOf(element);
    const style = getComputedStyle(element);
    const overlap = overlapOf(rect);
    return {
      rect,
      overlap,
      visible: visibleEnough(element, rect) && overlap > 0,
      centerInViewport: rect.top <= window.innerHeight / 2 && rect.bottom >= window.innerHeight / 2,
      opacity: style.opacity,
      display: style.display,
      position: style.position,
      text: norm(element.innerText).slice(0, 1200),
    };
  };
  const attrsOf = (element) => {
    if (!element) return {};
    return Object.fromEntries([...element.attributes]
      .filter((attribute) => attribute.name.startsWith('data-') || ['aria-current', 'aria-label', 'aria-hidden', 'class', 'id'].includes(attribute.name))
      .map((attribute) => [attribute.name, attribute.value]));
  };
  const summarizeElement = (element, textLimit = 220) => {
    const rect = rectOf(element);
    const style = getComputedStyle(element);
    const overlap = overlapOf(rect);
    const className = typeof element.className === 'string' ? element.className : '';
    return {
      tag: element.tagName.toLowerCase(),
      id: element.id || null,
      className: className.slice(0, 220),
      text: norm(element.innerText ?? element.textContent).slice(0, textLimit),
      attrs: attrsOf(element),
      rect,
      overlap,
      visible: visibleEnough(element, rect) && overlap > 0,
      active: element.getAttribute('data-active') === 'true' || element.getAttribute('aria-current') === 'true' ||
        /(?:^|\s)(is-active|active|selected|is-selected|current|is-current)(?:\s|$)/.test(className),
      opacity: style.opacity,
    };
  };

  const shell = document.querySelector('[data-cinematic-shell]');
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
  const hudText = norm([...document.querySelectorAll('[data-hud-top], [data-hud-bottom]')].map((element) => element.innerText).join(' ')).slice(0, 1800);
  const bootElement = document.querySelector('[data-cinematic-chapter="boot"]');
  const activeElement = document.activeElement;
  const activeRect = activeElement ? activeElement.getBoundingClientRect() : null;
  const sceneHolders = [...document.querySelectorAll('[data-intro-scene], [data-scene-id], [data-active-scene], [data-intro-active-scene], [data-scene-state], [data-intro-step], [aria-current]')]
    .slice(0, 90)
    .map((element) => summarizeElement(element));
  const introRoots = [...document.querySelectorAll('[data-intro-sequence], [data-intro-root], [data-aurora-intro], [class*="aurora-intro"], [class*="orbital-intro"], [class*="intro-sequence"]')]
    .slice(0, 24)
    .map((element) => summarizeElement(element, 420));
  const progressNodes = [...document.querySelectorAll('[data-intro-progress], [data-boot-progress], [role="progressbar"], progress, [aria-valuenow]')]
    .slice(0, 36)
    .map((element) => ({
      ...summarizeElement(element, 120),
      ariaValueNow: element.getAttribute('aria-valuenow'),
      value: element instanceof HTMLProgressElement ? element.value : null,
    }));

  return {
    performanceNow: performance.now(),
    timeOrigin: performance.timeOrigin,
    url: location.href,
    hash: location.hash,
    scrollY: Math.round(window.scrollY),
    viewport: { width: window.innerWidth, height: window.innerHeight },
    shellBooting: Boolean(shell?.hasAttribute('data-booting')),
    shellAttributes: attrsOf(shell),
    skip,
    hudText,
    bootText: norm(bootElement?.innerText ?? bootElement?.textContent).slice(0, 3600),
    boot: chapterState('boot'),
    blueprint: chapterState('blueprint'),
    hero: chapterState('hero'),
    sceneHolders,
    introRoots,
    progressNodes,
    focus: activeElement ? {
      tag: activeElement.tagName.toLowerCase(),
      id: activeElement.id || null,
      text: norm(activeElement.textContent).slice(0, 160),
      aria: activeElement.getAttribute('aria-label'),
      inViewport: Boolean(activeRect && activeRect.bottom >= 0 && activeRect.right >= 0 && activeRect.top <= window.innerHeight && activeRect.left <= window.innerWidth),
      inIntro: Boolean(activeElement.closest?.('[data-cinematic-chapter="boot"], [data-intro-scene], [data-intro-sequence], .orbital-intro, .aurora-intro')),
    } : null,
  };
})()`;

const explosiveIntroSnapshotExpression = String.raw`(() => {
  const norm = (value) => (value ?? '').replace(/\s+/g, ' ').trim();
  const number = (value) => Math.round(value * 100) / 100;
  const rectOf = (element) => {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      left: number(rect.left),
      top: number(rect.top),
      right: number(rect.right),
      bottom: number(rect.bottom),
      width: number(rect.width),
      height: number(rect.height),
    };
  };
  const styleOf = (element) => {
    if (!element) return null;
    const style = getComputedStyle(element);
    return {
      animationName: style.animationName,
      animationDuration: style.animationDuration,
      animationDelay: style.animationDelay,
      opacity: style.opacity,
      display: style.display,
      visibility: style.visibility,
    };
  };
  const cinema = document.querySelector('.intro-cinema');
  const depthPanels = [...document.querySelectorAll('[data-depth-panel]')].map((element) => ({
    element,
    id: element.getAttribute('data-panel'),
    projectId: element.getAttribute('data-project-stop'),
    opacity: Number.parseFloat(element.style.opacity || getComputedStyle(element).opacity) || 0,
    visibility: element.style.visibility || getComputedStyle(element).visibility,
  }));
  const sceneToken = cinema?.getAttribute('data-intro-scene') ?? null;
  const exactPanel = depthPanels.find((panel) => panel.id === sceneToken)?.element ?? null;
  const dominantPanel = depthPanels
    .filter((panel) => panel.visibility !== 'hidden')
    .sort((a, b) => b.opacity - a.opacity)[0]?.element ?? null;
  const activeScenePanel = exactPanel ?? dominantPanel;
  const shot = activeScenePanel ?? document.querySelector('[data-depth-panel]');
  const burst = document.querySelector('.intro-burst');
  const burstItems = [...document.querySelectorAll('.intro-burst i')];
  const activePanel = activeScenePanel;
  const signal = activePanel?.querySelector('.intro-signal strong') ?? document.querySelector('.intro-signal strong');
  const signalCore = activePanel?.querySelector('.intro-signal > i') ?? document.querySelector('.intro-signal > i');
  const reelIndexItems = [...(activePanel?.querySelectorAll('.intro-reel-index li') ?? [])];
  const lockframe = document.querySelector('.intro-lockframe');
  const convergeWord = document.querySelector('.intro-convergence strong');
  const scan = document.querySelector('.intro-handoff-scan');
  return {
    scene: cinema?.getAttribute('data-intro-scene') ?? null,
    cut: cinema?.getAttribute('data-intro-cut') ?? null,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    overflow: { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth },
    shot: { rect: rectOf(shot), style: styleOf(shot) },
    burst: {
      rect: rectOf(burst),
      count: burstItems.length,
      items: burstItems.map((element) => ({ rect: rectOf(element), style: styleOf(element) })),
    },
    signal: {
      text: norm(signal?.innerText ?? signal?.textContent),
      rect: rectOf(signal),
      style: styleOf(signal),
      core: { rect: rectOf(signalCore), style: styleOf(signalCore) },
    },
    reelIndex: {
      rect: rectOf(activePanel?.querySelector('.intro-reel-index')),
      count: reelIndexItems.length,
      names: reelIndexItems.map((element) => norm(element.textContent)),
      active: reelIndexItems.filter((element) => element.hasAttribute('data-active')).map((element) => norm(element.textContent)),
      current: reelIndexItems.filter((element) => element.hasAttribute('data-current')).map((element) => norm(element.textContent)),
      activeProjectId: activeScenePanel?.getAttribute('data-project-stop') ?? null,
    },
    lockframe: { rect: rectOf(lockframe), style: styleOf(lockframe) },
    convergeWord: {
      text: norm(convergeWord?.innerText ?? convergeWord?.textContent),
      rect: rectOf(convergeWord),
      style: styleOf(convergeWord),
    },
    scan: { rect: rectOf(scan), style: styleOf(scan) },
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
  const hexMatch = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(color.trim());
  if (hexMatch) {
    return {
      r: Number.parseInt(hexMatch[1].slice(0, 2), 16),
      g: Number.parseInt(hexMatch[1].slice(2, 4), 16),
      b: Number.parseInt(hexMatch[1].slice(4, 6), 16),
      alpha: hexMatch[2] ? Number.parseInt(hexMatch[2], 16) / 255 : 1,
    };
  }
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

function parseCssColors(value) {
  if (!value) return [];
  const found = [];
  const push = (color) => {
    if (!color) return;
    const key = `${Math.round(color.r)}:${Math.round(color.g)}:${Math.round(color.b)}:${Math.round(color.alpha * 1000)}`;
    if (!found.some((item) => item.key === key)) found.push({ ...color, key });
  };
  for (const match of value.matchAll(/#[0-9a-f]{6}(?:[0-9a-f]{2})?/gi)) push(parseCssColor(match[0]));
  for (const match of value.matchAll(/rgba?\([^)]*\)/gi)) push(parseCssColor(match[0]));
  for (const match of value.matchAll(/color\(srgb\s+[\d.]+\s+[\d.]+\s+[\d.]+(?:\s*\/\s*[\d.]+)?\)/gi)) push(parseCssColor(match[0]));
  if (found.length === 0) push(parseCssColor(value));
  return found.map(({ key, ...color }) => color);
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

function colorDistance(color, expected) {
  return Math.sqrt((color.r - expected.r) ** 2 + (color.g - expected.g) ** 2 + (color.b - expected.b) ** 2);
}

function colorEvidence(entries) {
  return entries.flatMap((entry) => parseCssColors(entry.value).map((color) => ({ ...color, label: entry.label, property: entry.property, value: entry.value })));
}

function closeEvidence(evidence, expected, tolerance) {
  return evidence.filter((color) => color.alpha > 0.18 && colorDistance(color, expected) <= tolerance);
}

function isIceCyanLike(color) {
  return color.alpha > 0.18 && color.r <= 150 && color.g >= 145 && color.b >= 185 &&
    color.b >= color.r + 65 && color.g >= color.r + 30 && color.b >= color.g + 4 && color.g - color.b <= 75;
}

function isSteelBlueLike(color) {
  return color.alpha > 0.18 && color.r >= 65 && color.r <= 175 && color.g >= 105 && color.g <= 205 &&
    color.b >= 190 && color.b >= color.g + 22 && color.g >= color.r + 5;
}

function rgbHue({ r, g, b }) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return 0;
  let hue;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue *= 60;
  return hue < 0 ? hue + 360 : hue;
}

function isPhosphorGreen(color) {
  return color.alpha > 0.18 && color.g >= 120 && color.g > color.r * 1.18 && color.g > color.b * 1.08;
}

function isNeonViolet(color) {
  return color.alpha > 0.18 && color.r >= 110 && color.b >= 140 && color.r > color.g * 1.18 && color.b > color.g * 1.12;
}

function analyzeColors(colors) {
  const problems = [];
  const evidence = colorEvidence(colors.entries);
  const bodyBackground = parseCssColor(colors.bodyBackground);
  if (!bodyBackground) {
    problems.push(`body background could not be measured: ${colors.bodyBackground}`);
  } else {
    const maxChannel = Math.max(bodyBackground.r, bodyBackground.g, bodyBackground.b);
    const minChannel = Math.min(bodyBackground.r, bodyBackground.g, bodyBackground.b);
    const backgroundDistance = colorDistance(bodyBackground, auroraPaletteContract.background);
    const backgroundHue = rgbHue(bodyBackground);
    const deepOcean = backgroundDistance <= 8 || (
      maxChannel >= 34 &&
      maxChannel <= 76 &&
      bodyBackground.b >= 32 &&
      bodyBackground.b > bodyBackground.r + 16 &&
      bodyBackground.g > bodyBackground.r + 6 &&
      bodyBackground.b >= bodyBackground.g &&
      backgroundHue >= 200 &&
      backgroundHue <= 235
    );
    if (!deepOcean) {
      const nearBlackNote = maxChannel <= 30 ? ' near-black' : '';
      problems.push(`body background is not deep-ocean blue near ${auroraPaletteContract.background.hex} with hue 200-235:${nearBlackNote} ${colors.bodyBackground} distance=${Math.round(backgroundDistance)} hue=${Math.round(backgroundHue)}`);
    }
    if (backgroundHue < 198 || backgroundHue > 238) {
      problems.push(`body background hue drifts outside the deep-ocean blue band: hue=${Math.round(backgroundHue)} ${colors.bodyBackground}`);
    }
    if (bodyBackground.g >= bodyBackground.b - 2) problems.push(`body background has teal/green drift: ${colors.bodyBackground} hue=${Math.round(backgroundHue)}`);
    if (bodyBackground.g > bodyBackground.b + 10) problems.push(`body background has a green cast: ${colors.bodyBackground}`);
    if (bodyBackground.r > bodyBackground.b + 10) problems.push(`body background has a violet/red cast: ${colors.bodyBackground}`);
  }

  const bodyContrast = measuredContrast(colors.bodyText, colors.bodyBackground, colors.bodyBackground);
  const hudContrast = colors.hasHud ? measuredContrast(colors.hudText, colors.hudBackground, colors.bodyBackground) : null;
  if (bodyContrast === null) problems.push('body text contrast could not be measured');
  else if (bodyContrast < 4.5) problems.push(`body text contrast ${bodyContrast}`);
  if (colors.hasHud) {
    if (hudContrast === null) problems.push('HUD text contrast could not be measured');
    else if (hudContrast < 4.5) problems.push(`HUD text contrast ${hudContrast}`);
  }

  const directTextEvidence = [
    ...parseCssColors(colors.bodyText).map((color) => ({ ...color, label: 'body', property: 'color', value: colors.bodyText })),
    ...parseCssColors(colors.hudText).map((color) => ({ ...color, label: 'hud', property: 'color', value: colors.hudText })),
  ];
  const allEvidence = [...evidence, ...directTextEvidence];
  const pearlMatches = closeEvidence(allEvidence, auroraPaletteContract.pearl, 42)
    .filter((color) => color.r >= 195 && color.g >= 200 && color.b >= 210);
  if (pearlMatches.length === 0) problems.push(`no pearl-white primary text near ${auroraPaletteContract.pearl.hex} measured`);

  const iceMatches = allEvidence.filter((color) => colorDistance(color, auroraPaletteContract.iceCyan) <= 52 || isIceCyanLike(color));
  if (iceMatches.length === 0) problems.push(`no ice-cyan accent near ${auroraPaletteContract.iceCyan.hex} measured`);

  const steelMatches = allEvidence.filter((color) => colorDistance(color, auroraPaletteContract.steelBlue) <= 54 || isSteelBlueLike(color));
  if (steelMatches.length === 0) problems.push(`no steel-blue orbital accent near ${auroraPaletteContract.steelBlue.hex} measured`);

  const radiantMatches = allEvidence.filter((color) => {
    const maxChannel = Math.max(color.r, color.g, color.b);
    const hue = rgbHue(color);
    return color.alpha > 0.18 && hue >= 198 && hue <= 238 && maxChannel >= 145 &&
      color.b >= color.r + 45 && color.g >= color.r + 20 &&
      (!bodyBackground || maxChannel - Math.max(bodyBackground.r, bodyBackground.g, bodyBackground.b) >= 70);
  });
  if (radiantMatches.length === 0) problems.push('no visibly radiant blue glow/accent measured against the deep-ocean base');

  const phosphor = allEvidence.filter(isPhosphorGreen).slice(0, 5);
  if (phosphor.length > 0) {
    problems.push(`phosphor green remains in measured UI colours: ${JSON.stringify(phosphor.map(({ label, property, value }) => ({ label, property, value })))}`);
  }
  const violet = allEvidence.filter(isNeonViolet).slice(0, 5);
  if (violet.length > 0) {
    problems.push(`violet/neon magenta remains in measured UI colours: ${JSON.stringify(violet.map(({ label, property, value }) => ({ label, property, value })))}`);
  }

  return {
    ok: problems.length === 0,
    problems,
    ratios: { bodyContrast, hudContrast },
    bodyBackground: colors.bodyBackground,
    paletteEvidence: {
      pearl: pearlMatches.slice(0, 4).map(({ label, property, value }) => ({ label, property, value })),
      iceCyan: iceMatches.slice(0, 4).map(({ label, property, value }) => ({ label, property, value })),
      steelBlue: steelMatches.slice(0, 4).map(({ label, property, value }) => ({ label, property, value })),
    },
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
  const referenceScrubbed = snap.bodyText.replace(/cùng Phong|together with Phong/gi, '');
  assert(!/phonh\.io\.vn/i.test(snap.bodyText) && !/\bPhong\b/.test(referenceScrubbed), 'reference identity or URL copied into public copy beyond the factual PaintCode collaboration');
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


function auroraProbeInjection() {
  return String.raw`(() => {
    if (window.__auroraAcceptanceProbe) return;
    const probe = window.__auroraAcceptanceProbe = {
      createdAt: performance.now(),
      shellAt: null,
      skipSeenAt: null,
      skipRetiredAt: null,
      bootingOffAt: null,
      lastSceneToken: null,
      sceneEvents: [],
      oceanGlContexts: [],
      webglContextCount: 0,
    };
    if (!window.__auroraAcceptanceGetContextPatched) {
      window.__auroraAcceptanceGetContextPatched = true;
      const originalGetContext = HTMLCanvasElement.prototype.getContext;
      Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
        configurable: true,
        writable: true,
        value: function getContext(type, ...args) {
          const context = originalGetContext.call(this, type, ...args);
          if (context && typeof type === 'string' && type.startsWith('webgl')) {
            probe.webglContextCount += 1;
            if (this.classList?.contains('ocean-depth-canvas')) probe.oceanGlContexts.push({ canvas: this, context });
          }
          return context;
        },
      });
    }
    const skipVisible = () => {
      const control = document.querySelector('[data-skip-intro]');
      if (!control) return false;
      const rect = control.getBoundingClientRect();
      const style = getComputedStyle(control);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' &&
        rect.bottom >= 0 && rect.top <= window.innerHeight;
    };
    const read = () => {
      try {
        const now = performance.now();
        const shell = document.querySelector('[data-cinematic-shell]');
        if (shell && probe.shellAt === null) probe.shellAt = now;
        const skipIsVisible = skipVisible();
        if (skipIsVisible && probe.skipSeenAt === null) probe.skipSeenAt = now;
        if (!skipIsVisible && probe.skipSeenAt !== null && probe.skipRetiredAt === null) probe.skipRetiredAt = now;
        if (shell && probe.shellAt !== null && !shell.hasAttribute('data-booting') && probe.bootingOffAt === null) probe.bootingOffAt = now;
        const carrier = document.querySelector('[data-active-scene], [data-intro-active-scene], [data-scene]');
        const token = carrier?.getAttribute('data-active-scene') ?? carrier?.getAttribute('data-intro-active-scene') ?? carrier?.getAttribute('data-scene') ??
          shell?.getAttribute('data-active-scene') ?? shell?.getAttribute('data-intro-active-scene') ?? shell?.getAttribute('data-scene') ?? null;
        if (token && token !== probe.lastSceneToken) {
          probe.sceneEvents.push({ at: now, token });
          probe.lastSceneToken = token;
        }
      } catch {
        // The probe is observational only; page behaviour must never depend on it.
      }
    };
    const start = () => {
      read();
      new MutationObserver(read).observe(document, { subtree: true, childList: true, attributes: true });
    };
    if (document.documentElement) start();
    else document.addEventListener('DOMContentLoaded', start, { once: true });
  })()`;
}

function compactContentSignature(text) {
  return normalizeText(text)
    .toLowerCase()
    .replace(/\b\d+(?:\.\d+)?\s*(?:%|ms|s|px)?\b/g, '#')
    .replace(/[0-9]/g, '#')
    .slice(0, 1200);
}

function scanSceneTokens(value, ids) {
  if (!value) return;
  const text = String(value).toLowerCase();
  for (const id of expectedIntroSceneIds) {
    if (text.includes(id)) ids.add(id);
  }
}

function metadataSceneIds(state) {
  const ids = new Set();
  for (const value of Object.values(state.shellAttributes ?? {})) scanSceneTokens(value, ids);
  for (const root of state.introRoots ?? []) {
    if (!root.visible && !root.active) continue;
    scanSceneTokens(root.id, ids);
    scanSceneTokens(root.className, ids);
    for (const value of Object.values(root.attrs ?? {})) scanSceneTokens(value, ids);
  }
  for (const holder of state.sceneHolders ?? []) {
    if (!holder.visible && !holder.active) continue;
    scanSceneTokens(holder.id, ids);
    scanSceneTokens(holder.className, ids);
    for (const value of Object.values(holder.attrs ?? {})) scanSceneTokens(value, ids);
  }
  return [...ids];
}

function sceneIndexAtElapsed(elapsedSeconds) {
  if (elapsedSeconds <= 0) return 0;
  const index = introContract.scenes.findIndex((scene) => elapsedSeconds >= scene.start && elapsedSeconds < scene.end);
  if (index >= 0) return index;
  return elapsedSeconds >= introContract.scenes.at(-1).end ? introContract.scenes.length - 1 : 0;
}

function semanticSceneHit(sceneId, state) {
  const text = `${state.bootText ?? ''} ${state.hudText ?? ''}`.toLowerCase();
  switch (sceneId) {
    case 'water-drop':
      return /nước|water|giọt|drop|ripple|ocean|đại dương/.test(text);
    case 'boot-signal':
      return /mở máy|roll|signal|tín hiệu|calibr|boot/.test(text);
    case 'orbital-blueprint':
      return /bản vẽ|blueprint|quỹ đạo|orbital/.test(text);
    case 'project-reel-one':
      return ['control desk', 'duosync', 'reel desk'].some((name) => text.includes(name));
    case 'project-reel-two':
      return ['tern', 'lexinote', 'paintcode finder', 'paintcode'].some((name) => text.includes(name));
    case 'automation-flow':
      return (/đầu vào|input/.test(text) && /xử lý|process|agent/.test(text) && /đầu ra|kết quả|output/.test(text)) || /automation|tự động/.test(text);
    case 'system-index':
      return /chỉ mục|systems index|system index|index/.test(text) || (text.includes('control desk') && text.includes('paintcode'));
    case 'converge':
      return /daniel|hội tụ|converge/.test(text);
    case 'handoff':
      return /daniel|trao tay|handoff/.test(text);
    default:
      return false;
  }
}

function analyzeSceneSynchronization(samples, completion) {
  let metadataChecked = 0;
  let metadataExact = 0;
  let metadataCoherent = 0;
  let semanticHits = 0;
  const signatures = new Set();
  const digest = [];

  for (const sample of samples) {
    const elapsedSeconds = sample.elapsedMs / 1000;
    const expectedIndex = sceneIndexAtElapsed(elapsedSeconds);
    const expectedScene = introContract.scenes[expectedIndex];
    const metadataIds = metadataSceneIds(sample.state);
    if (metadataIds.length > 0) {
      metadataChecked += 1;
      const indexes = metadataIds.map((id) => expectedIntroSceneIds.indexOf(id)).filter((index) => index >= 0);
      if (indexes.includes(expectedIndex)) metadataExact += 1;
      if (indexes.some((index) => Math.abs(index - expectedIndex) <= 1)) metadataCoherent += 1;
    }
    if (semanticSceneHit(expectedScene.id, sample.state)) semanticHits += 1;
    const signature = compactContentSignature(sample.state.bootText);
    if (signature) signatures.add(signature);
    digest.push({
      targetSceneId: sample.scene.id,
      expectedSceneIdAtCapture: expectedScene.id,
      elapsedMs: Math.round(sample.elapsedMs),
      targetLagMs: Math.round(sample.targetLagMs),
      metadataIds,
      hudText: sample.state.hudText.slice(0, 320),
      bootText: sample.state.bootText.slice(0, 360),
      screenshot: sample.shot.relativePath,
    });
  }

  const finalHud = completion.state.hudText ?? '';
  const contentVisible = Boolean(completion.state.blueprint?.visible || completion.state.hero?.visible || completion.state.scrollY > 80);
  const contentCounterOrLabel = /0[23]\s*\/\s*08/.test(finalHud) || /bản vẽ|blueprint|giới thiệu|intro|hero/i.test(finalHud);
  const hudHandoffSynced = contentVisible && contentCounterOrLabel;

  return {
    digest,
    metadataChecked,
    metadataExact,
    metadataCoherent,
    semanticHits,
    distinctContentSignatures: signatures.size,
    hudHandoffSynced,
    finalHud: finalHud.slice(0, 420),
  };
}

function introCompletionEvidence(state) {
  const skipRetired = state.skip.visibleCount === 0 || (state.skip.count > 0 && state.skip.disabledCount >= state.skip.count);
  const blueprintVisible = Boolean(state.blueprint && (state.blueprint.visible || state.blueprint.centerInViewport) && state.blueprint.overlap >= 0.06);
  const heroVisible = Boolean(state.hero && (state.hero.visible || state.hero.centerInViewport) && state.hero.overlap >= 0.06);
  const contentProgressed = state.scrollY > 80 || blueprintVisible || heroVisible;
  const bootOutOfWay = !state.boot || !state.boot.visible || state.boot.overlap < 0.55 || contentProgressed;
  return {
    complete: skipRetired && contentProgressed && bootOutOfWay,
    skipRetired,
    blueprintVisible,
    heroVisible,
    contentProgressed,
    bootOutOfWay,
    bootOverlap: state.boot?.overlap ?? null,
    scrollY: state.scrollY,
  };
}

async function waitUntilPageTime(cdp, targetTime, slopMs = 10) {
  for (;;) {
    const now = await evaluate(cdp, 'performance.now()');
    const remaining = targetTime - now;
    if (remaining <= slopMs) return now;
    await sleep(Math.min(240, Math.max(25, remaining - 8)));
  }
}

function compareIntroFrames(samples, mobile) {
  const crop = mobile ? 58 : 82;
  return samples.slice(1).map((sample, index) => {
    const previous = samples[index];
    try {
      const comparison = comparePngFiles(previous.shot.absolutePath, sample.shot.absolutePath, {
        cropTop: crop,
        cropBottom: crop,
        step: 8,
        changedThreshold: 20,
      });
      return {
        from: previous.scene.id,
        to: sample.scene.id,
        ...comparison,
        diffRatio: Math.round(comparison.diffRatio * 10000) / 10000,
        meanDelta: Math.round(comparison.meanDelta * 100) / 100,
      };
    } catch (error) {
      return {
        from: previous.scene.id,
        to: sample.scene.id,
        comparable: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });
}

function animationRuns(style, expectedName) {
  if (!style) return false;
  const names = String(style.animationName ?? '').split(',').map((name) => name.trim());
  const durations = String(style.animationDuration ?? '').split(',').map((duration) => Number.parseFloat(duration));
  return names.includes(expectedName) && durations.some((duration) => duration > 0);
}

const introContinuitySnapshotExpression = String.raw`(() => {
  const number = (value) => Math.round(value * 1000) / 1000;
  const rectOf = (element) => {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return { width: number(rect.width), height: number(rect.height), top: number(rect.top), left: number(rect.left), right: number(rect.right), bottom: number(rect.bottom) };
  };
  const styleOf = (element) => {
    if (!element) return null;
    const style = getComputedStyle(element);
    return {
      display: style.display,
      visibility: style.visibility,
      opacity: Number.parseFloat(style.opacity) || 0,
      animationName: style.animationName,
      animationDuration: style.animationDuration,
      transform: style.transform,
      perspective: style.perspective,
    };
  };
  const norm = (value) => (value ?? '').replace(/\s+/g, ' ').trim();
  const textState = (element) => {
    if (!element) return null;
    const style = getComputedStyle(element);
    return {
      text: norm(element.textContent),
      rect: rectOf(element),
      fontSize: Number.parseFloat(style.fontSize) || 0,
      lineHeight: Number.parseFloat(style.lineHeight) || 0,
      color: style.color,
      display: style.display,
      visibility: style.visibility,
      opacity: Number.parseFloat(style.opacity) || 0,
      textShadow: style.textShadow,
    };
  };
  const filterBlur = (value) => {
    const match = /blur\(([-\d.]+)px\)/.exec(value ?? '');
    return match ? Number(match[1]) : 0;
  };
  const cinema = document.querySelector('.intro-cinema');
  const stage = document.querySelector('.intro-depth-stage');
  const instrument = document.querySelector('.intro-instrument');
  const canvas = document.querySelector('.ocean-depth-canvas');
  const instrumentCanvas = instrument?.querySelector('canvas') ?? null;
  if (instrument && !window.__introContinuityField) window.__introContinuityField = instrument;
  if (instrumentCanvas && !window.__introContinuityCanvas) window.__introContinuityCanvas = instrumentCanvas;
  const panels = [...document.querySelectorAll('[data-depth-panel]')];
  const panelStates = panels.map((panel, index) => {
    const inline = panel.style.transform || '';
    const match = /translate3d\(0(?:px)?,\s*(-?[\d.]+)vh,\s*(-?[\d.]+)px\)/.exec(inline);
    return {
      index,
      id: panel.getAttribute('data-panel'),
      projectId: panel.getAttribute('data-project-stop'),
      inlineTransform: inline,
      y: match ? Number(match[1]) : null,
      z: match ? Number(match[2]) : null,
      lateralBad: !match,
      opacity: Number.parseFloat(panel.style.opacity || getComputedStyle(panel).opacity) || 0,
      visibility: panel.style.visibility || getComputedStyle(panel).visibility,
    };
  });
  const finitePanels = panelStates.filter((panel) => Number.isFinite(panel.y));
  let cameraEstimate = null;
  let cameraSlope = null;
  if (finitePanels.length > 2) {
    const count = finitePanels.length;
    const sumX = finitePanels.reduce((sum, panel) => sum + panel.index, 0);
    const sumY = finitePanels.reduce((sum, panel) => sum + panel.y, 0);
    const sumXY = finitePanels.reduce((sum, panel) => sum + panel.index * panel.y, 0);
    const sumXX = finitePanels.reduce((sum, panel) => sum + panel.index * panel.index, 0);
    const denominator = count * sumXX - sumX * sumX;
    if (Math.abs(denominator) > 0.0001) {
      cameraSlope = (count * sumXY - sumX * sumY) / denominator;
      const intercept = (sumY - cameraSlope * sumX) / count;
      if (Math.abs(cameraSlope) > 0.0001) cameraEstimate = -intercept / cameraSlope;
    }
  }
  const projectStates = panels
    .filter((panel) => panel.hasAttribute('data-project-stop'))
    .map((panel) => {
      const computed = getComputedStyle(panel);
      const inlineFilter = panel.style.filter || computed.filter || '';
      const copy = panel.querySelector('.intro-project-copy');
      const artifact = panel.querySelector('.intro-project-artifact');
      const captureFrame = panel.querySelector('.intro-project-capture');
      const captureImage = panel.querySelector('.intro-project-capture img');
      const captureScan = panel.querySelector('.intro-project-capture__scan');
      const captureChrome = panel.querySelector('.intro-project-capture__chrome');
      const procedural = panel.querySelector('.intro-project-procedural');
      const indexItems = [...panel.querySelectorAll('.intro-reel-index li')];
      return {
        projectId: panel.getAttribute('data-project-stop'),
        panelId: panel.getAttribute('data-panel'),
        opacity: Number.parseFloat(panel.style.opacity || computed.opacity) || 0,
        visibility: panel.style.visibility || computed.visibility,
        filter: inlineFilter,
        blur: filterBlur(inlineFilter),
        rect: rectOf(panel),
        title: textState(copy?.querySelector('h3')),
        identity: textState(copy?.querySelector('p')),
        technologies: textState(copy?.querySelector(':scope > span')),
        depth: textState(panel.querySelector('.intro-project-depth')),
        copyStyle: (() => {
          if (!copy) return null;
          const style = getComputedStyle(copy);
          return {
            opacity: Number.parseFloat(style.opacity) || 0,
            rect: rectOf(copy),
            paddingLeft: Number.parseFloat(style.paddingLeft) || 0,
            paddingRight: Number.parseFloat(style.paddingRight) || 0,
            paddingTop: Number.parseFloat(style.paddingTop) || 0,
            paddingBottom: Number.parseFloat(style.paddingBottom) || 0,
            borderRadius: Number.parseFloat(style.borderTopLeftRadius) || 0,
            backgroundImage: style.backgroundImage,
            boxShadow: style.boxShadow,
            backdropFilter: style.backdropFilter,
          };
        })(),
        stopCopyOpacity: Number.parseFloat(panel.style.getPropertyValue('--stop-copy-opacity') || '1') || 0,
        chain: textState(copy?.querySelector('.intro-project-chain')),
        artifact: { exists: Boolean(artifact), rect: rectOf(artifact) },
        capture: {
          exists: Boolean(captureImage),
          complete: Boolean(captureImage?.complete),
          naturalWidth: captureImage?.naturalWidth ?? 0,
          naturalHeight: captureImage?.naturalHeight ?? 0,
          src: captureImage?.getAttribute('src') ?? null,
          rect: rectOf(captureImage),
          frameRect: rectOf(captureFrame),
          objectFit: captureImage ? getComputedStyle(captureImage).objectFit : null,
          objectPosition: captureImage ? getComputedStyle(captureImage).objectPosition : null,
          animationName: captureImage ? getComputedStyle(captureImage).animationName : null,
          scanAnimationName: captureScan ? getComputedStyle(captureScan).animationName : null,
          chromeCount: captureChrome ? 1 : 0,
          chromeRect: rectOf(captureChrome),
          coverage: (() => {
            const frame = captureFrame?.getBoundingClientRect();
            const image = captureImage?.getBoundingClientRect();
            if (!frame || !image || frame.width <= 0 || frame.height <= 0) return 0;
            const width = Math.max(0, Math.min(frame.right, image.right) - Math.max(frame.left, image.left));
            const height = Math.max(0, Math.min(frame.bottom, image.bottom) - Math.max(frame.top, image.top));
            return number((width * height) / (frame.width * frame.height));
          })(),
        },
        procedural: { exists: Boolean(procedural), rect: rectOf(procedural) },
        glimpseLabel: textState(panel.querySelector('.intro-project-glimpse-label')),
        index: {
          rect: rectOf(panel.querySelector('.intro-reel-index')),
          count: indexItems.length,
          names: indexItems.map((element) => norm(element.textContent)),
          active: indexItems.filter((element) => element.hasAttribute('data-active')).map((element) => norm(element.textContent)),
          current: indexItems.filter((element) => element.hasAttribute('data-current')).map((element) => norm(element.textContent)),
        },
      };
    });
  const cut = document.querySelector('.intro-cut');
  const water = document.querySelector('.water-opening');
  const waterDrop = document.querySelector('.water-drop');
  const waterBloom = document.querySelector('.water-impact-bloom');
  const burstItems = [...document.querySelectorAll('.intro-burst i')];
  const shell = document.querySelector('[data-cinematic-shell]');
  const chromeState = (element) => {
    if (!element) return { exists: false };
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return {
      exists: true,
      display: style.display,
      visibility: style.visibility,
      opacity: Number.parseFloat(style.opacity) || 0,
      pointerEvents: style.pointerEvents,
      background: style.backgroundColor,
      borderTopColor: style.borderTopColor,
      rect: { top: number(rect.top), bottom: number(rect.bottom), width: number(rect.width), height: number(rect.height) },
    };
  };
  const topHud = document.querySelector('[data-hud-top]');
  const bottomHud = document.querySelector('[data-hud-bottom]');
  const rail = document.querySelector('.chapter-rail');
  const register = document.querySelector('.intro-register');
  const timeline = document.querySelector('.intro-timeline');
  const skip = document.querySelector('[data-skip-intro]');
  const skipRect = skip?.getBoundingClientRect();
  const skipHit = skipRect ? document.elementFromPoint(skipRect.left + skipRect.width / 2, skipRect.top + skipRect.height / 2) : null;
  const visibleElement = (element) => {
    if (!element) return false;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth && style.display !== 'none' && style.visibility !== 'hidden' && Number.parseFloat(style.opacity) > 0.03;
  };
  const chromeSelectors = '[data-hud-top], [data-hud-bottom], .chapter-rail, .film-hud-nav, .film-hud-menu, .film-hud-language, .film-hud-counter, .film-hud-meter, .film-progress-value, .film-clock, .film-status, .film-sound, .film-hud-action, .intro-register, .intro-timeline, [role="progressbar"]';
  const visibleChrome = [...document.querySelectorAll(chromeSelectors)]
    .filter((element) => !element.closest('[data-skip-intro]') && !element.hasAttribute('data-skip-intro') && visibleElement(element))
    .map((element) => element.tagName.toLowerCase() + '.' + String(element.className).split(/\s+/).filter(Boolean).slice(0, 3).join('.'))
    .slice(0, 12);
  const chrome = {
    immersion: Number.parseFloat(cinema?.style.getPropertyValue('--intro-immersion') || shell?.style.getPropertyValue('--intro-immersion') || '0') || 0,
    immersed: Boolean(cinema?.hasAttribute('data-intro-immersed') && shell?.hasAttribute('data-intro-immersed')),
    topHud: chromeState(topHud),
    bottomHud: chromeState(bottomHud),
    rail: chromeState(rail),
    register: chromeState(register),
    timeline: chromeState(timeline),
    meter: chromeState(document.querySelector('.film-hud-meter')),
    progressValue: chromeState(document.querySelector('.film-progress-value')),
    clock: chromeState(document.querySelector('.film-clock')),
    status: chromeState(document.querySelector('.film-status')),
    sound: chromeState(document.querySelector('.film-sound')),
    skip: {
      ...chromeState(skip),
      count: document.querySelectorAll('[data-skip-intro]').length,
      disabled: Boolean(skip?.disabled),
      tabIndex: skip?.tabIndex ?? null,
      hitSkip: Boolean(skip && skipHit && (skipHit === skip || skip.contains(skipHit))),
    },
    visibleChromeCount: visibleChrome.length,
    visibleChrome,
  };
  const numericVar = (name) => Number.parseFloat(cinema?.style.getPropertyValue(name) || '0') || 0;
  const layerState = (selector) => {
    const element = document.querySelector(selector);
    if (!element) return { exists: false, childCount: 0, animatedChildCount: 0, visibleChildCount: 0, opacity: 0, sampleChildren: [] };
    const style = getComputedStyle(element);
    const childStates = [...element.children].slice(0, 40).map((child) => {
      const childStyle = getComputedStyle(child);
      const rect = child.getBoundingClientRect();
      return {
        opacity: Number.parseFloat(childStyle.opacity) || 0,
        animationName: childStyle.animationName,
        animationDuration: childStyle.animationDuration,
        background: childStyle.backgroundColor,
        boxShadow: childStyle.boxShadow,
        width: number(rect.width),
        height: number(rect.height),
      };
    });
    return {
      exists: true,
      opacity: Number.parseFloat(style.opacity) || 0,
      display: style.display,
      visibility: style.visibility,
      childCount: element.children.length,
      animatedChildCount: childStates.filter((child) => child.animationName !== 'none' && Number.parseFloat(child.animationDuration) > 0).length,
      visibleChildCount: childStates.filter((child) => child.opacity > 0.04 && child.width > 0 && child.height > 0).length,
      sampleChildren: childStates.slice(0, 7),
    };
  };
  const zone = {
    vars: {
      progress: numericVar('--intro-progress'),
      immersion: numericVar('--intro-immersion'),
      sunlight: numericVar('--zone-sunlight'),
      twilight: numericVar('--zone-twilight'),
      midnight: numericVar('--zone-midnight'),
      abyssGlow: numericVar('--abyss-glow'),
      instrumentOpacity: numericVar('--instrument-opacity'),
      instrumentScale: numericVar('--instrument-scale'),
    },
    lights: {
      sun: layerState('.intro-zone-light--sun'),
      twilight: layerState('.intro-zone-light--twilight'),
      midnight: layerState('.intro-zone-light--midnight'),
    },
    particulates: {
      marineSnow: layerState('.intro-marine-snow'),
      bioluminescence: layerState('.intro-bioluminescence'),
      abyssMotes: layerState('.intro-abyss-motes'),
    },
  };
  return {
    now: performance.now(),
    scene: cinema?.getAttribute('data-intro-scene') ?? null,
    progress: Number.parseFloat(cinema?.style.getPropertyValue('--intro-progress') || '0') || 0,
    zone,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    chrome,
    cameraX: cameraEstimate,
    depth: {
      exists: Boolean(stage),
      perspective: styleOf(stage)?.perspective ?? null,
      panelCount: panels.length,
      lateralBadCount: panelStates.filter((panel) => panel.lateralBad).length,
      cameraEstimate,
      cameraSlope,
      panels: panelStates,
    },
    projectStops: projectStates,
    track: { exists: Boolean(stage), display: 'depth', panelCount: panels.length, widthViewportRatio: panels.length },
    field: {
      exists: Boolean(instrument),
      same: Boolean(instrument && window.__introContinuityField === instrument),
      visible: Boolean(instrument && styleOf(instrument).opacity > 0.08),
      opacity: styleOf(instrument)?.opacity ?? 0,
      transform: styleOf(instrument)?.transform ?? null,
      canvasCount: instrument ? instrument.querySelectorAll('canvas').length : 0,
      canvasSame: instrumentCanvas ? window.__introContinuityCanvas === instrumentCanvas : true,
    },
    water: {
      exists: Boolean(water),
      oceanCanvasCount: document.querySelectorAll('.ocean-depth-canvas').length,
      canvasCount: canvas ? 1 : 0,
      canvasVisible: Boolean(canvas && rectOf(canvas).width > 100 && rectOf(canvas).height > 100),
      drop: { rect: rectOf(waterDrop), style: styleOf(waterDrop) },
      ring: { rect: rectOf(waterBloom), style: styleOf(waterBloom) },
      caption: { text: document.querySelector('.water-opening .film-mono')?.textContent ?? '', rect: null, style: null },
    },
    cut: {
      display: styleOf(cut)?.display ?? 'missing',
      opacity: styleOf(cut)?.opacity ?? 0,
      animationName: styleOf(cut)?.animationName ?? null,
    },
    burst: {
      count: burstItems.length,
      displayedCount: burstItems.filter((element) => styleOf(element).display !== 'none').length,
      animatedCount: burstItems.filter((element) => String(styleOf(element).animationName).includes('intro-shockwave')).length,
      opacities: burstItems.map((element) => styleOf(element).opacity),
    },
  };
})()`;


function validateProjectDepthStopState(state, expectedProject, stop, stopIndex, mobile, language, context, viewport) {
  const issues = [];
  const prefix = `${context}:${stop.projectId}`;
  const evidence = {
    projectId: stop.projectId,
    expectedName: expectedProject.name,
    opacity: state?.opacity ?? null,
    blur: state?.blur ?? null,
    titleFontSize: state?.title?.fontSize ?? null,
    artifactRect: state?.artifact?.rect ?? null,
    depthText: state?.depth?.text ?? '',
    glimpseLabel: state?.glimpseLabel?.text ?? '',
    indexCurrent: state?.index?.current ?? [],
  };
  if (!state) {
    issues.push(`${prefix} missing focal project depth-stop panel`);
    return { issues, evidence };
  }

  const fitsViewport = (rect, margin = 18) => Boolean(rect && rect.left >= -margin && rect.right <= viewport.width + margin && rect.top >= -margin && rect.bottom <= viewport.height + margin);
  if (state.opacity < 0.72) issues.push(`${prefix} focal panel opacity is only ${state.opacity}`);
  if (state.blur > 1.4) issues.push(`${prefix} focal panel remains blurred at ${state.blur}px`);
  if (!state.rect || state.rect.width < viewport.width * (mobile ? 0.72 : 0.58) || state.rect.height < viewport.height * 0.52) {
    issues.push(`${prefix} focal panel does not occupy a readable cinematic moment: ${JSON.stringify(state.rect)}`);
  }

  if (state.title?.text !== expectedProject.name) {
    issues.push(`${prefix} focal large name mismatch: ${JSON.stringify(state.title?.text)} expected ${expectedProject.name}`);
  }
  const minimumTitleFont = mobile ? 40 : 68;
  if (!state.title || state.title.fontSize < minimumTitleFont || !fitsViewport(state.title.rect)) {
    issues.push(`${prefix} large project name is not individually readable in-frame: ${JSON.stringify(state.title)}`);
  }
  if (!state.identity || state.identity.text.length < 28 || state.identity.fontSize < 11.5 || !fitsViewport(state.identity.rect)) {
    issues.push(`${prefix} identity line is missing/too small/out of frame: ${JSON.stringify(state.identity)}`);
  }
  if (!state.technologies || state.technologies.text.length < 3) {
    issues.push(`${prefix} technology identity strip missing: ${JSON.stringify(state.technologies)}`);
  }

  const ordinal = String(stopIndex + 1).padStart(2, '0');
  const depthText = state.depth?.text ?? '';
  const depthStopNeedle = contentContract.expectations[language].depthStopLabel.toLowerCase();
  if (!depthText.includes(`${ordinal} / 06`) || !/\d{2,4}\s*M\b/i.test(depthText) || !depthText.toLowerCase().includes(depthStopNeedle)) {
    issues.push(`${prefix} depth marker is missing ordinal/language/meters: ${JSON.stringify(depthText)}`);
  }

  const artifactMinimumWidth = mobile ? 235 : 400;
  const artifactMinimumHeight = mobile ? 165 : 285;
  if (!state.artifact?.exists || !fitsViewport(state.artifact.rect) || state.artifact.rect.width < artifactMinimumWidth || state.artifact.rect.height < artifactMinimumHeight) {
    issues.push(`${prefix} artifact glimpse is not materially readable: ${JSON.stringify(state.artifact)}`);
  }
  if (expectedProject.visual.type === 'capture') {
    if (!state.capture.exists || !state.capture.complete || state.capture.naturalWidth < 500 || state.capture.naturalHeight < 300 || !state.capture.rect || state.capture.rect.height < 110) {
      issues.push(`${prefix} real-capture glimpse missing/unloaded: ${JSON.stringify(state.capture)}`);
    }
    if (!state.capture.frameRect || state.capture.frameRect.width < artifactMinimumWidth - 20 || state.capture.frameRect.height < artifactMinimumHeight - 20 || state.capture.coverage < 0.98) {
      issues.push(`${prefix} intro capture is not full-bleed within its depth-stop artifact: frame=${JSON.stringify(state.capture.frameRect)}, image=${JSON.stringify(state.capture.rect)}, coverage=${state.capture.coverage}`);
    }
    if (state.capture.objectFit !== 'cover' || !String(state.capture.animationName ?? '').includes('capture-drift') || !String(state.capture.scanAnimationName ?? '').includes('artifact-scanline')) {
      issues.push(`${prefix} intro capture crop/drift/scan contract missing: fit=${state.capture.objectFit}, imageAnimation=${state.capture.animationName}, scanAnimation=${state.capture.scanAnimationName}`);
    }
    if (state.capture.chromeCount !== 1 || !state.capture.chromeRect || state.capture.chromeRect.height > 32) {
      issues.push(`${prefix} intro capture chrome is not exactly one slim overlay: count=${state.capture.chromeCount}, rect=${JSON.stringify(state.capture.chromeRect)}`);
    }
    if (!(state.glimpseLabel?.text ?? '').toLowerCase().includes(contentContract.expectations[language].glimpseReal.toLowerCase())) {
      issues.push(`${prefix} real-capture glimpse label missing in ${language}: ${JSON.stringify(state.glimpseLabel?.text)}`);
    }
  } else {
    if (!state.procedural.exists || !state.procedural.rect || state.procedural.rect.height < 100) {
      issues.push(`${prefix} faithful procedural glimpse missing: ${JSON.stringify(state.procedural)}`);
    }
    if (!(state.glimpseLabel?.text ?? '').toLowerCase().includes(contentContract.expectations[language].glimpseSimulated.toLowerCase())) {
      issues.push(`${prefix} faithful-procedural glimpse label missing in ${language}: ${JSON.stringify(state.glimpseLabel?.text)}`);
    }
  }

  if (state.index?.count !== expectedProjects.length) issues.push(`${prefix} depth index count is ${state.index?.count ?? 0}, not six`);
  if (JSON.stringify(state.index?.current ?? []) !== JSON.stringify([expectedProject.name])) {
    issues.push(`${prefix} depth index current marker mismatch: ${JSON.stringify(state.index?.current)} expected [${expectedProject.name}]`);
  }
  if (!(state.index?.active ?? []).includes(expectedProject.name)) {
    issues.push(`${prefix} depth index active trail does not include focal project: ${JSON.stringify(state.index?.active)}`);
  }
  return { issues, evidence };
}

function analyzeIntroLegibilityFrames(introSamples, mobile, language) {
  const issues = [];
  const evidence = [];
  const reelSamples = introSamples.filter((sample) => sample.scene === 'project-reel-one' || sample.scene === 'project-reel-two');
  const transitionSamples = reelSamples.filter((sample) => sample.targetTransition);
  const expectedTransitionCount = Math.max(0, introContract.projectStops.length - 1);
  if (transitionSamples.length < expectedTransitionCount) {
    issues.push(`dense legibility probe captured only ${transitionSamples.length}/${expectedTransitionCount} targeted project-to-project mid-transition frames`);
  }
  const transitionPairs = new Set();
  for (const sample of reelSamples) {
    const states = sample.projectStops ?? [];
    const at = `${sample.scene}@${Math.round(sample.elapsedMs)}ms`;
    if (states.length !== expectedProjects.length) {
      issues.push(`${at} project depth-stop state count ${states.length}, not six`);
      continue;
    }
    const overBlur = states.filter((state) => state.blur > 0.66);
    if (overBlur.length > 0) issues.push(`${at} project-stop blur cap exceeded: ${overBlur.map((state) => `${state.projectId}@${state.blur}px`).join(',')}`);
    const copyVisible = states.filter((state) => ((state.copyStyle?.opacity ?? 1) * state.opacity) > 0.25 || ((state.stopCopyOpacity ?? 1) * state.opacity) > 0.25);
    const mechanismActive = Number.isFinite(sample.cameraX) && sample.cameraX >= 2.8 && sample.cameraX <= 8.2;
    if (copyVisible.length !== 1 && (mechanismActive || copyVisible.length > 1)) {
      issues.push(`${at} readable project copy is ambiguous/absent (${copyVisible.map((state) => state.projectId).join(',') || 'none'} visible, camera=${sample.cameraX})`);
      continue;
    }
    if (copyVisible.length === 0) continue;
    const focal = copyVisible[0];
    const copy = focal.copyStyle;
    const frameProblems = [];
    if (focal.opacity < 0.58) frameProblems.push(`panel opacity ${focal.opacity}`);
    if (focal.blur > 0.66) frameProblems.push(`panel blur ${focal.blur}px`);
    if (!copy || copy.opacity < 0.95) frameProblems.push(`copy opacity ${copy?.opacity ?? 'missing'}`);
    if (!copy || !copy.backgroundImage.includes('linear-gradient') || !copy.backgroundImage.includes('radial-gradient')) frameProblems.push('reading scrim is not layered dark paneling');
    if (!copy || !String(copy.backdropFilter).includes('blur')) frameProblems.push(`reading scrim backdrop missing: ${copy?.backdropFilter}`);
    if (!copy || copy.boxShadow === 'none') frameProblems.push('reading scrim elevation shadow missing');
    if (!copy || copy.borderRadius < (mobile ? 14 : 18) || copy.paddingLeft < (mobile ? 9 : 12) || copy.paddingTop < (mobile ? 9 : 12)) frameProblems.push(`reading scrim padding/radius too small: ${JSON.stringify(copy)}`);
    if (!focal.title || focal.title.fontSize < (mobile ? 28 : 42) || !focal.title.textShadow || focal.title.textShadow === 'none') frameProblems.push(`title not crisp/legible: ${JSON.stringify(focal.title)}`);
    if (!focal.identity || focal.identity.fontSize < 9.2 || !focal.identity.textShadow || focal.identity.textShadow === 'none') frameProblems.push(`identity copy not crisp/legible: ${JSON.stringify(focal.identity)}`);
    if (!focal.depth || focal.depth.opacity < 0.95 || !focal.depth.text.includes('/ 06')) frameProblems.push(`depth marker not co-visible/legible: ${JSON.stringify(focal.depth)}`);
    const leakingCopy = states.filter((state) => state.projectId !== focal.projectId && ((state.copyStyle?.opacity ?? 0) > 0.08 || state.stopCopyOpacity > 0.08));
    if (leakingCopy.length > 0) frameProblems.push(`non-focal copy leaks: ${leakingCopy.map((state) => `${state.projectId}@${state.copyStyle?.opacity ?? state.stopCopyOpacity}`).join(',')}`);
    if (frameProblems.length > 0) issues.push(`${at} ${focal.projectId} copy is not legible during dense playback: ${frameProblems.join(' | ')}`);
    if (sample.targetTransition) {
      transitionPairs.add(sample.targetTransition);
      const cameraFraction = Math.abs((sample.cameraX ?? 0) % 1);
      const nearHalf = Math.abs(cameraFraction - 0.5) < 0.22;
      if (!nearHalf) issues.push(`${at} targeted transition frame is not near the halfway camera position: camera=${sample.cameraX}, pair=${sample.targetTransition}`);
      evidence.push({
        pair: sample.targetTransition,
        elapsedMs: Math.round(sample.elapsedMs),
        cameraX: sample.cameraX,
        focalProject: focal.projectId,
        focalBlur: focal.blur,
        panelOpacity: focal.opacity,
        copyOpacity: copy?.opacity ?? null,
        titleFontSize: focal.title?.fontSize ?? null,
        screenshot: sample.screenshot ?? null,
      });
    }
  }
  if (transitionPairs.size < expectedTransitionCount) issues.push(`targeted mid-transition coverage missed pairs: ${transitionPairs.size}/${expectedTransitionCount}`);
  return { issues, evidence, sampledFrames: reelSamples.length, transitionFrames: transitionSamples.length };
}

function analyzeProjectDepthStops(introSamples, mobile, language) {
  const issues = [];
  const evidence = [];
  for (const sample of introSamples) {
    const states = sample.projectStops ?? [];
    const stronglyVisible = states.filter((state) => state.opacity > 0.55 && state.visibility !== 'hidden');
    if (stronglyVisible.length > 1) {
      issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms crams multiple project panels into one focal frame: ${stronglyVisible.map((state) => `${state.projectId}@${state.opacity}`).join(',')}`);
    }
  }

  for (const [stopIndex, stop] of introContract.projectStops.entries()) {
    const expectedProject = expectedProjects.find((project) => project.id === stop.projectId);
    const midpointMs = ((stop.start + stop.end) / 2) * 1000;
    const targeted = introSamples.filter((sample) => sample.targetDepthStop === stop.projectId);
    let sample = targeted[0] ?? null;
    if (!sample) {
      const nearest = introSamples
        .map((candidate) => ({ candidate, distance: Math.abs(candidate.elapsedMs - midpointMs) }))
        .sort((a, b) => a.distance - b.distance)[0];
      if (nearest && nearest.distance <= 110) sample = nearest.candidate;
    }
    if (!sample) {
      issues.push(`${stop.projectId}: dense probe did not capture its individual midpoint near ${Math.round(midpointMs)}ms`);
      continue;
    }
    if (sample.scene !== stop.sceneId) {
      issues.push(`${stop.projectId}: midpoint sample belongs to scene ${sample.scene}, expected ${stop.sceneId}`);
    }
    const states = sample.projectStops ?? [];
    const state = states.find((item) => item.projectId === stop.projectId) ?? null;
    const otherStrong = states.filter((item) => item.projectId !== stop.projectId && item.opacity > 0.16 && item.visibility !== 'hidden');
    if (otherStrong.length > 0) {
      issues.push(`${stop.projectId}: other project panels remain visible at its focal midpoint: ${otherStrong.map((item) => `${item.projectId}@${item.opacity}`).join(',')}`);
    }
    const validation = validateProjectDepthStopState(
      state,
      expectedProject,
      stop,
      stopIndex,
      mobile,
      language,
      `${sample.scene}@${Math.round(sample.elapsedMs)}ms`,
      { width: sample.viewportWidth, height: sample.viewportHeight },
    );
    issues.push(...validation.issues);
    evidence.push({
      ...validation.evidence,
      elapsedMs: Math.round(sample.elapsedMs),
      targetMidpointMs: Math.round(midpointMs),
      screenshot: sample.screenshot ?? null,
      scene: sample.scene,
      otherVisibleProjects: otherStrong.map((item) => item.projectId),
    });
  }
  return { issues, evidence, readableCount: evidence.length - issues.filter((issue) => !issue.includes('crams multiple')).length };
}

function analyzeIntroContinuitySamples(samples, mobile, language) {
  const issues = [];
  const introSamples = samples.filter((sample) => sample.scene);
  const sceneIds = [...new Set(introSamples.map((sample) => sample.scene))];
  if (introSamples.length < 16) issues.push(`dense continuity probe captured only ${introSamples.length} in-intro samples`);
  for (const scene of introContract.scenes) {
    if (!sceneIds.includes(scene.id)) issues.push(`dense continuity probe missed scene ${scene.id}`);
  }

  for (const sample of introSamples) {
    if (!sample.depth.exists || sample.depth.panelCount !== introContract.depthPanelCount || sample.depth.perspective === 'none') {
      issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms z-depth stage missing or wrong panel count for per-project depth stops: ${JSON.stringify({ exists: sample.depth.exists, panelCount: sample.depth.panelCount, expected: introContract.depthPanelCount, perspective: sample.depth.perspective })}`);
    }
    if (sample.depth.lateralBadCount > 0) {
      issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms lateral film-strip transform detected in ${sample.depth.lateralBadCount} panels`);
    }
    if (!sample.field.exists || !sample.field.same) {
      issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms orbital instrument does not persist: ${JSON.stringify(sample.field)}`);
    }
    if (sample.water.oceanCanvasCount !== 1 || !sample.water.canvasVisible) {
      issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms ocean descent canvas missing/invisible: ${JSON.stringify(sample.water)}`);
    }
    const effectsAllowed = sample.scene === 'converge' || sample.scene === 'handoff';
    if (!effectsAllowed && (sample.cut.display !== 'none' || sample.burst.displayedCount > 0)) {
      issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms flash/shockwave leaks outside converge/handoff: cut=${JSON.stringify(sample.cut)} burst=${JSON.stringify(sample.burst)}`);
    }
    if (effectsAllowed && (sample.burst.displayedCount !== 2 || sample.burst.animatedCount !== 2)) {
      issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms expected two restrained shockwave rings at convergence/handoff: cut=${JSON.stringify(sample.cut)} burst=${JSON.stringify(sample.burst)}`);
    }
  }

  const waterSamples = introSamples.filter((sample) => sample.scene === 'water-drop');
  if (waterSamples.length < 3) {
    issues.push(`water opening captured only ${waterSamples.length} dense samples`);
  } else {
    if (!waterSamples.some((sample) => String(sample.water.drop.style?.animationName).includes('water-fall') && Number.parseFloat(sample.water.drop.style?.animationDuration ?? '0') > 0.8)) issues.push('falling water drop lacks the water-fall animation');
    if (!waterSamples.some((sample) => String(sample.water.ring.style?.animationName).includes('water-impact-bloom') && Number.parseFloat(sample.water.ring.style?.opacity ?? '0') > 0.08)) issues.push('ocean impact foam/bloom ring is not visibly animated');
    const ringTransforms = new Set(waterSamples.map((sample) => sample.water.ring.style?.transform).filter(Boolean));
    const ringOpacities = waterSamples.map((sample) => Number.parseFloat(sample.water.ring.style?.opacity ?? '0'));
    if (ringTransforms.size < 2 || Math.max(...ringOpacities) < 0.05) issues.push(`water impact morph does not change continuously: transforms=${ringTransforms.size}, opacities=${JSON.stringify(ringOpacities)}`);
  }

  const hiddenChrome = (state) => !state?.exists || state.display === 'none' || state.visibility === 'hidden' || state.opacity < 0.03 || state.rect.bottom < -2;
  const transparent = (value) => /rgba\([^)]+,\s*0(?:\.0+)?\s*\)|transparent/.test(value ?? '');
  const chromelessFrames = [];
  for (const sample of introSamples) {
    const chrome = sample.chrome;
    if (!chrome) {
      issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms continuity sample lacks chrome state`);
      continue;
    }
    const frameProblems = [];
    if (chrome.visibleChromeCount !== 0) frameProblems.push(`visibleChrome=${chrome.visibleChromeCount}:${chrome.visibleChrome.join(',')}`);
    for (const [name, state] of Object.entries({ topHud: chrome.topHud, bottomHud: chrome.bottomHud, rail: chrome.rail, register: chrome.register, timeline: chrome.timeline, meter: chrome.meter, progressValue: chrome.progressValue, clock: chrome.clock, status: chrome.status, sound: chrome.sound })) {
      const visuallyHidden = hiddenChrome(state) || (name === 'bottomHud' && transparent(state.background) && transparent(state.borderTopColor));
      if (!visuallyHidden) frameProblems.push(`${name}=${JSON.stringify(state)}`);
    }
    if (!chrome.skip.exists || chrome.skip.count !== 1 || chrome.skip.disabled || chrome.skip.visibility === 'hidden' || chrome.skip.display === 'none' || chrome.skip.opacity < 0.7 || chrome.skip.rect.width < 44 || chrome.skip.rect.height < 44 || chrome.skip.rect.width > 260 || chrome.skip.rect.height > 84 || chrome.skip.pointerEvents === 'none' || chrome.skip.tabIndex < 0 || !chrome.skip.hitSkip) {
      frameProblems.push(`skip=${JSON.stringify(chrome.skip)}`);
    }
    if (frameProblems.length > 0) issues.push(`${sample.scene}@${Math.round(sample.elapsedMs)}ms intro frame is not fully chromeless: ${frameProblems.join(' | ')}`);
    else chromelessFrames.push(sample);
  }
  if (chromelessFrames.length !== introSamples.length) {
    issues.push(`chromeless coverage incomplete: ${chromelessFrames.length}/${introSamples.length} dense intro frames are fully chromeless`);
  }
  const openingSample = introSamples[0];
  if (!openingSample || openingSample.scene !== 'water-drop' || openingSample.elapsedMs > 420) {
    issues.push(`dense probe missed the first water-drop opening frame band: first=${openingSample ? `${openingSample.scene}@${Math.round(openingSample.elapsedMs)}ms` : 'none'}`);
  }

  const cameraSamples = introSamples.filter((sample) => Number.isFinite(sample.cameraX));
  if (cameraSamples.length < 14) issues.push(`intro z-depth camera estimate missing in too many samples: ${cameraSamples.length}/${introSamples.length}`);
  const deltas = [];
  let backwardSteps = 0;
  for (let index = 1; index < cameraSamples.length; index += 1) {
    const delta = cameraSamples[index].cameraX - cameraSamples[index - 1].cameraX;
    deltas.push(Math.round(delta * 100) / 100);
    if (delta < -0.015) backwardSteps += 1;
  }
  const movingSteps = deltas.filter((delta) => delta > 0.025).length;
  const continuousSmallSteps = deltas.filter((delta) => delta > 0.025 && delta < 0.75).length;
  if (backwardSteps > 0) issues.push(`intro z-depth camera moves backward in ${backwardSteps} samples: deltas=${JSON.stringify(deltas)}`);
  if (movingSteps < 10 || continuousSmallSteps < 8) issues.push(`intro camera does not descend continuously through z-depth: movingSteps=${movingSteps}, continuousSmallSteps=${continuousSmallSteps}, deltas=${JSON.stringify(deltas)}`);
  const visibleInstrument = introSamples.filter((sample) => sample.field.opacity > 0.25).length;
  if (visibleInstrument < 2) issues.push(`orbital instrument never emerges at depth: visibleSamples=${visibleInstrument}`);

  const firstCanvasIndex = introSamples.findIndex((sample) => sample.field.canvasCount > 0);
  if (firstCanvasIndex === -1) issues.push('orbital instrument canvas never appeared during the dense intro probe');
  else {
    const lostCanvas = introSamples.slice(firstCanvasIndex).filter((sample) => sample.field.canvasCount < 1 || !sample.field.canvasSame);
    if (lostCanvas.length > 0) issues.push(`orbital instrument canvas is replaced or lost after appearing: ${JSON.stringify(lostCanvas.slice(0, 2).map((sample) => ({ scene: sample.scene, elapsedMs: sample.elapsedMs, field: sample.field })))}`);
  }

  const depthStops = analyzeProjectDepthStops(introSamples, mobile, language);
  issues.push(...depthStops.issues);
  const legibility = analyzeIntroLegibilityFrames(introSamples, mobile, language);
  issues.push(...legibility.issues);
  const depthZones = analyzeIntroDepthZones(introSamples, { mobile, language, rootDir, introContract });
  issues.push(...depthZones.issues);

  return { issues, sampleCount: introSamples.length, sceneIds, cameraDeltas: deltas, movingSteps, continuousSmallSteps, firstCanvasScene: firstCanvasIndex >= 0 ? introSamples[firstCanvasIndex].scene : null, chromelessFrames: chromelessFrames.length, openingScene: introSamples[0]?.scene ?? null, openingElapsedMs: introSamples[0]?.elapsedMs ?? null, depthStopEvidence: depthStops.evidence, readableDepthStops: depthStops.evidence.length, legibilityEvidence: legibility.evidence, transitionLegibilityFrames: legibility.transitionFrames, depthZoneEvidence: depthZones.evidence };
}

async function testIntroContinuitySequence(cdp, results, screenshots, label, mobile, language = 'vi') {
  await attempt(results, `${label}:intro-continuity-dense-chromeless-${language}`, async () => {
    const clockScript = await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: controlledIntroClockInjection() });
    try {
      const restartToken = `continuity-intro-${language}-${Date.now()}`;
      const continuityUrl = new URL(appUrl);
      continuityUrl.searchParams.set('restart', restartToken);
      await cdp.send('Page.navigate', { url: continuityUrl.toString() });
      await waitFor(
        cdp,
        `location.search.includes(${JSON.stringify(restartToken)}) && Boolean(document.querySelector('[data-intro-scene]')) && typeof window.__setControlledIntroNow === 'function'`,
        'fresh controlled continuity intro',
        5000,
      );
      const actualLanguage = await evaluate(cdp, 'document.documentElement.lang');
      if (actualLanguage !== language) throw new Error(`dense chromeless probe expected ${language}, got document lang ${actualLanguage}`);
      const captureImageCount = expectedProjects.filter((project) => project.visual.type === 'capture').length;
      await waitFor(
        cdp,
        `[...document.querySelectorAll('.intro-project-capture img')].length === ${captureImageCount} && [...document.querySelectorAll('.intro-project-capture img')].every((image) => image.complete && image.naturalWidth > 400)`,
        'intro real-capture glimpses loaded',
        7000,
      );
      const samples = [];
      const targetTimes = [];
      for (let time = 0; time <= introContract.durationMs - 430; time += 350) targetTimes.push(time);
      for (const stop of introContract.projectStops) targetTimes.push(((stop.start + stop.end) / 2) * 1000);
      const transitionTargets = [];
      for (let index = 0; index < introContract.projectStops.length - 1; index += 1) {
        const from = introContract.projectStops[index];
        const to = introContract.projectStops[index + 1];
        const fromMid = (from.start + from.end) / 2;
        const toMid = (to.start + to.end) / 2;
        const time = (fromMid + (toMid - fromMid) * 0.72) * 1000;
        transitionTargets.push({ pair: `${from.projectId}>${to.projectId}`, time });
        targetTimes.push(time);
      }
      targetTimes.push(introContract.durationMs - 120);
      targetTimes.sort((a, b) => a - b);
      const waterEndMs = (introContract.scenes.find((scene) => scene.id === 'water-drop')?.end ?? 0) * 1000;
      const animationZeroNativeMs = await evaluate(cdp, `(() => {
        for (const element of document.querySelectorAll('.water-drop, .water-impact-bloom')) {
          element.style.animation = 'none';
          void element.offsetWidth;
          element.style.animation = '';
        }
        return window.__nativePerformanceNow?.() ?? 0;
      })()`);
      for (let index = 0; index < targetTimes.length; index += 1) {
        const targetMs = targetTimes[index];
        if (targetMs <= waterEndMs && animationZeroNativeMs > 0) {
          const nativeNow = await evaluate(cdp, 'window.__nativePerformanceNow?.() ?? 0');
          const realWaitMs = targetMs - (nativeNow - animationZeroNativeMs);
          if (realWaitMs > 0) await sleep(Math.min(900, realWaitMs));
        }
        await evaluate(cdp, `window.__setControlledIntroNow(${targetMs}); new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
        const continuity = await evaluate(cdp, introContinuitySnapshotExpression);
        continuity.elapsedMs = continuity.now;
        continuity.targetMs = targetMs;
        continuity.targetDepthStop = introContract.projectStops.find((stop) => Math.abs(((stop.start + stop.end) / 2) * 1000 - targetMs) < 2)?.projectId ?? null;
        continuity.targetTransition = transitionTargets.find((target) => Math.abs(target.time - targetMs) < 2)?.pair ?? null;
        continuity.sequenceIndex = index;
        if (!continuity.scene && samples.length > 12) break;
        if (continuity.scene) {
          const stopSuffix = continuity.targetDepthStop ? `-stop-${continuity.targetDepthStop}` : '';
          const shot = await capture(screenshots, cdp, `${label}-${language}-intro-continuity-${String(index + 1).padStart(2, '0')}-${continuity.scene}${stopSuffix}`);
          continuity.screenshot = shot.relativePath;
          samples.push(continuity);
        }
      }
      const analysis = analyzeIntroContinuitySamples(samples, mobile, language);
      const waterShots = samples.filter((sample) => sample.scene === 'water-drop' && sample.screenshot).slice(0, 7);
      const waterComparisons = [];
      for (let index = 1; index < waterShots.length; index += 1) {
        waterComparisons.push(comparePngFiles(path.join(rootDir, waterShots[index - 1].screenshot), path.join(rootDir, waterShots[index].screenshot), { step: 10, changedThreshold: 8 }));
      }
      const waterMotionFrames = waterComparisons.filter((comparison) => comparison.comparable !== false && (comparison.diffRatio >= 0.006 || comparison.meanDelta >= 1.2)).length;
      if (waterMotionFrames < 2) analysis.issues.push(`water surface/impact does not move like water across dense frames: ${JSON.stringify(waterComparisons)}`);
      assert(analysis.issues.length === 0, `intro continuity contract failed (${language}): ${analysis.issues.join(' | ')}`);
      const residualSkip = await evaluate(cdp, `document.querySelectorAll('[data-skip-intro]').length`);
      if (residualSkip > 0) {
        await clickSelector(cdp, '[data-skip-intro]', 0, { scrollIntoView: false }).catch(() => null);
        await sleep(420);
      }
      return {
        language,
        denseFrames: samples.length,
        scenes: analysis.sceneIds,
        movingSteps: analysis.movingSteps,
        continuousSmallSteps: analysis.continuousSmallSteps,
        cameraDeltas: analysis.cameraDeltas,
        firstCanvasScene: analysis.firstCanvasScene,
        waterMotionFrames,
        chromelessFrames: analysis.chromelessFrames,
        openingScene: analysis.openingScene,
        openingElapsedMs: analysis.openingElapsedMs,
        targetFrameCount: targetTimes.length,
        depthStopFrames: analysis.depthStopEvidence,
        readableDepthStops: analysis.readableDepthStops,
        transitionLegibilityFrames: analysis.transitionLegibilityFrames,
        transitionLegibilityEvidence: analysis.legibilityEvidence,
        depthZoneEvidence: analysis.depthZoneEvidence,
        controlledIntroClock: true,
      };
    } finally {
      if (clockScript.identifier) await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: clockScript.identifier }).catch(() => null);
      try {
        await navigate(cdp, appUrl);
        await waitForCinematicShell(cdp, 8000);
        if (await evaluate(cdp, `Boolean(document.querySelector('[data-skip-intro]'))`)) {
          await clickSelector(cdp, '[data-skip-intro]', 0, { scrollIntoView: false }).catch(() => null);
          await sleep(360);
        }
      } catch {
      }
    }
  });
}


async function testDepthStopSpotCheck(cdp, results, screenshots, label, mobile, language = 'vi') {
  await attempt(results, `${label}:depth-stop-three-frame-spot-${language}`, async () => {
    const clockScript = await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: controlledIntroClockInjection() });
    try {
      const restartToken = `depth-stop-spot-${language}-${Date.now()}`;
      const spotUrl = new URL(appUrl);
      spotUrl.searchParams.set('restart', restartToken);
      await cdp.send('Page.navigate', { url: spotUrl.toString() });
      await waitFor(
        cdp,
        `location.search.includes(${JSON.stringify(restartToken)}) && Boolean(document.querySelector('[data-intro-scene]')) && typeof window.__setControlledIntroNow === 'function'`,
        'fresh controlled depth-stop spot intro',
        5000,
      );
      const actualLanguage = await evaluate(cdp, 'document.documentElement.lang');
      if (actualLanguage !== language) throw new Error(`depth-stop spot check expected ${language}, got document lang ${actualLanguage}`);
      const captureImageCount = expectedProjects.filter((project) => project.visual.type === 'capture').length;
      await waitFor(
        cdp,
        `[...document.querySelectorAll('.intro-project-capture img')].length === ${captureImageCount} && [...document.querySelectorAll('.intro-project-capture img')].every((image) => image.complete && image.naturalWidth > 400)`,
        'depth-stop spot real-capture glimpses loaded',
        7000,
      );

      const spotProjectIds = ['control-desk', 'tern', 'paintcode-finder'];
      const issues = [];
      const evidence = [];
      for (const projectId of spotProjectIds) {
        const stopIndex = introContract.projectStops.findIndex((stop) => stop.projectId === projectId);
        const stop = introContract.projectStops[stopIndex];
        const expectedProject = expectedProjects.find((project) => project.id === projectId);
        if (!stop || !expectedProject) {
          issues.push(`${projectId}: missing from intro depth-stop contract`);
          continue;
        }
        const midpointMs = ((stop.start + stop.end) / 2) * 1000;
        await evaluate(cdp, `window.__setControlledIntroNow(${midpointMs}); new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
        const sample = await evaluate(cdp, introContinuitySnapshotExpression);
        sample.elapsedMs = sample.now;
        sample.targetDepthStop = projectId;
        const shot = await capture(screenshots, cdp, `${label}-${language}-depth-stop-spot-${projectId}`);
        sample.screenshot = shot.relativePath;
        if (sample.scene !== stop.sceneId) issues.push(`${projectId}: spot frame belongs to scene ${sample.scene}, expected ${stop.sceneId}`);
        const states = sample.projectStops ?? [];
        const state = states.find((item) => item.projectId === projectId) ?? null;
        const otherStrong = states.filter((item) => item.projectId !== projectId && item.opacity > 0.16 && item.visibility !== 'hidden');
        if (otherStrong.length > 0) issues.push(`${projectId}: other project panels remain visible in the spot frame: ${otherStrong.map((item) => `${item.projectId}@${item.opacity}`).join(',')}`);
        const validation = validateProjectDepthStopState(
          state,
          expectedProject,
          stop,
          stopIndex,
          mobile,
          language,
          `${sample.scene}@spot`,
          { width: sample.viewportWidth, height: sample.viewportHeight },
        );
        issues.push(...validation.issues);
        evidence.push({
          ...validation.evidence,
          targetMidpointMs: Math.round(midpointMs),
          scene: sample.scene,
          screenshot: shot.relativePath,
          otherVisibleProjects: otherStrong.map((item) => item.projectId),
        });
      }
      assert(issues.length === 0, `three-frame depth-stop spot check failed: ${issues.join(' | ')}`);
      if (await evaluate(cdp, `Boolean(document.querySelector('[data-skip-intro]'))`)) {
        await clickSelector(cdp, '[data-skip-intro]', 0, { scrollIntoView: false }).catch(() => null);
        await sleep(420);
      }
      return { frames: evidence.length, spotProjectIds, evidence };
    } finally {
      if (clockScript.identifier) await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: clockScript.identifier }).catch(() => null);
    }
  });
}

function analyzeExplosiveIntroSamples(samples) {
  const issues = [];
  const digest = [];
  const expectedProjectNames = expectedProjects.map((project) => project.name);
  const addIssue = (sceneId, message) => issues.push(`${sceneId}: ${message}`);

  for (const sample of samples) {
    const sceneId = sample.scene.id;
    const explosive = sample.explosive;
    if (!explosive) {
      addIssue(sceneId, 'missing explosive-frame probe');
      continue;
    }
    if (explosive.scene !== sceneId) addIssue(sceneId, `active intro scene is ${explosive.scene ?? 'missing'}`);
    if (explosive.shot?.style?.animationName !== 'none') addIssue(sceneId, `continuous film-strip shot still uses a discrete shot-impact animation: ${JSON.stringify(explosive.shot?.style)}`);
    if (!explosive.shot?.rect || explosive.shot.rect.width < explosive.viewport.width * 0.42 || explosive.shot.rect.height < 40) {
      addIssue(sceneId, `z-depth beat is not materially staged in the intro cinema: ${JSON.stringify({ shot: explosive.shot?.rect, viewport: explosive.viewport })}`);
    }
    if (explosive.burst?.count !== 2) addIssue(sceneId, `expected two shockwave rings in the DOM contract, got ${explosive.burst?.count ?? 0}`);
    const effectsAllowed = sceneId === 'converge' || sceneId === 'handoff';
    const displayedRings = (explosive.burst?.items ?? []).filter((item) => item.style?.display !== 'none');
    if (!effectsAllowed && displayedRings.length > 0) addIssue(sceneId, `shockwave rings are visible outside converge/handoff: ${JSON.stringify(displayedRings)}`);
    if (effectsAllowed && displayedRings.length !== 2) addIssue(sceneId, `expected two visible shockwave rings, got ${displayedRings.length}`);
    const badRings = effectsAllowed ? displayedRings.filter((item) => !animationRuns(item.style, 'intro-shockwave')) : [];
    if (badRings.length > 0) addIssue(sceneId, `shockwave rings lack intro-shockwave animation: ${JSON.stringify(badRings)}`);
    if (explosive.overflow.scrollWidth > explosive.overflow.clientWidth + 1) {
      addIssue(sceneId, `explosive frame causes horizontal document overflow: ${JSON.stringify(explosive.overflow)}`);
    }

    if (sceneId === 'boot-signal') {
      const signalText = normalizeText(explosive.signal?.text ?? '');
      const signalNeedles = [contentContract.expectations.vi.signalOpenTop, contentContract.expectations.vi.signalOpenBottom].map((value) => normalizeText(value).toLowerCase());
      const normalizedSignal = normalizeText(signalText).toLowerCase();
      if (!signalNeedles.every((needle) => normalizedSignal.includes(needle))) addIssue(sceneId, `boot detonation headline missing or concatenated incorrectly: ${JSON.stringify(signalText)} expected ${JSON.stringify(signalNeedles)}`);
      if (!animationRuns(explosive.signal?.style, 'intro-word-impact')) addIssue(sceneId, `boot headline lacks intro-word-impact: ${JSON.stringify(explosive.signal?.style)}`);
      if (!animationRuns(explosive.signal?.core?.style, 'intro-detonate')) addIssue(sceneId, `boot core lacks intro-detonate: ${JSON.stringify(explosive.signal?.core?.style)}`);
      const minimumDimension = Math.min(explosive.viewport.width, explosive.viewport.height);
      if (!explosive.signal?.rect || explosive.signal.rect.width < 80 || explosive.signal.rect.height < 50) {
        addIssue(sceneId, `boot headline is not materially visible: ${JSON.stringify(explosive.signal?.rect)}`);
      }
      if (!explosive.signal?.core?.rect || explosive.signal.core.rect.width < minimumDimension * 0.25 || explosive.signal.core.rect.height < minimumDimension * 0.25) {
        addIssue(sceneId, `boot detonation core is not materially visible: ${JSON.stringify(explosive.signal?.core?.rect)}`);
      }
    }

    if (sceneId === 'project-reel-one' || sceneId === 'project-reel-two') {
      const sceneMidpoint = (sample.scene.start + sample.scene.end) / 2;
      const focalStop = introContract.projectStops.find((stop) => stop.sceneId === sceneId && Math.abs(((stop.start + stop.end) / 2) - sceneMidpoint) < 0.03);
      const focalProject = focalStop ? expectedProjects.find((project) => project.id === focalStop.projectId) : null;
      if (!focalStop || !focalProject) {
        addIssue(sceneId, `scene midpoint ${sceneMidpoint}s does not map to an individual depth stop`);
      } else {
        if (explosive.reelIndex.activeProjectId !== focalProject.id) {
          addIssue(sceneId, `dominant depth-stop panel mismatch: ${explosive.reelIndex.activeProjectId ?? 'none'}, expected ${focalProject.id}`);
        }
        if (JSON.stringify(explosive.reelIndex.current ?? []) !== JSON.stringify([focalProject.name])) {
          addIssue(sceneId, `reel index current marker mismatch: ${JSON.stringify(explosive.reelIndex.current)}, expected [${focalProject.name}]`);
        }
        if (!(explosive.reelIndex.active ?? []).includes(focalProject.name)) {
          addIssue(sceneId, `reel index active trail omits focal project ${focalProject.name}: ${JSON.stringify(explosive.reelIndex.active)}`);
        }
      }
      if (explosive.reelIndex.count !== expectedProjects.length) addIssue(sceneId, `reel index count is ${explosive.reelIndex.count}, not six`);
      if (JSON.stringify(explosive.reelIndex.names) !== JSON.stringify(expectedProjectNames)) {
        addIssue(sceneId, `reel index project order mismatch: ${JSON.stringify(explosive.reelIndex.names)}`);
      }
      if ((!explosive.reelIndex.rect || explosive.reelIndex.rect.bottom <= 0 || explosive.reelIndex.rect.top >= explosive.viewport.height) && explosive.viewport.width > 700) {
        addIssue(sceneId, `reel index is not visible in the intro frame: ${JSON.stringify(explosive.reelIndex.rect)}`);
      }
    }

    if (sceneId === 'converge') {
      if (!animationRuns(explosive.lockframe?.style, 'intro-lockframe')) addIssue(sceneId, `converge lockframe animation missing: ${JSON.stringify(explosive.lockframe?.style)}`);
      if (!animationRuns(explosive.convergeWord?.style, 'intro-lock-word')) addIssue(sceneId, `converge wordmark animation missing: ${JSON.stringify(explosive.convergeWord?.style)}`);
      const settled = sample.explosiveSettled?.scene === 'converge' ? sample.explosiveSettled : null;
      if (!settled) {
        addIssue(sceneId, `settled in-scene probe missing or left converge too early: ${JSON.stringify(sample.explosiveSettled?.scene ?? null)}`);
      } else {
        if (!/daniel\.?/i.test(normalizeText(settled.convergeWord?.text ?? ''))) {
          addIssue(sceneId, `converge wordmark copy missing: ${JSON.stringify(settled.convergeWord?.text)}`);
        }
        if (!settled.convergeWord?.rect || settled.convergeWord.rect.width < 100 || settled.convergeWord.rect.height < 35 || Number.parseFloat(settled.convergeWord.style?.opacity ?? '0') < 0.2) {
          addIssue(sceneId, `converge wordmark is not materially visible inside the scene: ${JSON.stringify(settled.convergeWord)}`);
        }
        if (!settled.lockframe?.rect || settled.lockframe.rect.width < 100 || settled.lockframe.rect.height < 70 || Number.parseFloat(settled.lockframe.style?.opacity ?? '0') < 0.05) {
          addIssue(sceneId, `converge lockframe is not materially visible inside the scene: ${JSON.stringify(settled.lockframe)}`);
        }
      }
    }

    if (sceneId === 'handoff') {
      if (!animationRuns(explosive.scan?.style, 'intro-handoff-scan')) addIssue(sceneId, `handoff scan animation missing: ${JSON.stringify(explosive.scan?.style)}`);
      if (!explosive.scan?.rect || explosive.scan.rect.width < 100 || explosive.scan.rect.height < 60 || Number.parseFloat(explosive.scan.style?.opacity ?? '0') < 0.05) {
        addIssue(sceneId, `handoff scan is not materially visible: ${JSON.stringify(explosive.scan)}`);
      }
    }

    digest.push({
      sceneId,
      cut: explosive.cut,
      shotAnimation: explosive.shot?.style?.animationName ?? null,
      shockwaveCount: explosive.burst?.count ?? 0,
      reelActive: explosive.reelIndex.active,
      bootSignal: explosive.signal?.text ?? '',
      lockframeVisible: Boolean((sample.explosiveSettled ?? explosive).lockframe?.rect),
      lockframeOpacity: (sample.explosiveSettled ?? explosive).lockframe?.style?.opacity ?? null,
      convergeWord: (sample.explosiveSettled ?? explosive).convergeWord?.text ?? '',
      convergeWordOpacity: (sample.explosiveSettled ?? explosive).convergeWord?.style?.opacity ?? null,
      handoffScanVisible: Boolean(explosive.scan?.rect),
      overflow: explosive.overflow,
    });
  }

  return { issues, digest };
}

async function testDirectedIntroSequence(cdp, results, info, screenshots, label, mobile) {
  let explosiveIntroSamples = null;
  await attempt(results, `${label}:aurora-intro-nine-scene-auto-completion`, async () => {
    const restartToken = `directed-intro-${Date.now()}`;
    const directedIntroUrl = new URL(appUrl);
    directedIntroUrl.searchParams.set('restart', restartToken);
    await cdp.send('Page.navigate', { url: directedIntroUrl.toString() });
    await waitFor(
      cdp,
      `location.search.includes(${JSON.stringify(restartToken)}) && Boolean(document.querySelector('[data-cinematic-shell]')) && Boolean(document.querySelector('[data-intro-scene]'))`,
      'fresh directed intro scene',
      5000,
    );
    const first = await evaluate(cdp, introSnapshotExpression);
    if (!first.boot?.visible && !first.shellBooting) {
      throw new Error(`boot/intro presence is missing at opening: boot=${JSON.stringify(first.boot)}, shellBooting=${first.shellBooting}`);
    }
    if (first.skip.visibleCount < 1) {
      throw new Error(`skip control is not visible during the directed intro: count=${first.skip.count}, text=${first.skip.text}`);
    }
    if (first.focus && first.focus.tag !== 'body' && !first.focus.inViewport) {
      throw new Error(`opening intro starts with focus outside the viewport: ${JSON.stringify(first.focus)}`);
    }

    const probe = await evaluate(cdp, 'window.__auroraAcceptanceProbe ?? null').catch(() => null);
    const clockZero = probe?.shellAt ?? first.performanceNow;
    const samples = [];

    for (const [index, scene] of introContract.scenes.entries()) {
      const sceneFraction = scene.id === 'converge' ? 0.36 : 0.5;
      const midpointMs = (scene.start + (scene.end - scene.start) * sceneFraction) * 1000;
      const targetTime = clockZero + midpointMs;
      await waitUntilPageTime(cdp, targetTime);
      const state = await evaluate(cdp, introSnapshotExpression);
      const explosive = await evaluate(cdp, explosiveIntroSnapshotExpression);
      let explosiveSettled = null;
      if (scene.id === 'converge') {
        await sleep(180);
        explosiveSettled = await evaluate(cdp, explosiveIntroSnapshotExpression);
      }
      const shot = await capture(screenshots, cdp, `${label}-intro-${String(index + 1).padStart(2, '0')}-${scene.id}`);
      samples.push({
        scene,
        state,
        explosive,
        explosiveSettled,
        shot,
        elapsedMs: state.performanceNow - clockZero,
        targetLagMs: state.performanceNow - targetTime,
      });
    }
    explosiveIntroSamples = samples.map((sample) => ({ scene: sample.scene, explosive: sample.explosive, explosiveSettled: sample.explosiveSettled }));

    const deadline = clockZero + introContract.durationMs + 3400;
    let completion = null;
    let lastState = null;
    for (;;) {
      const state = await evaluate(cdp, introSnapshotExpression);
      lastState = state;
      const evidence = introCompletionEvidence(state);
      if (evidence.complete) {
        completion = { state, evidence, elapsedMs: state.performanceNow - clockZero };
        break;
      }
      if (state.performanceNow > deadline) break;
      await sleep(145);
    }
    if (!completion) {
      throw new Error(`intro did not auto-complete into page content within ${Math.round(deadline - clockZero)}ms; last evidence=${JSON.stringify(introCompletionEvidence(lastState))}, skip=${JSON.stringify(lastState.skip)}, hud=${lastState.hudText}`);
    }

    const handoffSynchronized = (state) => {
      const hud = state?.hudText ?? '';
      const contentVisible = Boolean(state?.blueprint?.visible || state?.hero?.visible || (state?.scrollY ?? 0) > 80);
      return contentVisible && (/0[23]\s*\/\s*08/.test(hud) || /bản vẽ|blueprint|giới thiệu|intro|hero/i.test(hud));
    };
    let handoffState = completion.state;
    let handoffSyncWaitMs = 0;
    while (!handoffSynchronized(handoffState) && handoffSyncWaitMs < 660) {
      await sleep(110);
      handoffSyncWaitMs += 110;
      handoffState = await evaluate(cdp, introSnapshotExpression);
    }
    const synchronizedCompletion = { ...completion, state: handoffState };
    const completionShot = await capture(screenshots, cdp, `${label}-intro-${String(introContract.scenes.length + 1).padStart(2, '0')}-auto-complete-handoff`);
    const completionMs = completion.elapsedMs;
    const earliest = introContract.durationMs - 1700;
    const latest = introContract.durationMs + 2200;
    if (completionMs < earliest || completionMs > latest) {
      throw new Error(`intro auto-completion measured ${Math.round(completionMs)}ms, outside the expected auto-completion band ${earliest}-${latest}ms`);
    }
    if (/bỏ qua intro|skip intro/i.test(completion.state.hudText)) {
      throw new Error(`bottom HUD action still says skip intro after boot handoff: ${completion.state.hudText}`);
    }
    if (mobile) {
      const systemIndexSample = samples.find((sample) => sample.scene.id === 'system-index');
      const systemText = normalizeText(systemIndexSample?.state.bootText ?? '');
      if (!systemText.includes(contentContract.expectations.vi.ledgerTitle)) {
        throw new Error(`mobile system-index intro copy is concatenated or missing the localized ledger title: ${JSON.stringify(systemText.slice(0, 360))}`);
      }
    }
    const handoffSample = samples.find((sample) => sample.scene.id === 'handoff');
    const handoffText = normalizeText(handoffSample?.state.bootText ?? '');
    if (!handoffText.includes(contentContract.expectations.vi.heroStatement) || handoffText.includes('Frontend Developer')) {
      throw new Error(`Vietnamese intro handoff does not use the builder statement: ${JSON.stringify(handoffText.slice(0, 420))}`);
    }
    if (completion.state.focus && completion.state.focus.tag !== 'body') {
      if (!completion.state.focus.inViewport) throw new Error(`auto-completion leaves focus invisible: ${JSON.stringify(completion.state.focus)}`);
      if (completion.state.focus.inIntro) throw new Error(`auto-completion leaves focus trapped inside the retired intro: ${JSON.stringify(completion.state.focus)}`);
    }

    const beforeJourney = await snapshot(cdp);
    await dispatchWheel(cdp, { x: Math.round(info.width * 0.5), y: Math.round(info.height * 0.52), deltaY: 720 });
    await sleep(800);
    const afterJourney = await snapshot(cdp);
    if (!journeyMoved(beforeJourney, afterJourney)) {
      throw new Error(`page journey is still locked after intro auto-completion: y ${beforeJourney.scroll.y} → ${afterJourney.scroll.y}, active ${beforeJourney.activeChapter?.key} → ${afterJourney.activeChapter?.key}`);
    }

    const synchronization = analyzeSceneSynchronization(samples, synchronizedCompletion);
    if (synchronization.metadataChecked >= 3) {
      const requiredHits = Math.ceil(synchronization.metadataChecked * 0.65);
      if (synchronization.metadataCoherent < requiredHits) {
        throw new Error(`intro scene metadata is not synchronized with the 9-scene clock: exact=${synchronization.metadataExact}, coherent=${synchronization.metadataCoherent}, checked=${synchronization.metadataChecked}, digest=${JSON.stringify(synchronization.digest)}`);
      }
    } else if (synchronization.distinctContentSignatures < 3 && synchronization.semanticHits < 3) {
      throw new Error(`no observable scene/HUD progression across the directed intro: distinctContentSignatures=${synchronization.distinctContentSignatures}, semanticHits=${synchronization.semanticHits}, digest=${JSON.stringify(synchronization.digest)}`);
    }
    if (!synchronization.hudHandoffSynced) {
      throw new Error(`HUD did not synchronize with the intro handoff into blueprint/hero content: ${synchronization.finalHud}`);
    }

    const finalProbe = await evaluate(cdp, 'window.__auroraAcceptanceProbe ?? null').catch(() => null);
    const frameComparisons = compareIntroFrames(samples, mobile);
    const comparisonErrors = frameComparisons.filter((comparison) => comparison.error);
    if (comparisonErrors.length > 0) throw new Error(`intro frame comparison failed: ${JSON.stringify(comparisonErrors)}`);
    const materialTransitions = frameComparisons.filter((comparison) => comparison.diffRatio >= 0.025 || comparison.meanDelta >= 3.5).length;
    const strongTransitions = frameComparisons.filter((comparison) => comparison.diffRatio >= 0.075 || comparison.meanDelta >= 8).length;
    if (materialTransitions < 4 || strongTransitions < 1) {
      throw new Error(`intro frames do not show a directed nine-scene sequence: materialTransitions=${materialTransitions}/7, strongTransitions=${strongTransitions}/7, comparisons=${JSON.stringify(frameComparisons)}`);
    }

    const oceanCanvasCountAfterCompletion = await evaluate(cdp, `document.querySelectorAll('.ocean-depth-canvas').length`);
    if (oceanCanvasCountAfterCompletion !== 0) throw new Error(`ocean WebGL canvas/context was not retired after intro completion: count=${oceanCanvasCountAfterCompletion}`);
    const glDisposal = await evaluate(cdp, `(() => {
      const probe = window.__auroraAcceptanceProbe;
      return {
        webglContextCount: probe?.webglContextCount ?? 0,
        oceanContextCount: probe?.oceanGlContexts?.length ?? 0,
        oceanContexts: (probe?.oceanGlContexts ?? []).map((entry) => ({
          canvasConnected: Boolean(entry.canvas?.isConnected),
          lost: Boolean(entry.context?.isContextLost?.()),
        })),
      };
    })()`);
    if (info.webglSupport?.webgl2 || info.webglSupport?.webgl) {
      if (glDisposal.oceanContextCount < 1) throw new Error(`acceptance probe saw no ocean WebGL context to verify disposal: ${JSON.stringify(glDisposal)}`);
      if (!glDisposal.oceanContexts.every((entry) => entry.lost && !entry.canvasConnected)) {
        throw new Error(`ocean WebGL context was not explicitly lost and detached after intro completion: ${JSON.stringify(glDisposal)}`);
      }
    }
    const chromeAfterCompletion = await evaluate(cdp, `(() => {
      const state = (element) => {
        if (!element) return { exists: false };
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return { exists: true, display: style.display, visibility: style.visibility, opacity: Number.parseFloat(style.opacity) || 0, background: style.backgroundColor, rect: { width: rect.width, height: rect.height } };
      };
      const shell = document.querySelector('[data-cinematic-shell]');
      return {
        immersed: Boolean(shell?.hasAttribute('data-intro-immersed')),
        immersionVar: shell?.style.getPropertyValue('--intro-immersion') ?? '',
        booting: Boolean(shell?.hasAttribute('data-booting')),
        topHud: state(document.querySelector('[data-hud-top]')),
        bottomHud: state(document.querySelector('[data-hud-bottom]')),
        projectAction: state(document.querySelector('.film-hud-action')),
        skipCount: document.querySelectorAll('[data-skip-intro]').length,
      };
    })()`);
    if (chromeAfterCompletion.immersed || chromeAfterCompletion.booting || chromeAfterCompletion.skipCount !== 0 || !chromeAfterCompletion.topHud.exists || chromeAfterCompletion.topHud.visibility === 'hidden' || chromeAfterCompletion.topHud.opacity < 0.95 || !chromeAfterCompletion.bottomHud.exists || chromeAfterCompletion.bottomHud.visibility === 'hidden' || !chromeAfterCompletion.projectAction.exists || chromeAfterCompletion.projectAction.visibility === 'hidden') {
      throw new Error(`normal HUD did not return unchanged after the intro: ${JSON.stringify(chromeAfterCompletion)}`);
    }

    return {
      contractDurationMs: introContract.durationMs,
      completionMs: Math.round(completionMs),
      completionEvidence: completion.evidence,
      oceanCanvasCountAfterCompletion,
      chromeAfterCompletion,
      handoffSyncWaitMs,
      completionScreenshot: completionShot.relativePath,
      synchronization,
      frameComparisons,
      materialTransitions,
      strongTransitions,
      probe: finalProbe ? {
        shellAt: finalProbe.shellAt,
        skipSeenAt: finalProbe.skipSeenAt,
        skipRetiredAt: finalProbe.skipRetiredAt,
        bootingOffAt: finalProbe.bootingOffAt,
        sceneEvents: finalProbe.sceneEvents,
      } : null,
      journeyAfterCompletion: {
        beforeY: beforeJourney.scroll.y,
        afterY: afterJourney.scroll.y,
        beforeChapter: beforeJourney.activeChapter?.key,
        afterChapter: afterJourney.activeChapter?.key,
      },
    };
  });

  await attempt(results, `${label}:explosive-intro-frame-sequence`, async () => {
    if (!explosiveIntroSamples || explosiveIntroSamples.length !== introContract.scenes.length) {
      throw new Error(`explosive intro probe did not capture all nine scenes: ${explosiveIntroSamples?.length ?? 0}`);
    }
    const analysis = analyzeExplosiveIntroSamples(explosiveIntroSamples);
    if (analysis.issues.length > 0) {
      throw new Error(`explosive intro frame contract failed: ${analysis.issues.join(' | ')}; digest=${JSON.stringify(analysis.digest)}`);
    }
    return {
      sceneCount: explosiveIntroSamples.length,
      shockwaveScenes: analysis.digest.filter((item) => item.shockwaveCount === 2).length,
      reelIndexActive: analysis.digest.filter((item) => item.reelActive.length > 0).map((item) => ({ sceneId: item.sceneId, active: item.reelActive })),
      bootSignal: analysis.digest.find((item) => item.sceneId === 'boot-signal')?.bootSignal,
      lockframeVisible: analysis.digest.find((item) => item.sceneId === 'converge')?.lockframeVisible,
      convergeWord: analysis.digest.find((item) => item.sceneId === 'converge')?.convergeWord,
      convergeWordOpacity: analysis.digest.find((item) => item.sceneId === 'converge')?.convergeWordOpacity,
      handoffScanVisible: analysis.digest.find((item) => item.sceneId === 'handoff')?.handoffScanVisible,
      digest: analysis.digest,
    };
  });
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

const compositionMeasurementExpression = String.raw`(() => {
  const num = (value) => Math.round(value * 100) / 100;
  const rectOf = (element) => {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return { left: num(rect.left), top: num(rect.top), right: num(rect.right), bottom: num(rect.bottom), width: num(rect.width), height: num(rect.height) };
  };
  const intersection = (a, b) => {
    if (!a || !b) return { width: 0, height: 0, area: 0 };
    const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return { width: num(width), height: num(height), area: num(width * height) };
  };
  const textOf = (element) => (element?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 110);
  const effectiveOpacity = (element) => {
    let opacity = 1;
    for (let node = element; node instanceof Element; node = node.parentElement) opacity *= Number.parseFloat(getComputedStyle(node).opacity) || 0;
    return num(opacity);
  };
  const varNumber = (element, name) => {
    if (!element) return 0;
    const raw = getComputedStyle(element).getPropertyValue(name);
    const value = Number.parseFloat(raw);
    return Number.isFinite(value) ? value : 0;
  };
  const blurOf = (element) => {
    if (!element) return 0;
    const match = /blur\(([-\d.]+)px\)/.exec(getComputedStyle(element).filter ?? '');
    return match ? num(Number.parseFloat(match[1])) : 0;
  };
  const viewportRect = () => ({ left: 0, top: 0, right: innerWidth, bottom: innerHeight });
  const visibleEnough = (element, rect, minOpacity = 0.08) => Boolean(element && rect && rect.width > 2 && rect.height > 2 && effectiveOpacity(element) >= minOpacity && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth);
  const clipInfo = (element) => {
    if (!element) return null;
    const rect = rectOf(element);
    const clips = [];
    for (let node = element.parentElement; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      const ox = style.overflowX;
      const oy = style.overflowY;
      if (!/(hidden|clip|auto|scroll)/.test(ox + " " + oy)) continue;
      const bound = rectOf(node);
      const out = {
        left: Math.max(0, bound.left - rect.left),
        right: Math.max(0, rect.right - bound.right),
        top: Math.max(0, bound.top - rect.top),
        bottom: Math.max(0, rect.bottom - bound.bottom),
      };
      const max = Math.max(out.left, out.right, out.top, out.bottom);
      if (max > 0.75) {
        const edge = max === out.bottom ? 'bottom' : max === out.top ? 'top' : max === out.right ? 'right' : 'left';
        clips.push({ clipper: node.className || node.tagName, edge, amount: num(max), bound, out: Object.fromEntries(Object.entries(out).map(([key, value]) => [key, num(value)])) });
      }
    }
    return clips.slice(0, 4);
  };
  const featurePanels = [...document.querySelectorAll('[data-project-feature-panel]')].map((panel, index) => {
    const title = panel.querySelector('.feature-panel > .film-title, .feature-stage > .film-title');
    const capture = panel.querySelector('.feature-artifact-motion .artifact-window');
    const realshot = panel.querySelector('.feature-artifact-motion .artifact-realshot');
    const artifact = panel.querySelector('.feature-artifact-motion .aurora-artifact');
    const caption = panel.querySelector('.visual-caption');
    const privacy = panel.querySelector('.visual-caption__privacy');
    const copy = panel.querySelector('.feature-copy');
    const readout = panel.querySelector('.feature-readout');
    const chain = panel.querySelector('.feature-machine-strip');
    const action = panel.querySelector('.film-button');
    const pr = rectOf(panel);
    const tr = rectOf(title);
    const cr = rectOf(capture);
    const ar = rectOf(artifact);
    const capr = rectOf(caption);
    const prvr = rectOf(privacy);
    const rsr = rectOf(realshot);
    const copyr = rectOf(copy);
    const chainr = rectOf(chain);
    const overlap = (element) => intersection(rectOf(element), cr);
    return {
      id: panel.getAttribute('data-project-feature-panel'), index,
      active: panel.hasAttribute('data-active'), inview: panel.hasAttribute('data-sequence-inview'), state: panel.dataset.sceneState,
      opacity: effectiveOpacity(panel), computedOpacity: num(Number.parseFloat(getComputedStyle(panel).opacity) || 0), computedBlur: blurOf(panel), viewportRatio: num(intersection(pr, viewportRect()).height / Math.max(1, innerHeight)), captureRatio: cr && pr ? num(cr.width / Math.max(1, pr.width)) : 0,
      motion: {
        panelOpacity: varNumber(panel, '--motion-panel-opacity'), panelBlur: varNumber(panel, '--motion-panel-blur'), depthScale: varNumber(panel, '--motion-depth-scale'), velocity: varNumber(panel, '--scene-velocity'), scanDuration: varNumber(panel, '--scene-scan-duration'),
        artifactLayerX: varNumber(panel.querySelector('[data-motion-item="artifact"]'), '--scene-layer-x'), artifactLayerY: varNumber(panel.querySelector('[data-motion-item="artifact"]'), '--scene-layer-y'),
        copyLayerY: varNumber(copy, '--scene-layer-y'), chainLayerY: varNumber(chain, '--scene-layer-y'), titleLayerY: varNumber(title, '--scene-layer-y'),
      },
      travel: {
        captureRelativeY: rsr && pr ? num(rsr.top - pr.top) : 0,
        copyRelativeY: copyr && pr ? num(copyr.top - pr.top) : 0,
        chainRelativeY: chainr && pr ? num(chainr.top - pr.top) : 0,
        titleRelativeY: tr && pr ? num(tr.top - pr.top) : 0,
      },
      rect: pr, stage: rectOf(panel.querySelector('.feature-stage')), title: tr, capture: cr, realshot: rsr, artifact: ar,
      caption: capr, privacy: prvr, privacyText: textOf(privacy), captionText: textOf(caption),
      privacyOpacity: effectiveOpacity(privacy), captionOpacity: effectiveOpacity(caption),
      titleVisible: visibleEnough(title, tr, 0.1), captureVisible: visibleEnough(capture, cr, 0.1),
      titleCaptureOverlap: intersection(tr, cr),
      copyCaptureOverlap: overlap(copy), readoutCaptureOverlap: overlap(readout), chainCaptureOverlap: overlap(chain), actionCaptureOverlap: overlap(action),
      captionCaptureOverlap: intersection(capr, cr), privacyCaptureOverlap: intersection(prvr, cr),
      captionClips: clipInfo(caption), privacyClips: clipInfo(privacy),
      privacyScroll: privacy ? { clientWidth: privacy.clientWidth, scrollWidth: privacy.scrollWidth, clientHeight: privacy.clientHeight, scrollHeight: privacy.scrollHeight } : null,
    };
  });
  const automationPanels = [...document.querySelectorAll('[data-automation-system-panel]')].map((panel, index) => ({
    id: panel.getAttribute('data-automation-system-panel'), index, active: panel.hasAttribute('data-active'), inview: panel.hasAttribute('data-sequence-inview'), state: panel.dataset.sceneState,
    opacity: effectiveOpacity(panel), computedOpacity: num(Number.parseFloat(getComputedStyle(panel).opacity) || 0), computedBlur: blurOf(panel), viewportRatio: num(intersection(rectOf(panel), viewportRect()).height / Math.max(1, innerHeight)),
    motion: { panelOpacity: varNumber(panel, '--motion-panel-opacity'), panelBlur: varNumber(panel, '--motion-panel-blur'), depthScale: varNumber(panel, '--motion-depth-scale') },
    rect: rectOf(panel), header: rectOf(panel.querySelector('.automation-system-panel__header')), cards: rectOf(panel.querySelector('.automation-flow-cards')), chain: rectOf(panel.querySelector('.automation-chain')),
  }));
  const collisions = [];
  const addCollisions = (items, type) => {
    for (let index = 0; index < items.length - 1; index += 1) {
      const a = items[index]; const b = items[index + 1];
      const hit = intersection(a.rect, b.rect);
      if (hit.area > 2 && a.opacity > 0.04 && b.opacity > 0.04) collisions.push({ type, a: a.id, b: b.id, hit, aOpacity: a.opacity, bOpacity: b.opacity, aRect: a.rect, bRect: b.rect });
    }
  };
  addCollisions(featurePanels, 'feature');
  addCollisions(automationPanels, 'automation');
  const textOverlaps = [];
  for (const panel of featurePanels) {
    for (const [kind, hit] of [['title', panel.titleCaptureOverlap], ['copy', panel.copyCaptureOverlap], ['readout', panel.readoutCaptureOverlap], ['chain', panel.chainCaptureOverlap], ['action', panel.actionCaptureOverlap]]) {
      if (hit.area > 4 && panel.captureVisible) textOverlaps.push({ panel: panel.id, kind, hit, title: panel.title, capture: panel.capture, opacity: panel.opacity });
    }
  }
  const captionProblems = [];
  for (const panel of featurePanels) {
    if (!panel.privacy || !panel.caption || panel.privacyOpacity < 0.1) continue;
    const visiblePart = intersection(panel.privacy, { left: 0, top: 0, right: innerWidth, bottom: innerHeight });
    const visibleRatio = visiblePart.area / Math.max(1, panel.privacy.width * panel.privacy.height);
    if (visibleRatio < 0.22) continue;
    if (panel.captionCaptureOverlap.height > 1 || panel.privacyCaptureOverlap.height > 1) captionProblems.push({ panel: panel.id, kind: 'caption-overlaps-capture', captionOverlap: panel.captionCaptureOverlap, privacyOverlap: panel.privacyCaptureOverlap, caption: panel.caption, capture: panel.capture });
    if (panel.privacyScroll && panel.privacyScroll.scrollWidth > panel.privacyScroll.clientWidth + 1.5) captionProblems.push({ panel: panel.id, kind: 'privacy-scroll-width-clipped', scroll: panel.privacyScroll, text: panel.privacyText });
    for (const clip of [...(panel.captionClips ?? []), ...(panel.privacyClips ?? [])]) {
      const bound = clip.bound;
      const edgeIsViewportEdge = (clip.edge === 'bottom' && Math.abs(bound.bottom - innerHeight) < 4) || (clip.edge === 'top' && Math.abs(bound.top) < 4) || (clip.edge === 'right' && Math.abs(bound.right - innerWidth) < 4) || (clip.edge === 'left' && Math.abs(bound.left) < 4);
      if (!edgeIsViewportEdge) captionProblems.push({ panel: panel.id, kind: 'caption-clipped-by-ancestor', clip, caption: panel.caption, privacy: panel.privacy, visibleRatio: num(visibleRatio) });
    }
  }
  const topHud = document.querySelector('[data-hud-top]')?.getBoundingClientRect();
  const bottomHud = document.querySelector('[data-hud-bottom]')?.getBoundingClientRect();
  const usableTop = Math.max(0, topHud?.bottom ?? 0);
  const usableBottom = Math.min(innerHeight, bottomHud?.top ?? innerHeight);
  const laneLeft = innerWidth * 0.055;
  const laneRight = innerWidth * 0.945;
  const meaningfulSelectors = [
    '.film-hero-copy', '.hero-tech-belt', '.project-index-instrument', '.project-index-grid > a',
    '.feature-panel > .film-title', '.feature-artifact-motion .artifact-window', '.feature-copy', '.feature-readout', '.feature-machine-strip', '.feature-machine-band .film-button',
    '.automation-system-panel__header', '.automation-flow-cards', '.automation-chain',
    '.system-archive__header', '.archive-row', '.system-archive__detail', '.about-statement', '.about-facts', '.contact-links', '.blueprint-instrument', '.film-next'
  ];
  const boxes = [];
  for (const element of document.querySelectorAll(meaningfulSelectors.join(','))) {
    const rect = rectOf(element);
    if (!visibleEnough(element, rect, 0.1)) continue;
    if (rect.right < laneLeft || rect.left > laneRight) continue;
    boxes.push({ top: Math.max(usableTop, rect.top - 7), bottom: Math.min(usableBottom, rect.bottom + 7), left: rect.left, right: rect.right, cls: String(element.className).slice(0, 60), text: textOf(element).slice(0, 40) });
  }
  const intervals = boxes.filter((box) => box.bottom > box.top).map((box) => [box.top, box.bottom]).sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [top, bottom] of intervals) {
    const last = merged.at(-1);
    if (!last || top > last[1] + 1) merged.push([top, bottom]); else last[1] = Math.max(last[1], bottom);
  }
  const holes = [];
  let cursor = usableTop;
  for (const [top, bottom] of merged) {
    if (top - cursor > 1) holes.push({ top: num(cursor), bottom: num(top), height: num(top - cursor) });
    cursor = Math.max(cursor, bottom);
  }
  if (usableBottom - cursor > 1) holes.push({ top: num(cursor), bottom: num(usableBottom), height: num(usableBottom - cursor) });
  holes.sort((a, b) => b.height - a.height);
  return {
    viewport: { width: innerWidth, height: innerHeight }, scrollY: num(scrollY), scrollHeight: document.documentElement.scrollHeight,
    xOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth,
    activeChapter: document.querySelector('[data-active-chapter]')?.id ?? null,
    usable: { top: num(usableTop), bottom: num(usableBottom), height: num(usableBottom - usableTop) },
    featurePanels, automationPanels, collisions, textOverlaps, captionProblems,
    largestHole: holes[0] ?? { height: 0 }, holes: holes.filter((hole) => hole.height > 40).slice(0, 5), meaningfulBoxes: boxes.length,
  };
})()`;

async function capture(screenshots, cdp, label) {
  const filePath = path.join(evidenceDir, `${label}.png`);
  await screenshot(cdp, filePath);
  const relativePath = path.relative(rootDir, filePath);
  screenshots.push(relativePath);
  return { absolutePath: filePath, relativePath };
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
    const snap = await snapshot(cdp);
    assertHudGeometry(snap, width, height, mobile);
    const hudText = `${snap.hudTop.text} ${snap.hudBottom.text}`;
    assert(/\d{1,2}\s*:\s*\d{2}/.test(hudText), `HUD lacks a timer-like readout: ${hudText}`);
    assert(/(?:3d|webgl|canvas|motion)/i.test(hudText), `HUD lacks a 3D/motion status readout: ${hudText}`);
    assert(/(?:âm thanh|sound|audio|bỏ qua|skip)/i.test(hudText), `HUD lacks sound/skip instrumentation: ${hudText}`);
    return { top: snap.hudTop.first, bottom: snap.hudBottom.first, text: hudText };
  });

  await attempt(results, `${label}:cinematic-color-contrast`, async () => {
    const colors = await evaluate(cdp, colorSnapshotExpression);
    const colorAnalysis = analyzeColors(colors);
    if (!colorAnalysis.ok) throw new Error(colorAnalysis.problems.join('; '));
    return { colors, ratios: colorAnalysis.ratios };
  });

  await attempt(results, `${label}:normal-path-has-3d-or-rich-visual-layer`, async () => {
    await waitFor(cdp, 'document.querySelectorAll("canvas").length > 0', 'normal-path WebGL canvas', 5000);
    const snap = await snapshot(cdp);
    if (snap.canvasCount < 1) {
      throw new Error(`normal cinematic path has no canvas/WebGL layer (visible=${snap.visibleCanvasCount}, total=${snap.canvasCount})`);
    }
    return { canvasCount: snap.canvasCount, visibleCanvasCount: snap.visibleCanvasCount, ariaLabel: snap.canvasAriaLabel };
  });

}

async function testBootSkip(cdp, results, info, screenshots, label) {
  await navigate(cdp, appUrl);
  await waitForCinematicShell(cdp);
  await sleep(320);

  await attempt(results, `${label}:boot-skip-pointer-path`, async () => {
    const before = await snapshot(cdp);
    if (before.skip.visibleCount < 1) {
      throw new Error(`skip intro control is not visible in the boot path: count=${before.skip.count}, text=${before.skip.text}`);
    }
    await pressKey(cdp, 'Tab');
    await sleep(140);
    const skipFocus = await evaluate(cdp, `(() => {
      const skip = document.querySelector('[data-skip-intro]');
      const active = document.activeElement;
      const style = skip ? getComputedStyle(skip) : null;
      const rect = skip?.getBoundingClientRect();
      return {
        focused: Boolean(skip && active === skip),
        focusVisible: Boolean(skip?.matches(':focus-visible')),
        outlineWidth: Number.parseFloat(style?.outlineWidth ?? '0') || 0,
        outlineStyle: style?.outlineStyle ?? 'none',
        outlineColor: style?.outlineColor ?? null,
        boxShadow: style?.boxShadow ?? 'none',
        width: rect?.width ?? 0,
        height: rect?.height ?? 0,
      };
    })()`);
    if (!skipFocus.focused || !skipFocus.focusVisible || skipFocus.outlineWidth < 2 || skipFocus.outlineStyle === 'none' || skipFocus.width < 44 || skipFocus.height < 44) {
      throw new Error(`skip focus is not visibly keyboard-operable before click: ${JSON.stringify(skipFocus)}`);
    }
    await capture(screenshots, cdp, `${label}-skip-focus-visible`);
    await clickSelector(cdp, '[data-skip-intro]', 0, { scrollIntoView: false });
    await sleep(650);
    const afterClick = await snapshot(cdp);
    if (afterClick.hudTop.visibleCount < 1 || afterClick.hudBottom.visibleCount < 1 || afterClick.skip.visibleCount !== 0) {
      throw new Error(`skip click did not restore normal chrome and retire the intro control: topVisible=${afterClick.hudTop.visibleCount}, bottomVisible=${afterClick.hudBottom.visibleCount}, skipVisible=${afterClick.skip.visibleCount}`);
    }
    const focusAfterSkip = await focusSnapshot(cdp);
    if (focusAfterSkip && focusAfterSkip.tag !== 'body' && !focusAfterSkip.inViewport) {
      throw new Error(`skip activation immediately moved focus outside the viewport: ${JSON.stringify(focusAfterSkip)}`);
    }
    if (focusAfterSkip?.id !== 'hero-title') {
      throw new Error(`pointer skip did not move focus appropriately to the hero heading: ${JSON.stringify(focusAfterSkip)}`);
    }
    const heroAfterSkip = afterClick.chapters.find((chapter) => chapter.key === 'hero');
    if (!heroAfterSkip?.visible && !heroAfterSkip?.centerInViewport) {
      throw new Error(`pointer skip did not land on the hero chapter: hero=${JSON.stringify(heroAfterSkip)}, active=${afterClick.activeChapter?.key}`);
    }
    if (/bỏ qua intro|skip intro/i.test(`${afterClick.hudTop.text} ${afterClick.hudBottom.text}`)) {
      throw new Error(`bottom HUD action still says skip intro after pointer skip: ${afterClick.hudBottom.text}`);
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
    const first = witnesses.blueprint ?? await scrollToChapter(cdp, 'blueprint');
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

  await attempt(results, `${label}:project-index-bottom-content-clears-fixed-hud`, async () => {
    await scrollToChapter(cdp, 'project-index');
    const measurement = await measureProjectIndexHudClearance(cdp);
    if (!measurement.note?.intersectsViewport) {
      throw new Error(`project-index note is not visible at the chapter bottom clearance position: ${JSON.stringify(measurement.note)}`);
    }
    if (measurement.bottomHudOverlaps.length > 0) {
      throw new Error(`project-index bottom cards/labels/note are covered by the fixed bottom HUD: ${JSON.stringify(measurement.bottomHudOverlaps)}`);
    }
    if (measurement.clearanceToBottomHud < 4) {
      throw new Error(`project-index bottom content has only ${measurement.clearanceToBottomHud}px clearance above the bottom HUD`);
    }
    await capture(screenshots, cdp, `${label}-project-index-hud-clearance`);
    return {
      clearanceToBottomHud: measurement.clearanceToBottomHud,
      noteBottom: measurement.note.rect.bottom,
      hudTop: measurement.hudBottom.top,
      visibleCount: measurement.visibleCount,
    };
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


function projectImageryAuditExpression(projectId) {
  return `(() => {
    const norm = (value) => (value ?? '').replace(/\s+/g, ' ').trim();
    const number = (value) => Math.round(value * 100) / 100;
    const rectOf = (element) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return { width: number(rect.width), height: number(rect.height), top: number(rect.top), left: number(rect.left), right: number(rect.right), bottom: number(rect.bottom) };
    };
    const rectArea = (rect) => rect ? Math.max(0, rect.width) * Math.max(0, rect.height) : 0;
    const intersectionArea = (a, b) => {
      if (!a || !b) return 0;
      const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return width * height;
    };
    const inside = (inner, outer, margin = 1.5) => Boolean(inner && outer && inner.left >= outer.left - margin && inner.right <= outer.right + margin && inner.top >= outer.top - margin && inner.bottom <= outer.bottom + margin);
    const styleOf = (element) => {
      if (!element) return null;
      const style = getComputedStyle(element);
      return {
        display: style.display,
        visibility: style.visibility,
        opacity: Number.parseFloat(style.opacity) || 0,
        borderRadius: Number.parseFloat(style.borderTopLeftRadius) || 0,
        borderColor: style.borderTopColor,
        backgroundColor: style.backgroundColor,
        boxShadow: style.boxShadow,
        overflow: style.overflow,
      };
    };
    const sampleImage = (img) => {
      if (!img || !img.complete || !img.naturalWidth) return { available: false };
      try {
        const width = 96;
        const height = 60;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.drawImage(img, 0, 0, width, height);
        const data = context.getImageData(0, 0, width, height).data;
        let lumTotal = 0;
        let lumSquared = 0;
        let chromaTotal = 0;
        const colors = new Set();
        const lumas = new Array(width * height);
        for (let index = 0; index < width * height; index += 1) {
          const offset = index * 4;
          const r = data[offset];
          const g = data[offset + 1];
          const b = data[offset + 2];
          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          lumas[index] = lum;
          lumTotal += lum;
          lumSquared += lum * lum;
          chromaTotal += Math.max(r, g, b) - Math.min(r, g, b);
          colors.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
        }
        let edgeCount = 0;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width - 1; x += 1) {
            if (Math.abs(lumas[y * width + x] - lumas[y * width + x + 1]) > 28) edgeCount += 1;
          }
        }
        const mean = lumTotal / lumas.length;
        return {
          available: true,
          meanLuma: number(mean),
          lumaStddev: number(Math.sqrt(Math.max(0, lumSquared / lumas.length - mean * mean))),
          meanChroma: number(chromaTotal / lumas.length),
          quantizedColorCount: colors.size,
          edgeRatio: number(edgeCount / (width * (height - 1))),
        };
      } catch (error) {
        return { available: false, error: error instanceof Error ? error.message : String(error) };
      }
    };
    const projectId = ${JSON.stringify(projectId)};
    const panel = document.getElementById('project-feature-' + projectId);
    const figure = panel?.querySelector('.project-visual') ?? null;
    const artifactWindow = figure?.querySelector('.artifact-window') ?? null;
    const realshot = figure?.querySelector('.artifact-realshot') ?? null;
    const img = realshot?.querySelector('img') ?? null;
    const imgRect = img?.getBoundingClientRect();
    const badge = figure?.querySelector('.visual-caption__privacy') ?? realshot?.querySelector('.artifact-realshot__badge') ?? null;
    const chrome = figure?.querySelector('.artifact-chrome') ?? null;
    const heading = figure?.querySelector('.artifact-heading') ?? null;
    const artifactWindowRect = rectOf(artifactWindow);
    const realshotRect = rectOf(realshot);
    const imageRect = rectOf(img);
    const badgeRect = rectOf(badge);
    const chromeRect = rectOf(chrome);
    const headingRect = rectOf(heading);
    const captionRect = rectOf(figure?.querySelector('.visual-caption'));
    const copyRect = rectOf(panel?.querySelector('.feature-copy'));
    const actionRect = rectOf(panel?.querySelector('.film-button'));
    const scan = realshot?.querySelector('.artifact-realshot__scan') ?? null;
    const imgStyle = img ? getComputedStyle(img) : null;
    const scanStyle = scan ? getComputedStyle(scan) : null;
    const badgeStyle = badge ? getComputedStyle(badge) : null;
    const frameArea = rectArea(artifactWindowRect);
    const artifactText = norm(artifactWindow?.innerText ?? artifactWindow?.textContent);
    return {
      projectId,
      panelExists: Boolean(panel),
      featurePanelCount: document.querySelectorAll('[data-project-feature-panel]').length,
      figureClass: typeof figure?.className === 'string' ? figure.className : '',
      artifactWindowExists: Boolean(artifactWindow),
      artifactWindow: styleOf(artifactWindow),
      panelRect: rectOf(panel),
      panelLayoutWidth: panel?.offsetWidth ?? 0,
      artifactWindowLayoutWidth: artifactWindow?.offsetWidth ?? 0,
      captureDominanceRatio: panel?.offsetWidth && artifactWindow?.offsetWidth ? number(artifactWindow.offsetWidth / panel.offsetWidth) : 0,
      captureRenderedRatio: artifactWindowRect && rectOf(panel) ? number(artifactWindowRect.width / rectOf(panel).width) : 0,
      artifactWindowRect,
      artifactChromeCount: figure ? figure.querySelectorAll('.artifact-chrome').length : 0,
      chromeRect,
      artifactRailCount: figure ? figure.querySelectorAll('.artifact-rail').length : 0,
      artifactContentCount: figure ? figure.querySelectorAll('.artifact-content').length : 0,
      realshotExists: Boolean(realshot),
      realshot: styleOf(realshot),
      realshotRect,
      realshotParentIsWindow: Boolean(realshot && artifactWindow && realshot.parentElement === artifactWindow),
      realshotInsideChrome: Boolean(realshot && chrome && chrome.contains(realshot)),
      imageFrameCoverage: frameArea ? number(intersectionArea(imageRect, artifactWindowRect) / frameArea) : 0,
      imageFrameAreaRatio: frameArea ? number(rectArea(imageRect) / frameArea) : 0,
      badgeRect,
      badgeInsideWindow: inside(badgeRect, rectOf(figure)),
      badgeOverlapsChrome: intersectionArea(badgeRect, chromeRect) > 0,
      badgeOverlapsHeading: intersectionArea(badgeRect, headingRect) > 0,
      captionRect,
      captionOverlapsWindow: intersectionArea(captionRect ? { ...captionRect, top: captionRect.top + 1 } : captionRect, artifactWindowRect) > 0,
      badgeOverlapsWindow: intersectionArea(badgeRect, artifactWindowRect) > 0,
      badgeOverlapsCopy: intersectionArea(badgeRect, copyRect) > 0,
      badgeOverlapsAction: intersectionArea(badgeRect, actionRect) > 0,
      scanAnimationName: scanStyle?.animationName ?? null,
      scanAnimationDuration: scanStyle?.animationDuration ?? null,
      scanCount: realshot ? realshot.querySelectorAll('.artifact-realshot__scan').length : 0,
      glintCount: realshot ? realshot.querySelectorAll('.artifact-realshot__glint').length : 0,
      badgeCount: figure ? figure.querySelectorAll('.visual-caption__privacy, .artifact-realshot__badge').length : 0,
      badgeText: norm(figure?.querySelector('.visual-caption__privacy')?.textContent ?? realshot?.querySelector('.artifact-realshot__badge')?.textContent),
      image: img ? {
        exists: true,
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        currentSrc: img.currentSrc || img.src,
        alt: img.alt,
        rect: { width: number(imgRect.width), height: number(imgRect.height) },
        objectFit: imgStyle.objectFit,
        objectPosition: imgStyle.objectPosition,
        animationName: imgStyle.animationName,
        animationDuration: imgStyle.animationDuration,
        transform: imgStyle.transform,
        rectFull: imageRect,
        visible: Boolean(imgRect && imgRect.width > 80 && imgRect.height > 60 && imgRect.bottom > 0 && imgRect.top < window.innerHeight),
      } : { exists: false },
      imageStats: sampleImage(img),
      proceduralPreviewClass: typeof figure?.querySelector('.artifact-preview')?.className === 'string' ? figure.querySelector('.artifact-preview').className : '',
      artifactText: artifactText.slice(0, 500),
    };
  })()`;
}

async function testRealProductImagery(cdp, results, screenshots, label, mobile) {
  await attempt(results, `${label}:real-product-imagery-contract`, async () => {
    const audits = [];
    const problems = [];
    for (const project of expectedProjects) {
      await evaluate(cdp, `(() => { document.getElementById('project-feature-${project.id}')?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); return true; })()`);
      await sleep(520);
      if (project.visual.type === 'capture') {
        await waitFor(cdp, `(() => { const img = document.querySelector('#project-feature-${project.id} .artifact-realshot img'); return Boolean(img && img.complete && img.naturalWidth > 0); })()`, `${project.id} capture image`, 3500).catch(() => null);
      }
      const audit = await evaluate(cdp, projectImageryAuditExpression(project.id));
      audits.push(audit);
      const prefix = `${project.id}`;
      if (!audit.panelExists) problems.push(`${prefix}: feature panel missing`);
      if (audit.featurePanelCount !== expectedProjects.length) problems.push(`${prefix}: feature panel count ${audit.featurePanelCount}, expected 6`);
      if (!audit.figureClass.includes('aurora-artifact')) problems.push(`${prefix}: visual is not framed in the aurora artifact figure (${audit.figureClass})`);
      if (!audit.artifactWindowExists || audit.artifactChromeCount < 1 || audit.artifactRailCount < 1 || audit.artifactContentCount < 1) problems.push(`${prefix}: artifact ocean window/chrome/rail/content frame incomplete`);
      if (!audit.artifactWindow || audit.artifactWindow.borderRadius < 8 || audit.artifactWindow.boxShadow === 'none') problems.push(`${prefix}: artifact frame is not a rounded ocean-treated panel: ${JSON.stringify(audit.artifactWindow)}`);

      if (project.visual.type === 'capture') {
        const image = audit.image;
        const stats = audit.imageStats;
        const border = parseCssColor(audit.realshot?.borderColor);
        if (!audit.realshotExists || audit.scanCount !== 1 || audit.glintCount !== 1 || audit.badgeCount !== 1) problems.push(`${prefix}: realshot scan/glint/privacy badge overlay is not exactly-once complete: scan=${audit.scanCount}, glint=${audit.glintCount}, badge=${audit.badgeCount}`);
        if (!audit.realshotParentIsWindow || audit.realshotInsideChrome) problems.push(`${prefix}: capture remains nested in browser chrome instead of being the artifact object: direct=${audit.realshotParentIsWindow}, insideChrome=${audit.realshotInsideChrome}`);
        if (!audit.artifactWindowRect || audit.artifactWindowRect.width < (mobile ? 250 : 420) || audit.artifactWindowRect.height < (mobile ? 150 : 220)) problems.push(`${prefix}: full-bleed artifact frame is not materially large: ${JSON.stringify(audit.artifactWindowRect)}`);
        if (!audit.imageFrameCoverage || audit.imageFrameCoverage < 0.98 || (audit.image.rectFull?.width ?? 0) + 2 < (audit.artifactWindowRect?.width ?? 0) || (audit.image.rectFull?.height ?? 0) + 2 < (audit.artifactWindowRect?.height ?? 0)) problems.push(`${prefix}: capture does not fill the artifact frame edge-to-edge: coverage=${audit.imageFrameCoverage}, image=${JSON.stringify(audit.image.rectFull)}, frame=${JSON.stringify(audit.artifactWindowRect)}`);
        if (image.objectFit !== 'cover') problems.push(`${prefix}: capture crop is not object-fit cover, risking squash/dead space: ${image.objectFit}`);
        if (!image.animationName || !image.animationName.includes('capture-drift')) problems.push(`${prefix}: capture drift motion missing: ${JSON.stringify({ animation: image.animationName, duration: image.animationDuration })}`);
        if (!audit.scanAnimationName || !audit.scanAnimationName.includes('artifact-scanline')) problems.push(`${prefix}: capture scan/shimmer motion missing: ${JSON.stringify({ animation: audit.scanAnimationName, duration: audit.scanAnimationDuration })}`);
        if (!audit.captureRenderedRatio || audit.captureRenderedRatio < (mobile ? 0.865 : 0.655) || (!mobile && (audit.artifactWindowRect?.width ?? 0) < 776.5)) problems.push(`${prefix}: capture is not dominant enough: renderedWidth=${audit.artifactWindowRect?.width}, panelWidth=${audit.panelRect?.width}, renderedRatio=${audit.captureRenderedRatio}, layoutWidth=${audit.artifactWindowLayoutWidth}, layoutRatio=${audit.captureDominanceRatio}`);
        if (audit.badgeOverlapsWindow || audit.badgeOverlapsChrome || audit.badgeOverlapsHeading || audit.badgeOverlapsCopy || audit.badgeOverlapsAction || audit.captionOverlapsWindow || !audit.badgeRect || audit.badgeRect.height > 34 || audit.badgeRect.width > audit.artifactWindowRect.width * 0.78) problems.push(`${prefix}: privacy caption is missing, duplicated, or overlapping capture/copy/chrome/heading/action: badge=${JSON.stringify(audit.badgeRect)}, caption=${JSON.stringify(audit.captionRect)}, frame=${JSON.stringify(audit.artifactWindowRect)}, overlaps=${JSON.stringify({ window: audit.badgeOverlapsWindow, chrome: audit.badgeOverlapsChrome, heading: audit.badgeOverlapsHeading, copy: audit.badgeOverlapsCopy, action: audit.badgeOverlapsAction, captionWindow: audit.captionOverlapsWindow })}`);
        if (!border || !isIceCyanLike(border)) problems.push(`${prefix}: realshot border is not measured ice-cyan ocean treatment: ${audit.realshot?.borderColor}`);
        if (!image.exists || !image.complete || image.naturalWidth !== project.visual.width || image.naturalHeight !== project.visual.height || !image.currentSrc.includes('/assets/project-captures/' + project.visual.file) || !image.visible) {
          problems.push(`${prefix}: capture image missing/unloaded/wrong dimensions or wrong src: ${JSON.stringify(image)}`);
        }
        if (!image.alt || image.alt.length < 24 || !image.alt.includes(project.name)) problems.push(`${prefix}: capture alt does not truthfully describe the real UI: ${JSON.stringify(image.alt)}`);
        if (!stats.available || stats.lumaStddev < 8 || stats.quantizedColorCount < 35 || stats.edgeRatio < 0.008) problems.push(`${prefix}: capture pixels do not read like a detailed real UI: ${JSON.stringify(stats)}`);
      } else {
        problems.push(`${prefix}: the restructured six-project lineup must be capture-backed; unexpected procedural visual declaration`);
      }
      if (project.id === 'control-desk') await capture(screenshots, cdp, `${label}-realshot-control-desk`);
      if (project.id === 'paintcode-finder') await capture(screenshots, cdp, `${label}-realshot-paintcode-finder`);
    }
    if (problems.length > 0) throw new Error(problems.join(' | '));
    const captureAudits = audits.filter((audit) => expectedProjects.find((project) => project.id === audit.projectId)?.visual.type === 'capture');
    return {
      panelCount: audits[0]?.featurePanelCount ?? 0,
      capturePanelCount: captureAudits.length,
      loadedCaptureCount: captureAudits.filter((audit) => audit.image.complete && audit.image.naturalWidth > 0).length,
      paintcodeRealCaptureCount: audits.filter((audit) => audit.projectId === 'paintcode-finder' && audit.image.exists && audit.image.complete).length,
      oceanTreatmentCount: audits.filter((audit) => audit.artifactWindowExists && audit.artifactWindow?.borderRadius >= 8).length,
      realUiLikeCaptureCount: captureAudits.filter((audit) => audit.imageStats.available && audit.imageStats.quantizedColorCount >= 35 && audit.imageStats.edgeRatio >= 0.008).length,
      mobile,
      audits,
    };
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
  await attempt(results, `${label}:machine-dialog-escape-closes-and-restores-focus`, async () => {
    await scrollToChapter(cdp, 'project-feature');
    const trigger = await evaluate(cdp, `(() => {
      const root = document.querySelector('[data-cinematic-chapter="project-feature"]');
      const button = root ? [...root.querySelectorAll('button')].find((candidate) => /xem cách hoạt động|cách hoạt động/i.test(candidate.textContent ?? '')) : null;
      if (!button) return null;
      button.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      button.focus({ preventScroll: true });
      const rect = button.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        focused: document.activeElement === button,
        tag: button.tagName.toLowerCase(),
        id: button.id || null,
        className: typeof button.className === 'string' ? button.className : '',
        text: button.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
      };
    })()`);
    if (!trigger?.focused) throw new Error(`machine dialog trigger is not focusable: ${JSON.stringify(trigger)}`);
    await clickPoint(cdp, trigger.x, trigger.y);
    await sleep(520);
    const openState = await evaluate(cdp, `(() => {
      const dialog = document.querySelector('dialog[open]');
      const active = document.activeElement;
      return {
        open: Boolean(dialog),
        title: dialog?.querySelector('h2')?.textContent?.replace(/\\s+/g, ' ').trim() ?? null,
        activeInside: Boolean(dialog && active && dialog.contains(active)),
        activeText: active?.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 120) ?? null,
      };
    })()`);
    if (!openState.open) throw new Error(`machine dialog did not open after trigger click: ${JSON.stringify(openState)}`);
    if (!openState.activeInside) throw new Error(`machine dialog opened without moving focus inside the dialog: ${JSON.stringify(openState)}`);
    await capture(screenshots, cdp, `${label}-machine-dialog-open`);
    await pressKey(cdp, 'Escape');
    await sleep(520);
    const closedState = await evaluate(cdp, `(() => {
      const active = document.activeElement;
      return {
        openDialogs: document.querySelectorAll('dialog[open]').length,
        focus: active ? {
          tag: active.tagName.toLowerCase(),
          id: active.id || null,
          className: typeof active.className === 'string' ? active.className : '',
          text: active.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 160) ?? '',
        } : null,
      };
    })()`);
    if (closedState.openDialogs !== 0) throw new Error(`Escape did not close the machine dialog: ${JSON.stringify(closedState)}`);
    const focus = closedState.focus;
    const restored = focus && focus.tag === trigger.tag && focus.id === trigger.id && focus.className === trigger.className && focus.text === trigger.text;
    if (!restored) throw new Error(`machine dialog Escape close did not restore focus to the trigger: expected=${JSON.stringify(trigger)}, got=${JSON.stringify(focus)}`);
    await capture(screenshots, cdp, `${label}-machine-dialog-after-escape`);
    return { openState, restoredFocus: focus };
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

async function measureProjectIndexHudClearance(cdp) {
  const scrollProbe = await evaluate(cdp, `(() => {
    const chapter = document.querySelector('[data-cinematic-chapter="project-index"]');
    const bottomHud = document.querySelector('[data-hud-bottom]');
    if (!chapter || !bottomHud) return null;
    const chapterBottom = chapter.getBoundingClientRect().bottom + window.scrollY;
    const hudHeight = bottomHud.getBoundingClientRect().height;
    const targetY = Math.max(0, chapterBottom - (window.innerHeight - hudHeight));
    window.scrollTo({ top: targetY, behavior: 'instant' });
    return { targetY, chapterBottom, hudHeight };
  })()`);
  if (!scrollProbe) throw new Error('project-index chapter or bottom HUD missing for HUD-clearance measurement');
  await sleep(240);
  return evaluate(cdp, `(() => {
    const norm = (value) => (value ?? '').replace(/\\s+/g, ' ').trim();
    const number = (value) => Math.round(value * 100) / 100;
    const box = (element) => {
      const rect = element.getBoundingClientRect();
      return { left: number(rect.left), top: number(rect.top), right: number(rect.right), bottom: number(rect.bottom), width: number(rect.width), height: number(rect.height) };
    };
    const chapter = document.querySelector('[data-cinematic-chapter="project-index"]');
    const bottomHud = document.querySelector('[data-hud-bottom]');
    const hudRect = box(bottomHud);
    const cards = [...chapter.querySelectorAll('[data-project-card]')];
    const labels = cards.map((card) => card.querySelector('.project-index-label')).filter(Boolean);
    const note = chapter.querySelector('.project-index-note');
    const tracked = [
      ...cards.map((element, index) => ({ kind: 'card', index, element })),
      ...labels.map((element, index) => ({ kind: 'label', index, element })),
      ...(note ? [{ kind: 'note', index: 0, element: note }] : []),
    ];
    const measurements = tracked.map(({ kind, index, element }) => {
      const rect = box(element);
      const intersectsViewport = rect.bottom >= 0 && rect.top <= window.innerHeight && rect.right >= 0 && rect.left <= window.innerWidth;
      const overlapsBottomHud = intersectsViewport && rect.bottom > hudRect.top + 1 && rect.top < hudRect.bottom - 1;
      return {
        kind,
        index,
        rect,
        intersectsViewport,
        overlapsBottomHud,
        text: norm(element.textContent).slice(0, 120),
      };
    });
    const visible = measurements.filter((item) => item.intersectsViewport);
    const noteMeasurement = measurements.find((item) => item.kind === 'note') ?? null;
    return {
      scrollY: Math.round(window.scrollY),
      target: ${JSON.stringify('chapter-bottom-aligned-to-bottom-hud')},
      hudBottom: hudRect,
      chapter: box(chapter),
      visibleCount: visible.length,
      maxVisibleBottom: visible.length ? Math.max(...visible.map((item) => item.rect.bottom)) : null,
      clearanceToBottomHud: visible.length ? number(hudRect.top - Math.max(...visible.map((item) => item.rect.bottom))) : null,
      bottomHudOverlaps: measurements.filter((item) => item.overlapsBottomHud),
      note: noteMeasurement,
      measurements,
    };
  })()`);
}

async function measureChapterGutters(cdp, key) {
  return evaluate(cdp, `(() => {
    const chapter = document.querySelector('[data-cinematic-chapter="${key}"]');
    if (!chapter) return null;
    const selectors = ${JSON.stringify('x')} === 'x' && '${key}' === 'systems'
      ? ['.system-archive__frame']
      : ['.about-statement', '.about-facts'];
    const elements = selectors.flatMap((selector) => [...chapter.querySelectorAll(selector)]);
    const rects = elements.map((element) => element.getBoundingClientRect()).filter((rect) => rect.width > 0 && rect.height > 0);
    if (rects.length === 0) return null;
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const left = Math.min(...rects.map((rect) => rect.left));
    const right = Math.max(...rects.map((rect) => rect.right));
    return {
      key: '${key}',
      leftGutter: Math.round(left * 10) / 10,
      rightGutter: Math.round((viewportWidth - right) * 10) / 10,
      symmetryDelta: Math.round(Math.abs(left - (viewportWidth - right)) * 10) / 10,
      elementCount: rects.length,
      viewportWidth,
      innerWidth: window.innerWidth,
    };
  })()`);
}

async function measureChapterArrivalComposition(cdp, key) {
  return evaluate(cdp, `(() => {
    const norm = (value) => (value ?? '').replace(/\\s+/g, ' ').trim();
    const number = (value) => Math.round(value * 100) / 100;
    const rectOf = (element) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return {
        left: number(rect.left),
        top: number(rect.top),
        right: number(rect.right),
        bottom: number(rect.bottom),
        width: number(rect.width),
        height: number(rect.height),
      };
    };
    const hudBottom = rectOf(document.querySelector('[data-hud-bottom]'));
    const hudTop = rectOf(document.querySelector('[data-hud-top]'));
    const rows = [...document.querySelectorAll('.archive-row[role="tab"]')].map((element, index) => ({
      index,
      name: norm(element.querySelector('.archive-row__name')?.textContent ?? element.textContent).slice(0, 120),
      rect: rectOf(element),
      selected: element.getAttribute('aria-selected') === 'true',
    }));
    const contactLinks = [...document.querySelectorAll('.contact-links a')].map((element, index) => ({
      index,
      text: norm(element.textContent).slice(0, 180),
      href: element.href,
      rect: rectOf(element),
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    const archiveMeta = [...document.querySelectorAll('.system-archive__meta div')].map((element) => {
      const value = element.querySelector('dd');
      const style = value ? getComputedStyle(value) : null;
      return {
        term: norm(element.querySelector('dt')?.textContent),
        text: norm(value?.textContent),
        renderedText: norm(value?.innerText ?? value?.textContent),
        rect: rectOf(value),
        scrollWidth: value?.scrollWidth ?? 0,
        clientWidth: value?.clientWidth ?? 0,
        overflow: style?.overflow ?? '',
        textOverflow: style?.textOverflow ?? '',
        whiteSpace: style?.whiteSpace ?? '',
      };
    });
    return {
      key: '${key}',
      scrollY: Math.round(window.scrollY),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      chapter: rectOf(document.querySelector('[data-cinematic-chapter="${key}"]')),
      hudBottom,
      hudTop,
      rows,
      contactLinks,
      archiveMeta,
    };
  })()`);
}

async function archiveTabsSnapshot(cdp) {
  return evaluate(cdp, `(() => {
    const norm = (value) => (value ?? '').replace(/\\s+/g, ' ').trim();
    const tabs = [...document.querySelectorAll('.archive-row[role="tab"]')];
    const detail = document.querySelector('.system-archive__detail');
    const active = document.activeElement;
    return {
      count: tabs.length,
      activeIndex: tabs.indexOf(active),
      selectedIndex: tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true'),
      detailText: norm(detail?.innerText ?? detail?.textContent).slice(0, 700),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      tabs: tabs.map((tab, index) => {
        const rect = tab.getBoundingClientRect();
        return {
          index,
          name: norm(tab.querySelector('.archive-row__name')?.textContent ?? tab.textContent).slice(0, 120),
          selected: tab.getAttribute('aria-selected') === 'true',
          active: active === tab,
          rect: { left: Math.round(rect.left), top: Math.round(rect.top), right: Math.round(rect.right), bottom: Math.round(rect.bottom), width: Math.round(rect.width), height: Math.round(rect.height) },
          visible: rect.width > 0 && rect.height > 0 && rect.bottom >= 0 && rect.top <= window.innerHeight,
        };
      }),
    };
  })()`);
}

async function focusArchiveTab(cdp, index) {
  const result = await evaluate(cdp, `(() => {
    const tabs = [...document.querySelectorAll('.archive-row[role="tab"]')];
    const tab = tabs[${index}];
    if (!tab) return null;
    tab.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    tab.focus({ preventScroll: true });
    return { focused: document.activeElement === tab, index: ${index}, text: tab.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 160) };
  })()`);
  if (!result?.focused) throw new Error(`archive tab ${index} is not focusable: ${JSON.stringify(result)}`);
  await sleep(180);
  return result;
}

function validateContactLinks(links) {
  const mail = links.find((link) => link.href.startsWith('mailto:'));
  const github = links.find((link) => link.href.replace(/\/$/, '') === 'https://github.com/danielll08');
  const cv = links.find((link) => /(?:^|\/)cv(?:-|\.|$)/i.test(link.href) || link.href.toLowerCase().endsWith('.pdf'));
  assert(links.length === 2, `contact must expose exactly the Gmail and GitHub actions after de-CV simplification, got ${links.length}: ${JSON.stringify(links)}`);
  assert(mail?.href.includes('dangtuankiet1121008@gmail.com'), `wrong or missing Gmail link: ${JSON.stringify(mail)}`);
  assert(github, `wrong or missing GitHub link: ${JSON.stringify(links)}`);
  assert(!cv, `retired CV/PDF action is still present: ${JSON.stringify(cv)}`);
  return { mail, github };
}

const bilingualContract = {
  vi: contentContract.expectations.vi,
  en: contentContract.expectations.en,
};
async function languageState(cdp) {
  return evaluate(cdp, String.raw`(() => {
    const norm = (value) => (value ?? '').replace(/\s+/g, ' ').trim();
    const meta = (selector) => document.head.querySelector(selector)?.getAttribute('content') ?? null;
    const toggles = [...document.querySelectorAll('[data-language-toggle]')];
    const buttons = toggles.flatMap((toggle) => [...toggle.querySelectorAll('button')]).map((button) => ({
      text: norm(button.textContent),
      lang: button.getAttribute('lang'),
      ariaLabel: button.getAttribute('aria-label'),
      ariaPressed: button.getAttribute('aria-pressed'),
      disabled: Boolean(button.disabled),
    }));
    const links = [...document.querySelectorAll('.contact-links a')].map((link) => ({
      text: norm(link.textContent),
      href: link.href,
    }));
    return {
      lang: document.documentElement.lang,
      title: document.title,
      storage: window.localStorage.getItem('portfolio-language'),
      description: meta('meta[name="description"]'),
      ogLocale: meta('meta[property="og:locale"]'),
      ogTitle: meta('meta[property="og:title"]'),
      ogDescription: meta('meta[property="og:description"]'),
      ogImageAlt: meta('meta[property="og:image:alt"]'),
      twitterTitle: meta('meta[name="twitter:title"]'),
      twitterDescription: meta('meta[name="twitter:description"]'),
      twitterImageAlt: meta('meta[name="twitter:image:alt"]'),
      toggleCount: toggles.length,
      groupLabels: toggles.map((toggle) => toggle.getAttribute('aria-label')),
      buttons,
      contactLinks: links,
      bodyText: norm(document.body.innerText).slice(0, 80000),
      hash: location.hash,
      url: location.href,
    };
  })()`);
}

function assertNoRetiredLineupCopy(text, context) {
  const offenders = [
    { name: 'IELTS Tutor name', match: /IELTS\s+Tutor/i.exec(text)?.[0] ?? null },
    { name: 'Dynamic Taskbar name', match: /Dynamic\s+Taskbar/i.exec(text)?.[0] ?? null },
    { name: 'ielts-tutor id', match: /ielts-tutor/i.exec(text)?.[0] ?? null },
    { name: 'dynamic-taskbar id', match: /dynamic-taskbar/i.exec(text)?.[0] ?? null },
  ].filter((item) => item.match);
  assert(offenders.length === 0, `${context} exposes retired lineup copy/ids: ${JSON.stringify(offenders)}`);
}

function assertNoCvOrEducationFraming(state, context) {
  const forbiddenPatterns = [
    /\bcv\b/i,
    /curriculum\s+vitae/i,
    /\bresume\b/i,
    /\beducation\b/i,
    /học\s+vấn/i,
  ];
  const offenders = forbiddenPatterns
    .map((pattern) => ({ pattern: pattern.source, match: pattern.exec(state.bodyText)?.[0] ?? null }))
    .filter((item) => item.match);
  assert(offenders.length === 0, `${context} still contains CV/education framing in visible copy: ${JSON.stringify(offenders)}`);
  const cvLinks = state.contactLinks.filter((link) => /(?:^|\/)cv(?:-|\.|$)/i.test(link.href) || link.href.toLowerCase().endsWith('.pdf') || /\bcv\b|tải cv|download cv/i.test(link.text));
  assert(cvLinks.length === 0, `${context} still exposes a CV/PDF action: ${JSON.stringify(cvLinks)}`);
}

function assertLanguageState(state, language, context) {
  const expected = bilingualContract[language];
  assert(state.lang === expected.lang, `${context} document lang must be ${expected.lang}, got ${state.lang}`);
  assert(state.storage === expected.lang, `${context} persisted portfolio-language must be ${expected.lang}, got ${state.storage}`);
  assert(state.title === expected.title, `${context} wrong document title: ${state.title}`);
  assert(state.description?.includes(expected.descriptionNeedle), `${context} meta description is not ${language}: ${state.description}`);
  assert(state.ogLocale === expected.locale, `${context} og:locale must be ${expected.locale}, got ${state.ogLocale}`);
  assert(state.ogTitle === state.title, `${context} og:title does not match the document title: ${state.ogTitle}`);
  assert(state.ogDescription?.includes(expected.descriptionNeedle), `${context} og:description is not ${language}: ${state.ogDescription}`);
  assert(state.ogImageAlt?.includes(expected.imageAltNeedle), `${context} og:image:alt is not ${language}: ${state.ogImageAlt}`);
  assert(state.twitterTitle === state.title, `${context} twitter:title does not match the document title: ${state.twitterTitle}`);
  assert(state.twitterDescription?.includes(expected.descriptionNeedle), `${context} twitter:description is not ${language}: ${state.twitterDescription}`);
  assert(state.twitterImageAlt?.includes(expected.imageAltNeedle), `${context} twitter:image:alt is not ${language}: ${state.twitterImageAlt}`);
  assert(state.toggleCount === 1, `${context} expected one language toggle, got ${state.toggleCount}`);
  assert(state.groupLabels[0] === expected.groupLabel, `${context} wrong language toggle group label: ${JSON.stringify(state.groupLabels)}`);
  assert(state.buttons.length === 2, `${context} expected VI/EN buttons, got ${JSON.stringify(state.buttons)}`);
  for (const option of ['vi', 'en']) {
    const button = state.buttons.find((item) => item.lang === option);
    assert(button, `${context} missing ${option} language button: ${JSON.stringify(state.buttons)}`);
    assert(button.text === option.toUpperCase(), `${context} ${option} language button text mismatch: ${JSON.stringify(button)}`);
    assert(button.ariaLabel === (option === 'vi' ? expected.useVietnamese : expected.useEnglish), `${context} ${option} language button aria-label mismatch: ${JSON.stringify(button)}`);
    assert(button.ariaPressed === String(option === language), `${context} ${option} language pressed state mismatch: ${JSON.stringify(button)}`);
    assert(!button.disabled, `${context} ${option} language button is disabled`);
  }
  for (const needle of expected.copyNeedles) {
    assert(state.bodyText.includes(needle), `${context} missing ${language} localized copy needle ${JSON.stringify(needle)}`);
  }
  for (const needle of expected.absentNeedles) {
    assert(!state.bodyText.includes(needle), `${context} leaked inactive-language copy needle ${JSON.stringify(needle)}`);
  }
  assert(!state.bodyText.includes('Frontend Developer'), `${context} still exposes the retired Frontend Developer role line`);
  assertNoRetiredLineupCopy([
    state.bodyText,
    state.title,
    state.description,
    state.ogTitle,
    state.ogDescription,
    state.ogImageAlt,
    state.twitterTitle,
    state.twitterDescription,
    state.twitterImageAlt,
  ].filter(Boolean).join('\n'), context);
  validateContactLinks(state.contactLinks);
  assertNoCvOrEducationFraming(state, context);
}

async function testDefaultVietnameseContract(cdp, results, label) {
  await attempt(results, `${label}:language-default-vi-contract`, async () => {
    const state = await languageState(cdp);
    assertLanguageState(state, 'vi', `${label} initial interactive experience`);
    return {
      lang: state.lang,
      storage: state.storage,
      ogLocale: state.ogLocale,
      buttons: state.buttons,
      contactActions: state.contactLinks.map((link) => link.text.split(' ')[0]),
    };
  });
}

async function testEnglishLanguageContract(cdp, results, screenshots, label, mobile) {
  await attempt(results, `${label}:language-toggle-en-persistence-metadata-layout`, async () => {
    await clickSelector(cdp, '[data-language-toggle] button[lang="en"]', 0, { scrollIntoView: false });
    await sleep(420);
    const switched = await languageState(cdp);
    assertLanguageState(switched, 'en', `${label} after English toggle`);

    const layout = [];
    const layoutProblems = [];
    for (const key of ['hero', 'project-index', 'project-feature', 'automation', 'systems', 'contact']) {
      const snap = await scrollToChapter(cdp, key);
      const target = snap.chapters.find((chapter) => chapter.key === key);
      if (!(target?.visible || target?.centerInViewport)) layoutProblems.push(`English ${key} chapter is not visible after scrolling`);
      try {
        assertResponsiveSafety(snap);
      } catch (error) {
        layoutProblems.push(`${key}: ${error instanceof Error ? error.message : String(error)}`);
      }
      layout.push({ key, active: snap.activeChapter?.key, overflow: snap.scroll.xOverflow, smallTargets: snap.smallTargets.length });
      if (['hero', 'project-index', 'systems', 'contact'].includes(key)) {
        await capture(screenshots, cdp, `${label}-en-${key}`);
      }
    }

    let mobileComposition = null;
    if (mobile) {
      await scrollToChapter(cdp, 'systems');
      const archive = await measureChapterArrivalComposition(cdp, 'systems');
      const control = archive.archiveMeta.find((item) => item.term === 'Control');
      const expectedControlCopy = contentContract.expectations.en.archiveControlValue;
      assert(control?.text === expectedControlCopy && control.renderedText === expectedControlCopy, `English archive control copy missing/untruthful: ${JSON.stringify(archive.archiveMeta)}`);
      assert(!control.text.includes('…') && control.textOverflow !== 'ellipsis', `English archive control copy is ellipsized: ${JSON.stringify(control)}`);
      assert(archive.rows.length === expectedProjects.length, `English mobile archive row count mismatch: ${archive.rows.length}`);
      await evaluate(cdp, `(() => {
        const chapter = document.getElementById('systems');
        const rect = chapter.getBoundingClientRect();
        window.scrollTo({ top: rect.top + window.scrollY + rect.height - window.innerHeight + 2, behavior: 'instant' });
      })()`);
      await sleep(320);
      const archiveEnd = await measureChapterArrivalComposition(cdp, 'systems');
      assert(
        archiveEnd.rows.slice(-2).every((row) => row.rect &&
          row.rect.top >= archiveEnd.hudTop.bottom - 1 &&
          row.rect.bottom <= archiveEnd.hudBottom.top - 2 &&
          row.rect.height >= 40),
        `English mobile archive rows remain pushed beneath a fixed HUD at the systems chapter end: ${JSON.stringify({ rows: archiveEnd.rows, hudTop: archiveEnd.hudTop, hudBottom: archiveEnd.hudBottom })}`,
      );

      await scrollToChapter(cdp, 'contact');
      const contact = await measureChapterArrivalComposition(cdp, 'contact');
      validateContactLinks(contact.contactLinks);
      assert(
        contact.contactLinks.every((link) => link.rect &&
          link.rect.top >= contact.hudTop.bottom - 1 &&
          link.rect.bottom <= contact.hudBottom.top - 2 &&
          link.rect.height >= 40),
        `English mobile contact actions do not arrive fully between the HUDs: ${JSON.stringify({ links: contact.contactLinks, hudTop: contact.hudTop, hudBottom: contact.hudBottom })}`,
      );
      mobileComposition = {
        archiveRows: archive.rows.length,
        archiveLastBottom: archive.rows.at(-1)?.rect.bottom,
        archiveControlCopy: control.text,
        contactActions: contact.contactLinks.length,
        contactLastBottom: contact.contactLinks.at(-1)?.rect.bottom,
        bottomHudTop: contact.hudBottom.top,
      };
    }

    const reloadUrl = new URL(appUrl);
    reloadUrl.searchParams.set('acceptance-language-persistence', String(Date.now()));
    reloadUrl.hash = 'project-index';
    await navigate(cdp, reloadUrl.href);
    await waitForCinematicShell(cdp);
    await sleep(260);
    const persisted = await languageState(cdp);
    assertLanguageState(persisted, 'en', `${label} after same-browser reload`);
    const persistedSnap = await snapshot(cdp);
    try {
      assertResponsiveSafety(persistedSnap);
    } catch (error) {
      layoutProblems.push(`persisted reload: ${error instanceof Error ? error.message : String(error)}`);
    }
    const projectIndex = persistedSnap.chapters.find((chapter) => chapter.key === 'project-index');
    assert(projectIndex?.visible || projectIndex?.centerInViewport || persistedSnap.hash === '#project-index', `English reload did not restore the project-index route: hash=${persistedSnap.hash}`);
    if (layoutProblems.length > 0) {
      throw new Error(`English layout safety failed: ${layoutProblems.join(' | ')}; layout=${JSON.stringify(layout)}; mobileComposition=${JSON.stringify(mobileComposition)}`);
    }

    return {
      toggled: { lang: switched.lang, storage: switched.storage, ogLocale: switched.ogLocale },
      persisted: { lang: persisted.lang, storage: persisted.storage, ogLocale: persisted.ogLocale, hash: persisted.hash },
      layout,
      mobileComposition,
    };
  });
}

async function testFallbackBilingualContract(cdp, results, screenshots, label, mode) {
  await attempt(results, `${label}:fallback-language-toggle-en-contract`, async () => {
    const initial = await languageState(cdp);
    assertLanguageState(initial, 'vi', `${label} initial ${mode} fallback`);
    assert(initial.bodyText.includes(contentContract.expectations.vi.fallbackNote), `${label} fallback missing Vietnamese static explanatory copy`);

    await clickSelector(cdp, '[data-language-toggle] button[lang="en"]', 0, { scrollIntoView: false });
    await sleep(420);
    const english = await languageState(cdp);
    assertLanguageState(english, 'en', `${label} English ${mode} fallback`);
    assert(english.bodyText.includes(contentContract.expectations.en.fallbackNote), `${label} fallback missing English static explanatory copy`);
    const englishSnap = await snapshot(cdp);
    await capture(screenshots, cdp, `${label}-english-static`);
    assertFallbackContent(englishSnap, mode);

    const reloadUrl = new URL(appUrl);
    reloadUrl.searchParams.set('acceptance-fallback-language-persistence', String(Date.now()));
    await navigate(cdp, reloadUrl.href);
    await waitForCinematicOrStaticExperience(cdp, 10000);
    await sleep(260);
    const persisted = await languageState(cdp);
    assertLanguageState(persisted, 'en', `${label} reloaded ${mode} fallback`);

    return {
      initialLang: initial.lang,
      englishLang: english.lang,
      persistedStorage: persisted.storage,
      ogLocale: persisted.ogLocale,
      staticProjects: englishSnap.staticProjectCount,
      staticSteps: englishSnap.staticStepCount,
    };
  });
}

async function richnessState(cdp) {
  return evaluate(cdp, richnessSnapshotExpression);
}

async function clickCenteredSelector(cdp, selector, index = 0) {
  const found = await evaluate(cdp, `(() => {
    const element = [...document.querySelectorAll(${JSON.stringify(selector)})][${index}];
    if (!element) return false;
    element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    return true;
  })()`);
  if (!found) throw new Error(`No element for centered click ${selector}[${index}]`);
  await sleep(650);
  return clickSelector(cdp, selector, index, { scrollIntoView: false });
}

async function exerciseWheelSequence(cdp, chapterKey, panelSelector, expectedIds, mobile) {
  await scrollToChapter(cdp, chapterKey);
  await sleep(420);
  const visible = new Set();
  const activated = new Set();
  const languageHints = {
    vi: chapterKey === 'project-feature' ? contentContract.expectations.vi.projectSequenceHint : contentContract.expectations.vi.automationSequenceHint,
    en: chapterKey === 'project-feature' ? contentContract.expectations.en.projectSequenceHint : contentContract.expectations.en.automationSequenceHint,
  };
  const samples = [];
  for (let step = 0; step < 44; step += 1) {
    const state = await evaluate(cdp, `(() => {
      const bandTop = innerHeight * 0.32;
      const bandBottom = innerHeight * 0.68;
      const panels = [...document.querySelectorAll(${JSON.stringify(panelSelector)})].map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          id: element.id,
          active: element.hasAttribute('data-active'),
          inview: element.hasAttribute('data-sequence-inview'),
          bandVisible: rect.top < bandBottom && rect.bottom > bandTop,
          viewportVisible: rect.top < innerHeight && rect.bottom > 0,
          chainCount: element.querySelectorAll('.feature-machine-strip > li, .automation-chain > li').length,
        };
      });
      return {
        lang: document.documentElement.lang,
        hint: document.body.textContent ?? '',
        panels,
        scrollY,
        maxScroll: document.documentElement.scrollHeight - innerHeight,
      };
    })()`);
    for (const panel of state.panels) {
      if ((panel.bandVisible || panel.inview) && panel.chainCount === 3) visible.add(panel.id);
      if (panel.active) activated.add(panel.id);
    }
    samples.push({ step, scrollY: Math.round(state.scrollY), active: state.panels.find((panel) => panel.active)?.id ?? null });
    if (expectedIds.every((id) => visible.has(id) && activated.has(id))) break;
    await dispatchWheel(cdp, { x: mobile ? 195 : 720, y: mobile ? 430 : 450, deltaY: mobile ? 360 : 320 });
    await sleep(170);
  }
  return {
    lang: (await evaluate(cdp, 'document.documentElement.lang')),
    visible: [...visible],
    activated: [...activated],
    missingVisible: expectedIds.filter((id) => !visible.has(id)),
    missingActivated: expectedIds.filter((id) => !activated.has(id)),
    samples: samples.length <= 10 ? samples : [...samples.slice(0, 3), ...samples.slice(-7)],
    hints: languageHints,
    hintText: await evaluate(cdp, 'document.body.textContent'),
  };
}


function scrollMotionMeasurementExpression(panelSelector, panelIndex) {
  return String.raw`(() => {
    const panel = [...document.querySelectorAll(${JSON.stringify(panelSelector)})][${JSON.stringify(panelIndex)}];
    const norm = (value) => (value ?? '').replace(/\s+/g, ' ').trim();
    const number = (value) => Math.round(value * 1000) / 1000;
    const rectOf = (element) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return { left: number(rect.left), top: number(rect.top), right: number(rect.right), bottom: number(rect.bottom), width: number(rect.width), height: number(rect.height) };
    };
    const blurOf = (value) => {
      const match = /blur\(([-\d.]+)px\)/.exec(value ?? '');
      return match ? Number(match[1]) : 0;
    };
    const matrixOf = (transform) => {
      if (!transform || transform === 'none') return { x: 0, y: 0, scale: 1, raw: transform || 'none' };
      const parts = transform.slice(transform.indexOf('(') + 1, -1).split(',').map((part) => Number.parseFloat(part));
      if (transform.startsWith('matrix3d(')) return { x: parts[12] || 0, y: parts[13] || 0, scale: parts[0] || 1, raw: transform };
      if (transform.startsWith('matrix(')) return { x: parts[4] || 0, y: parts[5] || 0, scale: parts[0] || 1, raw: transform };
      return { x: 0, y: 0, scale: 1, raw: transform };
    };
    const visualState = (element) => {
      if (!element) return null;
      const style = getComputedStyle(element);
      const matrix = matrixOf(style.transform);
      return {
        kind: element.getAttribute('data-motion-item') ?? null,
        text: norm(element.textContent).slice(0, 90),
        opacity: Number.parseFloat(style.opacity) || 0,
        blur: blurOf(style.filter),
        filter: style.filter,
        translateY: matrix.y,
        scale: matrix.scale,
        transform: matrix.raw,
        sceneLayerY: Number.parseFloat(style.getPropertyValue('--scene-layer-y')) || 0,
        sceneLayerScale: Number.parseFloat(style.getPropertyValue('--scene-layer-scale')) || 0,
        sceneLayerOpacity: Number.parseFloat(style.getPropertyValue('--scene-layer-opacity')) || 0,
        sceneLayerBlur: Number.parseFloat(style.getPropertyValue('--scene-layer-blur')) || 0,
        chainLightValue: Number.parseFloat(style.getPropertyValue('--chain-light')) || 0,
        archiveRowY: Number.parseFloat(style.getPropertyValue('--archive-row-y')) || 0,
        archiveRowLight: Number.parseFloat(style.getPropertyValue('--archive-row-light')) || 0,
        boxShadow: style.boxShadow,
        rect: rectOf(element),
      };
    };
    const panelStyle = panel ? getComputedStyle(panel) : null;
    const panelMatrix = panelStyle ? matrixOf(panelStyle.transform) : null;
    const varNumber = (name) => {
      const value = panelStyle?.getPropertyValue(name) ?? '';
      return Number.parseFloat(value) || 0;
    };
    const allPanels = [...document.querySelectorAll('[data-motion-panel]')];
    const instrumentedPanels = allPanels.filter((element) => element.style.getPropertyValue('--motion-enter') !== '');
    return {
      scrollY: Math.round(window.scrollY),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      counts: {
        motionPanels: allPanels.length,
        instrumentedPanels: instrumentedPanels.length,
        motionItems: document.querySelectorAll('[data-motion-item]').length,
        chainNodes: document.querySelectorAll('[data-chain-node]').length,
        panelTypes: [...new Set(allPanels.map((element) => element.getAttribute('data-motion-panel')))].sort(),
        instrumentedTypes: [...new Set(instrumentedPanels.map((element) => element.getAttribute('data-motion-panel')))].sort(),
      },
      panel: panel ? {
        id: panel.id,
        type: panel.getAttribute('data-motion-panel'),
        active: panel.hasAttribute('data-active'),
        inview: panel.hasAttribute('data-sequence-inview'),
        rect: rectOf(panel),
        vars: {
          enter: varNumber('--motion-enter'),
          exit: varNumber('--motion-exit'),
          focus: varNumber('--motion-focus'),
          chain: varNumber('--motion-chain'),
          depthScale: varNumber('--motion-depth-scale'),
          panelOpacity: varNumber('--motion-panel-opacity'),
          panelBlur: varNumber('--motion-panel-blur'),
          parallax: varNumber('--motion-parallax'),
          sceneProgress: varNumber('--scene-progress'),
          sceneFocus: varNumber('--scene-focus'),
          sceneClarity: varNumber('--scene-clarity'),
          sceneVelocity: varNumber('--scene-velocity'),
          sceneSpeed: varNumber('--scene-speed'),
          sceneFlow: varNumber('--scene-flow'),
          sceneFlowEnergy: varNumber('--scene-flow-energy'),
          scenePacketOpacity: varNumber('--scene-packet-opacity'),
          scenePacketDuration: varNumber('--scene-packet-duration'),
          sceneInputEnergy: varNumber('--scene-input-energy'),
          sceneProcessEnergy: varNumber('--scene-process-energy'),
          sceneOutputEnergy: varNumber('--scene-output-energy'),
          sceneInputY: varNumber('--scene-input-y'),
          sceneProcessY: varNumber('--scene-process-y'),
          sceneOutputY: varNumber('--scene-output-y'),
          sceneCopyY: varNumber('--scene-copy-y'),
          sceneArtifactY: varNumber('--scene-artifact-y'),
          sceneChainY: varNumber('--scene-chain-y'),
        },
        computed: {
          opacity: Number.parseFloat(panelStyle.opacity) || 0,
          blur: blurOf(panelStyle.filter),
          translateY: panelMatrix.y,
          scale: panelMatrix.scale,
          transform: panelMatrix.raw,
        },
      } : null,
      items: panel ? [...panel.querySelectorAll('[data-motion-item]')].map((element) => visualState(element)) : [],
      chainNodes: panel ? [...panel.querySelectorAll('[data-chain-node]')].map((element, index) => ({
        index,
        ...visualState(element),
        chainIndex: Number.parseFloat(getComputedStyle(element).getPropertyValue('--chain-index')) || index,
      })) : [],
      automationNodes: panel ? [...panel.querySelectorAll('.automation-node')].map((element, index) => {
        const style = getComputedStyle(element);
        const pseudo = getComputedStyle(element, '::after');
        return {
          index,
          className: String(element.className),
          opacity: Number.parseFloat(style.opacity) || 0,
          animationName: style.animationName,
          animationDuration: style.animationDuration,
          borderColor: style.borderColor,
          boxShadow: style.boxShadow,
          scanAnimationName: pseudo.animationName,
          scanAnimationDelay: pseudo.animationDelay,
          scanOpacity: Number.parseFloat(pseudo.opacity) || 0,
          rect: rectOf(element),
        };
      }) : [],
      automationCurrent: panel ? (() => {
        const current = panel.querySelector('.automation-flow-cards__current');
        const packets = current ? [...current.querySelectorAll('i')] : [];
        const cores = [...panel.querySelectorAll('.automation-node__core')];
        const style = current ? getComputedStyle(current) : null;
        return {
          exists: Boolean(current),
          opacity: style ? Number.parseFloat(style.opacity) || 0 : 0,
          transform: style?.transform ?? null,
          filter: style?.filter ?? null,
          packetCount: packets.length,
          packetAnimations: packets.map((element) => getComputedStyle(element).animationName),
          packetOpacities: packets.map((element) => Number.parseFloat(getComputedStyle(element).opacity) || 0),
          coreCount: cores.length,
          coreOpacities: cores.map((element) => Number.parseFloat(getComputedStyle(element).opacity) || 0),
          coreShadows: cores.map((element) => getComputedStyle(element).boxShadow),
        };
      })() : null,
    };
  })()`;
}

async function measureMotionPanelAtEnter(cdp, panelSelector, panelIndex, enterTarget) {
  await evaluate(cdp, `(async () => {
    const panel = [...document.querySelectorAll(${JSON.stringify(panelSelector)})][${panelIndex}];
    if (!panel) return false;
    const rect = panel.getBoundingClientRect();
    const transform = getComputedStyle(panel).transform;
    const parts = transform && transform !== 'none' ? transform.slice(transform.indexOf('(') + 1, -1).split(',').map((part) => Number.parseFloat(part)) : [];
    const motionTranslateY = transform.startsWith('matrix3d(') ? (parts[13] || 0) : transform.startsWith('matrix(') ? (parts[5] || 0) : 0;
    const absoluteTop = (rect.top - motionTranslateY) + window.scrollY;
    const desiredTop = window.innerHeight * (0.92 - ${enterTarget} * 0.58);
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: Math.max(0, Math.min(maxScroll, absoluteTop - desiredTop)), behavior: 'instant' });
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return true;
  })()`);
  await sleep(80);
  const measurement = await evaluate(cdp, scrollMotionMeasurementExpression(panelSelector, panelIndex));
  measurement.enterTarget = enterTarget;
  return measurement;
}

async function measureMotionPanelAtChain(cdp, panelSelector, panelIndex, chainTarget) {
  await evaluate(cdp, `(async () => {
    const panel = [...document.querySelectorAll(${JSON.stringify(panelSelector)})][${panelIndex}];
    if (!panel) return false;
    const rect = panel.getBoundingClientRect();
    const transform = getComputedStyle(panel).transform;
    const parts = transform && transform !== 'none' ? transform.slice(transform.indexOf('(') + 1, -1).split(',').map((part) => Number.parseFloat(part)) : [];
    const motionTranslateY = transform.startsWith('matrix3d(') ? (parts[13] || 0) : transform.startsWith('matrix(') ? (parts[5] || 0) : 0;
    const absoluteTop = (rect.top - motionTranslateY) + window.scrollY;
    const desiredTop = window.innerHeight * (0.84 - ${chainTarget} * 0.68);
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: Math.max(0, Math.min(maxScroll, absoluteTop - desiredTop)), behavior: 'instant' });
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return true;
  })()`);
  await sleep(80);
  const measurement = await evaluate(cdp, scrollMotionMeasurementExpression(panelSelector, panelIndex));
  measurement.chainTarget = chainTarget;
  return measurement;
}

async function measureMotionPanelAtProgress(cdp, panelSelector, panelIndex, progressTarget) {
  await evaluate(cdp, `(async () => {
    const panel = [...document.querySelectorAll(${JSON.stringify(panelSelector)})][${panelIndex}];
    if (!panel) return false;
    const rect = panel.getBoundingClientRect();
    const transform = getComputedStyle(panel).transform;
    const parts = transform && transform !== 'none' ? transform.slice(transform.indexOf('(') + 1, -1).split(',').map((part) => Number.parseFloat(part)) : [];
    const motionTranslateY = transform.startsWith('matrix3d(') ? (parts[13] || 0) : transform.startsWith('matrix(') ? (parts[5] || 0) : 0;
    const absoluteTop = (rect.top - motionTranslateY) + window.scrollY;
    const desiredTop = window.innerHeight - (${progressTarget} * (window.innerHeight + rect.height));
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: Math.max(0, Math.min(maxScroll, absoluteTop - desiredTop)), behavior: 'instant' });
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return true;
  })()`);
  await sleep(80);
  const measurement = await evaluate(cdp, scrollMotionMeasurementExpression(panelSelector, panelIndex));
  measurement.progressTarget = progressTarget;
  return measurement;
}

function motionItem(measurement, kind) {
  return measurement.items.find((item) => item.kind === kind) ?? null;
}

function itemProgress(item) {
  if (!item) return 0;
  return Math.max(0, Math.min(1, (item.opacity - 0.06) / 0.94));
}

function chainLight(node) {
  return Math.max(0, Math.min(1, ((node?.opacity ?? 0) - 0.43) / 0.57));
}

async function testScrollMotionSystem(cdp, results, screenshots, label, mobile, language) {
  await attempt(results, `${label}:scroll-surfacing-motion-system-${language}`, async () => {
    const issues = [];
    const check = (condition, message) => {
      if (!condition) issues.push(message);
    };
    const actualLanguage = await evaluate(cdp, 'document.documentElement.lang');
    check(actualLanguage === language, `scroll motion proof ran in wrong language: expected ${language}, got ${actualLanguage}`);

    const featurePartial = await measureMotionPanelAtEnter(cdp, '[data-project-feature-panel]', 1, 0.34);
    const featureShot = await capture(screenshots, cdp, `${label}-${language}-scroll-surfacing-feature-mid`);
    const featureFull = await measureMotionPanelAtEnter(cdp, '[data-project-feature-panel]', 1, 0.96);
    const automationPartial = await measureMotionPanelAtProgress(cdp, '[data-automation-system-panel]', 1, 0.34);
    const automationShot = await capture(screenshots, cdp, `${label}-${language}-scroll-surfacing-automation-mid`);
    const automationFull = await measureMotionPanelAtProgress(cdp, '[data-automation-system-panel]', 1, 0.58);
    const automationPanelId = automationFull.panel?.id;
    if (automationPanelId) {
      await waitFor(cdp, `document.getElementById(${JSON.stringify(automationPanelId)})?.hasAttribute('data-active')`, 'scroll-active automation panel', 1800).catch(() => null);
    }
    const automationLighting = await evaluate(cdp, scrollMotionMeasurementExpression('[data-automation-system-panel]', 1));
    const archivePartial = await measureMotionPanelAtEnter(cdp, '[data-motion-panel="archive"]', 0, 0.42);
    const archiveVisible = await measureMotionPanelAtEnter(cdp, '[data-motion-panel="archive"]', 0, 0.82);
    const archiveShot = await capture(screenshots, cdp, `${label}-${language}-scroll-surfacing-archive-mid`);
    const archiveFull = await measureMotionPanelAtEnter(cdp, '[data-motion-panel="archive"]', 0, 1);

    const requiredTypes = ['archive', 'automation', 'contact', 'feature', 'project-index'];
    check(featurePartial.counts.motionPanels === 15, `motion panel count mismatch: ${featurePartial.counts.motionPanels}, expected 15; types=${JSON.stringify(featurePartial.counts.panelTypes)}`);
    check(featurePartial.counts.instrumentedPanels === featurePartial.counts.motionPanels, `not every content motion panel is instrumented: ${featurePartial.counts.instrumentedPanels}/${featurePartial.counts.motionPanels}`);
    for (const type of requiredTypes) check(featurePartial.counts.instrumentedTypes.includes(type), `scroll surfacing instrumentation missing section type ${type}: ${JSON.stringify(featurePartial.counts.instrumentedTypes)}`);

    check(featurePartial.panel.vars.enter > 0.2 && featurePartial.panel.vars.enter < 0.58, `feature partial entrance missed the mid-scroll band: ${JSON.stringify(featurePartial.panel.vars)}`);
    check(featureFull.panel.vars.enter > featurePartial.panel.vars.enter + 0.3, `feature entrance does not progress with scroll: partial=${featurePartial.panel.vars.enter}, full=${featureFull.panel.vars.enter}`);
    check(featurePartial.panel.vars.depthScale < 0.998 && featureFull.panel.vars.depthScale > featurePartial.panel.vars.depthScale + 0.005, `depth scaling does not ease toward 1: partial=${featurePartial.panel.vars.depthScale}, full=${featureFull.panel.vars.depthScale}`);
    check(featurePartial.panel.computed.blur > 0.5 && featureFull.panel.computed.blur < featurePartial.panel.computed.blur * 0.45, `panel deblur does not progress: partial=${featurePartial.panel.computed.blur}, full=${featureFull.panel.computed.blur}`);

    const partialArtifact = motionItem(featurePartial, 'artifact');
    const partialCopy = motionItem(featurePartial, 'copy');
    const partialChain = motionItem(featurePartial, 'chain');
    const partialAction = motionItem(featurePartial, 'action');
    const fullArtifact = motionItem(featureFull, 'artifact');
    const fullCopy = motionItem(featureFull, 'copy');
    const artifactProgress = itemProgress(partialArtifact);
    const copyProgress = itemProgress(partialCopy);
    const chainProgress = itemProgress(partialChain);
    const actionProgress = itemProgress(partialAction);
    const partialLayerYs = [partialArtifact, partialCopy, partialChain, partialAction].map((item) => item?.sceneLayerY ?? item?.translateY ?? 0);
    const layerSpread = Math.max(...partialLayerYs) - Math.min(...partialLayerYs);
    check(layerSpread > 4 || new Set(partialLayerYs.map((value) => value.toFixed(2))).size >= 3, `scroll-slide feature layers do not separate by depth: ${JSON.stringify(partialLayerYs)}`);
    check(partialCopy && fullCopy && fullCopy.opacity >= partialCopy.opacity - 0.02, `copy legibility regresses while settling: partial=${partialCopy?.opacity}, full=${fullCopy?.opacity}`);
    check(fullCopy && fullCopy.opacity > 0.86 && fullCopy.blur < 0.8, `copy is not legible at the settled feature stop: ${JSON.stringify(fullCopy)}`);
    check(partialCopy.blur >= fullCopy.blur - 0.02, `copy blur does not settle through the slide scene: partial=${partialCopy?.blur}, full=${fullCopy?.blur}`);
    check(Math.abs(partialCopy.sceneLayerY ?? partialCopy.translateY) <= 51, `copy travel exceeds the 50px scene contract (with subpixel rounding): ${partialCopy?.sceneLayerY ?? partialCopy?.translateY}`);
    check(fullArtifact && fullArtifact.opacity > 0.86 && fullArtifact.blur < 1.2, `capture artifact is not clear at the settled feature stop: ${JSON.stringify(fullArtifact)}`);

    const partialLights = automationPartial.chainNodes.slice(0, 3).map(chainLight);
    const fullLights = automationFull.chainNodes.slice(0, 3).map(chainLight);
    check(partialLights.length === 3, `automation machine chain does not expose three nodes: ${JSON.stringify(automationPartial.chainNodes)}`);
    const partialSceneLights = automationPartial.chainNodes.slice(0, 3).map((node) => node.chainLightValue || chainLight(node));
    const fullSceneLights = automationFull.chainNodes.slice(0, 3).map((node) => node.chainLightValue || chainLight(node));
    check(partialSceneLights[0] >= partialSceneLights[1] - 0.02 && partialSceneLights[1] >= partialSceneLights[2] - 0.02 && partialSceneLights[0] > partialSceneLights[2] + 0.04, `machine nodes do not light in input→process→output order during the slide scene: ${JSON.stringify(partialSceneLights)}`);
    check(fullSceneLights.every((light) => light > 0.68), `machine nodes do not reach scene lighting: ${JSON.stringify(fullSceneLights)}`);
    check(Math.abs(automationPartial.panel.vars.sceneInputY - automationPartial.panel.vars.sceneProcessY) > 1 && Math.abs(automationPartial.panel.vars.sceneProcessY - automationPartial.panel.vars.sceneOutputY) > 1, `automation input/process/output layers do not separate spatially: ${JSON.stringify(automationPartial.panel.vars)}`);
    check(Math.abs(automationPartial.panel.vars.sceneCopyY) <= 51, `automation copy travel exceeds the 50px scene contract: ${automationPartial.panel.vars.sceneCopyY}`);
    check(automationFull.panel.vars.sceneFlowEnergy > automationPartial.panel.vars.sceneFlowEnergy - 0.02, `automation flow energy does not progress with the scene: partial=${automationPartial.panel.vars.sceneFlowEnergy}, full=${automationFull.panel.vars.sceneFlowEnergy}`);

    const nodes = automationLighting.automationNodes;
    check(automationLighting.panel?.active === true, `measured automation panel is not scroll-active: ${JSON.stringify(automationLighting.panel)}`);
    check(nodes.length === 3, `active automation flow lacks three machine node cards: ${nodes.length}`);
    check(nodes.every((node) => String(node.animationName).includes('node-energy') && Number.parseFloat(node.animationDuration) > 0), `active machine nodes lack node-energy lighting: ${JSON.stringify(nodes.map((node) => ({ name: node.animationName, duration: node.animationDuration })))}`);
    check(nodes.every((node) => String(node.scanAnimationName).includes('artifact-scanline')), `machine nodes lack scanline lighting: ${JSON.stringify(nodes.map((node) => node.scanAnimationName))}`);
    const scanDelays = nodes.map((node) => Number.parseFloat(node.scanAnimationDelay) || 0);
    check(scanDelays[1] - scanDelays[0] > 0.15 && scanDelays[2] - scanDelays[1] > 0.15, `machine node scan lighting is not sequential: ${JSON.stringify(scanDelays)}`);
    const current = automationLighting.automationCurrent;
    check(automationLighting.panel.vars.chain > 0.68, `scroll-lit automation chain energy is too low at the active panel: ${JSON.stringify(automationLighting.panel.vars)}`);
    check(current?.exists && current.packetCount === 3, `automation conductor current/packets missing: ${JSON.stringify(current)}`);
    check(current.opacity > 0.48, `automation conductor current is not materially lit by scroll: opacity=${current?.opacity}`);
    check(current.packetAnimations.every((name) => String(name).includes('automation-packet-flow')), `automation conductor packets are not animated: ${JSON.stringify(current?.packetAnimations)}`);
    check(current.coreCount === 3 && current.coreOpacities.filter((opacity) => opacity > 0.55).length >= 2 && current.coreShadows.some((shadow) => shadow !== 'none') && automationLighting.panel.vars.sceneFlowEnergy > 0.35, `automation node cores/current are not lit by scroll scene energy: ${JSON.stringify({ current, vars: automationLighting.panel.vars })}`);
    check(automationFull.chainNodes.slice(0, 3).every((node) => node.boxShadow && node.boxShadow !== 'none'), `automation chain nodes lack measured scroll-lit box-shadow energy: ${JSON.stringify(automationFull.chainNodes.slice(0, 3))}`);

    const archivePartialLights = archivePartial.chainNodes.map(chainLight);
    const archiveFullLights = archiveFull.chainNodes.map(chainLight);
    check(archivePartial.panel?.type === 'archive', `archive motion measurement did not select the archive panel: ${JSON.stringify(archivePartial.panel)}`);
    check(archivePartialLights.length === expectedProjects.length, `archive rows do not expose six sequential lighting nodes: ${JSON.stringify(archivePartial.chainNodes.map((node) => node.chainIndex))}`);
    const archiveRowYs = archivePartial.chainNodes.map((node) => node.archiveRowY);
    const archiveRowLights = archivePartial.chainNodes.map((node) => node.archiveRowLight);
    const archiveMaxY = Math.max(...archiveRowYs.map((value) => Math.abs(value)));
    check(archiveRowYs.length >= 6 && archiveMaxY > 5 && archiveMaxY <= (mobile ? 28 : 44), `archive buoyancy does not move rows within the 43px contract: ${JSON.stringify(archiveRowYs)}`);
    check(archiveRowLights.length >= 6 && Math.max(...archiveRowLights) - Math.min(...archiveRowLights) > 0.12, `archive row buoyancy lighting is not graduated: ${JSON.stringify(archiveRowLights)}`);
    const visibleArchiveRows = archiveVisible.chainNodes.filter((node) => node.rect && node.rect.bottom > 0 && node.rect.top < archiveVisible.viewport.height).length;
    check(visibleArchiveRows >= 4, `archive row lighting evidence does not place at least four rows in the viewport: ${visibleArchiveRows}`);
    const archiveFullRowLights = archiveFull.chainNodes.map((node) => node.archiveRowLight || chainLight(node));
    check(archiveFullRowLights.length >= 6 && archiveFullRowLights.every((light) => light > 0.58), `archive rows do not finish lighting at full chain scroll: partial=${JSON.stringify(archivePartialLights)} full=${JSON.stringify(archiveFullRowLights)}`);
    check(archiveFull.panel.vars.chain > archivePartial.panel.vars.chain + 0.25, `archive chain progress does not increase with scroll: partial=${archivePartial.panel.vars.chain}, full=${archiveFull.panel.vars.chain}`);

    assertResponsiveSafety(await snapshot(cdp));
    assert(issues.length === 0, `scroll surfacing motion contract failed: ${issues.join(' | ')}`);
    return {
      language,
      featureScreenshot: featureShot.relativePath,
      automationScreenshot: automationShot.relativePath,
      instrumentedPanels: featurePartial.counts.instrumentedPanels,
      panelTypes: featurePartial.counts.instrumentedTypes,
      feature: {
        partialEnter: featurePartial.panel.vars.enter,
        fullEnter: featureFull.panel.vars.enter,
        partialDepthScale: featurePartial.panel.vars.depthScale,
        fullDepthScale: featureFull.panel.vars.depthScale,
        partialBlur: featurePartial.panel.computed.blur,
        fullBlur: featureFull.panel.computed.blur,
        itemProgress: { artifact: artifactProgress, copy: copyProgress, chain: chainProgress, action: actionProgress },
        copyFade: { partial: partialCopy.opacity, full: fullCopy.opacity },
        copyDriftY: { partial: partialCopy.translateY, full: fullCopy.translateY },
      },
      automation: {
        partialChainLights: partialLights,
        fullChainLights: fullLights,
        scanDelays,
        activePanel: automationLighting.panel.id,
        chainEnergy: automationLighting.panel.vars.chain,
        conductor: current,
      },
      archive: {
        screenshot: archiveShot.relativePath,
        partialChain: archivePartial.panel.vars.chain,
        fullChain: archiveFull.panel.vars.chain,
        partialLights: archivePartialLights,
        fullLights: archiveFullLights,
      },
    };
  });
}

async function testScrollFirstSequences(cdp, results, screenshots, label, mobile, language) {
  const expectedProjectPanelIds = expectedProjects.map((project) => `project-feature-${project.id}`);
  const expectedAutomationPanelIds = expectedProjects.map((project) => `automation-system-${project.id}`);
  await testScrollMotionSystem(cdp, results, screenshots, label, mobile, language);
  await attempt(results, `${label}:project-feature-wheel-scroll-sequence-${language}`, async () => {
    const outcome = await exerciseWheelSequence(cdp, 'project-feature', '[data-project-feature-panel]', expectedProjectPanelIds, mobile);
    const expectedHint = contentContract.expectations[language].projectSequenceHint;
    assert(outcome.lang === language, `project scroll sequence ran in wrong language: expected ${language}, got ${outcome.lang}`);
    assert(outcome.hintText.includes(expectedHint), `project scroll sequence missing ${language} scroll-first hint`);
    assert(outcome.missingVisible.length === 0, `wheel/scroll did not reveal every project feature panel in ${language}: missing=${JSON.stringify(outcome.missingVisible)}, samples=${JSON.stringify(outcome.samples)}`);
    assert(outcome.missingActivated.length === 0, `wheel/scroll did not activate every project feature panel in ${language}: missing=${JSON.stringify(outcome.missingActivated)}, samples=${JSON.stringify(outcome.samples)}`);
    assertResponsiveSafety(await snapshot(cdp));
    await capture(screenshots, cdp, `${label}-${language}-project-scroll-sequence`);
    return { panels: outcome.visible.length, activated: outcome.activated.length };
  });

  await attempt(results, `${label}:automation-wheel-scroll-sequence-${language}`, async () => {
    const outcome = await exerciseWheelSequence(cdp, 'automation', '[data-automation-system-panel]', expectedAutomationPanelIds, mobile);
    const expectedHint = contentContract.expectations[language].automationSequenceHint;
    assert(outcome.lang === language, `automation scroll sequence ran in wrong language: expected ${language}, got ${outcome.lang}`);
    assert(outcome.hintText.includes(expectedHint), `automation scroll sequence missing ${language} scroll-first hint`);
    assert(outcome.missingVisible.length === 0, `wheel/scroll did not reveal every automation flow in ${language}: missing=${JSON.stringify(outcome.missingVisible)}, samples=${JSON.stringify(outcome.samples)}`);
    assert(outcome.missingActivated.length === 0, `wheel/scroll did not activate every automation flow in ${language}: missing=${JSON.stringify(outcome.missingActivated)}, samples=${JSON.stringify(outcome.samples)}`);
    assertResponsiveSafety(await snapshot(cdp));
    await capture(screenshots, cdp, `${label}-${language}-automation-scroll-sequence`);
    return { panels: outcome.visible.length, activated: outcome.activated.length, missingVisible: outcome.missingVisible, missingActivated: outcome.missingActivated };
  });
}


async function testWheelSequenceSmoke(cdp, results, screenshots, label, mobile, language = 'vi') {
  const expectedProjectPanelIds = expectedProjects.map((project) => `project-feature-${project.id}`);
  const expectedAutomationPanelIds = expectedProjects.map((project) => `automation-system-${project.id}`);
  await attempt(results, `${label}:project-feature-wheel-smoke-${language}`, async () => {
    const outcome = await exerciseWheelSequence(cdp, 'project-feature', '[data-project-feature-panel]', expectedProjectPanelIds, mobile);
    assert(outcome.lang === language, `project wheel smoke ran in wrong language: expected ${language}, got ${outcome.lang}`);
    assert(outcome.missingVisible.length === 0, `project wheel smoke did not reveal 6/6 feature panels in ${language}: missing=${JSON.stringify(outcome.missingVisible)}`);
    assert(outcome.missingActivated.length === 0, `project wheel smoke did not activate 6/6 feature panels in ${language}: missing=${JSON.stringify(outcome.missingActivated)}, samples=${JSON.stringify(outcome.samples)}`);
    assertResponsiveSafety(await snapshot(cdp));
    await capture(screenshots, cdp, `${label}-${language}-project-wheel-smoke`);
    return { panels: outcome.visible.length, activated: outcome.activated.length };
  });
  await attempt(results, `${label}:automation-wheel-smoke-${language}`, async () => {
    const outcome = await exerciseWheelSequence(cdp, 'automation', '[data-automation-system-panel]', expectedAutomationPanelIds, mobile);
    assert(outcome.lang === language, `automation wheel smoke ran in wrong language: expected ${language}, got ${outcome.lang}`);
    assert(outcome.missingVisible.length === 0, `automation wheel smoke did not reveal 6/6 flows in ${language}: missing=${JSON.stringify(outcome.missingVisible)}`);
    assert(outcome.missingActivated.length === 0, `automation wheel smoke did not activate 6/6 flows in ${language}: missing=${JSON.stringify(outcome.missingActivated)}, samples=${JSON.stringify(outcome.samples)}`);
    assertResponsiveSafety(await snapshot(cdp));
    await capture(screenshots, cdp, `${label}-${language}-automation-wheel-smoke`);
    return { panels: outcome.visible.length, activated: outcome.activated.length };
  });
}


async function testAutomationScanlineSequenceFix(cdp, results, screenshots, label) {
  await attempt(results, `${label}:fix-automation-scanline-semantic-sequence`, async () => {
    await evaluate(cdp, `(() => { document.getElementById('automation-system-control-desk')?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); return true; })()`);
    await sleep(900);
    const audit = await evaluate(cdp, `(() => {
      const number = (value) => Math.round(value * 1000) / 1000;
      const panel = document.getElementById('automation-system-control-desk');
      const nodes = panel ? [...panel.querySelectorAll('.automation-node')].map((element) => {
        const pseudo = getComputedStyle(element, '::after');
        const role = element.className.includes('automation-node--input') ? 'input' : element.className.includes('automation-node--process') ? 'process' : element.className.includes('automation-node--output') ? 'output' : 'unknown';
        return {
          role,
          className: String(element.className),
          animationName: pseudo.animationName,
          animationDuration: pseudo.animationDuration,
          animationDelay: pseudo.animationDelay,
          delaySeconds: Number.parseFloat(pseudo.animationDelay) || 0,
          opacity: number(Number.parseFloat(pseudo.opacity) || 0),
        };
      }) : [];
      return { panelExists: Boolean(panel), active: Boolean(panel?.hasAttribute('data-active')), nodes };
    })()`);
    assert(audit.panelExists && audit.active, `control-desk automation panel is missing or not scroll-active for scanline measurement: ${JSON.stringify(audit)}`);
    for (const [role, expectedDelay] of [['input', 0], ['process', 0.35], ['output', 0.7]]) {
      const node = audit.nodes.find((item) => item.role === role);
      assert(node, `automation scanline ${role} node missing: ${JSON.stringify(audit.nodes)}`);
      assert(String(node.animationName).includes('artifact-scanline') && Number.parseFloat(node.animationDuration) > 0, `automation scanline ${role} is not animated: ${JSON.stringify(node)}`);
      assert(Math.abs(node.delaySeconds - expectedDelay) <= 0.04, `automation scanline ${role} delay ${node.delaySeconds}s, expected ${expectedDelay}s`);
    }
    const ordered = ['input', 'process', 'output'].map((role) => audit.nodes.find((item) => item.role === role)?.delaySeconds ?? -1);
    assert(ordered[0] < ordered[1] && ordered[1] < ordered[2], `automation scanline sequence is not input→process→output: ${JSON.stringify(ordered)}`);
    await capture(screenshots, cdp, `${label}-fix-automation-scanline`);
    return { delays: ordered, nodes: audit.nodes };
  });
}

async function testSystemsArchiveFitFix(cdp, results, screenshots, label) {
  await attempt(results, `${label}:fix-systems-archive-viewport-fit`, async () => {
    const measure = await scrollViewportFitTarget(cdp, 'systems', 'start');
    const problems = validateStaticChapterFit(measure, 'systems');
    assert(problems.length === 0, problems.join(' | '));
    const row6 = measure.systems.rows.find((row) => row.index === 5) ?? measure.systems.rows.at(-1);
    const detailTop = measure.systems.command?.top ?? measure.systems.detail?.top;
    const commandBottom = measure.systems.command?.bottom ?? measure.systems.detail?.bottom;
    const evidence = {
      row6Bottom: row6?.rect?.bottom ?? null,
      detailTop: detailTop ?? null,
      rowGap: detailTop != null && row6?.rect ? Math.round((detailTop - row6.rect.bottom) * 100) / 100 : null,
      commandBottom: commandBottom ?? null,
      usableBottom: measure.usable?.bottom ?? null,
      bottomMargin: commandBottom != null && measure.usable ? Math.round((measure.usable.bottom - commandBottom) * 100) / 100 : null,
      usable: measure.usable,
    };
    assert(evidence.rowGap == null || evidence.rowGap > 2, `archive row 6 is still too close/overlapped by the detail command: ${JSON.stringify(evidence)}`);
    assert(evidence.bottomMargin == null || evidence.bottomMargin >= 2, `archive detail command still runs beneath the bottom HUD: ${JSON.stringify(evidence)}`);
    await capture(screenshots, cdp, `${label}-fix-systems-archive-fit`);
    return evidence;
  });
}

async function testMobileArchiveHudFix(cdp, results, screenshots, label) {
  await attempt(results, `${label}:fix-mobile-archive-rows-inside-huds-en`, async () => {
    await evaluate(cdp, `window.localStorage.setItem('portfolio-language', 'en')`);
    const englishUrl = new URL(appUrl);
    englishUrl.searchParams.set('fix-mobile-archive-en', String(Date.now()));
    await navigate(cdp, englishUrl.toString());
    await waitForCinematicShell(cdp, 11000);
    await sleep(360);
    await dismissIntroIfPresent(cdp);
    assert((await evaluate(cdp, 'document.documentElement.lang')) === 'en', 'mobile archive verification did not reload in English');
    await scrollToChapter(cdp, 'systems');
    await evaluate(cdp, `(() => {
      const chapter = document.getElementById('systems');
      const rect = chapter.getBoundingClientRect();
      window.scrollTo({ top: rect.top + window.scrollY + rect.height - window.innerHeight + 2, behavior: 'instant' });
    })()`);
    await sleep(360);
    const archiveEnd = await measureChapterArrivalComposition(cdp, 'systems');
    const tailRows = archiveEnd.rows.slice(-2);
    const failures = tailRows.filter((row) => !row.rect || row.rect.top < archiveEnd.hudTop.bottom - 1 || row.rect.bottom > archiveEnd.hudBottom.top - 2 || row.rect.height < 40);
    assert(archiveEnd.rows.length === expectedProjects.length, `mobile archive row count mismatch after fix: ${archiveEnd.rows.length}`);
    assert(failures.length === 0, `mobile archive rows are not inside HUD clearance after fix: ${JSON.stringify({ failures, rows: archiveEnd.rows, hudTop: archiveEnd.hudTop, hudBottom: archiveEnd.hudBottom })}`);
    await capture(screenshots, cdp, `${label}-fix-mobile-archive-hud`);
    return {
      tailRows: tailRows.map((row) => ({ name: row.name, rect: row.rect })),
      hudTop: archiveEnd.hudTop,
      hudBottom: archiveEnd.hudBottom,
    };
  });
}

async function runFixVerificationViewport({ label, width, height, mobile, scanline = false, archiveFit = false, mobileArchive = false, wheel = false }) {
  const pointerSettings = mobile
    ? 'primaryHoverType=1,availableHoverTypes=1,primaryPointerType=2,availablePointerTypes=2'
    : 'primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
  const browser = await launchChromium({ name: `${label}-fix-verification`, tmpDir, width, height, extraArgs: ['--use-angle=gl', `--blink-settings=${pointerSettings}`] });
  const results = [];
  const screenshots = [];
  const info = { label, width, height, mobile, targeted: 'fix-verification', browserVersion: browser.browserVersion };
  const observations = createObservations(browser.cdp);
  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, width, height, mobile);
    await navigate(browser.cdp, appUrl);
    await waitForCinematicShell(browser.cdp, mobile ? 11000 : 13000);
    await sleep(320);
    await dismissIntroIfPresent(browser.cdp);
    if (scanline) await testAutomationScanlineSequenceFix(browser.cdp, results, screenshots, label);
    if (archiveFit) await testSystemsArchiveFitFix(browser.cdp, results, screenshots, label);
    if (mobileArchive) await testMobileArchiveHudFix(browser.cdp, results, screenshots, label);
    if (wheel) {
      await evaluate(browser.cdp, `window.localStorage.setItem('portfolio-language', 'vi')`);
      const vietnameseUrl = new URL(appUrl);
      vietnameseUrl.searchParams.set('fix-wheel-language', `vi-${Date.now()}`);
      await navigate(browser.cdp, vietnameseUrl.toString());
      await waitForCinematicShell(browser.cdp, mobile ? 11000 : 13000);
      await sleep(360);
      await dismissIntroIfPresent(browser.cdp);
      await testWheelSequenceSmoke(browser.cdp, results, screenshots, label, mobile, 'vi');
      await evaluate(browser.cdp, `window.localStorage.setItem('portfolio-language', 'en')`);
      const englishUrl = new URL(appUrl);
      englishUrl.searchParams.set('fix-wheel-language', `en-${Date.now()}`);
      await navigate(browser.cdp, englishUrl.toString());
      await waitForCinematicShell(browser.cdp, mobile ? 11000 : 13000);
      await sleep(360);
      await dismissIntroIfPresent(browser.cdp);
      await testWheelSequenceSmoke(browser.cdp, results, screenshots, label, mobile, 'en');
    }
    info.final = await snapshot(browser.cdp);
  } catch (error) {
    record(results, `${label}:fix-verification-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.performanceMetrics = await collectPerformanceMetrics(browser.cdp);
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1400);
    await browser.close();
  }
  return { info, results, screenshots };
}

const radiusAuditExpression = String.raw`(() => {
  const groups = {
    hero: ['.film-hero-copy a[data-cursor]', '.hero-tech-track li'],
    feature: ['.feature-controls button', '[data-project-feature-panel]', '.feature-machine-strip li'],
    automation: ['.automation-system-tabs button', '[data-automation-system-panel]', '.automation-node', '.automation-chain li'],
    archive: ['.archive-row', '.system-archive__detail', '.archive-action'],
    contact: ['.contact-links a', '.contact-links .contact-copy', '.about-return'],
    dialog: ['dialog.film-dialog', '.film-dialog .film-button', '.film-dialog .film-step-button'],
    menu: ['.film-hud-menu-button', '.film-hud-nav a', '.film-hud-mobile-menu', '.language-toggle', '.language-toggle button'],
    fallback: ['.fallback-console', '.fallback-window', '.fallback-node', '.static-hero__console', '.static-nav a', '.static-machine-steps li'],
  };
  const entries = [];
  for (const [group, selectors] of Object.entries(groups)) {
    for (const selector of selectors) {
      const measurements = [...document.querySelectorAll(selector)].map((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          width: rect.width,
          height: rect.height,
          display: style.display,
          visibility: style.visibility,
          opacity: Number(style.opacity),
          radius: Number.parseFloat(style.borderTopLeftRadius) || 0,
          radiusText: style.borderTopLeftRadius,
          text: (element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 70),
        };
      }).filter((item) => item.width > 0 && item.height > 0 && item.display !== 'none' && item.visibility !== 'hidden').slice(0, 5);
      entries.push({
        group,
        selector,
        count: measurements.length,
        minRadius: measurements.length ? Math.min(...measurements.map((item) => item.radius)) : null,
        radii: measurements.map((item) => item.radiusText).slice(0, 4),
        samples: measurements.map((item) => item.text).slice(0, 3),
      });
    }
  }
  return entries;
})()`;

function radiusAuditProblems(audit, requiredGroups) {
  const missing = [];
  const sharp = [];
  for (const group of requiredGroups) {
    if (!audit.some((entry) => entry.group === group && entry.count > 0)) missing.push(group);
  }
  for (const entry of audit) {
    if (entry.count > 0 && entry.minRadius < 5.5) {
      sharp.push({ group: entry.group, selector: entry.selector, minRadius: entry.minRadius, radii: entry.radii, samples: entry.samples });
    }
  }
  return { missing, sharp };
}

async function measureInteractiveRadiusAudit(cdp) {
  await scrollToChapter(cdp, 'project-feature');
  await clickCenteredSelector(cdp, '[data-project-feature-panel] .feature-machine-band .film-button', 0);
  await sleep(380);
  const audit = await evaluate(cdp, radiusAuditExpression);
  await pressKey(cdp, 'Escape');
  await sleep(220);
  return audit;
}

async function testSoftGeometryContract(cdp, results, label, mode) {
  await attempt(results, `${label}:soft-radius-geometry-contract`, async () => {
    const audit = mode === 'cinematic' ? await measureInteractiveRadiusAudit(cdp) : await evaluate(cdp, radiusAuditExpression);
    const requiredGroups = mode === 'cinematic'
      ? ['hero', 'feature', 'automation', 'archive', 'contact', 'dialog', 'menu']
      : ['fallback', 'archive', 'contact', 'menu'];
    const problems = radiusAuditProblems(audit, requiredGroups);
    assert(problems.missing.length === 0, `radius audit missing required ${mode} groups: ${JSON.stringify(problems.missing)}`);
    assert(problems.sharp.length === 0, `sharp square controls/panels remain in ${mode}: ${JSON.stringify(problems.sharp.slice(0, 12))}`);
    return {
      measuredSelectors: audit.filter((entry) => entry.count > 0).length,
      minimumRadius: Math.min(...audit.filter((entry) => entry.count > 0).map((entry) => entry.minRadius)),
      groups: [...new Set(audit.filter((entry) => entry.count > 0).map((entry) => entry.group))],
    };
  });
}

const builderStatementCopy = {
  vi: {
    hero: contentContract.expectations.vi.heroStatement,
    contact: contentContract.expectations.vi.positioning,
  },
  en: {
    hero: contentContract.expectations.en.heroStatement,
    contact: contentContract.expectations.en.positioning,
  },
};
async function testBuilderStatementInteractive(cdp, results, label, language) {
  await attempt(results, `${label}:builder-statement-hero-contact-${language}`, async () => {
    const state = await evaluate(cdp, `(() => {
      const norm = (value) => (value ?? '').replace(/\\s+/g, ' ').trim();
      return {
        lang: document.documentElement.lang,
        hero: norm(document.querySelector('[data-cinematic-chapter="hero"]')?.innerText),
        contact: norm(document.querySelector('[data-cinematic-chapter="contact"]')?.innerText),
        body: norm(document.body.innerText),
      };
    })()`);
    const expected = builderStatementCopy[language];
    assert(state.lang === language, `builder statement audit ran in wrong language: expected ${language}, got ${state.lang}`);
    assert(state.hero.includes(expected.hero), `${language} hero does not use the builder statement: ${JSON.stringify(state.hero.slice(0, 520))}`);
    assert(state.contact.includes(expected.contact), `${language} contact does not use the builder positioning statement: ${JSON.stringify(state.contact.slice(0, 620))}`);
    assert(!state.body.includes('Frontend Developer'), `${language} interactive experience still contains the retired Frontend Developer role line`);
    return { lang: state.lang, heroNeedle: expected.hero, contactNeedle: expected.contact };
  });
}

async function testEnglishIntroBuilderStatement(cdp, results, label) {
  await attempt(results, `${label}:english-intro-builder-statement`, async () => {
    const restartToken = `english-builder-intro-${Date.now()}`;
    const introUrl = new URL(appUrl);
    introUrl.searchParams.set('restart', restartToken);
    await navigate(cdp, introUrl.href);
    await waitFor(
      cdp,
      `location.search.includes(${JSON.stringify(restartToken)}) && Boolean(document.querySelector('[data-intro-scene]'))`,
      'fresh English intro',
      5000,
    );
    await waitFor(
      cdp,
      `document.querySelector('[data-intro-scene]')?.getAttribute('data-intro-scene') === 'handoff'`,
      'English intro handoff scene',
      introContract.durationMs + 1700,
    );
    const state = await evaluate(cdp, `(() => ({
      lang: document.documentElement.lang,
      handoff: (document.querySelector('.intro-handoff')?.innerText ?? '').replace(/\\s+/g, ' ').trim(),
    }))()`);
    assert(state.lang === 'en', `English intro audit ran in wrong language: ${state.lang}`);
    assert(state.handoff.includes(builderStatementCopy.en.hero) && !state.handoff.includes('Frontend Developer'), `English intro handoff does not use the builder statement: ${JSON.stringify(state.handoff)}`);
    await sleep(1350);
    return { handoff: state.handoff };
  });
}

async function testAutomationObservatoryContract(cdp, results, screenshots, label) {
  await attempt(results, `${label}:automation-observatory-contract`, async () => {
    await scrollToChapter(cdp, 'automation');
    let state = await richnessState(cdp);
    assert(state.automation.tabCount === expectedProjects.length, `automation observatory exposes ${state.automation.tabCount} direct system shortcuts, not six`);
    assert(state.automation.selectedCount === 1 && state.automation.selectedIndex === 0, `automation observatory initial tab selection invalid: ${JSON.stringify(state.automation.tabs)}`);
    assert(state.automation.flowNodeCount === 3, `automation observatory flow expected input/process/output cards, got ${state.automation.flowNodeCount}`);
    assert(state.automation.chainCount === 3, `automation observatory selected machine chain expected three steps, got ${state.automation.chainCount}`);
    assert(state.automation.caption.includes(state.automation.selectedName), `automation caption does not name the selected system: ${JSON.stringify(state.automation)}`);
    assert(state.automation.nodeEnergyAnimation === 'node-energy' && state.automation.nodeScanAnimation === 'artifact-scanline', `automation energy pulse/scan motion missing: ${JSON.stringify(state.automation)}`);
    const smallTabs = state.automation.tabs.filter((tab) => tab.width < 44 || tab.height < 44);
    assert(smallTabs.length === 0, `automation observatory tabs below 44×44px: ${JSON.stringify(smallTabs)}`);

    const initialName = state.automation.selectedName;
    const initialChainText = state.automation.chainText;
    await clickSelector(cdp, '.automation-system-tabs button', 3);
    await sleep(1500);
    state = await richnessState(cdp);
    assert(state.automation.selectedIndex === 3 && state.automation.selectedCount === 1, `clicking the fourth automation shortcut did not select exactly it: ${JSON.stringify(state.automation.tabs)}`);
    assert(state.automation.chainCount === 3 && (state.automation.selectedName !== initialName || state.automation.chainText !== initialChainText), `automation observatory readout did not change after shortcut selection: ${JSON.stringify(state.automation)}`);

    await evaluate(cdp, `document.querySelectorAll('.automation-system-tabs button')[3]?.focus()`);
    await sleep(80);
    await pressKey(cdp, 'ArrowRight');
    await sleep(1500);
    state = await richnessState(cdp);
    assert(state.automation.selectedIndex === 4 && state.automation.selectedCount === 1, `ArrowRight did not move automation observatory selection/focus to the next system: ${JSON.stringify(state.automation.tabs)}`);
    const snap = await snapshot(cdp);
    assertResponsiveSafety(snap);
    await capture(screenshots, cdp, `${label}-automation-observatory`);
    return { selectedIndex: state.automation.selectedIndex, selectedName: state.automation.selectedName, chainCount: state.automation.chainCount };
  });
}

async function moveMouse(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, pointerType: 'mouse' });
}

function pointerChoreographyExpression({ artifactSelector = '__missing__', controlSelector = '__missing__', controlIndex = 0, cardSelector = '__missing__' } = {}) {
  return String.raw`(() => {
    const number = (value) => Math.round(value * 100) / 100;
    const box = (element) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return { width: number(rect.width), height: number(rect.height), top: number(rect.top), left: number(rect.left), right: number(rect.right), bottom: number(rect.bottom) };
    };
    const varValue = (element, name) => element?.style.getPropertyValue(name)?.trim() ?? '';
    const numericVar = (element, name) => Number.parseFloat(varValue(element, name)) || 0;
    const artifact = document.querySelector(${JSON.stringify(artifactSelector)});
    const artifactWindow = artifact?.querySelector('.artifact-window') ?? null;
    const control = [...document.querySelectorAll(${JSON.stringify(controlSelector)})][${controlIndex}] ?? null;
    const card = document.querySelector(${JSON.stringify(cardSelector)});
    const cursor = document.querySelector('.orbital-cursor');
    const wake = document.querySelector('.orbital-cursor__wake');
    const lamp = document.querySelector('.orbital-cursor__lamp');
    const ring = document.querySelector('.orbital-cursor__ring');
    const dot = document.querySelector('.orbital-cursor__dot');
    const label = document.querySelector('.orbital-cursor__label');
    const styleOf = (element, pseudo) => element ? getComputedStyle(element, pseudo ?? null) : null;
    const inlineCount = (names) => [...document.querySelectorAll('*')].filter((element) => names.some((name) => element.style?.getPropertyValue?.(name))).length;
    return {
      media: {
        fine: matchMedia('(pointer: fine)').matches,
        coarse: matchMedia('(pointer: coarse)').matches,
        reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      },
      cursor: {
        exists: Boolean(cursor),
        display: cursor ? getComputedStyle(cursor).display : null,
        opacity: cursor ? Number.parseFloat(getComputedStyle(cursor).opacity) || 0 : 0,
        visible: cursor?.hasAttribute('data-visible') ?? false,
        active: cursor?.hasAttribute('data-active') ?? false,
        transform: cursor ? getComputedStyle(cursor).transform : null,
        angle: varValue(cursor, '--cursor-angle'),
        speed: numericVar(cursor, '--cursor-speed'),
        wakeOpacityVar: varValue(cursor, '--cursor-wake-opacity'),
        wake: wake ? { box: box(wake), opacity: Number.parseFloat(getComputedStyle(wake).opacity) || 0, display: getComputedStyle(wake).display, backgroundImage: getComputedStyle(wake).backgroundImage, children: wake.children.length } : null,
        lamp: lamp ? { box: box(lamp), opacity: Number.parseFloat(getComputedStyle(lamp).opacity) || 0, display: getComputedStyle(lamp).display, backgroundImage: getComputedStyle(lamp).backgroundImage } : null,
        ring: ring ? { box: box(ring), borderColor: getComputedStyle(ring).borderTopColor, boxShadow: getComputedStyle(ring).boxShadow } : null,
        dotColor: dot ? getComputedStyle(dot).backgroundColor : null,
        labelText: label?.textContent?.trim() ?? '',
      },
      artifact: artifact ? {
        tiltLive: artifact.hasAttribute('data-tilt-live'),
        rx: numericVar(artifact, '--tilt-rx'),
        ry: numericVar(artifact, '--tilt-ry'),
        lift: numericVar(artifact, '--tilt-lift'),
        scale: numericVar(artifact, '--tilt-scale'),
        sheenX: varValue(artifact, '--sheen-x'),
        sheenY: varValue(artifact, '--sheen-y'),
        sheenOpacityVar: varValue(artifact, '--sheen-opacity'),
        windowTransform: artifactWindow ? getComputedStyle(artifactWindow).transform : null,
        windowBorderColor: artifactWindow ? getComputedStyle(artifactWindow).borderTopColor : null,
        windowBoxShadow: artifactWindow ? getComputedStyle(artifactWindow).boxShadow : null,
        sheenOpacity: artifactWindow ? Number.parseFloat(getComputedStyle(artifactWindow, '::after').opacity) || 0 : 0,
        box: box(artifact),
      } : null,
      control: control ? {
        magnetic: control.hasAttribute('data-magnetic'),
        x: numericVar(control, '--magnet-x'),
        y: numericVar(control, '--magnet-y'),
        transform: getComputedStyle(control).transform,
        box: box(control),
      } : null,
      card: card ? {
        transform: getComputedStyle(card).transform,
        borderColor: getComputedStyle(card).borderTopColor,
        boxShadow: getComputedStyle(card).boxShadow,
        beforeOpacity: Number.parseFloat(getComputedStyle(card, '::before').opacity) || 0,
        beforeTransform: getComputedStyle(card, '::before').transform,
        arrowTransform: card.querySelector('.project-arrow') ? getComputedStyle(card.querySelector('.project-arrow')).transform : null,
      } : null,
      cleanliness: {
        magneticAttributeCount: document.querySelectorAll('[data-magnetic]').length,
        tiltLiveCount: document.querySelectorAll('[data-tilt-live]').length,
        inlineMagnetCount: inlineCount(['--magnet-x', '--magnet-y']),
        inlineTiltCount: inlineCount(['--tilt-rx', '--tilt-ry', '--tilt-lift', '--tilt-scale']),
        inlineSheenCount: inlineCount(['--sheen-x', '--sheen-y', '--sheen-opacity']),
      },
      colorEvidenceText: [
        wake ? getComputedStyle(wake).backgroundImage : '',
        lamp ? getComputedStyle(lamp).backgroundImage : '',
        ring ? getComputedStyle(ring).borderTopColor + ' ' + getComputedStyle(ring).boxShadow : '',
        dot ? getComputedStyle(dot).backgroundColor : '',
        label ? getComputedStyle(label).color + ' ' + getComputedStyle(label).backgroundColor : '',
      ].join(' | '),
    };
  })()`;
}

function pointerColorProblems(state) {
  const colors = parseCssColors(state.colorEvidenceText);
  const blueCount = colors.filter((color) => (isIceCyanLike(color) || isSteelBlueLike(color) || (rgbHue(color) >= 198 && rgbHue(color) <= 235 && color.b >= color.r + 25))).length;
  const phosphor = colors.filter(isPhosphorGreen);
  const violet = colors.filter(isNeonViolet);
  const problems = [];
  if (blueCount < 2) problems.push(`cursor/lamp colours are not recognisably ocean blue/cyan: ${state.colorEvidenceText.slice(0, 500)}`);
  if (phosphor.length > 0) problems.push(`cursor/lamp uses phosphor green: ${JSON.stringify(phosphor.slice(0, 3))}`);
  if (violet.length > 0) problems.push(`cursor/lamp uses violet/neon magenta: ${JSON.stringify(violet.slice(0, 3))}`);
  return problems;
}

async function testPointerChoreographyContract(cdp, results, screenshots, label, mobile) {
  await attempt(results, `${label}:pointer-choreography-diver-lamp-magnetic-tilt-sheen`, async () => {
    if (mobile) {
      await scrollToChapter(cdp, 'project-index');
      await moveMouse(cdp, 180, 320);
      await sleep(280);
      const state = await evaluate(cdp, pointerChoreographyExpression());
      assert(state.media.coarse && !state.media.fine, `mobile acceptance must emulate a coarse pointer: ${JSON.stringify(state.media)}`);
      assert(state.cursor.display === 'none' || (!state.cursor.visible && state.cursor.opacity === 0), `coarse/touch layout exposes the diver-lamp cursor: ${JSON.stringify(state.cursor)}`);
      assert(state.cleanliness.magneticAttributeCount === 0 && state.cleanliness.tiltLiveCount === 0 && state.cleanliness.inlineMagnetCount === 0 && state.cleanliness.inlineTiltCount === 0 && state.cleanliness.inlineSheenCount === 0, `coarse/touch layout leaks magnetic/tilt/sheen state: ${JSON.stringify(state.cleanliness)}`);
      await capture(screenshots, cdp, `${label}-pointer-coarse-clean`);
      return { mobile: true, media: state.media, cleanliness: state.cleanliness };
    }

    await scrollToChapter(cdp, 'project-index');
    await moveMouse(cdp, 24, 24);
    await sleep(260);
    const target = await evaluate(cdp, `(() => {
      const element = document.querySelector('[data-project-card] .aurora-artifact');
      if (!element) return null;
      element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top, width: rect.width, height: rect.height, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, visible: rect.width > 160 && rect.height > 100 && rect.bottom > 0 && rect.top < innerHeight };
    })()`);
    if (!target?.visible) throw new Error(`artifact tilt target is not visible in project-index: ${JSON.stringify(target)}`);
    const startX = Math.max(18, target.x - 310);
    const startY = Math.max(18, target.y - 180);
    await moveMouse(cdp, startX, startY);
    await sleep(80);
    for (let step = 1; step <= 7; step += 1) {
      await moveMouse(cdp, startX + (target.x - startX) * step / 7, startY + (target.y - startY) * step / 7);
      await sleep(34);
    }
    const pointerX = target.x + target.width * 0.17;
    const pointerY = target.y - target.height * 0.13;
    await moveMouse(cdp, pointerX, pointerY);
    await sleep(680);

    const artifactSelector = '[data-project-card] .aurora-artifact';
    const state = await evaluate(cdp, pointerChoreographyExpression({ artifactSelector, controlSelector: '.chapter-rail button', controlIndex: 4, cardSelector: '[data-project-card]' }));
    assert(state.media.fine && !state.media.coarse, `desktop acceptance must emulate a fine pointer: ${JSON.stringify(state.media)}`);
    assert(state.cursor.exists && state.cursor.visible && state.cursor.active, `diver-lamp cursor did not activate over the artifact/card: ${JSON.stringify(state.cursor)}`);
    assert(state.cursor.wake?.box?.width >= 200 && state.cursor.wake.box.height >= 80 && state.cursor.wake.opacity > 0.05 && state.cursor.wake.children === 3, `cursor wake is missing/too weak: ${JSON.stringify(state.cursor.wake)}`);
    assert(state.cursor.lamp?.box?.width >= 100 && state.cursor.lamp.box.height >= 35 && state.cursor.lamp.opacity > 0.04, `diver lamp cone is missing/too weak: ${JSON.stringify(state.cursor.lamp)}`);
    assert(state.cursor.ring?.box?.width >= 34 && state.cursor.ring.box.height >= 34, `cursor ring is not materially visible: ${JSON.stringify(state.cursor.ring)}`);
    assert(state.artifact?.tiltLive, `artifact did not enter live tilt state: ${JSON.stringify(state.artifact)}`);
    assert(Math.max(Math.abs(state.artifact.rx), Math.abs(state.artifact.ry)) > 0.25, `artifact tilt angles are not visible: rx=${state.artifact.rx}, ry=${state.artifact.ry}`);
    assert(state.artifact.lift > 0.25 || state.artifact.scale > 0.001, `artifact lift/scale response missing: ${JSON.stringify(state.artifact)}`);
    assert(state.artifact.windowTransform && state.artifact.windowTransform !== 'none', `artifact window transform is not physical: ${state.artifact.windowTransform}`);
    assert(state.artifact.sheenOpacity > 0.2 && state.artifact.sheenX.endsWith('%') && state.artifact.sheenY.endsWith('%'), `artifact sheen did not follow the pointer: ${JSON.stringify(state.artifact)}`);
    assert(state.card && state.card.beforeOpacity > 0.2 && state.card.beforeTransform !== 'none' && state.card.boxShadow !== 'none', `project card richer hover micro-interaction missing: ${JSON.stringify(state.card)}`);
    const colorProblems = pointerColorProblems(state);
    assert(colorProblems.length === 0, colorProblems.join(' | '));
    await capture(screenshots, cdp, `${label}-pointer-artifact-tilt-sheen`);

    const railTarget = await evaluate(cdp, `(() => {
      const element = [...document.querySelectorAll('.chapter-rail button')][4];
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width, height: rect.height, visible: rect.width >= 44 && rect.height >= 44 };
    })()`);
    if (!railTarget?.visible) throw new Error(`magnetic chapter-rail control is not visible: ${JSON.stringify(railTarget)}`);
    await moveMouse(cdp, Math.max(18, railTarget.x - 190), Math.max(18, railTarget.y - 110));
    await sleep(90);
    for (let step = 0; step < 6; step += 1) {
      await moveMouse(cdp, railTarget.x - 70 + step * 12, railTarget.y - 32 + step * 5);
      await sleep(30);
    }
    await moveMouse(cdp, railTarget.x + Math.min(9, railTarget.width * 0.22), railTarget.y + 1);
    await sleep(640);
    const magneticState = await evaluate(cdp, pointerChoreographyExpression({ controlSelector: '.chapter-rail button', controlIndex: 4 }));
    const magnetDistance = Math.hypot(magneticState.control?.x ?? 0, magneticState.control?.y ?? 0);
    assert(magneticState.control?.magnetic && magnetDistance > 0.15 && magnetDistance < 4.2, `magnetic control did not pull toward the pointer within the bounded range: ${JSON.stringify({ control: magneticState.control, magnetDistance })}`);
    assert((magneticState.control?.x ?? 0) > 0.05, `magnetic pull direction does not match the right-side pointer: ${JSON.stringify(magneticState.control)}`);
    assert(magneticState.control.transform !== 'none', `magnetic control computed transform missing: ${JSON.stringify(magneticState.control)}`);
    await capture(screenshots, cdp, `${label}-pointer-magnetic-control`);

    await moveMouse(cdp, Math.max(18, railTarget.x - 230), Math.min(880, railTarget.y + 170));
    await sleep(1050);
    const released = await evaluate(cdp, pointerChoreographyExpression({ controlSelector: '.chapter-rail button', controlIndex: 4 }));
    const releasedDistance = Math.hypot(released.control?.x ?? 0, released.control?.y ?? 0);
    assert(!released.control?.magnetic || releasedDistance < 0.05, `magnetic control does not release cleanly after the pointer leaves: ${JSON.stringify(released.control)}`);

    return {
      wake: { width: state.cursor.wake.box.width, height: state.cursor.wake.box.height, opacity: state.cursor.wake.opacity },
      lamp: { width: state.cursor.lamp.box.width, height: state.cursor.lamp.box.height, opacity: state.cursor.lamp.opacity },
      tilt: { rx: state.artifact.rx, ry: state.artifact.ry, lift: state.artifact.lift, scale: state.artifact.scale, sheenOpacity: state.artifact.sheenOpacity, sheenX: state.artifact.sheenX, sheenY: state.artifact.sheenY },
      magnetic: { x: magneticState.control.x, y: magneticState.control.y, distance: magnetDistance, releasedDistance },
      oceanColors: 'blue/cyan evidence passed with no phosphor green or violet/neon magenta',
    };
  });
}


const interiorOceanExpression = String.raw`(() => {
  const number = (value) => Math.round(value * 1000) / 1000;
  const styleOf = (element, pseudo) => element ? getComputedStyle(element, pseudo ?? null) : null;
  const animatedCount = (selector, expectedName) => [...document.querySelectorAll(selector)].filter((element) => {
    const style = getComputedStyle(element);
    return String(style.animationName).includes(expectedName) && Number.parseFloat(style.animationDuration) > 0;
  }).length;
  const rectOf = (element) => {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return { left: number(rect.left), top: number(rect.top), right: number(rect.right), bottom: number(rect.bottom), width: number(rect.width), height: number(rect.height) };
  };
  const shell = document.querySelector('[data-cinematic-shell]');
  const shellStyle = shell ? getComputedStyle(shell) : null;
  const ocean = document.querySelector('.interior-ocean');
  const oceanStyle = styleOf(ocean);
  const rays = [...document.querySelectorAll('.interior-ocean__rays i')];
  const caustics = document.querySelector('.interior-ocean__caustics');
  const heroChapter = document.querySelector('.film-chapter--hero');
  const heroAfter = styleOf(heroChapter, '::after');
  const orbit = document.querySelector('.hero-orbit, .film-hero-orbit');
  const wordmark = document.querySelector('.daniel-wordmark');
  const observatory = document.querySelector('.hero-observatory');
  const stage = document.querySelector('.hero-instrument-stage');
  const scan = document.querySelector('.hero-scan-sweep');
  const actionRow = document.querySelector('.hero-action-row');
  const viewWork = document.querySelector('.hero-view-work');
  const actionMeta = document.querySelector('.hero-action-meta');
  const inlineVar = (name) => shell?.style.getPropertyValue(name)?.trim() ?? '';
  const computedVar = (name) => shellStyle?.getPropertyValue(name)?.trim() ?? '';
  return {
    media: {
      fine: matchMedia('(pointer: fine)').matches,
      coarse: matchMedia('(pointer: coarse)').matches,
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    },
    booting: Boolean(shell?.hasAttribute('data-booting')),
    shellVars: {
      inlineX: inlineVar('--pointer-x-percent'),
      inlineY: inlineVar('--pointer-y-percent'),
      inlineEnergy: inlineVar('--pointer-energy'),
      computedX: computedVar('--pointer-x-percent'),
      computedY: computedVar('--pointer-y-percent'),
      computedEnergy: computedVar('--pointer-energy'),
    },
    pointerInlineCount: ['--pointer-x-percent', '--pointer-y-percent', '--pointer-energy'].filter((name) => inlineVar(name)).length,
    magneticAttributeCount: document.querySelectorAll('[data-magnetic]').length,
    tiltLiveCount: document.querySelectorAll('[data-tilt-live]').length,
    motionInstrumentedPanelCount: [...document.querySelectorAll('[data-motion-panel]')].filter((element) => element.style.getPropertyValue('--motion-enter')).length,
    cursor: {
      exists: Boolean(document.querySelector('.orbital-cursor')),
      display: document.querySelector('.orbital-cursor') ? getComputedStyle(document.querySelector('.orbital-cursor')).display : null,
      opacity: document.querySelector('.orbital-cursor') ? Number.parseFloat(getComputedStyle(document.querySelector('.orbital-cursor')).opacity) || 0 : 0,
      visible: Boolean(document.querySelector('.orbital-cursor')?.hasAttribute('data-visible')),
    },
    interior: {
      count: document.querySelectorAll('.interior-ocean').length,
      ariaHidden: ocean?.getAttribute('aria-hidden') ?? null,
      opacity: oceanStyle ? Number.parseFloat(oceanStyle.opacity) || 0 : 0,
      zIndex: oceanStyle?.zIndex ?? null,
      pointerEvents: oceanStyle?.pointerEvents ?? null,
      mixBlendMode: oceanStyle?.mixBlendMode ?? null,
      depthBackground: styleOf(document.querySelector('.interior-ocean__depth'))?.backgroundImage ?? '',
      rayCount: rays.length,
      rayAnimatedCount: animatedCount('.interior-ocean__rays i', 'interior-ray-breathe'),
      rayOpacities: rays.map((element) => number(Number.parseFloat(getComputedStyle(element).opacity) || 0)),
      rayDurations: rays.map((element) => getComputedStyle(element).animationDuration),
      causticCount: document.querySelectorAll('.interior-ocean__caustics').length,
      causticAnimation: caustics ? getComputedStyle(caustics).animationName : null,
      causticDuration: caustics ? getComputedStyle(caustics).animationDuration : null,
      causticOpacity: caustics ? Number.parseFloat(getComputedStyle(caustics).opacity) || 0 : 0,
      snowCount: document.querySelectorAll('.interior-ocean__snow i').length,
      snowAnimatedCount: animatedCount('.interior-ocean__snow i', 'interior-snow-drift'),
      biolumeCount: document.querySelectorAll('.interior-ocean__biolume i').length,
      biolumeAnimatedCount: animatedCount('.interior-ocean__biolume i', 'interior-biolume-pulse'),
    },
    hero: {
      afterBackground: heroAfter?.backgroundImage ?? '',
      afterOpacity: heroAfter ? Number.parseFloat(heroAfter.opacity) || 0 : 0,
      orbitTransform: orbit ? getComputedStyle(orbit).transform : null,
      orbitFilter: orbit ? getComputedStyle(orbit).filter : null,
      wordmarkTextShadow: wordmark ? getComputedStyle(wordmark).textShadow : null,
      observatory: {
        exists: Boolean(observatory),
        ariaHidden: observatory?.getAttribute('aria-hidden') ?? null,
        pointerEvents: observatory ? getComputedStyle(observatory).pointerEvents : null,
        rect: rectOf(observatory),
        stageRect: rectOf(stage),
        stageTransform: stage ? getComputedStyle(stage).transform : null,
        stageFilter: stage ? getComputedStyle(stage).filter : null,
        canvasCount: observatory?.querySelectorAll('canvas').length ?? 0,
        godrayCount: document.querySelectorAll('.hero-godrays i').length,
        godrayAnimatedCount: animatedCount('.hero-godrays i', 'hero-ray-breathe'),
        ringCount: document.querySelectorAll('.hero-orbit-ring').length,
        ringAnimatedCount: [...document.querySelectorAll('.hero-orbit-ring')].filter((element) => String(getComputedStyle(element).animationName).includes('hero-ring-spin') && Number.parseFloat(getComputedStyle(element).animationDuration) > 0).length,
        scanAnimation: scan ? getComputedStyle(scan).animationName : null,
        scanDuration: scan ? getComputedStyle(scan).animationDuration : null,
        satelliteCount: document.querySelectorAll('.hero-satellites i').length,
        satelliteAnimatedCount: animatedCount('.hero-satellites i', 'hero-satellite-orbit'),
        snowCount: document.querySelectorAll('.hero-marine-snow i').length,
        snowAnimatedCount: animatedCount('.hero-marine-snow i', 'hero-snow-drift'),
        glowAnimation: document.querySelector('.hero-instrument-glow') ? getComputedStyle(document.querySelector('.hero-instrument-glow')).animationName : null,
        actionRow: rectOf(actionRow),
        viewWork: { rect: rectOf(viewWork), text: viewWork?.textContent?.replace(/\s+/g, ' ').trim() ?? '' },
        actionMeta: { rect: rectOf(actionMeta), text: actionMeta?.textContent?.replace(/\s+/g, ' ').trim() ?? '' },
        viewport: { width: window.innerWidth, height: window.innerHeight },
      },
    },
    automationPackets: {
      count: document.querySelectorAll('.automation-flow-cards__current i').length,
      animatedCount: animatedCount('.automation-flow-cards__current i', 'automation-packet-flow'),
    },
  };
})()`;

function percentValue(value) {
  return Number.parseFloat(String(value).replace('%', '')) || 0;
}

function assertHeroObservatoryContract(hero, mobile, context) {
  const observatory = hero?.observatory;
  assert(observatory?.exists, `${context} hero observatory layer missing`);
  assert(observatory.ariaHidden === 'true' && observatory.pointerEvents === 'none', `${context} hero observatory must be decorative/non-interactive: ${JSON.stringify(observatory)}`);
  assert(observatory.canvasCount >= 1, `${context} hero observatory WebGL instrument canvas missing: ${JSON.stringify(observatory)}`);
  assert(observatory.godrayCount >= 3 && observatory.godrayAnimatedCount >= 3, `${context} hero god rays missing/not animated: ${JSON.stringify(observatory)}`);
  assert(observatory.ringCount >= 3 && observatory.ringAnimatedCount >= 3, `${context} layered hero orbit rings missing/not animated: rings=${observatory.ringAnimatedCount}/${observatory.ringCount}`);
  assert(String(observatory.scanAnimation).includes('hero-scan-rotate') && Number.parseFloat(observatory.scanDuration) > 0, `${context} hero scan sweep missing/not animated: ${JSON.stringify(observatory)}`);
  assert(observatory.satelliteCount >= 12 && observatory.satelliteAnimatedCount >= 12, `${context} hero satellite constellation incomplete/not animated: ${observatory.satelliteAnimatedCount}/${observatory.satelliteCount}`);
  assert(observatory.snowCount >= 24 && observatory.snowAnimatedCount >= 24, `${context} hero marine snow incomplete/not animated: ${observatory.snowAnimatedCount}/${observatory.snowCount}`);
  assert(String(observatory.glowAnimation).includes('hero-core-breathe'), `${context} hero core glow is not breathing: ${observatory.glowAnimation}`);
  const rect = observatory.rect;
  const stage = observatory.stageRect;
  const viewport = observatory.viewport ?? rect;
  assert(rect?.width > 300 && rect?.height > 300 && stage?.width > 300 && stage?.height > 300, `${context} hero observatory/stage geometry missing: ${JSON.stringify(observatory)}`);
  const centerX = stage.left + stage.width / 2;
  const centerY = stage.top + stage.height / 2;
  if (mobile) {
    assert(centerX > viewport.width * 0.35 && centerX < viewport.width * 0.65 && centerY < viewport.height * 0.5, `${context} mobile hero observatory is not centered in the upper composition: ${JSON.stringify({ viewport, stage, centerX, centerY })}`);
  } else {
    assert(centerX > viewport.width * 0.55 && stage.width >= 500, `${context} desktop hero observatory is not a substantial right-side instrument: ${JSON.stringify({ viewport, stage, centerX })}`);
  }
  const action = observatory.viewWork;
  const meta = observatory.actionMeta;
  assert(action?.rect && action.rect.width >= 120 && action.rect.height >= 44 && action.rect.left >= -2 && action.rect.right <= viewport.width + 2 && action.rect.bottom <= viewport.height + 2, `${context} integrated hero CTA is missing/below 44px/out of frame: ${JSON.stringify({ action, viewport })}`);
  assert(meta?.text.length > 4 && meta.rect && meta.rect.height >= 28, `${context} integrated hero CTA system-count meta missing: ${JSON.stringify(meta)}`);
}

async function testInteriorOceanContract(cdp, results, screenshots, label, mobile) {
  await attempt(results, `${label}:interior-ocean-pointer-hero-gating-contract`, async () => {
    await scrollToChapter(cdp, 'hero');
    await sleep(mobile ? 420 : 680);
    const ambient = await evaluate(cdp, interiorOceanExpression);
    assert(!ambient.booting, `interior ocean measurement ran while the intro was still booting: ${JSON.stringify(ambient)}`);

    if (mobile) {
      await moveMouse(cdp, 180, 300);
      await sleep(260);
      const touchState = await evaluate(cdp, interiorOceanExpression);
      assert(touchState.media.coarse && !touchState.media.fine, `touch acceptance must emulate coarse pointer media: ${JSON.stringify(touchState.media)}`);
      assert(touchState.pointerInlineCount === 0, `touch/coarse leaks pointer-reactive hero shell variables: ${JSON.stringify(touchState.shellVars)}`);
      assert(touchState.magneticAttributeCount === 0 && touchState.tiltLiveCount === 0, `touch/coarse leaks magnetic or tilt state: ${JSON.stringify(touchState)}`);
      assert(touchState.cursor.display === 'none' || (!touchState.cursor.visible && touchState.cursor.opacity === 0), `touch/coarse exposes the pointer lamp cursor: ${JSON.stringify(touchState.cursor)}`);
      assert(touchState.interior.count === 1 && touchState.interior.opacity > 0.12, `passive post-intro ocean ambience missing on touch (pointer effects must remain off): ${JSON.stringify(touchState.interior)}`);
      assertHeroObservatoryContract(touchState.hero, true, `${label} touch`);
      await capture(screenshots, cdp, `${label}-interior-ocean-touch-passive-pointer-clean`);
      return {
        mobile: true,
        media: touchState.media,
        pointerInlineCount: touchState.pointerInlineCount,
        magneticAttributeCount: touchState.magneticAttributeCount,
        tiltLiveCount: touchState.tiltLiveCount,
        passiveAmbient: { opacity: touchState.interior.opacity, rays: touchState.interior.rayCount, snow: touchState.interior.snowCount },
      };
    }

    assert(ambient.media.fine && !ambient.media.coarse, `desktop 1440 acceptance must emulate fine pointer media: ${JSON.stringify(ambient.media)}`);
    assert(ambient.interior.count === 1 && ambient.interior.ariaHidden === 'true' && ambient.interior.pointerEvents === 'none', `interior ocean layer missing or interactive/accessible in the wrong way: ${JSON.stringify(ambient.interior)}`);
    assert(ambient.interior.opacity >= 0.25, `post-intro interior ocean is not materially visible after the intro: opacity=${ambient.interior.opacity}`);
    assert(ambient.interior.rayCount >= 3 && ambient.interior.rayAnimatedCount >= 3, `god-ray layer missing/not animated: ${JSON.stringify(ambient.interior)}`);
    assert(ambient.interior.causticCount === 1 && String(ambient.interior.causticAnimation).includes('interior-caustic-drift') && Number.parseFloat(ambient.interior.causticDuration) > 0, `caustic layer missing/not animated: ${JSON.stringify(ambient.interior)}`);
    assert(ambient.interior.snowCount >= 24 && ambient.interior.snowAnimatedCount >= 24, `marine snow field missing/not animated: ${JSON.stringify(ambient.interior)}`);
    assert(ambient.interior.biolumeCount >= 12 && ambient.interior.biolumeAnimatedCount >= 12, `bioluminescent depth motes missing/not animated: ${JSON.stringify(ambient.interior)}`);
    assert(ambient.interior.depthBackground.includes('radial-gradient') && ambient.interior.depthBackground.includes('linear-gradient'), `interior depth backdrop is not layered: ${ambient.interior.depthBackground.slice(0, 240)}`);
    assertHeroObservatoryContract(ambient.hero, false, `${label} desktop`);

    await moveMouse(cdp, 320, 680);
    await sleep(130);
    const first = await evaluate(cdp, interiorOceanExpression);
    await moveMouse(cdp, 1085, 230);
    await moveMouse(cdp, 1055, 255);
    await sleep(120);
    const second = await evaluate(cdp, interiorOceanExpression);
    const firstX = percentValue(first.shellVars.inlineX);
    const secondX = percentValue(second.shellVars.inlineX);
    const firstY = percentValue(first.shellVars.inlineY);
    const secondY = percentValue(second.shellVars.inlineY);
    const energy = Number.parseFloat(second.shellVars.inlineEnergy) || 0;
    assert(secondX - firstX > 24 && firstY - secondY > 24, `pointer hero variables do not track the pointer across the hero: first=${JSON.stringify(first.shellVars)} second=${JSON.stringify(second.shellVars)}`);
    assert(energy > 0.004, `pointer hero energy is not live after movement: ${JSON.stringify(second.shellVars)}`);
    assert(second.hero.afterBackground.includes('radial-gradient') && second.hero.afterOpacity > 0.5, `pointer-lit hero overlay missing: ${JSON.stringify(second.hero)}`);
    assert(second.hero.orbitTransform !== 'none' && (second.hero.orbitTransform !== first.hero.orbitTransform || second.hero.orbitFilter !== first.hero.orbitFilter || second.hero.afterBackground !== first.hero.afterBackground), `hero orbit/light does not react measurably to pointer movement: first=${JSON.stringify(first.hero)} second=${JSON.stringify(second.hero)}`);
    await capture(screenshots, cdp, `${label}-interior-ocean-pointer-reactive-hero`);
    return {
      mobile: false,
      ambient: {
        opacity: ambient.interior.opacity,
        rays: `${ambient.interior.rayAnimatedCount}/${ambient.interior.rayCount}`,
        snow: `${ambient.interior.snowAnimatedCount}/${ambient.interior.snowCount}`,
        biolume: `${ambient.interior.biolumeAnimatedCount}/${ambient.interior.biolumeCount}`,
        causticAnimation: ambient.interior.causticAnimation,
      },
      pointer: { first: first.shellVars, second: second.shellVars, energy },
      heroEvidence: { before: first.hero, after: second.hero },
    };
  });
}

async function testRichnessContract(cdp, results, info, screenshots, label, mobile) {
  await testInteriorOceanContract(cdp, results, screenshots, label, mobile);
  await attempt(results, `${label}:chapter-rail-mobile-navigation-richness`, async () => {
    await scrollToChapter(cdp, 'hero');
    const before = await richnessState(cdp);
    assert(before.rail.exists && before.rail.count === expectedChapters.length, `chapter rail exposes ${before.rail.count} buttons, not eight`);
    if (mobile) {
      assert(before.rail.display === 'none' || before.rail.visibleCount === 0, `mobile chapter rail should yield to the mobile menu, not remain visible: ${JSON.stringify(before.rail)}`);
      const menuVisible = await evaluate(cdp, `(() => {
        const button = document.querySelector('.film-hud-menu-button');
        if (!button) return false;
        const rect = button.getBoundingClientRect();
        return rect.width >= 44 && rect.height >= 44 && rect.bottom >= 0 && rect.top <= innerHeight;
      })()`);
      assert(menuVisible, 'mobile menu replacement control is missing or below 44×44px');
      return { mobileRailHidden: true, railCount: before.rail.count };
    }

    assert(before.rail.visibleCount === expectedChapters.length, `desktop chapter rail visible buttons ${before.rail.visibleCount}, not eight`);
    assert(before.rail.activeCount === 1 && before.rail.ariaCurrentCount === 1, `chapter rail must expose one active/aria-current location: ${JSON.stringify(before.rail.buttons)}`);
    const smallRailButtons = before.rail.buttons.filter((button) => button.width < 44 || button.height < 44);
    assert(smallRailButtons.length === 0, `chapter rail buttons below 44×44px: ${JSON.stringify(smallRailButtons)}`);
    assert(before.rail.buttons.every((button) => (button.label ?? '').length > 3), `chapter rail has missing or empty destination labels: ${JSON.stringify(before.rail.buttons.map((button) => button.label))}`);
    await clickSelector(cdp, '.chapter-rail button', expectedChapters.length - 1, { scrollIntoView: false });
    await sleep(620);
    const after = await snapshot(cdp);
    assert(after.hash === '#contact', `chapter rail contact activation did not route to #contact: hash=${after.hash}`);
    assert(after.activeChapter?.key === 'contact', `chapter rail contact activation did not make contact active: ${after.activeChapter?.key}`);
    assertResponsiveSafety(after);
    await capture(screenshots, cdp, `${label}-chapter-rail-contact`);
    return { railCount: before.rail.count, activeAfter: after.activeChapter?.key, hash: after.hash };
  });

  await attempt(results, `${label}:orbital-cursor-pointer-contract`, async () => {
    if (mobile) {
      const state = await richnessState(cdp);
      if (state.pointerCoarse) assert(state.cursor.state?.display === 'none', `coarse-pointer mobile should hide the orbital cursor: ${JSON.stringify(state.cursor)}`);
      return { mobile: true, pointerCoarse: state.pointerCoarse, display: state.cursor.state?.display ?? null };
    }

    await scrollToChapter(cdp, 'project-index');
    const target = await evaluate(cdp, `(() => {
      const element = document.querySelector('.project-index-grid [data-project-card][data-cursor]');
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        label: element.getAttribute('data-cursor'),
        visible: rect.width > 0 && rect.height > 0 && rect.left >= 0 && rect.right <= innerWidth && rect.bottom >= 0 && rect.top <= innerHeight,
      };
    })()`);
    if (!target?.visible) throw new Error(`hero cursor-labelled action is not visible: ${JSON.stringify(target)}`);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: target.x, y: target.y });
    await sleep(420);
    const cursorTransform = (state) => /matrix\([^,]+,[^,]+,[^,]+,[^,]+,\s*(-?[\d.]+),\s*(-?[\d.]+)\)/.exec(state.cursor.state?.transform ?? '');
    const cursorDelta = (match) => match ? Math.max(Math.abs(Number(match[1]) - target.x), Math.abs(Number(match[2]) - target.y)) : Number.POSITIVE_INFINITY;
    let state = await richnessState(cdp);
    let transformMatch = cursorTransform(state);
    for (let attempt = 0; cursorDelta(transformMatch) >= 4 && attempt < 8; attempt += 1) {
      await sleep(180);
      state = await richnessState(cdp);
      transformMatch = cursorTransform(state);
    }
    assert(state.pointerFine, `desktop acceptance expected a fine pointer for the orbital cursor; media state=${JSON.stringify({ fine: state.pointerFine, coarse: state.pointerCoarse })}`);
    assert(state.cursor.exists && state.cursor.ariaHidden === 'true', `orbital cursor missing or exposed to assistive technology: ${JSON.stringify(state.cursor)}`);
    assert(state.cursor.visible, `orbital cursor did not become visible after pointer movement: ${JSON.stringify(state.cursor)}`);
    assert(state.cursor.active, `orbital cursor did not enter active state over an interactive project control: ${JSON.stringify(state.cursor)}`);
    assert(state.cursor.labelVisible && state.cursor.labelText === target.label, `orbital cursor label mismatch: expected ${JSON.stringify(target.label)}, got ${JSON.stringify(state.cursor.labelText)}`);
    assert(transformMatch && cursorDelta(transformMatch) < 4, `orbital cursor is not being transformed with the pointer: target=${JSON.stringify(target)}, state=${JSON.stringify(state.cursor.state)}`);
    assert((state.cursor.ring?.width ?? 0) >= 34 && (state.cursor.ring?.height ?? 0) >= 34, `orbital cursor ring collapsed: ${JSON.stringify(state.cursor.ring)}`);
    await capture(screenshots, cdp, `${label}-orbital-cursor`);
    return { label: state.cursor.labelText, active: state.cursor.active, transform: state.cursor.state?.transform };
  });

  await attempt(results, `${label}:hero-spectrum-project-richness`, async () => {
    await scrollToChapter(cdp, 'hero');
    let state = await richnessState(cdp);
    assert(state.heroSpectrum.count === 1, `hero technology spectrum count is ${state.heroSpectrum.count}, not one`);
    assert(state.heroSpectrum.ariaLabel && state.heroSpectrum.label.length > 2, `hero technology spectrum lacks accessible labeling: ${JSON.stringify(state.heroSpectrum)}`);
    assert(state.heroSpectrum.listCount === 2 && state.heroSpectrum.duplicateAriaHidden === 'true', `hero spectrum must duplicate visually but hide the duplicate from AT: ${JSON.stringify(state.heroSpectrum)}`);
    assert(state.heroSpectrum.firstItemCount >= 10 && new Set(state.heroSpectrum.items).size >= 10, `hero spectrum does not carry a broad technology set: ${JSON.stringify(state.heroSpectrum.items)}`);
    assert(state.heroSpectrum.items.includes('TypeScript') && state.heroSpectrum.items.includes('React'), `hero spectrum misses core TypeScript/React evidence: ${JSON.stringify(state.heroSpectrum.items)}`);
    assert(state.heroSpectrum.animationName === 'hero-tech-scan' && state.heroSpectrum.animationDuration > 0, `hero spectrum scan animation missing: ${JSON.stringify(state.heroSpectrum)}`);
    assert(state.heroSpectrum.trackOverflow === 'hidden', `hero spectrum track does not clip its scrolling scan: ${state.heroSpectrum.trackOverflow}`);
    const heroAction = await evaluate(cdp, `(() => {
      const element = document.querySelector('.film-hero-copy a[data-cursor]');
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const hit = document.elementFromPoint(x, y);
      return {
        left: Math.round(rect.left * 100) / 100,
        right: Math.round(rect.right * 100) / 100,
        top: Math.round(rect.top * 100) / 100,
        bottom: Math.round(rect.bottom * 100) / 100,
        width: Math.round(rect.width * 100) / 100,
        height: Math.round(rect.height * 100) / 100,
        viewportWidth: innerWidth,
        hitWithinControl: Boolean(hit && element.contains(hit)),
        hitText: hit?.textContent?.trim().slice(0, 100) ?? null,
      };
    })()`);
    assert(
      heroAction && heroAction.left >= 0 && heroAction.right <= heroAction.viewportWidth && heroAction.width >= 44 && heroAction.height >= 44 && heroAction.hitWithinControl,
      `hero project action is outside the desktop viewport or not hit-testable: ${JSON.stringify(heroAction)}`,
    );

    await scrollToChapter(cdp, 'project-index');
    state = await richnessState(cdp);
    assert(state.projects.cardCount === expectedProjects.length, `project richness expected six cards, got ${state.projects.cardCount}`);
    assert(state.projects.artifactCount === expectedProjects.length, `project cards lack procedural artifact windows: ${JSON.stringify(state.projects)}`);
    assert(state.projects.cursorCount === expectedProjects.length, `project cards lack orbital cursor labels: ${JSON.stringify(state.projects)}`);
    assert(state.projects.detailedCount === expectedProjects.length, `project cards lack role/technology/chain detail copy: ${JSON.stringify(state.projects)}`);

    await scrollToChapter(cdp, 'project-feature');
    state = await richnessState(cdp);
    assert(state.projects.featureArtifactCount >= 1, `project feature lacks a rich artifact visual: ${JSON.stringify(state.projects)}`);
    assert(state.projects.featureMachineCount === 3, `project feature machine strip expected three steps, got ${state.projects.featureMachineCount}`);
    assert(state.projects.featureReadout.length > 20 && state.projects.featureCaption.length > 10, `project feature readout/simulation caption incomplete: ${JSON.stringify(state.projects)}`);
    const proceduralArtifactMotion = state.projects.artifactScanAnimation === 'artifact-scanline' && state.projects.artifactPlotAnimation === 'artifact-dash';
    const realshotArtifactMotion = state.projects.realshotScanAnimation === 'artifact-scanline' && state.projects.realshotGlintCount >= 1 && state.projects.realshotImageCount >= 1;
    assert(proceduralArtifactMotion || realshotArtifactMotion, `feature artifact motion contract missing: ${JSON.stringify(state.projects)}`);
    assert(state.heroDepth.chapterAnimation === 'caustic-drift' && state.heroDepth.orbitFilter !== 'none', `hero particle/depth motion contract missing: ${JSON.stringify(state.heroDepth)}`);
    const snap = await snapshot(cdp);
    assertResponsiveSafety(snap);
    await capture(screenshots, cdp, `${label}-project-richness`);
    return { spectrumItems: state.heroSpectrum.firstItemCount, cards: state.projects.cardCount, featureMachineCount: state.projects.featureMachineCount };
  });

  await testPointerChoreographyContract(cdp, results, screenshots, label, mobile);

  await testAutomationObservatoryContract(cdp, results, screenshots, label);

  await attempt(results, `${label}:spatial-decramping-contract`, async () => {
    await scrollToChapter(cdp, 'project-feature');
    const featureMetrics = await evaluate(cdp, `(() => {
      const panel = document.querySelector('[data-project-feature-panel]');
      const style = panel ? getComputedStyle(panel) : null;
      return style ? { top: Number.parseFloat(style.paddingTop), right: Number.parseFloat(style.paddingRight), bottom: Number.parseFloat(style.paddingBottom), left: Number.parseFloat(style.paddingLeft) } : null;
    })()`);
    await scrollToChapter(cdp, 'automation');
    const automationMetrics = await evaluate(cdp, `(() => {
      const panel = document.querySelector('[data-automation-system-panel]');
      const style = panel ? getComputedStyle(panel) : null;
      return style ? { top: Number.parseFloat(style.paddingTop), right: Number.parseFloat(style.paddingRight), bottom: Number.parseFloat(style.paddingBottom), left: Number.parseFloat(style.paddingLeft) } : null;
    })()`);
    await scrollToChapter(cdp, 'systems');
    const archiveMetrics = await evaluate(cdp, `(() => {
      const row = document.querySelector('.archive-row');
      const rect = row?.getBoundingClientRect();
      const style = row ? getComputedStyle(row) : null;
      return rect && style ? { height: rect.height, minHeight: Number.parseFloat(style.minHeight), paddingTop: Number.parseFloat(style.paddingTop), paddingBottom: Number.parseFloat(style.paddingBottom) } : null;
    })()`);
    if (mobile) {
      assert(featureMetrics && featureMetrics.top >= 29 && featureMetrics.bottom >= 33, `mobile feature panel remains cramped: ${JSON.stringify(featureMetrics)}`);
      assert(automationMetrics && automationMetrics.top >= 21 && automationMetrics.bottom >= 25, `mobile automation panel remains cramped: ${JSON.stringify(automationMetrics)}`);
      assert(archiveMetrics && archiveMetrics.minHeight >= 77.75 && archiveMetrics.height >= 77.75, `mobile archive rows do not meet the 78px de-cramping contract: ${JSON.stringify(archiveMetrics)}`);
    } else {
      assert(featureMetrics && featureMetrics.top >= 52 && featureMetrics.bottom >= 52 && featureMetrics.top <= 58.5 && featureMetrics.bottom <= 58.5 && featureMetrics.right >= 47 && featureMetrics.left >= 47 && featureMetrics.right <= 58.5 && featureMetrics.left <= 58.5, `desktop feature padding does not match the 52-58px vertical / 47-58px horizontal contract: ${JSON.stringify(featureMetrics)}`);
      assert(automationMetrics && automationMetrics.top >= 48 && automationMetrics.bottom >= 48 && automationMetrics.right >= 48 && automationMetrics.left >= 48, `desktop automation padding does not match the 50px de-cramping contract: ${JSON.stringify(automationMetrics)}`);
      assert(archiveMetrics && archiveMetrics.minHeight >= 66, `desktop archive rows remain cramped: ${JSON.stringify(archiveMetrics)}`);
    }
    assertResponsiveSafety(await snapshot(cdp));
    return { featureMetrics, automationMetrics, archiveMetrics };
  });

  await attempt(results, `${label}:automation-control-overlap-audit`, async () => {
    await scrollToChapter(cdp, 'automation');
    const overlaps = [];
    const measurements = [];
    for (let step = 0; step < 8; step += 1) {
      const measurement = await evaluate(cdp, `(() => {
        const norm=(v)=>(v??'').replace(/\s+/g,' ').trim();
        const box=(el)=>{ if(!el) return null; const r=el.getBoundingClientRect(); const st=getComputedStyle(el); return {text:norm(el.textContent).slice(0,90),left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height,visible:r.width>0&&r.height>0&&st.display!=='none'&&st.visibility!=='hidden'&&st.opacity!=='0'}; };
        const hint=box(document.querySelector('.automation-scroll-hint'));
        const status=box(document.querySelector('.automation-sequence-status'));
        const controls=box(document.querySelector('.automation-sequence-controls'));
        const overlap=hint&&status?Math.max(0,Math.min(hint.right,status.right)-Math.max(hint.left,status.left))*Math.max(0,Math.min(hint.bottom,status.bottom)-Math.max(hint.top,status.top)):0;
        return {scrollY,hint,status,controls,overlap};
      })()`);
      measurement.step = step;
      measurements.push(measurement);
      if (measurement.overlap > 4 && measurement.hint.visible && measurement.status.visible) overlaps.push(measurement);
      await dispatchWheel(cdp, { x: mobile ? 195 : 720, y: mobile ? 430 : 450, deltaY: mobile ? 360 : 320 });
      await sleep(360);
    }
    if (overlaps.length > 0) {
      const shot = await capture(screenshots, cdp, `${label}-automation-control-overlap-defect`);
      throw new Error(`automation scroll hint/status permanently overlap or layer illegibly at rested scroll positions: count=${overlaps.length}/8, screenshot=${shot.relativePath}, measurements=${JSON.stringify(measurements)}`);
    }
    return { overlapCount: 0, samples: measurements.map((item) => ({ step: item.step, y: Math.round(item.scrollY), overlap: Math.round(item.overlap * 10) / 10 })) };
  });

  await attempt(results, `${label}:archive-telemetry-and-actions`, async () => {
    await scrollToChapter(cdp, 'systems');
    await sleep(620);
    let state = await richnessState(cdp);
    assert(state.archive.rowCount === expectedProjects.length, `archive telemetry expected six rows, got ${state.archive.rowCount}`);
    assert(state.archive.stepmeterSegments === 18, `archive step meters expected eighteen total segments, got ${state.archive.stepmeterSegments}`);
    assert(state.archive.telemetryExists && state.archive.telemetryTechCount >= 3, `archive detail telemetry/technology list missing: ${JSON.stringify(state.archive)}`);
    assert(state.archive.flowCount === 3, `archive detail flow summary expected three machine steps, got ${state.archive.flowCount}`);
    assert(/mô phỏng|visualization|simulation/i.test(state.archive.visualNote), `archive telemetry lacks truthful visualization note: ${state.archive.visualNote}`);
    assert(state.archive.actions.length === 2, `archive detail expected inspect/open-machine actions, got ${state.archive.actions.length}`);
    const smallActions = state.archive.actions.filter((action) => action.width < 44 || action.height < 44);
    assert(smallActions.length === 0, `archive detail actions below 44×44px: ${JSON.stringify(smallActions)}`);

    await clickCenteredSelector(cdp, '.archive-action--primary', 0);
    await sleep(650);
    let snap = await snapshot(cdp);
    const handoff = await evaluate(cdp, `(() => {
      const chapter = document.querySelector('[data-cinematic-chapter="project-feature"]');
      const rect = chapter?.getBoundingClientRect();
      return {
        focusId: document.activeElement?.id ?? null,
        top: rect?.top ?? null,
        bottom: rect?.bottom ?? null,
        visible: Boolean(rect && rect.top < innerHeight * 0.72 && rect.bottom > innerHeight * 0.18),
      };
    })()`);
    assert(handoff.visible && /^project-feature-title(-|$)/.test(handoff.focusId ?? ''), `archive inspect action did not hand off to project-feature: active=${snap.activeChapter?.key}, handoff=${JSON.stringify(handoff)}`);

    await scrollToChapter(cdp, 'systems');
    await clickCenteredSelector(cdp, '.archive-action--secondary', 0);
    await sleep(420);
    let dialog = await evaluate(cdp, `(() => {
      const element = document.querySelector('dialog.film-dialog');
      return { open: Boolean(element?.open), title: element?.querySelector('h2')?.textContent?.replace(/\s+/g, ' ').trim() ?? null };
    })()`);
    assert(dialog.open && dialog.title?.length > 2, `archive open-machine action did not open the machine dialog: ${JSON.stringify(dialog)}`);
    await pressKey(cdp, 'Escape');
    await sleep(300);
    dialog = await evaluate(cdp, `(() => ({ open: Boolean(document.querySelector('dialog.film-dialog')?.open) }))()`);
    assert(!dialog.open, `archive machine dialog did not close with Escape: ${JSON.stringify(dialog)}`);
    snap = await snapshot(cdp);
    assertResponsiveSafety(snap);
    await capture(screenshots, cdp, `${label}-archive-telemetry`);
    return { rows: state.archive.rowCount, stepmeterSegments: state.archive.stepmeterSegments, telemetryTechCount: state.archive.telemetryTechCount };
  });

  await attempt(results, `${label}:contact-micro-interactions`, async () => {
    const contactSnap = await scrollToChapter(cdp, 'contact');
    let state = await richnessState(cdp);
    assert(state.contact.linkCount === 2, `contact micro-interaction check still expects exactly Email/GitHub links, got ${state.contact.linkCount}`);
    assert(state.contact.copyButtonCount === 1 && state.contact.copyAriaLabel && state.contact.copyLive, `contact copy-email micro-interaction lacks button/live feedback: ${JSON.stringify(state.contact)}`);
    assert(state.contact.copyStatus.length > 2, 'contact copy-email initial feedback is empty');
    const time = state.contact.timeValues.find((item) => /giờ việt nam|vietnam time/i.test(item.term));
    assert(time && /^\d{1,2}:\d{2}:\d{2}$/.test(time.value), `contact Vietnam time readout missing/invalid: ${JSON.stringify(state.contact.timeValues)}`);
    assert(state.contact.emailOrbitCount === 1 && state.contact.emailOrbitCopies >= 2, `contact email orbit richness missing: ${JSON.stringify(state.contact)}`);
    assert(state.contact.returnCount === 1, `contact return-to-opening control missing: ${state.contact.returnCount}`);

    const initialStatus = state.contact.copyStatus;
    await clickSelector(cdp, '.contact-copy', 0);
    await sleep(520);
    state = await richnessState(cdp);
    assert(state.contact.copyStatus !== initialStatus && /đã chép|chép chưa được|copied|copy failed/i.test(state.contact.copyStatus), `contact copy click produced no truthful feedback: initial=${JSON.stringify(initialStatus)}, after=${JSON.stringify(state.contact.copyStatus)}`);
    await capture(screenshots, cdp, `${label}-contact-micro-interactions`);

    await clickSelector(cdp, '.about-return', 0);
    await sleep(650);
    const afterReturn = await snapshot(cdp);
    assert(afterReturn.scroll.y < contactSnap.scroll.y - 500 || afterReturn.activeChapter?.key === 'hero', `contact return control did not travel back toward hero: beforeY=${contactSnap.scroll.y}, afterY=${afterReturn.scroll.y}, active=${afterReturn.activeChapter?.key}`);
    return { copyStatus: state.contact.copyStatus, beforeY: contactSnap.scroll.y, afterY: afterReturn.scroll.y };
  });
}

async function testSystemsAndContact(cdp, results, screenshots, label, mobile) {
  if (mobile) {
    await attempt(results, `${label}:mobile-systems-archive-arrival-composition`, async () => {
      await scrollToChapter(cdp, 'systems');
      const measurement = await measureChapterArrivalComposition(cdp, 'systems');
      if (!measurement.hudBottom || !measurement.hudTop) throw new Error(`missing HUD geometry for systems arrival measurement: ${JSON.stringify(measurement)}`);
      if (measurement.rows.length !== expectedProjects.length) {
        throw new Error(`systems arrival expected six archive rows, got ${measurement.rows.length}: ${JSON.stringify(measurement.rows)}`);
      }
      await evaluate(cdp, `(() => {
        const chapter = document.getElementById('systems');
        const rect = chapter.getBoundingClientRect();
        window.scrollTo({ top: rect.top + window.scrollY + rect.height - window.innerHeight + 2, behavior: 'instant' });
      })()`);
      await sleep(320);
      const endMeasurement = await measureChapterArrivalComposition(cdp, 'systems');
      const finalRows = endMeasurement.rows.slice(-2);
      const rowsOutsideHudSafeArea = finalRows.filter((row) =>
        !row.rect ||
        row.rect.top < endMeasurement.hudTop.bottom - 1 ||
        row.rect.bottom > endMeasurement.hudBottom.top - 2 ||
        row.rect.height < 40
      );
      if (rowsOutsideHudSafeArea.length > 0) {
        throw new Error(`archive rows remain pushed beneath a fixed HUD at the systems chapter end: ${JSON.stringify({ hudTop: endMeasurement.hudTop, hudBottom: endMeasurement.hudBottom, rowsOutsideHudSafeArea, rows: endMeasurement.rows })}`);
      }

      const control = measurement.archiveMeta.find((item) => item.term === 'Điều khiển');
      const expectedControlCopy = contentContract.expectations.vi.archiveControlValue;
      if (!control || control.text !== expectedControlCopy || control.renderedText !== expectedControlCopy) {
        throw new Error(`archive control copy is missing or no longer truthful: ${JSON.stringify(measurement.archiveMeta)}`);
      }
      if (control.text.includes('…') || control.text.includes('...') || control.textOverflow === 'ellipsis') {
        throw new Error(`archive control copy is ellipsized instead of fully truthful: ${JSON.stringify(control)}`);
      }
      if (control.whiteSpace !== 'normal' || control.textOverflow !== 'clip' || (control.overflow === 'hidden' && control.scrollWidth > control.clientWidth + 1)) {
        throw new Error(`archive control copy is clipped rather than fully readable: ${JSON.stringify(control)}`);
      }

      await capture(screenshots, cdp, `${label}-systems-archive-arrival-composition`);
      return {
        rowCount: measurement.rows.length,
        lastRowBottom: measurement.rows.at(-1)?.rect.bottom,
        bottomHudTop: measurement.hudBottom.top,
        clearance: measurement.hudBottom.top - (measurement.rows.at(-1)?.rect.bottom ?? 0),
        controlCopy: control.text,
      };
    });

    await attempt(results, `${label}:mobile-contact-actions-arrive-above-bottom-hud`, async () => {
      await scrollToChapter(cdp, 'contact');
      const measurement = await measureChapterArrivalComposition(cdp, 'contact');
      if (!measurement.hudBottom || !measurement.hudTop) throw new Error(`missing HUD geometry for contact arrival measurement: ${JSON.stringify(measurement)}`);
      if (measurement.contactLinks.length !== 2) {
        throw new Error(`contact arrival expected exactly the Gmail and GitHub actions, got ${measurement.contactLinks.length}: ${JSON.stringify(measurement.contactLinks)}`);
      }
      const missingLabels = ['Email', 'GitHub'].filter((labelText) =>
        !measurement.contactLinks.some((link) => link.text.toLowerCase().includes(labelText.toLowerCase()))
      );
      if (missingLabels.length > 0) throw new Error(`contact actions missing labels ${missingLabels.join(', ')}: ${JSON.stringify(measurement.contactLinks)}`);
      validateContactLinks(measurement.contactLinks);
      const linksOutsideHudSafeArea = measurement.contactLinks.filter((link) =>
        !link.rect ||
        link.rect.top < measurement.hudTop.bottom - 1 ||
        link.rect.bottom > measurement.hudBottom.top - 2 ||
        link.rect.bottom <= measurement.hudTop.bottom ||
        link.rect.height < 40
      );
      if (linksOutsideHudSafeArea.length > 0) {
        throw new Error(`Email/GitHub do not both arrive fully visible above the bottom HUD: ${JSON.stringify({ hudTop: measurement.hudTop, hudBottom: measurement.hudBottom, linksOutsideHudSafeArea, contactLinks: measurement.contactLinks })}`);
      }
      const clippedLinks = measurement.contactLinks.filter((link) => link.scrollWidth > link.clientWidth + 2);
      if (clippedLinks.length > 0) throw new Error(`contact action copy is horizontally clipped: ${JSON.stringify(clippedLinks)}`);

      await capture(screenshots, cdp, `${label}-contact-actions-arrival`);
      return {
        actionCount: measurement.contactLinks.length,
        lastActionBottom: measurement.contactLinks.at(-1)?.rect.bottom,
        bottomHudTop: measurement.hudBottom.top,
        clearance: measurement.hudBottom.top - (measurement.contactLinks.at(-1)?.rect.bottom ?? 0),
        actions: measurement.contactLinks.map((link) => ({ text: link.text, href: link.href })),
      };
    });
  }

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

  await attempt(results, `${label}:system-archive-keyboard-selection-and-hover-isolation`, async () => {
    await scrollToChapter(cdp, 'systems');
    await focusArchiveTab(cdp, 0);
    let state = await archiveTabsSnapshot(cdp);
    if (state.count !== expectedProjects.length) throw new Error(`archive keyboard test expected six tabs, got ${state.count}`);
    if (state.activeIndex !== 0 || state.selectedIndex !== 0) throw new Error(`focusing archive tab 0 did not select it: ${JSON.stringify(state)}`);
    const controlDetail = state.detailText;

    await pressKey(cdp, 'ArrowDown');
    await sleep(220);
    state = await archiveTabsSnapshot(cdp);
    if (state.activeIndex !== 1 || state.selectedIndex !== 1 || state.detailText === controlDetail) {
      throw new Error(`ArrowDown did not move focus and archive selection to the second system: ${JSON.stringify(state)}`);
    }
    const secondDetail = state.detailText;

    await pressKey(cdp, 'End');
    await sleep(220);
    state = await archiveTabsSnapshot(cdp);
    if (state.activeIndex !== 5 || state.selectedIndex !== 5 || state.detailText === secondDetail) {
      throw new Error(`End did not move focus and archive selection to the final system: ${JSON.stringify(state)}`);
    }

    await pressKey(cdp, 'Home');
    await sleep(220);
    state = await archiveTabsSnapshot(cdp);
    if (state.activeIndex !== 0 || state.selectedIndex !== 0 || state.detailText !== controlDetail) {
      throw new Error(`Home did not restore focus and archive selection to the first system: ${JSON.stringify(state)}`);
    }

    await pressKey(cdp, 'ArrowRight');
    await sleep(220);
    state = await archiveTabsSnapshot(cdp);
    if (state.activeIndex !== 1 || state.selectedIndex !== 1 || state.detailText !== secondDetail) {
      throw new Error(`ArrowRight did not move focus and archive selection back to the second system: ${JSON.stringify(state)}`);
    }

    const safeTabs = state.tabs.filter((tab) => tab.visible && tab.rect.top >= 80 && tab.rect.bottom <= state.viewport.height - 80);
    const hoverTarget = safeTabs.find((tab) => tab.index !== state.selectedIndex) ?? state.tabs.find((tab) => tab.index !== state.selectedIndex && tab.visible);
    if (!hoverTarget) throw new Error(`no visible non-selected archive row available for hover isolation test: ${JSON.stringify(state.tabs)}`);
    const x = hoverTarget.rect.left + hoverTarget.rect.width / 2;
    const y = hoverTarget.rect.top + hoverTarget.rect.height / 2;
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await sleep(320);
    const afterHover = await archiveTabsSnapshot(cdp);
    if (afterHover.selectedIndex !== state.selectedIndex || afterHover.activeIndex !== state.activeIndex) {
      throw new Error(`mouse hover alone stole keyboard archive selection/focus: before=${JSON.stringify(state)}, afterHover=${JSON.stringify(afterHover)}`);
    }

    await clickPoint(cdp, x, y);
    await sleep(280);
    const afterClick = await archiveTabsSnapshot(cdp);
    if (afterClick.selectedIndex !== hoverTarget.index || afterClick.activeIndex !== hoverTarget.index) {
      throw new Error(`clicking archive row ${hoverTarget.name} did not select/focus it: ${JSON.stringify(afterClick)}`);
    }
    await capture(screenshots, cdp, `${label}-system-archive-keyboard-selection`);
    return {
      keyboardSelection: state.selectedIndex,
      hoverTarget: hoverTarget.index,
      selectionAfterHover: afterHover.selectedIndex,
      selectionAfterClick: afterClick.selectedIndex,
    };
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

  await attempt(results, `${label}:systems-contact-symmetric-safe-gutters`, async () => {
    const measurements = [];
    for (const key of ['systems', 'contact']) {
      await scrollToChapter(cdp, key);
      const measurement = await measureChapterGutters(cdp, key);
      if (!measurement) throw new Error(`could not measure ${key} content gutters`);
      const minimumGutter = mobile ? 16 : 24;
      if (measurement.leftGutter < minimumGutter || measurement.rightGutter < minimumGutter) {
        throw new Error(`${key} content is flush to a viewport edge: ${JSON.stringify(measurement)}`);
      }
      if (measurement.symmetryDelta > 8) {
        throw new Error(`${key} content gutters are asymmetric: ${JSON.stringify(measurement)}`);
      }
      measurements.push(measurement);
    }
    return { measurements };
  });

  await attempt(results, `${label}:contact-close-factual-links`, async () => {
    const snap = await scrollToChapter(cdp, 'contact');
    const contact = snap.chapters.find((chapter) => chapter.key === 'contact');
    assert(contact?.visible || contact?.centerInViewport, 'contact chapter is not visible');
    assert(contact.text.includes('Daniel'), `contact chapter lacks owner identity: ${contact.text.slice(0, 240)}`);
    const links = snap.contactLinks;
    const { mail, github } = validateContactLinks(links);
    assertResponsiveSafety(snap);
    await capture(screenshots, cdp, `${label}-contact-close`);
    return { links, mail: mail.href, github: github.href };
  });
}

function focusHasVisibleIndicator(item) {
  const outlineVisible = item.outlineStyle && item.outlineStyle !== 'none' && Number.parseFloat(item.outlineWidth) > 0;
  const shadowVisible = item.boxShadow && item.boxShadow !== 'none';
  return Boolean(outlineVisible || shadowVisible);
}

async function testKeyboardAccessibility(cdp, results, info, screenshots, label) {
  await attempt(results, `${label}:keyboard-escape-exits-intro-and-unlocks-journey`, async () => {
    await navigate(cdp, appUrl);
    await waitForCinematicShell(cdp);
    await sleep(320);
    const initial = await evaluate(cdp, introSnapshotExpression);
    if (initial.skip.visibleCount < 1) throw new Error(`skip intro control is not visible before Escape: count=${initial.skip.count}`);
    await pressKey(cdp, 'Escape');
    await sleep(900);
    const afterEscape = await evaluate(cdp, introSnapshotExpression);
    const evidence = introCompletionEvidence(afterEscape);
    if (!evidence.complete) {
      throw new Error(`Escape did not retire the intro and hand off to content: evidence=${JSON.stringify(evidence)}, skip=${JSON.stringify(afterEscape.skip)}, hud=${afterEscape.hudText}`);
    }
    if (!afterEscape.hero?.visible && !afterEscape.hero?.centerInViewport) {
      throw new Error(`Escape did not land safely on the hero chapter: hero=${JSON.stringify(afterEscape.hero)}, blueprintVisible=${afterEscape.blueprint?.visible}`);
    }
    if (afterEscape.focus?.id !== 'hero-title') {
      throw new Error(`Escape did not move focus appropriately to the hero heading: ${JSON.stringify(afterEscape.focus)}`);
    }
    if (/bỏ qua intro|skip intro/i.test(afterEscape.hudText)) {
      throw new Error(`bottom HUD action still says skip intro after Escape: ${afterEscape.hudText}`);
    }
    const beforeJourney = await snapshot(cdp);
    await pressKey(cdp, 'PageDown');
    await sleep(800);
    const afterPageDown = await snapshot(cdp);
    if (!journeyMoved(beforeJourney, afterPageDown)) {
      throw new Error(`PageDown did not move the cinematic journey after Escape: y ${beforeJourney.scroll.y} → ${afterPageDown.scroll.y}, active ${beforeJourney.activeChapter?.key} → ${afterPageDown.activeChapter?.key}`);
    }
    const focus = await focusSnapshot(cdp);
    if (focus && focus.tag !== 'body' && !focus.inViewport) throw new Error(`Escape journey left focus invisible: ${JSON.stringify(focus)}`);
    await capture(screenshots, cdp, `${label}-keyboard-escape-journey`);
    return { evidence, beforeY: beforeJourney.scroll.y, afterY: afterPageDown.scroll.y, active: afterPageDown.activeChapter?.key };
  });

  await attempt(results, `${label}:keyboard-skip-and-page-journey`, async () => {
    await navigate(cdp, appUrl);
    await waitForCinematicShell(cdp);
    await sleep(420);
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
    const keyboardSkipFocus = await focusSnapshot(cdp);
    const heroAfterKeyboardSkip = afterSkip.chapters.find((chapter) => chapter.key === 'hero');
    if (!heroAfterKeyboardSkip?.visible && !heroAfterKeyboardSkip?.centerInViewport) {
      throw new Error(`keyboard skip did not land on the hero chapter: hero=${JSON.stringify(heroAfterKeyboardSkip)}, active=${afterSkip.activeChapter?.key}`);
    }
    if (keyboardSkipFocus?.id !== 'hero-title') {
      throw new Error(`keyboard skip did not move focus appropriately to the hero heading: ${JSON.stringify(keyboardSkipFocus)}`);
    }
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

  if (info.mobile) {
    await attempt(results, `${label}:mobile-menu-escape-and-focus-handoff`, async () => {
      await navigate(cdp, appUrl);
      await waitForCinematicShell(cdp);
      await sleep(280);
      await pressKey(cdp, 'Escape');
      await sleep(720);

      const menuButton = await evaluate(cdp, `(() => {
        const button = document.querySelector('.film-hud-menu-button');
        if (!button) return null;
        const rect = button.getBoundingClientRect();
        button.focus({ preventScroll: true });
        return {
          focused: document.activeElement === button,
          visible: rect.width > 0 && rect.height > 0 && rect.bottom >= 0 && rect.top <= innerHeight,
          text: button.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
        };
      })()`);
      if (!menuButton?.focused || !menuButton.visible) throw new Error(`mobile menu button is not visible/focusable after boot: ${JSON.stringify(menuButton)}`);

      await pressKey(cdp, 'Enter');
      await sleep(260);
      let state = await evaluate(cdp, `(() => {
        const button = document.querySelector('.film-hud-menu-button');
        const menu = document.querySelector('#film-mobile-nav');
        const active = document.activeElement;
        return {
          expanded: button?.getAttribute('aria-expanded') === 'true',
          hidden: menu?.hidden !== false,
          activeInMenu: Boolean(menu && active && menu.contains(active)),
          activeText: active?.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 120) ?? null,
        };
      })()`);
      if (!state.expanded || state.hidden) throw new Error(`Enter did not open the mobile menu: ${JSON.stringify(state)}`);

      await pressKey(cdp, 'Tab');
      await sleep(170);
      state = await evaluate(cdp, `(() => {
        const menu = document.querySelector('#film-mobile-nav');
        const active = document.activeElement;
        return {
          activeInMenu: Boolean(menu && active && menu.contains(active)),
          activeText: active?.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 120) ?? null,
          activeTag: active?.tagName.toLowerCase() ?? null,
        };
      })()`);
      if (!state.activeInMenu) throw new Error(`Tab did not move focus into the open mobile menu: ${JSON.stringify(state)}`);

      await pressKey(cdp, 'Escape');
      await sleep(260);
      state = await evaluate(cdp, `(() => {
        const button = document.querySelector('.film-hud-menu-button');
        const menu = document.querySelector('#film-mobile-nav');
        return {
          expanded: button?.getAttribute('aria-expanded') === 'true',
          hidden: menu?.hidden !== false,
          focusReturnedToButton: document.activeElement === button,
          focusText: document.activeElement?.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 120) ?? null,
        };
      })()`);
      if (state.expanded || state.hidden === false) throw new Error(`Escape did not close the mobile menu: ${JSON.stringify(state)}`);
      if (!state.focusReturnedToButton) throw new Error(`Escape did not restore focus to the mobile menu button: ${JSON.stringify(state)}`);

      await pressKey(cdp, 'Enter');
      await sleep(240);
      const projectIndexPosition = await evaluate(cdp, `(() => {
        const links = [...document.querySelectorAll('#film-mobile-nav a')];
        return links.findIndex((link) => link.getAttribute('href') === '#project-index');
      })()`);
      if (projectIndexPosition < 0) throw new Error('mobile menu does not expose a project-index destination');
      for (let index = 0; index <= projectIndexPosition; index += 1) {
        await pressKey(cdp, 'Tab');
        await sleep(70);
      }
      await pressKey(cdp, 'Enter');
      await sleep(700);
      state = await evaluate(cdp, `(() => {
        const menu = document.querySelector('#film-mobile-nav');
        const active = document.activeElement;
        const chapter = document.querySelector('[data-cinematic-chapter="project-index"]');
        const rect = chapter?.getBoundingClientRect();
        return {
          hash: location.hash,
          menuHidden: menu?.hidden !== false,
          activeId: active?.id || null,
          activeTag: active?.tagName.toLowerCase() ?? null,
          activeText: active?.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 140) ?? null,
          projectIndexVisible: Boolean(rect && rect.top < innerHeight && rect.bottom > 0),
          projectIndexTop: rect ? Math.round(rect.top) : null,
        };
      })()`);
      if (state.hash !== '#project-index' || !state.projectIndexVisible) {
        throw new Error(`mobile menu navigation did not hand off to project-index: ${JSON.stringify(state)}`);
      }
      if (state.activeId !== 'project-index-title') {
        throw new Error(`mobile menu navigation dropped or misplaced focus instead of the project-index heading: ${JSON.stringify(state)}`);
      }
      await capture(screenshots, cdp, `${label}-mobile-menu-focus-handoff`);
      return state;
    });
  }

  await attempt(results, `${label}:tab-trail-visible-focus-and-no-intro-trap`, async () => {
    const trail = [];
    for (let index = 0; index < 10; index += 1) {
      await pressKey(cdp, 'Tab');
      await sleep(140);
      trail.push(await focusSnapshot(cdp));
    }
    const controls = trail.filter((item) => item && ['button', 'a'].includes(item.tag) && item.inViewport);
    if (controls.length < 4) throw new Error(`fewer than four visible button/link Tab stops in trail: ${JSON.stringify(trail)}`);
    const uniqueControls = new Set(controls.map((item) => `${item.tag}:${item.id ?? ''}:${item.aria ?? ''}:${item.text}`));
    if (uniqueControls.size < 3) throw new Error(`Tab trail repeats too few controls and suggests a keyboard trap: ${JSON.stringify(trail)}`);
    const nonSkipControls = controls.filter((item) => !/bỏ qua|skip/i.test(`${item.text} ${item.aria ?? ''} ${item.id ?? ''} ${item.className ?? ''}`));
    if (nonSkipControls.length < 2) throw new Error(`Tab trail never escapes skip/intro-only controls: ${JSON.stringify(trail)}`);
    const withoutIndicator = controls.filter((item) => !focusHasVisibleIndicator(item));
    if (withoutIndicator.length > 0) throw new Error(`keyboard focus lacks visible outline/box-shadow: ${JSON.stringify(withoutIndicator)}`);
    return { controls: controls.length, uniqueControls: uniqueControls.size, nonSkipControls: nonSkipControls.length, trail };
  });
}

async function collectPerformanceMetrics(cdp) {
  try {
    await cdp.send('Performance.enable');
    const response = await cdp.send('Performance.getMetrics');
    const metrics = Object.fromEntries((response.metrics ?? []).map((metric) => [metric.name, metric.value]));
    return {
      jsHeapUsedMB: metrics.JSHeapUsedSize === undefined ? null : Math.round(metrics.JSHeapUsedSize / 1024 / 1024 * 10) / 10,
      jsHeapTotalMB: metrics.JSHeapTotalSize === undefined ? null : Math.round(metrics.JSHeapTotalSize / 1024 / 1024 * 10) / 10,
      nodes: metrics.Nodes ?? null,
      documents: metrics.Documents ?? null,
      frames: metrics.Frames ?? null,
      layoutCount: metrics.LayoutCount ?? null,
      recalcStyleCount: metrics.RecalcStyleCount ?? null,
      scriptDurationMs: metrics.ScriptDuration === undefined ? null : Math.round(metrics.ScriptDuration * 1000),
      layoutDurationMs: metrics.LayoutDuration === undefined ? null : Math.round(metrics.LayoutDuration * 1000),
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}


function controlledIntroClockInjection() {
  return `(() => {
    let controlledNow = 0;
    let nextTimerId = 100000000;
    const controlledTimers = new Map();
    const runDueTimers = () => {
      for (const [id, timer] of [...controlledTimers.entries()]) {
        if (timer.at > controlledNow) continue;
        controlledTimers.delete(id);
        try { timer.callback(...timer.args); } catch (error) { console.error('controlled timer failed', error); }
      }
    };
    try {
      const nativeNow = performance.now.bind(performance);
      const nativeSetTimeout = window.setTimeout.bind(window);
      const nativeClearTimeout = window.clearTimeout.bind(window);
      Object.defineProperty(performance, 'now', { configurable: true, value: () => controlledNow });
      const nativeRaf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) => nativeRaf(() => {
        runDueTimers();
        callback(controlledNow);
      });
      window.setTimeout = (callback, delay = 0, ...args) => {
        const numericDelay = Number(delay) || 0;
        if (numericDelay >= 1000) {
          const id = nextTimerId;
          nextTimerId += 1;
          controlledTimers.set(id, { at: controlledNow + numericDelay, callback, args });
          return id;
        }
        return nativeSetTimeout(callback, delay, ...args);
      };
      window.clearTimeout = (id) => {
        if (controlledTimers.delete(id)) return;
        nativeClearTimeout(id);
      };
      window.__setControlledIntroNow = (value) => {
        controlledNow = Number(value) || 0;
        runDueTimers();
      };
      window.__nativePerformanceNow = nativeNow;
    } catch (error) {
      console.error('controlled intro clock injection failed', error);
    }
  })()`;
}

const waterSurfaceAcceptanceRoi = Object.freeze({ left: 0.14, right: 0.14, top: 0.22, bottom: 0.16 });
// The legibility dwell intentionally changes when leading typography enters after the
// water impact. Gate only the impact window whose pixels remain comparable across
// pre/post-dwell builds; later frames remain visual diagnostics, not pass/fail water evidence.
const waterImpactGateWindow = Object.freeze({ startMs: 1050, endMs: 1450 });

async function captureWaterFidelitySeries(cdp, url, seriesLabel, screenshots) {
  const token = `water-${seriesLabel}-${Date.now()}`;
  const targetUrl = new URL(url);
  targetUrl.searchParams.set('waterprobe', token);
  await cdp.send('Page.navigate', { url: targetUrl.toString() });
  await waitFor(cdp, `location.search.includes(${JSON.stringify(token)}) && Boolean(document.querySelector('[data-intro-scene]'))`, `${seriesLabel} water opening`, 6000);
  const startNow = 0;
  const waterEndMs = (introContract.scenes.find((scene) => scene.id === 'water-drop')?.end ?? 3) * 1000;
  const targets = [300, 700, 1050, 1250, 1450, 1650, 1850, 2300, 2900].filter((targetMs) => targetMs < waterEndMs - 100);
  const entries = [];
  for (const targetMs of targets) {
    await evaluate(cdp, `window.__setControlledIntroNow?.(${targetMs}); new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
    const state = await evaluate(cdp, `(() => {
      const cinema = document.querySelector('.intro-cinema');
      return {
        scene: cinema?.getAttribute('data-intro-scene') ?? null,
        progress: Number.parseFloat(cinema?.style.getPropertyValue('--intro-progress') || '0') || 0,
        now: performance.now(),
        controlledClock: typeof window.__setControlledIntroNow === 'function',
      };
    })()`);
    const shot = await capture(screenshots, cdp, `water-fidelity-${seriesLabel}-${String(targetMs).padStart(4, '0')}ms`);
    const absolutePath = path.join(rootDir, shot.relativePath);
    const metrics = analyzePngFile(absolutePath, {
      crop: waterSurfaceAcceptanceRoi,
      step: 2,
    });
    if (!state.controlledClock) throw new Error(`${seriesLabel} controlled intro clock injection did not apply`);
    entries.push({ ...state, targetMs, elapsedMs: state.now - startNow, screenshot: shot.relativePath, metrics });
  }
  const frameComparisons = [];
  for (let index = 1; index < entries.length; index += 1) {
    frameComparisons.push({
      from: entries[index - 1].targetMs,
      to: entries[index].targetMs,
      ...comparePngFiles(path.join(rootDir, entries[index - 1].screenshot), path.join(rootDir, entries[index].screenshot), { cropTop: 198, cropBottom: 144, cropLeft: 202, cropRight: 202, step: 4, changedThreshold: 8 }),
    });
  }
  return { entries, frameComparisons };
}

function meanMetric(entries, key, impactOnly = false) {
  const selected = impactOnly ? entries.filter((entry) => entry.targetMs >= waterImpactGateWindow.startMs && entry.targetMs <= waterImpactGateWindow.endMs) : entries;
  return selected.reduce((total, entry) => total + entry.metrics[key], 0) / Math.max(1, selected.length);
}

function compareWaterMetric(candidateEntries, baselineEntries, key) {
  const candidate = meanMetric(candidateEntries, key, true);
  const baseline = meanMetric(baselineEntries, key, true);
  const denominator = Math.max(Math.abs(baseline), key === 'lumaStddev' ? 0.2 : key === 'meanEdgeEnergy' ? 0.05 : key === 'quantizedColorCount' ? 2 : 0.0005);
  return { key, candidate, baseline, delta: candidate - baseline, relativeDelta: (candidate - baseline) / denominator };
}

async function runWaterFidelityComparison() {
  const label = 'water-fidelity-desktop-1440';
  const browser = await launchChromium({ name: label, tmpDir, width: 1440, height: 900, extraArgs: ['--use-angle=gl'] });
  const results = [];
  const screenshots = [];
  const info = { label, width: 1440, height: 900, mobile: false, browserVersion: browser.browserVersion, baselineAppUrl };
  const observations = createObservations(browser.cdp);
  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, 1440, 900, false);
    await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: controlledIntroClockInjection() });
    await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: auroraProbeInjection() });
    await attempt(results, `${label}:impact-specular-motion-not-regressed`, async () => {
      const candidate = await captureWaterFidelitySeries(browser.cdp, appUrl, `candidate-${expectedSourceSha}`, screenshots);
      const baseline = await captureWaterFidelitySeries(browser.cdp, baselineAppUrl, 'baseline-premerge', screenshots);
      if (candidate.entries.some((entry) => entry.scene !== 'water-drop')) throw new Error(`candidate series left water-drop scene: ${JSON.stringify(candidate.entries.map((entry) => [entry.targetMs, entry.scene, entry.elapsedMs]))}`);
      if (baseline.entries.some((entry) => entry.scene !== 'water-drop')) throw new Error(`baseline series left water-drop scene: ${JSON.stringify(baseline.entries.map((entry) => [entry.targetMs, entry.scene, entry.elapsedMs]))}`);
      const acceptanceMetricKeys = ['specularPixelRatio', 'cyanSpecularPixelRatio'];
      const diagnosticMetricKeys = ['edgeDensity', 'meanEdgeEnergy', 'lumaStddev', 'quantizedColorCount'];
      const metricComparisons = acceptanceMetricKeys.map((key) => compareWaterMetric(candidate.entries, baseline.entries, key));
      const diagnosticMetricComparisons = diagnosticMetricKeys.map((key) => compareWaterMetric(candidate.entries, baseline.entries, key));
      const improved = metricComparisons.filter((comparison) => comparison.relativeDelta >= 0.03);
      const regressed = metricComparisons.filter((comparison) => comparison.relativeDelta <= -0.03);
      const meanComparison = (series, key) => {
        const gated = series.frameComparisons.filter((comparison) => comparison.from >= waterImpactGateWindow.startMs && comparison.to <= waterImpactGateWindow.endMs);
        return gated.reduce((total, comparison) => total + comparison[key], 0) / Math.max(1, gated.length);
      };
      const candidateMotion = { diffRatio: meanComparison(candidate, 'diffRatio'), meanDelta: meanComparison(candidate, 'meanDelta') };
      const baselineMotion = { diffRatio: meanComparison(baseline, 'diffRatio'), meanDelta: meanComparison(baseline, 'meanDelta') };
      const motionRegressed = candidateMotion.diffRatio < baselineMotion.diffRatio * 0.95 && candidateMotion.meanDelta < baselineMotion.meanDelta * 0.95;
      if (motionRegressed) throw new Error(`candidate water impact dynamics regressed versus baseline inside the water-surface ROI: candidate=${JSON.stringify(candidateMotion)} baseline=${JSON.stringify(baselineMotion)}`);
      if (regressed.length > 0) {
        throw new Error(`candidate water-surface specular/cyan response regressed versus baseline: regressed=${regressed.map((item) => item.key).join(',')} metrics=${JSON.stringify(metricComparisons)}`);
      }
      return {
        measurementContract: 'central water-surface ROI (14% horizontal, 22% top, 16% bottom exclusions); specular/cyan response (3% noise tolerance) and correlated inter-frame motion regression (5% noise tolerance) are acceptance gates inside the 1050-1450ms impact window before intentional legibility dwell changes leading typography timing; later frames and edge/luma/color statistics are diagnostics only',
        sampledFramesPerBuild: candidate.entries.length,
        impactGateWindow: waterImpactGateWindow,
        impactFramesPerBuild: candidate.entries.filter((entry) => entry.targetMs >= waterImpactGateWindow.startMs && entry.targetMs <= waterImpactGateWindow.endMs).length,
        candidateMotion,
        baselineMotion,
        motionDelta: {
          diffRatioRelative: baselineMotion.diffRatio ? candidateMotion.diffRatio / baselineMotion.diffRatio - 1 : 0,
          meanDeltaRelative: baselineMotion.meanDelta ? candidateMotion.meanDelta / baselineMotion.meanDelta - 1 : 0,
        },
        improvedMetrics: improved.map((item) => item.key),
        regressedMetrics: regressed.map((item) => item.key),
        metricComparisons,
        diagnosticMetricComparisons,
        visualEvidence: {
          candidateImpactFrames: candidate.entries.filter((entry) => entry.targetMs >= waterImpactGateWindow.startMs && entry.targetMs <= waterImpactGateWindow.endMs).map((entry) => entry.screenshot),
          baselineImpactFrames: baseline.entries.filter((entry) => entry.targetMs >= waterImpactGateWindow.startMs && entry.targetMs <= waterImpactGateWindow.endMs).map((entry) => entry.screenshot),
        },
        candidateShots: candidate.entries.map((entry) => entry.screenshot),
        baselineShots: baseline.entries.map((entry) => entry.screenshot),
      };
    });
  } catch (error) {
    record(results, `${label}:scenario-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.performanceMetrics = await collectPerformanceMetrics(browser.cdp);
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1400);
    await browser.close();
  }
  return { info, results, screenshots };
}


const viewportFitMeasurementExpression = String.raw`(() => {
  const number = (value) => Math.round(value * 100) / 100;
  const rectOf = (element) => {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      left: number(rect.left), top: number(rect.top), right: number(rect.right), bottom: number(rect.bottom),
      width: number(rect.width), height: number(rect.height),
      offsetWidth: number(element.offsetWidth), offsetHeight: number(element.offsetHeight),
      scrollWidth: number(element.scrollWidth), scrollHeight: number(element.scrollHeight),
      clientWidth: number(element.clientWidth), clientHeight: number(element.clientHeight),
    };
  };
  const textOf = (element) => (element?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const q = (selector) => document.querySelector(selector);
  const qa = (selector) => [...document.querySelectorAll(selector)];
  const controlBox = (element, index) => element ? {
    index,
    text: textOf(element) || element.getAttribute('aria-label') || '',
    rect: rectOf(element),
    disabled: Boolean(element.disabled),
    visible: (() => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && rect.bottom >= 0 && rect.top <= innerHeight;
    })(),
  } : null;
  const panel = (element) => element ? {
    id: element.id,
    rect: rectOf(element),
    padding: (() => {
      const style = getComputedStyle(element);
      return {
        top: number(Number.parseFloat(style.paddingTop)),
        right: number(Number.parseFloat(style.paddingRight)),
        bottom: number(Number.parseFloat(style.paddingBottom)),
        left: number(Number.parseFloat(style.paddingLeft)),
      };
    })(),
    header: rectOf(element.querySelector('.automation-system-panel__header')),
    stage: rectOf(element.querySelector('.feature-stage')),
    details: rectOf(element.querySelector('.feature-machine-band, .automation-readout')),
    chain: rectOf(element.querySelector('.feature-machine-strip, .automation-chain')),
    copy: rectOf(element.querySelector('.feature-copy')),
    action: rectOf(element.querySelector('.film-button')),
    essentialText: textOf(element).slice(0, 300),
  } : null;
  const topHud = q('[data-hud-top]')?.getBoundingClientRect();
  const bottomHud = q('[data-hud-bottom]')?.getBoundingClientRect();
  return {
    viewport: { width: innerWidth, height: innerHeight },
    scrollY: number(scrollY),
    xOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth,
    usable: {
      top: number(topHud?.bottom ?? 0),
      bottom: number(bottomHud?.top ?? innerHeight),
      height: number((bottomHud?.top ?? innerHeight) - (topHud?.bottom ?? 0)),
    },
    blueprint: {
      chapter: rectOf(q('[data-cinematic-chapter="blueprint"]')),
      title: rectOf(q('#blueprint-title')),
      next: controlBox(q('.film-next'), 0),
    },
    hero: {
      chapter: rectOf(q('[data-cinematic-chapter="hero"]')),
      copy: rectOf(q('.film-hero-copy')),
      title: rectOf(q('.film-hero-copy .film-title')),
      caption: rectOf(q('.film-hero-caption')),
      tech: rectOf(q('.hero-tech-belt')),
      action: controlBox(q('.film-hero-caption .film-button'), 0),
    },
    projectIndex: {
      chapter: rectOf(q('[data-cinematic-chapter="project-index"]')),
      title: rectOf(q('#project-index-title')),
      instrument: rectOf(q('.project-index-instrument')),
      grid: rectOf(q('.project-index-grid')),
      note: rectOf(q('.project-index-note')),
      cards: qa('.project-index-grid > a').map((element, index) => ({ id: element.getAttribute('data-project-card'), index, rect: rectOf(element), text: textOf(element) })),
    },
    featureControls: {
      rect: rectOf(q('.feature-controls')),
      buttons: qa('.feature-controls button').map(controlBox),
    },
    features: qa('[data-project-feature-panel]').map(panel),
    automationControls: {
      rect: rectOf(q('.automation-sequence-controls')),
      buttons: qa('.automation-system-tabs button').map(controlBox),
    },
    automations: qa('[data-automation-system-panel]').map(panel),
    systems: {
      chapter: rectOf(q('[data-cinematic-chapter="systems"]')),
      frame: rectOf(q('.system-archive__frame')),
      header: rectOf(q('.system-archive__header')),
      rows: qa('.archive-row[role="tab"]').map((element, index) => ({ index, rect: rectOf(element), text: textOf(element) })),
      detail: rectOf(q('.system-archive__detail')),
      command: rectOf(q('.archive-command')),
      actions: qa('.archive-detail__actions .archive-action').map(controlBox),
    },
    contact: {
      chapter: rectOf(q('[data-cinematic-chapter="contact"]')),
      about: rectOf(q('.about-closing')),
      statement: rectOf(q('.about-statement')),
      facts: rectOf(q('.about-facts')),
      links: qa('.contact-links a, .contact-links .contact-copy').map(controlBox),
      returnControl: controlBox(q('.about-return'), 0),
    },
  };
})()`;

function viewportFitRectProblems(rect, usable, label, tolerance = 2, viewportWidth = 0) {
  if (!rect || rect.width <= 0 || rect.height <= 0) return [`${label} missing visible rectangle`];
  const problems = [];
  if (rect.top < usable.top - tolerance) problems.push(`${label} top ${rect.top} is above usable top ${usable.top}`);
  if (rect.bottom > usable.bottom + tolerance) problems.push(`${label} bottom ${rect.bottom} is below usable bottom ${usable.bottom}`);
  if (rect.left < -tolerance) problems.push(`${label} left ${rect.left} overflows the left edge`);
  if (viewportWidth && rect.right > viewportWidth + tolerance) problems.push(`${label} right ${rect.right} overflows the right edge`);
  return problems;
}

function viewportFitInsidePanelProblems(child, panelRect, usable, label) {
  const problems = [];
  if (!child || child.width <= 0 || child.height <= 0) problems.push(`${label} missing visible rectangle`);
  if (child && child.left < -2) problems.push(`${label} left ${child.left} overflows the left edge`);
  if (child && panelRect && child.right > panelRect.right + 2) problems.push(`${label} right ${child.right} overflows panel right ${panelRect.right}`);
  if (child && panelRect) {
    if (child.bottom > panelRect.bottom - 1) problems.push(`${label} bottom ${child.bottom} reaches/clips panel bottom ${panelRect.bottom}`);
    if (child.top < panelRect.top + 1) problems.push(`${label} top ${child.top} reaches/clips panel top ${panelRect.top}`);
  }
  return problems;
}

function viewportFitControlProblems(control, label) {
  if (!control || !control.visible) return [`${label} is not visible`];
  const problems = [];
  const width = control.rect?.offsetWidth ?? 0;
  const height = control.rect?.offsetHeight ?? 0;
  const renderedWidth = control.rect?.width ?? 0;
  const renderedHeight = control.rect?.height ?? 0;
  if (width < 43.75 || height < 43.75) problems.push(`${label} layout target ${width}x${height} is below 44px`);
  if (renderedWidth < 43.75 || renderedHeight < 43.75) problems.push(`${label} post-transform target ${renderedWidth}x${renderedHeight} is below 44px`);
  return problems;
}

function validateViewportFitCommon(measure, label) {
  const problems = [];
  if (measure.xOverflow > 0) problems.push(`${label} horizontal overflow ${measure.xOverflow}px`);
  if (!measure.usable || measure.usable.height < 420) problems.push(`${label} usable viewport between HUDs is invalid: ${JSON.stringify(measure.usable)}`);
  return problems;
}

function validateStaticChapterFit(measure, key) {
  const problems = validateViewportFitCommon(measure, key);
  const usable = measure.usable;
  if (key === 'blueprint') {
    problems.push(...viewportFitRectProblems(measure.blueprint.title, usable, 'blueprint title', 2, measure.viewport.width));
    problems.push(...viewportFitControlProblems(measure.blueprint.next, 'blueprint next control'));
    problems.push(...viewportFitRectProblems(measure.blueprint.next?.rect, usable, 'blueprint next control', 2, measure.viewport.width));
  }
  if (key === 'hero') {
    problems.push(...viewportFitRectProblems(measure.hero.title, usable, 'hero title', 2, measure.viewport.width));
    problems.push(...viewportFitRectProblems(measure.hero.caption, usable, 'hero caption', 2, measure.viewport.width));
    problems.push(...viewportFitRectProblems(measure.hero.tech, usable, 'hero technology spectrum', 2, measure.viewport.width));
    problems.push(...viewportFitControlProblems(measure.hero.action, 'hero project action'));
  }
  if (key === 'project-index') {
    problems.push(...viewportFitRectProblems(measure.projectIndex.title, usable, 'project-index title', 2, measure.viewport.width));
    if (measure.projectIndex.cards.length !== expectedProjects.length) problems.push(`project-index exposes ${measure.projectIndex.cards.length} cards, not six`);
    for (const card of measure.projectIndex.cards) problems.push(...viewportFitRectProblems(card.rect, usable, `project card ${card.id}`, 2, measure.viewport.width));
    if (measure.projectIndex.note) problems.push(...viewportFitRectProblems(measure.projectIndex.note, usable, 'project-index note', 3, measure.viewport.width));
  }
  if (key === 'systems') {
    problems.push(...viewportFitRectProblems(measure.systems.header, usable, 'systems archive header', 2, measure.viewport.width));
    if (measure.systems.rows.length !== expectedProjects.length) problems.push(`systems archive exposes ${measure.systems.rows.length} rows, not six`);
    for (const row of measure.systems.rows) problems.push(...viewportFitRectProblems(row.rect, usable, `archive row ${row.index + 1}`, 2, measure.viewport.width));
    for (const action of measure.systems.actions) {
      problems.push(...viewportFitControlProblems(action, `archive action ${action.text}`));
      if (action.rect && (action.rect.left < -2 || action.rect.right > measure.viewport.width + 2)) problems.push(`archive action ${action.text} horizontally overflows viewport`);
    }
    const detailTop = measure.systems.command?.top ?? measure.systems.detail?.top;
    if (detailTop != null) {
      for (const row of measure.systems.rows) {
        if (row.rect && row.rect.bottom > detailTop + 2 && row.rect.top < (measure.systems.command?.bottom ?? detailTop)) {
          problems.push(`archive row ${row.index + 1} is overlapped by the detail command (row bottom ${row.rect.bottom}, detail top ${detailTop})`);
        }
      }
    }
  }
  if (key === 'contact') {
    problems.push(...viewportFitRectProblems(measure.contact.statement, usable, 'contact statement', 2, measure.viewport.width));
    problems.push(...viewportFitRectProblems(measure.contact.facts, usable, 'contact facts', 2, measure.viewport.width));
    if (measure.contact.links.length !== 3) problems.push(`contact exposes ${measure.contact.links.length} email/copy/GitHub controls, not three`);
    for (const link of measure.contact.links) {
      problems.push(...viewportFitControlProblems(link, `contact control ${link.text}`));
      problems.push(...viewportFitRectProblems(link.rect, usable, `contact control ${link.text}`, 2, measure.viewport.width));
    }
  }
  return problems;
}

function validateFeaturePanelFit(measure, projectId) {
  const problems = validateViewportFitCommon(measure, projectId);
  const usable = measure.usable;
  const panel = measure.features.find((item) => item.id === `project-feature-${projectId}` || item.id === projectId);
  if (!panel) return [...problems, `${projectId} feature panel missing`];
  if (!panel.rect || panel.rect.left < -3 || panel.rect.right > measure.viewport.width + 3) problems.push(`${projectId} feature panel horizontally overflows viewport: ${JSON.stringify(panel.rect)}`);
  if (!panel.padding || panel.padding.top < 51.75 || panel.padding.bottom < 51.75 || panel.padding.left < 46.75 || panel.padding.right < 46.75) {
    problems.push(`${projectId} feature padding ${JSON.stringify(panel.padding)} is below the 52px vertical / 47px horizontal floor`);
  }
  if (panel.padding && (panel.padding.top > 58.5 || panel.padding.bottom > 58.5 || panel.padding.left > 58.5 || panel.padding.right > 58.5)) {
    problems.push(`${projectId} feature padding ${JSON.stringify(panel.padding)} exceeds the 58px upper bound`);
  }
  for (const [name, rect] of [['stage', panel.stage], ['details', panel.details], ['chain', panel.chain], ['action', panel.action]]) {
    problems.push(...viewportFitInsidePanelProblems(rect, panel.rect, usable, `${projectId} feature ${name}`));
  }
  for (const control of measure.featureControls.buttons.filter((item) => item.visible)) {
    problems.push(...viewportFitControlProblems(control, `feature sequence control ${control.text || control.index + 1}`));
  }
  return [...new Set(problems)];
}

function validateAutomationPanelFit(measure, projectId) {
  const problems = validateViewportFitCommon(measure, projectId);
  const usable = measure.usable;
  const panel = measure.automations.find((item) => item.id === `automation-system-${projectId}` || item.id === projectId);
  if (!panel) return [...problems, `${projectId} automation panel missing`];
  if (!panel.rect || panel.rect.left < -3 || panel.rect.right > measure.viewport.width + 3) problems.push(`${projectId} automation panel horizontally overflows viewport: ${JSON.stringify(panel.rect)}`);
  if (!panel.padding || panel.padding.top < 47.75 || panel.padding.bottom < 47.75 || panel.padding.left < 47.75 || panel.padding.right < 47.75) {
    problems.push(`${projectId} automation padding ${JSON.stringify(panel.padding)} is below the 48px floor`);
  }
  for (const [name, rect] of [['header', panel.header], ['readout', panel.details], ['chain', panel.chain]]) {
    problems.push(...viewportFitInsidePanelProblems(rect, panel.rect, usable, `${projectId} automation ${name}`));
  }
  for (const control of measure.automationControls.buttons.filter((item) => item.visible)) {
    problems.push(...viewportFitControlProblems(control, `automation system tab ${control.text || control.index + 1}`));
  }
  return [...new Set(problems)];
}

async function scrollViewportFitTarget(cdp, id, block = 'start') {
  const found = await evaluate(cdp, `(() => {
    const element = document.getElementById(${JSON.stringify(id)});
    if (!element) return false;
    element.scrollIntoView({ block: ${JSON.stringify(block)}, inline: 'nearest', behavior: 'instant' });
    return true;
  })()`);
  if (!found) throw new Error(`viewport-fit target #${id} is missing`);
  await sleep(760);
  return evaluate(cdp, viewportFitMeasurementExpression);
}


async function testViewportFitDepthStops(cdp, results, screenshots, label, language = 'vi') {
  await attempt(results, `${label}:viewport-fit-depth-stops-${language}`, async () => {
    const clockScript = await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: controlledIntroClockInjection() });
    try {
      const restartToken = `viewport-depth-${language}-${Date.now()}`;
      const continuityUrl = new URL(appUrl);
      continuityUrl.searchParams.set('restart', restartToken);
      await cdp.send('Page.navigate', { url: continuityUrl.toString() });
      await waitFor(
        cdp,
        `location.search.includes(${JSON.stringify(restartToken)}) && Boolean(document.querySelector('[data-intro-scene]')) && typeof window.__setControlledIntroNow === 'function'`,
        'fresh controlled viewport-fit intro',
        5000,
      );
      const captureImageCount = expectedProjects.filter((project) => project.visual.type === 'capture').length;
      await waitFor(
        cdp,
        `[...document.querySelectorAll('.intro-project-capture img')].length === ${captureImageCount} && [...document.querySelectorAll('.intro-project-capture img')].every((image) => image.complete && image.naturalWidth > 400)`,
        'viewport-fit intro captures loaded',
        7000,
      );
      const issues = [];
      const evidence = [];
      for (const [stopIndex, stop] of introContract.projectStops.entries()) {
        const expectedProject = expectedProjects.find((project) => project.id === stop.projectId);
        const targetMs = ((stop.start + stop.end) / 2) * 1000;
        await evaluate(cdp, `window.__setControlledIntroNow(${targetMs}); new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
        const continuity = await evaluate(cdp, introContinuitySnapshotExpression);
        continuity.elapsedMs = continuity.now;
        const states = continuity.projectStops ?? [];
        const state = states.find((item) => item.projectId === stop.projectId) ?? null;
        const validation = validateProjectDepthStopState(
          state,
          expectedProject,
          stop,
          stopIndex,
          false,
          language,
          `${label}:${stop.projectId}@${Math.round(targetMs)}ms`,
          { width: continuity.viewportWidth, height: continuity.viewportHeight },
        );
        issues.push(...validation.issues);
        const otherStrong = states.filter((item) => item.projectId !== stop.projectId && item.opacity > 0.16 && item.visibility !== 'hidden');
        if (otherStrong.length > 0) issues.push(`${stop.projectId}: other project panels remain visible at its laptop-fit midpoint: ${otherStrong.map((item) => `${item.projectId}@${item.opacity}`).join(',')}`);
        const chrome = continuity.chrome;
        if (!chrome || chrome.visibleChromeCount !== 0) issues.push(`${stop.projectId}: laptop-fit midpoint is not chromeless: ${JSON.stringify(chrome?.visibleChrome ?? chrome)}`);
        if (!chrome?.skip?.exists || chrome.skip.count !== 1 || chrome.skip.disabled || chrome.skip.rect.width < 44 || chrome.skip.rect.height < 44 || !chrome.skip.hitSkip) {
          issues.push(`${stop.projectId}: laptop-fit midpoint skip control is absent or below 44px: ${JSON.stringify(chrome?.skip)}`);
        }
        const shot = await capture(screenshots, cdp, `${label}-depth-stop-${stop.projectId}`);
        evidence.push({
          projectId: stop.projectId,
          elapsedMs: Math.round(continuity.elapsedMs),
          targetMs: Math.round(targetMs),
          titleFontSize: state?.title?.fontSize ?? null,
          panelRect: state?.rect ?? null,
          titleRect: state?.title?.rect ?? null,
          artifactRect: state?.artifact?.rect ?? null,
          screenshot: shot.relativePath,
        });
      }
      assert(issues.length === 0, issues.join(' | '));
      if (await evaluate(cdp, `Boolean(document.querySelector('[data-skip-intro]'))`)) {
        await clickSelector(cdp, '[data-skip-intro]', 0, { scrollIntoView: false }).catch(() => null);
        await sleep(520);
      }
      return { depthStops: evidence.length, evidence };
    } finally {
      if (clockScript.identifier) await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: clockScript.identifier }).catch(() => null);
    }
  });
}

async function testViewportFitStaticChapters(cdp, results, screenshots, label) {
  await attempt(results, `${label}:viewport-fit-static-chapters`, async () => {
    const problems = [];
    const geometry = {};
    for (const key of ['blueprint', 'hero', 'project-index', 'systems', 'contact']) {
      const measure = await scrollViewportFitTarget(cdp, key, 'start');
      const snap = await snapshot(cdp);
      try { assertResponsiveSafety(snap); } catch (error) { problems.push(`${key}: ${error instanceof Error ? error.message : String(error)}`); }
      problems.push(...validateStaticChapterFit(measure, key));
      geometry[key] = {
        usable: measure.usable,
        chapter: measure[key === 'project-index' ? 'projectIndex' : key]?.chapter ?? null,
        xOverflow: measure.xOverflow,
        smallTargets: snap.smallTargets,
      };
      await capture(screenshots, cdp, `${label}-fit-${key}`);
    }
    assert(problems.length === 0, problems.join(' | '));
    return geometry;
  });
}

async function testViewportFitSequences(cdp, results, screenshots, label, language = 'vi') {
  await attempt(results, `${label}:viewport-fit-feature-panels-${language}`, async () => {
    const problems = [];
    const geometry = {};
    for (const project of expectedProjects) {
      const measure = await scrollViewportFitTarget(cdp, `project-feature-${project.id}`, 'start');
      const snap = await snapshot(cdp);
      try { assertResponsiveSafety(snap); } catch (error) { problems.push(`${project.id}: ${error instanceof Error ? error.message : String(error)}`); }
      problems.push(...validateFeaturePanelFit(measure, project.id));
      const panel = measure.features.find((item) => item.id === `project-feature-${project.id}`);
      geometry[project.id] = { panel: panel?.rect ?? null, details: panel?.details ?? null, chain: panel?.chain ?? null, usable: measure.usable };
      if (project.id === expectedProjects[0].id) await capture(screenshots, cdp, `${label}-fit-feature-${project.id}-${language}`);
    }
    assert(problems.length === 0, [...new Set(problems)].join(' | '));
    return geometry;
  });

  await attempt(results, `${label}:viewport-fit-automation-panels-${language}`, async () => {
    const problems = [];
    const geometry = {};
    for (const project of expectedProjects) {
      const measure = await scrollViewportFitTarget(cdp, `automation-system-${project.id}`, 'start');
      const snap = await snapshot(cdp);
      try { assertResponsiveSafety(snap); } catch (error) { problems.push(`${project.id}: ${error instanceof Error ? error.message : String(error)}`); }
      problems.push(...validateAutomationPanelFit(measure, project.id));
      const panel = measure.automations.find((item) => item.id === `automation-system-${project.id}`);
      geometry[project.id] = { panel: panel?.rect ?? null, readout: panel?.details ?? null, chain: panel?.chain ?? null, usable: measure.usable };
      if (project.id === expectedProjects[0].id) await capture(screenshots, cdp, `${label}-fit-automation-${project.id}-${language}`);
    }
    assert(problems.length === 0, [...new Set(problems)].join(' | '));
    return geometry;
  });
}

async function runViewportFitViewport({ label, width, height }) {
  const pointerSettings = 'primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
  const browser = await launchChromium({ name: label, tmpDir, width, height, extraArgs: ['--use-angle=gl', `--blink-settings=${pointerSettings}`] });
  const results = [];
  const screenshots = [];
  const info = { label, width, height, mobile: false, targeted: 'viewport-fit', browserVersion: browser.browserVersion };
  const observations = createObservations(browser.cdp);
  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, width, height, false);
    await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: auroraProbeInjection() });
    await navigate(browser.cdp, appUrl);
    await waitForCinematicShell(browser.cdp, 13000);
    await sleep(220);
    await testViewportFitDepthStops(browser.cdp, results, screenshots, label, 'vi');
    if (await evaluate(browser.cdp, `Boolean(document.querySelector('[data-skip-intro]'))`)) {
      await clickSelector(browser.cdp, '[data-skip-intro]', 0, { scrollIntoView: false }).catch(() => null);
      await sleep(520);
    }
    await testViewportFitStaticChapters(browser.cdp, results, screenshots, label);
    await testViewportFitSequences(browser.cdp, results, screenshots, label, 'vi');
    await clickSelector(browser.cdp, '[data-language-toggle] button[lang="en"]', 0, { scrollIntoView: false });
    await waitFor(browser.cdp, `document.documentElement.lang === 'en'`, 'viewport-fit English language state', 3500);
    await sleep(360);
    await testViewportFitSequences(browser.cdp, results, screenshots, label, 'en');
    info.final = await snapshot(browser.cdp);
  } catch (error) {
    record(results, `${label}:viewport-fit-scenario-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.performanceMetrics = await collectPerformanceMetrics(browser.cdp);
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1400);
    await browser.close();
  }
  return { info, results, screenshots };
}


function spoofedGpuInjection() {
  return `
for (const proto of [window.WebGL2RenderingContext?.prototype, window.WebGLRenderingContext?.prototype]) {
  if (!proto) continue;
  const orig = proto.getParameter;
  proto.getParameter = function(p) {
    const out = orig.call(this, p);
    if (typeof out === 'string' && /swiftshader|llvmpipe|softpipe|software|basic render|virgl/i.test(out)) return 'NVIDIA GeForce RTX 4070';
    return out;
  };
}
`;
}

async function sweepCinematicComposition(cdp, screenshots, label, language) {
  const scrollHeight = await evaluate(cdp, 'document.documentElement.scrollHeight');
  const samples = [];
  for (let step = 0; step <= 20; step += 1) {
    const fraction = step / 20;
    await evaluate(cdp, `scrollTo({ top: ${fraction} * (${scrollHeight} - innerHeight), behavior: 'instant' })`);
    await sleep(640);
    let measurement = await evaluate(cdp, compositionMeasurementExpression);
    const hasUnrecoveredMaterialPanel = (data) => [...(data.featurePanels ?? []), ...(data.automationPanels ?? [])]
      .some((panel) => (panel.viewportRatio ?? 0) >= 0.12 && (panel.opacity ?? 1) < 0.62);
    if (hasUnrecoveredMaterialPanel(measurement)) {
      await sleep(720);
      const settled = await evaluate(cdp, compositionMeasurementExpression);
      settled.recoveredAfterAdditionalSettle = !hasUnrecoveredMaterialPanel(settled);
      measurement = settled;
    }
    measurement.fraction = fraction;
    measurement.step = step;
    if (step % 2 === 0) {
      const shot = await capture(screenshots, cdp, `${label}-composition-${language}-f${String(step * 5).padStart(3, '0')}`);
      measurement.screenshot = shot.relativePath;
    }
    samples.push(measurement);
  }
  return { scrollHeight, samples };
}

function compositionCaptureStats(samples) {
  const stats = new Map();
  for (const sample of samples) {
    for (const panel of sample.featurePanels ?? []) {
      if (!panel.capture || !panel.rect || panel.capture.width < 80) continue;
      const current = stats.get(panel.id) ?? { width: 0, ratio: 0, state: null, fraction: null };
      if (panel.capture.width > current.width) {
        stats.set(panel.id, { width: panel.capture.width, ratio: panel.captureRatio, state: panel.state, fraction: sample.fraction });
      } else if (!current.ratio && panel.captureRatio > current.ratio) {
        stats.set(panel.id, { ...current, ratio: panel.captureRatio });
      }
    }
  }
  return Object.fromEntries(stats);
}


function compositionTravelStats(samples) {
  const byProject = new Map();
  for (const sample of samples) {
    for (const panel of sample.featurePanels ?? []) {
      if (!byProject.has(panel.id)) byProject.set(panel.id, []);
      byProject.get(panel.id).push({
        captureY: panel.travel?.captureRelativeY ?? 0,
        copyY: panel.travel?.copyRelativeY ?? 0,
        chainY: panel.travel?.chainRelativeY ?? 0,
        titleY: panel.travel?.titleRelativeY ?? 0,
        artifactLayerY: panel.motion?.artifactLayerY ?? 0,
        copyLayerY: panel.motion?.copyLayerY ?? 0,
        chainLayerY: panel.motion?.chainLayerY ?? 0,
        velocity: Math.abs(panel.motion?.velocity ?? 0),
        scanDuration: panel.motion?.scanDuration ?? 0,
      });
    }
  }
  const range = (values) => values.length ? Math.round((Math.max(...values) - Math.min(...values)) * 100) / 100 : 0;
  const stats = {};
  for (const [id, rows] of byProject) {
    stats[id] = {
      samples: rows.length,
      captureTravelRange: range(rows.map((row) => row.captureY)),
      copyTravelRange: range(rows.map((row) => row.copyY)),
      chainTravelRange: range(rows.map((row) => row.chainY)),
      titleTravelRange: range(rows.map((row) => row.titleY)),
      artifactLayerYRange: range(rows.map((row) => row.artifactLayerY)),
      copyLayerYRange: range(rows.map((row) => row.copyLayerY)),
      chainLayerYRange: range(rows.map((row) => row.chainLayerY)),
      maxVelocity: rows.length ? Math.round(Math.max(...rows.map((row) => row.velocity)) * 1000) / 1000 : 0,
      minScanDuration: rows.length ? Math.round(Math.min(...rows.map((row) => row.scanDuration || 99)) * 100) / 100 : 0,
    };
  }
  return stats;
}

function assertVisibleFeatureTravel(stats, mobile) {
  const problems = [];
  const minimums = mobile
    ? { capture: 82, copy: 22, chain: 30, artifactVar: 62, copyVar: 17, chainVar: 24 }
    : { capture: 128, copy: 32, chain: 42, artifactVar: 96, copyVar: 25, chainVar: 36 };
  for (const project of expectedProjects) {
    const stat = stats[project.id];
    if (!stat || stat.samples < 3) {
      problems.push(`${project.id}: insufficient continuous-scroll feature measurements ${JSON.stringify(stat)}`);
      continue;
    }
    if (stat.captureTravelRange < minimums.capture) problems.push(`${project.id}: capture travel is only ${stat.captureTravelRange}px, below the visible-lane floor ${minimums.capture}px`);
    if (stat.copyTravelRange < minimums.copy) problems.push(`${project.id}: copy travel is only ${stat.copyTravelRange}px, below the visible-layer floor ${minimums.copy}px`);
    if (stat.chainTravelRange < minimums.chain) problems.push(`${project.id}: chain travel is only ${stat.chainTravelRange}px, below the visible-layer floor ${minimums.chain}px`);
    if (stat.artifactLayerYRange < minimums.artifactVar) problems.push(`${project.id}: artifact layer variable range is only ${stat.artifactLayerYRange}px`);
    if (stat.copyLayerYRange < minimums.copyVar) problems.push(`${project.id}: copy layer variable range is only ${stat.copyLayerYRange}px`);
    if (stat.chainLayerYRange < minimums.chainVar) problems.push(`${project.id}: chain layer variable range is only ${stat.chainLayerYRange}px`);
  }
  return problems;
}

async function testVisibleMotionTravel(cdp, results, screenshots, label, mobile) {
  await attempt(results, `${label}:visible-layer-travel-continuous-scroll`, async () => {
    const bounds = await evaluate(cdp, `(() => {
      const panels = [...document.querySelectorAll('[data-project-feature-panel]')];
      if (!panels.length) return null;
      const documentTop = (element) => element.getBoundingClientRect().top + window.scrollY;
      const firstTop = documentTop(panels[0]);
      const last = panels[panels.length - 1];
      const end = documentTop(last) + last.getBoundingClientRect().height + innerHeight * 0.8;
      const start = Math.max(0, firstTop - innerHeight * 1.45);
      scrollTo({ top: start, behavior: 'instant' });
      return { start, end, firstTop, panelCount: panels.length };
    })()`);
    assert(bounds && bounds.panelCount === expectedProjects.length, `continuous travel probe could not find all feature panels: ${JSON.stringify(bounds)}`);
    await sleep(520);
    const delta = mobile ? 620 : 560;
    const steps = Math.max(12, Math.min(mobile ? 30 : 24, Math.ceil((bounds.end - bounds.start) / delta) + 2));
    const samples = [];
    const screenshotSteps = new Set([Math.floor(steps * 0.28), Math.floor(steps * 0.58)]);
    for (let step = 0; step < steps; step += 1) {
      await dispatchWheel(cdp, { x: mobile ? 195 : 720, y: mobile ? 430 : 450, deltaY: delta });
      await sleep(mobile ? 150 : 135);
      const measurement = await evaluate(cdp, compositionMeasurementExpression);
      measurement.continuousStep = step;
      if (screenshotSteps.has(step)) {
        const shot = await capture(screenshots, cdp, `${label}-visible-motion-step-${String(step).padStart(2, '0')}`);
        measurement.screenshot = shot.relativePath;
      }
      samples.push(measurement);
    }
    await sleep(520);
    const stats = compositionTravelStats(samples);
    const problems = assertVisibleFeatureTravel(stats, mobile);
    const maxVelocity = Math.max(...Object.values(stats).map((stat) => stat.maxVelocity ?? 0));
    const minScanDuration = Math.min(...Object.values(stats).map((stat) => stat.minScanDuration || 99));
    if (maxVelocity < 0.12) problems.push(`continuous wheel input did not produce measured scene velocity: max=${maxVelocity}`);
    if (!(minScanDuration < 6.05)) problems.push(`velocity-reactive feature scanlines did not accelerate: minimum duration=${minScanDuration}s`);
    assert(problems.length === 0, `visible motion travel failed: ${problems.join(' | ')}`);
    return { start: bounds.start, end: bounds.end, delta, steps, maxVelocity, minScanDuration, stats };
  });
}

async function testCinematicCompositionSweep(cdp, results, screenshots, label, mobile, language) {
  await attempt(results, `${label}:composition-cleanliness-dense-sweep-${language}`, async () => {
    const actualLanguage = await evaluate(cdp, 'document.documentElement.lang');
    assert(actualLanguage === language, `composition sweep ran in wrong language: expected ${language}, got ${actualLanguage}`);
    const { scrollHeight, samples } = await sweepCinematicComposition(cdp, screenshots, label, language);
    const problems = [];
    const materialPanelOpacity = [];
    const maxHoles = [];
    for (const sample of samples) {
      const at = `f=${sample.fraction} y=${sample.scrollY}`;
      if (sample.xOverflow > 0) problems.push(`${at}: horizontal overflow ${sample.xOverflow}px`);
      if ((sample.textOverlaps ?? []).length > 0) problems.push(`${at}: text-over-capture overlaps ${JSON.stringify(sample.textOverlaps.slice(0, 3))}`);
      if ((sample.captionProblems ?? []).length > 0) problems.push(`${at}: caption clipping/overlap ${JSON.stringify(sample.captionProblems.slice(0, 3))}`);
      if ((sample.collisions ?? []).length > 0) problems.push(`${at}: panel collision ${JSON.stringify(sample.collisions.slice(0, 3))}`);
      for (const [type, panels] of [['feature', sample.featurePanels ?? []], ['automation', sample.automationPanels ?? []]]) {
        for (const panel of panels) {
          if ((panel.viewportRatio ?? 0) < 0.12) continue;
          materialPanelOpacity.push({ type, id: panel.id, opacity: panel.opacity, computedOpacity: panel.computedOpacity, blur: panel.computedBlur, fraction: sample.fraction });
          if ((panel.opacity ?? 0) < 0.62) problems.push(`${at}: ${type} panel ${panel.id} is materially visible but nearly transparent (opacity=${panel.opacity}, ratio=${panel.viewportRatio}), creating a dead transition hole`);
          if ((panel.computedBlur ?? 0) > 1.6) problems.push(`${at}: ${type} panel ${panel.id} is materially visible but over-blurred (blur=${panel.computedBlur}, ratio=${panel.viewportRatio})`);
        }
      }
      if (sample.largestHole?.height) maxHoles.push({ fraction: sample.fraction, scrollY: sample.scrollY, hole: sample.largestHole, meaningfulBoxes: sample.meaningfulBoxes });
    }
    const captureStats = compositionCaptureStats(samples);
    for (const project of expectedProjects) {
      const stat = captureStats[project.id];
      if (!stat) {
        problems.push(`${project.id}: no rendered feature capture was measured during the dense sweep`);
        continue;
      }
      if (!mobile && (stat.width < 776.5 || stat.ratio < 0.655)) problems.push(`${project.id}: desktop capture dominance regressed: ${JSON.stringify(stat)}`);
      if (mobile && stat.ratio < 0.865) problems.push(`${project.id}: mobile capture dominance regressed: ${JSON.stringify(stat)}`);
    }
    assert(problems.length === 0, `composition cleanliness failed: ${problems.slice(0, 18).join(' | ')}${problems.length > 18 ? ` | plus ${problems.length - 18} more` : ''}`);
    return {
      scrollHeight,
      sampleCount: samples.length,
      firstFraction: samples[0]?.fraction,
      lastFraction: samples.at(-1)?.fraction,
      captureStats,
      travelStats: compositionTravelStats(samples),
      overlapCount: samples.reduce((total, sample) => total + (sample.textOverlaps?.length ?? 0), 0),
      captionProblemCount: samples.reduce((total, sample) => total + (sample.captionProblems?.length ?? 0), 0),
      collisionCount: samples.reduce((total, sample) => total + (sample.collisions?.length ?? 0), 0),
      minimumMaterialPanelOpacity: materialPanelOpacity.reduce((minimum, item) => Math.min(minimum, item.opacity ?? 1), 1),
      holeDiagnostics: maxHoles.sort((a, b) => (b.hole?.height ?? 0) - (a.hole?.height ?? 0)).slice(0, 4),
    };
  });
}

async function runCompositionViewport({ label, width, height, mobile }) {
  const pointerSettings = mobile
    ? 'primaryHoverType=1,availableHoverTypes=1,primaryPointerType=2,availablePointerTypes=2'
    : 'primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
  const browser = await launchChromium({ name: `${label}-composition`, tmpDir, width, height, extraArgs: ['--enable-unsafe-swiftshader', `--blink-settings=${pointerSettings}`] });
  const results = [];
  const screenshots = [];
  const info = { label, width, height, mobile, targeted: 'composition-spoofed-gpu', browserVersion: browser.browserVersion };
  const observations = createObservations(browser.cdp);
  try {
    await preparePage(browser.cdp, observations);
    await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: spoofedGpuInjection() });
    await setViewport(browser.cdp, width, height, mobile);
    await navigate(browser.cdp, appUrl);
    await waitForCinematicShell(browser.cdp, mobile ? 11000 : 13000);
    info.gpuRenderer = await evaluate(browser.cdp, `(() => { const canvas=document.createElement('canvas'); const gl=canvas.getContext('webgl2')||canvas.getContext('webgl'); if(!gl) return null; const debug=gl.getExtension('WEBGL_debug_renderer_info'); return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); })()`);
    if (await evaluate(browser.cdp, `Boolean(document.querySelector('[data-skip-intro]'))`)) {
      await clickSelector(browser.cdp, '[data-skip-intro]', 0, { scrollIntoView: false }).catch(() => null);
      await sleep(680);
    }
    await testVisibleMotionTravel(browser.cdp, results, screenshots, label, mobile);
    await testCinematicCompositionSweep(browser.cdp, results, screenshots, label, mobile, 'vi');
    await clickSelector(browser.cdp, '[data-language-toggle] button[lang="en"]', 0, { scrollIntoView: false });
    await waitFor(browser.cdp, `document.documentElement.lang === 'en'`, 'composition English language state', 3500);
    await sleep(300);
    await testCinematicCompositionSweep(browser.cdp, results, screenshots, label, mobile, 'en');
    info.final = await snapshot(browser.cdp);
  } catch (error) {
    record(results, `${label}:composition-scenario-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.performanceMetrics = await collectPerformanceMetrics(browser.cdp);
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1400);
    await browser.close();
  }
  return { info, results, screenshots };
}

async function runInteractiveViewport({ label, width, height, mobile }) {
  const pointerSettings = mobile
    ? 'primaryHoverType=1,availableHoverTypes=1,primaryPointerType=2,availablePointerTypes=2'
    : 'primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
  const browser = await launchChromium({ name: label, tmpDir, width, height, extraArgs: ['--use-angle=gl', `--blink-settings=${pointerSettings}`] });
  const results = [];
  const screenshots = [];
  const info = { label, width, height, mobile, browserVersion: browser.browserVersion };
  const observations = createObservations(browser.cdp);

  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, width, height, mobile);
    await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: auroraProbeInjection() });
    await navigate(browser.cdp, appUrl);
    await waitForCinematicShell(browser.cdp, mobile ? 11000 : 13000);
    await sleep(180);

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

    await testDefaultVietnameseContract(browser.cdp, results, label);
    await testDirectedIntroSequence(browser.cdp, results, info, screenshots, label, mobile);
    await testIntroContinuitySequence(browser.cdp, results, screenshots, label, mobile, 'vi');
    await testBootSkip(browser.cdp, results, info, screenshots, label);
    await testContractAndOpening(browser.cdp, results, info, screenshots, label, width, height, mobile);
    await testChapterJourney(browser.cdp, results, info, screenshots, label, width, height, mobile);
    await testProjectIndexAndFeature(browser.cdp, results, screenshots, label, mobile);
    await testRealProductImagery(browser.cdp, results, screenshots, label, mobile);
    await testProjectInteractions(browser.cdp, results, screenshots, label);
    await testAutomationFlow(browser.cdp, results, screenshots, label);
    await testSystemsAndContact(browser.cdp, results, screenshots, label, mobile);
    await testRichnessContract(browser.cdp, results, info, screenshots, label, mobile);
    await testSoftGeometryContract(browser.cdp, results, label, 'cinematic');
    await testKeyboardAccessibility(browser.cdp, results, info, screenshots, label);
    await testScrollFirstSequences(browser.cdp, results, screenshots, label, mobile, 'vi');
    await testBuilderStatementInteractive(browser.cdp, results, label, 'vi');
    await testEnglishLanguageContract(browser.cdp, results, screenshots, label, mobile);
    await testIntroContinuitySequence(browser.cdp, results, screenshots, label, mobile, 'en');
    await testScrollFirstSequences(browser.cdp, results, screenshots, label, mobile, 'en');
    await testBuilderStatementInteractive(browser.cdp, results, label, 'en');
    await testEnglishIntroBuilderStatement(browser.cdp, results, label);

    info.final = await snapshot(browser.cdp);
    await attempt(results, `${label}:final-responsive-regression`, async () => {
      assertResponsiveSafety(info.final);
      assertEightChapterContract(info.final);
      return { overflow: info.final.scroll.xOverflow, smallTargets: info.final.smallTargets.length, h1Count: info.final.h1Count };
    });
  } catch (error) {
    record(results, `${label}:scenario-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.performanceMetrics = await collectPerformanceMetrics(browser.cdp);
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1400);
    await browser.close();
  }

  return { info, results, screenshots };
}


async function runWavefixViewport({ label, width, height, mobile, includeDepthSpot }) {
  const pointerSettings = mobile
    ? 'primaryHoverType=1,availableHoverTypes=1,primaryPointerType=2,availablePointerTypes=2'
    : 'primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
  const browser = await launchChromium({ name: `${label}-wavefix`, tmpDir, width, height, extraArgs: ['--use-angle=gl', `--blink-settings=${pointerSettings}`] });
  const results = [];
  const screenshots = [];
  const info = { label, width, height, mobile, targeted: 'wavefix', browserVersion: browser.browserVersion };
  const observations = createObservations(browser.cdp);
  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, width, height, mobile);
    await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: auroraProbeInjection() });
    await navigate(browser.cdp, appUrl);
    await waitForCinematicShell(browser.cdp, mobile ? 11000 : 13000);
    await sleep(240);
    if (includeDepthSpot) await testDepthStopSpotCheck(browser.cdp, results, screenshots, label, mobile, 'vi');
    if (await evaluate(browser.cdp, `Boolean(document.querySelector('[data-skip-intro]'))`)) {
      await clickSelector(browser.cdp, '[data-skip-intro]', 0, { scrollIntoView: false }).catch(() => null);
      await sleep(420);
    }
    await testScrollMotionSystem(browser.cdp, results, screenshots, label, mobile, 'vi');
    await clickSelector(browser.cdp, '[data-language-toggle] button[lang="en"]', 0, { scrollIntoView: false });
    await waitFor(browser.cdp, `document.documentElement.lang === 'en'`, 'wavefix English language state', 3000);
    await sleep(240);
    await testScrollMotionSystem(browser.cdp, results, screenshots, label, mobile, 'en');
    info.final = await snapshot(browser.cdp);
  } catch (error) {
    record(results, `${label}:wavefix-scenario-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.performanceMetrics = await collectPerformanceMetrics(browser.cdp);
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1400);
    await browser.close();
  }
  return { info, results, screenshots };
}

async function runTargetedInteractiveViewport({ label, width, height, mobile }) {
  const pointerSettings = mobile
    ? 'primaryHoverType=1,availableHoverTypes=1,primaryPointerType=2,availablePointerTypes=2'
    : 'primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
  const browser = await launchChromium({ name: `${label}-targeted`, tmpDir, width, height, extraArgs: ['--use-angle=gl', `--blink-settings=${pointerSettings}`] });
  const results = [];
  const screenshots = [];
  const info = { label, width, height, mobile, targeted: true, browserVersion: browser.browserVersion };
  const observations = createObservations(browser.cdp);
  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, width, height, mobile);
    const url = new URL(appUrl);
    url.hash = 'hero';
    await navigate(browser.cdp, url.toString());
    await waitForCinematicShell(browser.cdp, mobile ? 11000 : 13000);
    await sleep(500);
    await testWheelSequenceSmoke(browser.cdp, results, screenshots, label, mobile, 'vi');
    for (const language of ['en', 'vi']) {
      await evaluate(browser.cdp, `window.localStorage.setItem('portfolio-language', ${JSON.stringify(language)})`);
      const languageUrl = new URL(url.toString());
      languageUrl.searchParams.set('acceptance-language', language);
      await navigate(browser.cdp, languageUrl.toString());
      await waitForCinematicShell(browser.cdp, mobile ? 11000 : 13000);
      await sleep(500);
      if (language === 'en') await testWheelSequenceSmoke(browser.cdp, results, screenshots, label, mobile, 'en');
    }
    await testRealProductImagery(browser.cdp, results, screenshots, label, mobile);
    await testRichnessContract(browser.cdp, results, info, screenshots, label, mobile);
    info.final = await snapshot(browser.cdp);
  } catch (error) {
    record(results, `${label}:targeted-scenario-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.performanceMetrics = await collectPerformanceMetrics(browser.cdp);
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1400);
    await browser.close();
  }
  return { info, results, screenshots };
}


async function runKeyboardTargetViewport({ label, width, height, mobile }) {
  const pointerSettings = mobile
    ? 'primaryHoverType=1,availableHoverTypes=1,primaryPointerType=2,availablePointerTypes=2'
    : 'primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
  const browser = await launchChromium({ name: `${label}-keyboard-target`, tmpDir, width, height, extraArgs: ['--use-angle=gl', `--blink-settings=${pointerSettings}`] });
  const results = [];
  const screenshots = [];
  const info = { label, width, height, mobile, targeted: 'keyboard', browserVersion: browser.browserVersion };
  const observations = createObservations(browser.cdp);
  try {
    await preparePage(browser.cdp, observations);
    await setViewport(browser.cdp, width, height, mobile);
    await browser.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: auroraProbeInjection() });
    await navigate(browser.cdp, appUrl);
    await waitForCinematicShell(browser.cdp, mobile ? 11000 : 13000);
    await sleep(300);
    await testBootSkip(browser.cdp, results, info, screenshots, label);
    await testProjectInteractions(browser.cdp, results, screenshots, label);
    await testKeyboardAccessibility(browser.cdp, results, info, screenshots, label);
    await testAutomationObservatoryContract(browser.cdp, results, screenshots, label);
    info.final = await snapshot(browser.cdp);
  } catch (error) {
    record(results, `${label}:keyboard-target-fatal`, 'fail', error instanceof Error ? error.message : String(error));
  } finally {
    info.performanceMetrics = await collectPerformanceMetrics(browser.cdp);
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
  const referenceScrubbed = snap.bodyText.replace(/cùng Phong|together with Phong/gi, '');
  check(!/phonh\.io\.vn/i.test(snap.bodyText) && !/\bPhong\b/.test(referenceScrubbed), `${mode} fallback copies reference identity or URL beyond the factual PaintCode collaboration`);
  check(!/IELTS\s+Tutor|Dynamic\s+Taskbar|ielts-tutor|dynamic-taskbar/i.test(snap.bodyText), `${mode} fallback exposes retired IELTS Tutor/Dynamic Taskbar lineup copy`);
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
    await attempt(results, `${label}:pointer-effects-absent-clean-${mode}`, async () => {
      const state = await evaluate(browser.cdp, pointerChoreographyExpression());
      if (mode === 'reduced-motion') assert(state.media.reduced, `reduced-motion media did not apply: ${JSON.stringify(state.media)}`);
      assert(!state.cursor.exists || state.cursor.display === 'none' || (!state.cursor.visible && state.cursor.opacity === 0), `${mode} fallback exposes the diver-lamp cursor: ${JSON.stringify(state.cursor)}`);
      assert(state.cleanliness.magneticAttributeCount === 0 && state.cleanliness.tiltLiveCount === 0 && state.cleanliness.inlineMagnetCount === 0 && state.cleanliness.inlineTiltCount === 0 && state.cleanliness.inlineSheenCount === 0, `${mode} fallback leaks magnetic/tilt/sheen state: ${JSON.stringify(state.cleanliness)}`);
      return { media: state.media, cursorExists: state.cursor.exists, cleanliness: state.cleanliness };
    });
    await attempt(results, `${label}:interior-richness-absent-clean-${mode}`, async () => {
      const state = await evaluate(browser.cdp, interiorOceanExpression);
      assert(state.interior.count === 0, `${mode} fallback leaks the post-intro interior ocean layer: ${JSON.stringify(state.interior)}`);
      assert(state.pointerInlineCount === 0, `${mode} fallback leaks pointer-reactive hero shell variables: ${JSON.stringify(state.shellVars)}`);
      assert(state.motionInstrumentedPanelCount === 0, `${mode} fallback leaks live scroll-motion instrumentation: panels=${state.motionInstrumentedPanelCount}`);
      assert(state.automationPackets.count === 0 || state.automationPackets.animatedCount === 0, `${mode} fallback leaks animated scroll-lit automation packets: ${JSON.stringify(state.automationPackets)}`);
      const heroObservatory = state.hero?.observatory;
      const liveHeroAnimationCount = (heroObservatory?.godrayAnimatedCount ?? 0) + (heroObservatory?.ringAnimatedCount ?? 0) + (heroObservatory?.satelliteAnimatedCount ?? 0) + (heroObservatory?.snowAnimatedCount ?? 0) + (String(heroObservatory?.scanAnimation).includes('hero-scan-rotate') ? 1 : 0) + (String(heroObservatory?.glowAnimation).includes('hero-core-breathe') ? 1 : 0);
      assert(!heroObservatory?.exists || liveHeroAnimationCount === 0, `${mode} fallback leaks live hero observatory animation: ${JSON.stringify(heroObservatory)}`);
      return { media: state.media, interiorCount: state.interior.count, pointerInlineCount: state.pointerInlineCount, motionInstrumentedPanelCount: state.motionInstrumentedPanelCount, heroObservatoryExists: Boolean(heroObservatory?.exists), liveHeroAnimationCount };
    });
    await testSoftGeometryContract(browser.cdp, results, label, mode);
    await capture(screenshots, browser.cdp, `${label}-01-fallback-opening`);
    await testFallbackBilingualContract(browser.cdp, results, screenshots, label, mode);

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
    info.performanceMetrics = await collectPerformanceMetrics(browser.cdp);
    info.observations = observations;
    info.browserStderrTail = browser.stderr().slice(-1400);
    await browser.close();
  }

  return { info, results, screenshots };
}


async function testViewportFitSourceContract(results) {
  await attempt(results, 'production:viewport-fit-target-size-source-contract', async () => {
    const controlCss = ['global.css', 'feature.css', 'automation.css']
      .map((file) => fs.readFileSync(path.join(sourceRoot, 'src/styles', file), 'utf8'))
      .join('\n');
    const archiveCss = fs.readFileSync(path.join(sourceRoot, 'src/styles/system-archive.css'), 'utf8');
    const issues = [];
    const archiveBase = /\.archive-action\s*\{[^}]*min-height:\s*48px/.test(archiveCss);
    if (!archiveBase) issues.push('base .archive-action contract is not min-height: 48px');
    const archiveActionRules = [...archiveCss.matchAll(/\.archive-action\s*\{([^}]*)\}/g)].map((match) => match[1]);
    const reducedArchiveHeights = archiveActionRules
      .map((body) => /min-height:\s*([\d.]+)px/.exec(body))
      .filter(Boolean)
      .map((match) => Number(match[1]))
      .filter((value) => value < 44);
    if (reducedArchiveHeights.length > 0) issues.push(`archive-action media/base rules reduce min-height below 44px: ${reducedArchiveHeights.join(', ')}`);
    const featureControlRule = /\.feature-controls\s+button\s*\{([^}]*)\}/g;
    const featureControlBodies = [...controlCss.matchAll(featureControlRule)].map((match) => match[1]);
    const smallFeatureControls = featureControlBodies.filter((body) => {
      const width = /width:\s*([\d.]+)px/.exec(body);
      const height = /height:\s*([\d.]+)px/.exec(body);
      return (width && Number(width[1]) < 44) || (height && Number(height[1]) < 44);
    });
    if (smallFeatureControls.length > 0) issues.push('feature sequence controls are authored below 44x44px in a desktop/media rule');
    const automationTabRules = [...controlCss.matchAll(/\.automation-system-tabs\s+button\s*\{([^}]*)\}/g)].map((match) => match[1]);
    const smallAutomationTabs = automationTabRules.filter((body) => {
      const minHeight = /min-height:\s*([\d.]+)px/.exec(body);
      return minHeight && Number(minHeight[1]) < 44;
    });
    if (smallAutomationTabs.length > 0) issues.push('automation system tabs are authored below the 44px target floor');
    assert(issues.length === 0, issues.join(' | '));
    return { archiveBase: '48px', mediaFloor: 'no archive-action rule below 44px', sequenceControls: 'no feature/automation control rule below 44px' };
  });
}

async function testContentCopyContract(results) {
  await attempt(results, 'production:content-copy-parity-factual-scan', async () => {
    assert(contentContract.issues.length === 0, `content copy contract failed: ${contentContract.issues.join(' | ')}`);
    const projectStepCount = contentContract.projects.reduce((total, project) => total + project.machine.length, 0);
    const paintcode = contentContract.projects.find((project) => project.id === 'paintcode-finder');
    assert(paintcode, 'PaintCode Finder is missing from the canonical six-project content contract');
    const paintcodeText = [
      paintcode.role, paintcode.hook, paintcode.summary, paintcode.detail,
      ...paintcode.machine.flatMap((step) => [step.title, step.body, step.input, step.output]),
    ].map((item) => `${item.vi}\n${item.en}`).join('\n');
    for (const [name, pattern] of Object.entries({
      ukAudience: /UK|bodyshop|garage|paint mixer/i,
      registrationOrVin: /registration|\bVIN\b|biển số|\bVRM\b/i,
      oemPaintCode: /OEM paint code|mã sơn OEM/i,
      stripeCredits: /Stripe[\s\S]{0,180}credit|credit[\s\S]{0,180}Stripe/i,
      phongCollaboration: /cùng Phong|together with Phong/i,
    })) {
      assert(pattern.test(paintcodeText), `PaintCode Finder factual copy missing ${name}`);
    }
    assert(paintcode.visualAsset?.src === 'assets/project-captures/paintcode-finder.webp', `PaintCode Finder does not use its real public capture: ${JSON.stringify(paintcode.visualAsset)}`);
    const templateCount = contentContract.localizedPairs.filter((pair) => pair.vi.includes('{') || pair.en.includes('{')).length;
    return {
      localizedPairCount: contentContract.localizedPairs.length,
      uiKeyShape: 'vi/en recursive key parity',
      projectCount: contentContract.projects.length,
      projectStepCount,
      templateCount,
      factualScan: 'no invented percentages, multipliers, user-volume, uptime or production-scale claims in narrative/UI copy',
      enViLeakage: 'no identical long localized pairs, no Vietnamese characters in English copy, no long untranslated Vietnamese strings',
    };
  });
}

async function testProductionAssets(results) {
  await attempt(results, 'production:favicon-asset-served', async () => {
    const faviconUrl = new URL('favicon.svg', appUrl).href;
    const response = await fetch(faviconUrl, { cache: 'no-store' });
    const contentType = response.headers.get('content-type') ?? '';
    const body = await response.text();
    if (!response.ok) throw new Error(`favicon asset returned HTTP ${response.status} from ${faviconUrl}`);
    if (!contentType.includes('image/svg')) throw new Error(`favicon asset has wrong content type ${contentType || 'missing'} from ${faviconUrl}`);
    if (!body.includes('<svg') || !body.includes('#020f1c') || !body.includes('#6fc8ff') || !body.includes('#8ab8ff') || !body.includes('#f2f8ff')) {
      throw new Error(`favicon asset is not the Aurora orbital SVG contract: ${body.slice(0, 300)}`);
    }
    return { url: faviconUrl, status: response.status, contentType, bytes: Buffer.byteLength(body) };
  });

  await attempt(results, 'production:cv-asset-retired', async () => {
    const cvUrl = new URL('assets/cv-dang-tuan-kiet.pdf', appUrl).href;
    const response = await fetch(cvUrl, { cache: 'no-store' });
    const contentType = response.headers.get('content-type') ?? '';
    const bodyStart = Buffer.from(await response.arrayBuffer()).subarray(0, 32).toString('latin1');
    const servedPdf = response.ok && (contentType.includes('application/pdf') || bodyStart.startsWith('%PDF'));
    if (servedPdf) throw new Error(`retired CV asset is still served as a PDF with HTTP ${response.status} from ${cvUrl}`);
    return { url: cvUrl, status: response.status, contentType, bodyStart: bodyStart.slice(0, 24) };
  });

  await attempt(results, 'production:project-capture-assets-served', async () => {
    const assets = [];
    for (const project of expectedProjects.filter((item) => item.visual.type === 'capture')) {
      const assetPath = `assets/project-captures/${project.visual.file}`;
      const assetUrl = new URL(assetPath, appUrl).href;
      const response = await fetch(assetUrl, { cache: 'no-store' });
      const bytes = Buffer.from(await response.arrayBuffer());
      const localBytes = fs.statSync(path.join(sourceRoot, 'public', assetPath)).size;
      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok) throw new Error(`${project.id} capture returned HTTP ${response.status} from ${assetUrl}`);
      if (!contentType.includes('image/webp')) throw new Error(`${project.id} capture content type is ${contentType || 'missing'}, expected image/webp`);
      if (bytes.length !== localBytes) throw new Error(`${project.id} capture byte mismatch: served ${bytes.length}, exact tree ${localBytes}`);
      assets.push({ project: project.id, url: assetUrl, status: response.status, contentType, bytes: bytes.length });
    }
    return { count: assets.length, assets };
  });

  await attempt(results, 'production:project-capture-privacy-scan', async () => {
    const ocrDir = path.join(tmpDir, 'capture-privacy-ocr');
    fs.mkdirSync(ocrDir, { recursive: true });
    const scans = [];
    const failures = [];
    const secretPatterns = [
      { name: 'openai-style-key', pattern: /\bsk-[A-Za-z0-9_-]{12,}\b/ },
      { name: 'github-token', pattern: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{12,}\b|\bgithub_pat_[A-Za-z0-9_]{12,}\b/ },
      { name: 'google-api-key', pattern: /\bAIza[0-9A-Za-z_-]{20,}\b/ },
      { name: 'slack-token', pattern: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
      { name: 'jwt', pattern: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/ },
      { name: 'aws-access-key', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
      { name: 'private-key-block', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
      { name: 'assigned-secret', pattern: /\b(?:api[_ -]?key|secret|access[_ -]?token|auth[_ -]?token)\b\s*[:=]\s*['"]?[A-Za-z0-9_+\/-]{10,}/i },
    ];
    const manualReview = {
      'control-desk.webp': 'operator roster uses only *@example.test synthetic addresses; cost/token fields are synthetic fixture values, not credentials',
      'duosync.webp': 'messages are explicitly labelled a dark conversation fixture and use test personas/content',
      'reel-desk.webp': 'channel/persona labels are disconnected draft/sample channels (YouTube not connected); no messages, emails, credentials or customer files visible',
      'tern.webp': 'generic IELTS practice content with a signed-out control; the in-product legacy Tern/IELTS branding is factual image content and no personal account or customer data is visible',
      'lexinote.webp': 'demo study notes and settings copy only; no Gemini key or personal note content visible',
      'paintcode-finder.webp': 'public sample paint-code lookup/page furniture only; no customer account, payment secret, email, phone or private vehicle-owner data visible',
    };
    for (const project of expectedProjects.filter((item) => item.visual.type === 'capture')) {
      const fileName = project.visual.file;
      const inputPath = path.join(sourceRoot, 'public/assets/project-captures', fileName);
      const outputBase = path.join(ocrDir, fileName.replace(/\.webp$/, ''));
      const run = spawnSync('tesseract', [inputPath, outputBase, '-l', 'eng'], { encoding: 'utf8' });
      const textPath = `${outputBase}.txt`;
      if (run.status !== 0 || !fs.existsSync(textPath)) {
        failures.push(`${fileName}: OCR failed: ${run.stderr || run.error?.message || `exit ${run.status}`}`);
        continue;
      }
      const text = fs.readFileSync(textPath, 'utf8');
      const emails = [...text.matchAll(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi)].map((match) => match[0]);
      const nonSyntheticEmails = emails.filter((email) => !email.toLowerCase().endsWith('.test') && !/(^|@)(test|demo|fixture|sample|synthetic|mock)[._+-]?/i.test(email));
      const phoneNumbers = [...text.matchAll(/(?:\+84|0)\d[\d\s.-]{8,12}\d/g)].map((match) => match[0]);
      const secrets = secretPatterns.filter(({ pattern }) => pattern.test(text)).map(({ name }) => name);
      const highEntropy = [...text.matchAll(/\b[A-Za-z0-9_-]{40,}\b/g)].map((match) => match[0]).filter((token) => /[a-z]/.test(token) && /[A-Z]/.test(token) && /\d/.test(token));
      if (nonSyntheticEmails.length || phoneNumbers.length || secrets.length || highEntropy.length) {
        failures.push(`${fileName}: nonSyntheticEmails=${JSON.stringify(nonSyntheticEmails)}, phones=${JSON.stringify(phoneNumbers)}, secrets=${JSON.stringify(secrets)}, highEntropy=${highEntropy.length}`);
      }
      scans.push({
        file: fileName,
        ocrTextPath: path.relative(rootDir, textPath),
        emails,
        syntheticEmailCount: emails.length - nonSyntheticEmails.length,
        nonSyntheticEmailCount: nonSyntheticEmails.length,
        secretPatternCount: secrets.length,
        phoneNumberCount: phoneNumbers.length,
        highEntropyTokenCount: highEntropy.length,
        manualReview: manualReview[fileName],
      });
    }
    if (failures.length > 0) throw new Error(failures.join(' | '));
    return { captureCount: scans.length, scans };
  });
}

async function main() {
  const startedAt = nowIso();
  const scenarios = [];
  const preflightResults = [];
  await testContentCopyContract(preflightResults);
  await testViewportFitSourceContract(preflightResults);
  await testProductionAssets(preflightResults);
  if (scenarioSelected('water') || scenarioSelected('wavefix')) {
    if (baselineAppUrl) {
      scenarios.push(await runWaterFidelityComparison());
    } else {
      record(preflightResults, 'water-fidelity-desktop-1440:baseline-url-configured', 'fail', 'PORTFOLIO_BASELINE_URL is required for the water-fidelity comparison against the pre-merge baseline');
    }
  }

  if (scenarioSelected('composition')) {
    scenarios.push(await runCompositionViewport({ label: 'desktop-1440', width: 1440, height: 900, mobile: false }));
    scenarios.push(await runCompositionViewport({ label: 'mobile-390', width: 390, height: 844, mobile: true }));
  }
  if (scenarioSelected('interactive')) {
    scenarios.push(await runInteractiveViewport({ label: 'desktop-1440', width: 1440, height: 900, mobile: false }));
    scenarios.push(await runInteractiveViewport({ label: 'mobile-390', width: 390, height: 844, mobile: true }));
  }
  if (scenarioSelected('viewport-fit')) {
    for (const viewport of [
      { width: 1280, height: 720 },
      { width: 1366, height: 768 },
      { width: 1536, height: 864 },
      { width: 1920, height: 1080 },
    ]) {
      scenarios.push(await runViewportFitViewport({ label: `viewport-fit-${viewport.width}x${viewport.height}`, width: viewport.width, height: viewport.height }));
    }
  }
  if (scenarioFilters.has('wavefix')) {
    scenarios.push(await runWavefixViewport({ label: 'desktop-1440', width: 1440, height: 900, mobile: false, includeDepthSpot: true }));
    scenarios.push(await runWavefixViewport({ label: 'mobile-390', width: 390, height: 844, mobile: true, includeDepthSpot: false }));
  }
  if (scenarioFilters.has('targeted')) {
    scenarios.push(await runTargetedInteractiveViewport({ label: 'desktop-1440', width: 1440, height: 900, mobile: false }));
    scenarios.push(await runTargetedInteractiveViewport({ label: 'mobile-390', width: 390, height: 844, mobile: true }));
  }
  if (scenarioFilters.has('fix-verification')) {
    scenarios.push(await runFixVerificationViewport({ label: 'fix-1280x720', width: 1280, height: 720, mobile: false, scanline: true, archiveFit: true, wheel: true }));
    scenarios.push(await runFixVerificationViewport({ label: 'fix-1920x1080', width: 1920, height: 1080, mobile: false, archiveFit: true }));
    scenarios.push(await runFixVerificationViewport({ label: 'fix-mobile-390', width: 390, height: 844, mobile: true, mobileArchive: true, wheel: true }));
  }
  if (scenarioFilters.has('keyboard')) {
    scenarios.push(await runKeyboardTargetViewport({ label: 'desktop-1440', width: 1440, height: 900, mobile: false }));
    scenarios.push(await runKeyboardTargetViewport({ label: 'mobile-390', width: 390, height: 844, mobile: true }));
  }
  if (scenarioSelected('fallback')) {
    scenarios.push(await runFallbackViewport({ label: 'reduced-desktop-1440', width: 1440, height: 900, mobile: false, mode: 'reduced-motion' }));
    scenarios.push(await runFallbackViewport({ label: 'reduced-mobile-390', width: 390, height: 844, mobile: true, mode: 'reduced-motion' }));
    scenarios.push(await runFallbackViewport({ label: 'nowebgl-desktop-1440', width: 1440, height: 900, mobile: false, mode: 'no-webgl' }));
    scenarios.push(await runFallbackViewport({ label: 'nowebgl-mobile-390', width: 390, height: 844, mobile: true, mode: 'no-webgl' }));
  }

  const allResults = [...preflightResults, ...scenarios.flatMap((scenario) => scenario.results)];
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
    baselineAppUrl,
    sourceRoot: path.relative(rootDir, sourceRoot),
    expectedSourceSha,
    scenarioFilter,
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
