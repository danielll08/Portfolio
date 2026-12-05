import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const width = 1200;
const height = 630;
const svgPath = '.tmp/og-cover.svg';
const outPath = 'public/assets/og-cover.jpg';

const systems = [
  ['01', 'CONTROL DESK'],
  ['02', 'DUOSYNC'],
  ['03', 'REEL DESK'],
  ['04', 'IELTS TUTOR'],
  ['05', 'LEXINOTE'],
  ['06', 'DYNAMIC TASKBAR'],
];

const strip = systems.map(([number, name], index) => {
  const col = index % 3;
  const row = Math.floor(index / 3);
  const x = 64 + col * 356;
  const y = 486 + row * 58;
  return `
    <g transform="translate(${x} ${y})">
      <rect width="330" height="42" fill="#06111f" fill-opacity="0.82" stroke="#55d7ff" stroke-opacity="0.24"/>
      <text x="16" y="27" fill="#55d7ff" font-family="Noto Sans Mono" font-size="15" font-weight="700" letter-spacing="1.5">${number}</text>
      <text x="58" y="27" fill="#eef6ff" font-family="Noto Sans Mono" font-size="15" font-weight="700" letter-spacing="1.3">${name}</text>
    </g>`;
}).join('\n');

const nodes = systems.map(([number], index) => {
  const points = [[934, 132], [1046, 216], [1002, 354], [850, 410], [770, 296], [812, 164]];
  const [x, y] = points[index];
  return `
    <g transform="translate(${x} ${y})">
      <circle r="25" fill="#020b17" fill-opacity="0.94" stroke="#55d7ff" stroke-opacity="0.62"/>
      <circle r="4" fill="#55d7ff"/>
      <text y="46" text-anchor="middle" fill="#a9bdd0" font-family="Noto Sans Mono" font-size="13" font-weight="700">${number}</text>
    </g>`;
}).join('\n');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <radialGradient id="cyanGlow" cx="72%" cy="32%" r="66%">
      <stop offset="0" stop-color="#55d7ff" stop-opacity="0.22"/>
      <stop offset="0.42" stop-color="#7aa7ff" stop-opacity="0.09"/>
      <stop offset="1" stop-color="#010711" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#d9f4ff"/>
      <stop offset="0.32" stop-color="#55d7ff"/>
      <stop offset="1" stop-color="#55d7ff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="scan" x1="0" x2="1">
      <stop offset="0" stop-color="#55d7ff" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#55d7ff" stop-opacity="0.7"/>
      <stop offset="1" stop-color="#7aa7ff" stop-opacity="0"/>
    </linearGradient>
    <pattern id="measure" width="12" height="12" patternUnits="userSpaceOnUse">
      <path d="M12 0H0v12" fill="none" stroke="#55d7ff" stroke-opacity="0.035"/>
    </pattern>
  </defs>

  <rect width="1200" height="630" fill="#010711"/>
  <rect width="1200" height="630" fill="url(#measure)"/>
  <rect width="1200" height="630" fill="url(#cyanGlow)"/>
  <rect x="24" y="24" width="1152" height="582" fill="none" stroke="#55d7ff" stroke-opacity="0.2"/>
  <path d="M24 84H1176M24 546H1176" stroke="#55d7ff" stroke-opacity="0.16"/>

  <g transform="translate(918 270) rotate(-14)">
    <ellipse rx="250" ry="132" fill="none" stroke="#55d7ff" stroke-opacity="0.34" stroke-width="1.4"/>
    <ellipse rx="178" ry="91" fill="none" stroke="#7aa7ff" stroke-opacity="0.32" stroke-dasharray="5 7"/>
    <ellipse rx="105" ry="54" fill="none" stroke="#55d7ff" stroke-opacity="0.26"/>
    <path d="M0 0L220 -70" stroke="url(#scan)" stroke-width="2"/>
    <circle r="42" fill="url(#coreGlow)" opacity="0.9"/>
    <circle r="10" fill="#d9f4ff"/>
  </g>
  ${nodes}

  <text x="64" y="74" fill="#55d7ff" font-family="Noto Sans Mono" font-size="18" font-weight="700" letter-spacing="4">ĐẶNG TUẤN KIỆT / PORTFOLIO</text>
  <text x="61" y="190" fill="#eef6ff" font-family="Noto Sans" font-size="112" font-weight="700" letter-spacing="-5">DANIEL</text>
  <text x="64" y="247" fill="#eef6ff" font-family="Noto Sans" font-size="34" font-weight="600">Sáu hệ thống phần mềm vận hành thật.</text>
  <text x="64" y="292" fill="#a9bdd0" font-family="Noto Sans" font-size="24">AI · automation · học tập · desktop tools</text>

  <g transform="translate(64 340)">
    <path d="M0 24H458" stroke="#55d7ff" stroke-opacity="0.45"/>
    <circle cx="0" cy="24" r="6" fill="#55d7ff"/>
    <circle cx="229" cy="24" r="6" fill="#7aa7ff"/>
    <circle cx="458" cy="24" r="6" fill="#d9f4ff"/>
    <text x="0" y="66" fill="#55d7ff" font-family="Noto Sans Mono" font-size="14" font-weight="700" letter-spacing="2">ĐẦU VÀO</text>
    <text x="176" y="66" fill="#7aa7ff" font-family="Noto Sans Mono" font-size="14" font-weight="700" letter-spacing="2">XỬ LÝ</text>
    <text x="382" y="66" fill="#d9f4ff" font-family="Noto Sans Mono" font-size="14" font-weight="700" letter-spacing="2">KẾT QUẢ</text>
  </g>

  ${strip}
  <text x="1132" y="74" text-anchor="end" fill="#6f879e" font-family="Noto Sans Mono" font-size="13" letter-spacing="2">AURORA ORBITAL CINEMA</text>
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
