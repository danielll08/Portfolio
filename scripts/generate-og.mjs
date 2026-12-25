import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const width = 1200;
const height = 630;
const svgPath = '.tmp/og-cover.svg';
const outPath = 'public/assets/og-cover.jpg';

const channels = [
  ['01', 'CONTROL', 0.56, 0.82],
  ['02', 'DUOSYNC', 0.38, 0.44],
  ['03', 'REEL', 0.44, 0.66],
  ['04', 'TERN', 0.32, 0.52],
  ['05', 'LEXI', 0.52, 0.74],
  ['06', 'PAINTCODE', 0.62, 0.9],
];

const rows = channels.map(([index, name, gate, active], row) => {
  const y = 236 + row * 42;
  const inputX = Math.round(818 + Number(gate) * 110);
  const outputX = Math.round(980 + Number(active) * 68);
  return `
    <g>
      <text x="690" y="${y + 3.5}" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="9.5" font-weight="700" letter-spacing="1.2">${index}</text>
      <text x="714" y="${y + 3.5}" fill="#edf4f7" font-family="Noto Sans Mono" font-size="9.5" font-weight="700" letter-spacing="0.7">${name}</text>
      <path d="M812 ${y}H956" stroke="#91c9d8" stroke-opacity="0.2"/>
      <path d="M980 ${y}H1102" stroke="#91c9d8" stroke-opacity="0.2"/>
      <rect x="966" y="${y - 6}" width="2" height="12" rx="1" fill="#91c9d8" fill-opacity="0.65"/>
      <rect x="${inputX}" y="${y - 2.5}" width="26" height="5" rx="2.5" fill="#91c9d8" fill-opacity="${(0.24 + Number(gate) * 0.58).toFixed(2)}"/>
      <rect x="${outputX}" y="${y - 2.5}" width="32" height="5" rx="2.5" fill="#c7eef7" fill-opacity="${(0.28 + Number(active) * 0.58).toFixed(2)}"/>
    </g>`;
}).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <radialGradient id="field" cx="78%" cy="38%" r="68%">
      <stop offset="0" stop-color="#91c9d8" stop-opacity="0.17"/>
      <stop offset="0.46" stop-color="#35637c" stop-opacity="0.08"/>
      <stop offset="1" stop-color="#030a12" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="panel" x1="0" y1="0" x2="0.85" y2="1">
      <stop offset="0" stop-color="#10283a"/>
      <stop offset="0.58" stop-color="#091824"/>
      <stop offset="1" stop-color="#06121c"/>
    </linearGradient>
    <linearGradient id="sweep" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#91c9d8" stop-opacity="0"/>
      <stop offset="0.35" stop-color="#91c9d8" stop-opacity="0.42"/>
      <stop offset="0.7" stop-color="#91c9d8" stop-opacity="0.14"/>
      <stop offset="1" stop-color="#91c9d8" stop-opacity="0"/>
    </linearGradient>
    <pattern id="grid" width="56" height="56" patternUnits="userSpaceOnUse">
      <path d="M56 0H0v56" fill="none" stroke="#91c9d8" stroke-opacity="0.055"/>
    </pattern>
    <clipPath id="panelClip">
      <rect x="664" y="162" width="464" height="376" rx="22"/>
    </clipPath>
  </defs>

  <rect width="1200" height="630" fill="#07121e"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#field)"/>
  <rect x="28" y="28" width="1144" height="574" rx="26" fill="none" stroke="#91c9d8" stroke-opacity="0.16"/>

  <g>
    <rect x="72" y="64" width="28" height="28" rx="7" fill="#91c9d8" fill-opacity="0.08" stroke="#91c9d8" stroke-opacity="0.45"/>
    <path d="M79 72h13M79 78h18M79 84h12" stroke="#edf4f7" stroke-width="2" stroke-linecap="round"/>
    <circle cx="90" cy="72" r="2.2" fill="#91c9d8"/>
    <text x="114" y="84" fill="#91c9d8" font-family="Noto Sans Mono" font-size="13" font-weight="700" letter-spacing="2.6">DANIEL / DEEP SIGNAL</text>
    <text x="1128" y="84" text-anchor="end" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="10.5" letter-spacing="1.8">PORTFOLIO · 2026</text>
  </g>
  <path d="M72 124H1128" stroke="#91c9d8" stroke-opacity="0.16"/>

  <g>
    <path d="M72 176h18" stroke="#91c9d8" stroke-opacity="0.65"/>
    <text x="100" y="180" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="10" letter-spacing="2">PORTFOLIO / 2026</text>
    <text x="67" y="292" fill="#edf4f7" font-family="Noto Sans" font-size="112" font-weight="700" letter-spacing="-4.5">DANIEL<tspan fill="#91c9d8">.</tspan></text>
    <text x="72" y="346" fill="#edf4f7" font-family="Noto Sans" font-size="26" font-weight="600" letter-spacing="-0.4">Một bản đồ tín hiệu cho</text>
    <text x="72" y="380" fill="#91c9d8" font-family="Noto Sans" font-size="26" font-weight="600" letter-spacing="-0.4">phần mềm chạy thật.</text>

    <g>
      <rect x="72" y="408" width="142" height="30" rx="15" fill="#0d1d2c" stroke="#91c9d8" stroke-opacity="0.2"/>
      <circle cx="88" cy="423" r="2.8" fill="#91c9d8"/>
      <text x="99" y="427" fill="#bfd1d9" font-family="Noto Sans Mono" font-size="9.5" letter-spacing="1.3">06 HỆ THỐNG</text>
      <rect x="226" y="408" width="132" height="30" rx="15" fill="#0d1d2c" stroke="#91c9d8" stroke-opacity="0.2"/>
      <text x="240" y="427" fill="#bfd1d9" font-family="Noto Sans Mono" font-size="9.5" letter-spacing="1.3">18 BƯỚC MÁY</text>
    </g>

    <text x="72" y="474" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="9" letter-spacing="1.1">CONTROL DESK · DUOSYNC · REEL DESK · TERN · LEXINOTE · PAINTCODE FINDER</text>
  </g>

  <g>
    <rect x="664" y="162" width="464" height="376" rx="22" fill="url(#panel)" stroke="#91c9d8" stroke-opacity="0.27"/>
    <g clip-path="url(#panelClip)">
      <rect x="664" y="162" width="464" height="376" fill="url(#grid)" opacity="0.5"/>
      <rect x="1012" y="208" width="1.4" height="270" fill="url(#sweep)"/>
    </g>
    <text x="690" y="193" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="9.5" letter-spacing="1.8">SIGNAL RACK</text>
    <text x="1102" y="193" text-anchor="end" fill="#91c9d8" font-family="Noto Sans Mono" font-size="9.5" letter-spacing="1.8">QUÉT 06</text>
    <path d="M690 207H1102" stroke="#edf4f7" stroke-opacity="0.1"/>
    ${rows}
    <path d="M690 504H1102" stroke="#edf4f7" stroke-opacity="0.08"/>
    <text x="690" y="520" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="8.5" letter-spacing="1.5">ĐẦU VÀO</text>
    <text x="984" y="520" text-anchor="middle" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="8.5" letter-spacing="1.5">XỬ LÝ</text>
    <text x="1102" y="520" text-anchor="end" fill="#91c9d8" font-family="Noto Sans Mono" font-size="8.5" letter-spacing="1.5">KẾT QUẢ</text>
  </g>

  <path d="M72 556H1128" stroke="#91c9d8" stroke-opacity="0.16"/>
  <text x="72" y="583" fill="#8fa5b1" font-family="Noto Sans Mono" font-size="9" letter-spacing="1.55">PORTFOLIO CÁ NHÂN · 2026</text>
  <text x="1128" y="583" text-anchor="end" fill="#91c9d8" font-family="Noto Sans Mono" font-size="9" letter-spacing="1.55">DANIEL · ĐẶNG TUẤN KIỆT</text>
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
