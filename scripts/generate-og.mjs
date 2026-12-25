import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const width = 1200;
const height = 630;
const svgPath = '.tmp/og-cover.svg';
const outPath = 'public/assets/og-cover.jpg';

const channels = [
  ['01', 'CONTROL', 0.54, 0.8],
  ['02', 'DUOSYNC', 0.38, 0.42],
  ['03', 'REEL', 0.46, 0.68],
  ['04', 'TERN', 0.34, 0.56],
  ['05', 'LEXI', 0.5, 0.74],
  ['06', 'PAINTCODE', 0.58, 0.9],
];

const rows = channels.map(([index, name, gate, active], row) => {
  const y = 188 + row * 56;
  return `
    <g transform="translate(508 ${y})">
      <text x="0" y="7" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="11" font-weight="700" letter-spacing="1.4">${index}</text>
      <text x="34" y="7" fill="#edf4f7" font-family="Noto Sans Mono" font-size="11" font-weight="700" letter-spacing="1.2">${name}</text>
      <path d="M160 4H600" stroke="#91c9d8" stroke-opacity="0.26"/>
      <rect x="${160 + 420 * Number(gate)}" y="-2" width="2" height="12" fill="#91c9d8" fill-opacity="${active}"/>
      <rect x="${160 + 388 * Number(gate)}" y="0" width="22" height="8" rx="4" fill="#91c9d8" fill-opacity="${active}"/>
      <rect x="534" y="1" width="42" height="6" rx="3" fill="#91c9d8" fill-opacity="0.72"/>
    </g>`;
}).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <radialGradient id="field" cx="76%" cy="42%" r="68%">
      <stop offset="0" stop-color="#91c9d8" stop-opacity="0.17"/>
      <stop offset="0.46" stop-color="#35637c" stop-opacity="0.08"/>
      <stop offset="1" stop-color="#030a12" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="sweep" x1="0" x2="1">
      <stop offset="0" stop-color="#91c9d8" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#91c9d8" stop-opacity="0.62"/>
      <stop offset="1" stop-color="#91c9d8" stop-opacity="0"/>
    </linearGradient>
    <pattern id="grid" width="56" height="56" patternUnits="userSpaceOnUse">
      <path d="M56 0H0v56" fill="none" stroke="#91c9d8" stroke-opacity="0.055"/>
    </pattern>
  </defs>

  <rect width="1200" height="630" fill="#07121e"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#field)"/>
  <rect x="28" y="28" width="1144" height="574" rx="26" fill="none" stroke="#91c9d8" stroke-opacity="0.16"/>
  <path d="M88 122H1112" stroke="#91c9d8" stroke-opacity="0.18"/>
  <path d="M88 532H1112" stroke="#91c9d8" stroke-opacity="0.18"/>

  <g transform="translate(88 86)">
    <rect x="0" y="-16" width="26" height="26" rx="7" fill="#91c9d8" fill-opacity="0.08" stroke="#91c9d8" stroke-opacity="0.45"/>
    <path d="M6 -9h13M6 0h17M6 8h11" stroke="#edf4f7" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="19" cy="-9" r="2.4" fill="#91c9d8"/>
    <text x="40" y="2" fill="#91c9d8" font-family="Noto Sans Mono" font-size="15" font-weight="700" letter-spacing="3.4">DANIEL / DEEP SIGNAL</text>
  </g>
  <text x="1112" y="90" text-anchor="end" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="12" letter-spacing="2.2">PORTFOLIO · 2026</text>

  <text x="82" y="306" fill="#edf4f7" font-family="Noto Sans" font-size="138" font-weight="700" letter-spacing="-7">DANIEL<tspan fill="#91c9d8">.</tspan></text>
  <text x="88" y="370" fill="#edf4f7" font-family="Noto Sans" font-size="29" font-weight="600">Sáu hệ thống phần mềm chạy thật.</text>
  <text x="88" y="411" fill="#bfd1d9" font-family="Noto Sans" font-size="18">Một bản đồ tín hiệu cho phần mềm chạy thật.</text>
  <text x="88" y="444" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="12" letter-spacing="1.7">CONTROL DESK · DUOSYNC · REEL DESK · TERN · LEXINOTE · PAINTCODE FINDER</text>

  <g transform="translate(88 570)">
    <rect x="0" y="-13" width="1024" height="28" rx="14" fill="#0d1d2c" fill-opacity="0.72" stroke="#91c9d8" stroke-opacity="0.16"/>
    <circle cx="20" cy="1" r="3" fill="#91c9d8"/>
    <text x="32" y="5" fill="#bfd1d9" font-family="Noto Sans Mono" font-size="10" letter-spacing="1.6">06 HỆ THỐNG · 18 BƯỚC MÁY · ĐẦU VÀO → XỬ LÝ → KẾT QUẢ</text>
  </g>

  <g transform="translate(496 190)">
    <rect x="0" y="-36" width="616" height="370" rx="22" fill="#07121e" fill-opacity="0.54" stroke="#91c9d8" stroke-opacity="0.2"/>
    <rect x="0" y="-36" width="616" height="370" rx="22" fill="url(#field)" fill-opacity="0.6"/>
    <text x="26" y="2" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="11" letter-spacing="2.2">SIGNAL RACK</text>
    <text x="590" y="2" text-anchor="end" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="11" letter-spacing="2.2">SCAN 06</text>
    <path d="M26 20H590" stroke="#edf4f7" stroke-opacity="0.09"/>
    ${rows}
    <path d="M264 56V318" stroke="url(#sweep)" stroke-width="1.4"/>
    <text x="26" y="318" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="10" letter-spacing="1.8">ĐẦU VÀO</text>
    <text x="286" y="318" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="10" letter-spacing="1.8">XỬ LÝ</text>
    <text x="536" y="318" text-anchor="end" fill="#91c9d8" font-family="Noto Sans Mono" font-size="10" letter-spacing="1.8">KẾT QUẢ</text>
  </g>
</svg>`;

mkdirSync('.tmp', { recursive: true });
mkdirSync('public/assets', { recursive: true });
writeFileSync(svgPath, svg);

const png = spawnSync('rsvg-convert', ['-w', String(width), '-h', String(height), svgPath, '-o', '.tmp/og-cover.png'], { encoding: 'utf8' });
if (png.status !== 0) throw new Error(`rsvg-convert failed: ${png.stderr}`);
const jpg = spawnSync('magick', ['.tmp/og-cover.png', '-quality', '92', '-strip', outPath], { encoding: 'utf8' });
if (jpg.status !== 0) throw new Error(`magick failed: ${jpg.stderr}`);
rmSync('.tmp/og-cover.png', { force: true });
console.log(outPath);
