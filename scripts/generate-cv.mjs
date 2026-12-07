import PDFDocument from 'pdfkit';
import { createWriteStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';

const regular = '/usr/share/fonts/noto/NotoSans-Regular.ttf';
const bold = '/usr/share/fonts/noto/NotoSans-Bold.ttf';
const mono = '/usr/share/fonts/noto/NotoSansMono-Regular.ttf';
const out = 'public/assets/cv-dang-tuan-kiet.pdf';

await mkdir('public/assets', { recursive: true });

const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 46, bottom: 42, left: 48, right: 48 },
  info: {
    Title: 'CV — Đặng Tuấn Kiệt (Daniel)',
    Author: 'Đặng Tuấn Kiệt',
    Subject: 'Frontend Developer và người xây các hệ thống AI vận hành thật',
    Keywords: 'Daniel, Đặng Tuấn Kiệt, Frontend Developer, AI systems, portfolio',
    Creator: 'Daniel Portfolio public-safe CV generator',
    Producer: 'pdfkit',
  },
});
const output = createWriteStream(out);
doc.pipe(output);
doc.registerFont('regular', regular);
doc.registerFont('bold', bold);
doc.registerFont('mono', mono);

const ink = '#18201b';
const muted = '#5b6760';
const green = '#16724a';
const line = '#c9d6cd';
const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

function text(value, options = {}) {
  doc.font(options.font ?? 'regular').fontSize(options.size ?? 9.4).fillColor(options.color ?? ink)
    .text(value, { width, lineGap: options.lineGap ?? 2.4, ...options });
}
function heading(value) {
  doc.moveDown(0.72);
  doc.font('bold').fontSize(11).fillColor(green).text(value.toUpperCase(), { width, characterSpacing: 0.7 });
  doc.moveDown(0.18);
  doc.moveTo(doc.page.margins.left, doc.y).lineTo(doc.page.margins.left + width, doc.y).lineWidth(0.7).strokeColor(line).stroke();
  doc.moveDown(0.42);
}
function item(title, meta, body, tech) {
  doc.moveDown(0.38);
  doc.font('bold').fontSize(10).fillColor(ink).text(title, { width, continued: Boolean(meta) });
  if (meta) doc.font('mono').fontSize(7.6).fillColor(muted).text(`  ${meta}`, { width });
  doc.moveDown(0.08);
  text(body, { size: 8.9, color: '#303a34' });
  if (tech) text(tech, { size: 7.7, color: green, font: 'mono', lineGap: 1.4 });
}
function bullet(value) {
  doc.font('regular').fontSize(8.9).fillColor('#303a34').text(`• ${value}`, { width, indent: 5, lineGap: 2.2 });
}

// Header
doc.font('bold').fontSize(24).fillColor(ink).text('Đặng Tuấn Kiệt', { width });
doc.moveUp(0.55);
doc.font('mono').fontSize(8.4).fillColor(green).text('DANIEL — PORTFOLIO HỆ THỐNG PHẦN MỀM', { width, align: 'right' });
doc.moveDown(0.3);
text('Frontend Developer & người xây các hệ thống AI vận hành thật', { size: 11.2, color: green, font: 'bold' });
doc.moveDown(0.35);
doc.font('mono').fontSize(7.8).fillColor(muted)
  .text('dangtuankiet1121008@gmail.com  ·  github.com/danielll08  ·  Đà Nẵng, Việt Nam', { width });
doc.moveDown(0.55);
doc.moveTo(doc.page.margins.left, doc.y).lineTo(doc.page.margins.left + width, doc.y).lineWidth(1.2).strokeColor(green).stroke();

heading('Tóm tắt');
text('Sinh viên Công nghệ thông tin tại FPT PolySchool, tập trung xây những hệ thống phần mềm có thể vận hành thật: điều phối agent, automation có cổng kiểm soát, công cụ học tập và sản phẩm SaaS nhỏ. Kinh nghiệm nổi bật nằm ở việc biến các luồng công việc phức tạp thành giao diện rõ trạng thái, kiểm thử được và an toàn để người dùng kiểm soát.', { size: 9.2 });

heading('Dự án tiêu biểu');
item('Control Desk', 'TypeScript · Node.js · SQLite · React · MCP',
  'Trạm điều khiển cho nhiều dự án và agent AI: hàng đợi việc, quota, review, sao lưu và các hành động phải qua cổng xin phép.',
  'Điểm nhấn: thiết kế vận hành có trạng thái rõ ràng và giữ con người ở các quyết định quan trọng.');
item('DuoSync', 'Next.js · React · TypeScript · AI agents · Tailscale',
  'Không gian làm việc hai người với AI, theo dõi dự án từ yêu cầu của khách đến PRD, demo, báo giá và bàn giao.',
  'Điểm nhấn: các mốc quan trọng được mở lại như những vật thể có vòng đời riêng thay vì chìm trong chat.');
item('Reel Desk', 'Python · React · FFmpeg · automation',
  'Xưởng video ngắn tự động có cổng duyệt: kịch bản AI, kiểm chứng nguồn, giọng đọc, dựng video, QA và phân phối.',
  'Điểm nhấn: automation nhanh nhưng vẫn có kiểm soát trước khi xuất bản.');
item('Tern', 'Next.js · React · TypeScript',
  'Môi trường tự học IELTS tương tác với bài đọc, luyện tập, ghi âm, tự chấm và hệ thống từ vựng.',
  'Điểm nhấn: trải nghiệm học tập rõ tiến trình, có review và ghi nhớ ngữ cảnh.');
item('LexiNote', 'Electron · React · TypeScript · SQLite',
  'Ứng dụng ghi chú desktop kết hợp học từ vựng, tra cứu, làm giàu nội dung và ôn tập ngắt quãng.',
  'Điểm nhấn: xử lý dữ liệu cục bộ, trạng thái editor rõ ràng và vòng đời từ vựng dài hạn.');
item('PaintCode Finder', 'Next.js · React · Stripe',
  'SaaS công khai xây cùng Phong: tra mã sơn OEM xe UK từ biển số/VIN, kiểm tra dữ liệu và credit trước khi trả kết quả.',
  'Điểm nhấn: vòng sản phẩm thật có thanh toán Stripe, credit và trạng thái lookup rõ ràng.');

heading('Kỹ năng');
bullet('Frontend: React, TypeScript, Next.js, state modeling, responsive UI, accessibility cơ bản.');
bullet('Hệ thống và automation: Node.js, SQLite, Electron, agent workflow, permission gates, review/testing.');
bullet('Công cụ: Git/GitHub, Linux desktop, QML/Quickshell, FFmpeg, debugging end-to-end.');
bullet('Cách làm việc: viết PRD rõ phạm vi, chia nhỏ việc, kiểm chứng bằng build/test và bằng chứng người dùng.');

heading('Học vấn');
item('FPT PolySchool — Công nghệ thông tin', 'Từ 03/2024',
  'Đang theo học chương trình Công nghệ thông tin; tập trung phát triển phần mềm qua các dự án thật.');

heading('Mục tiêu nghề nghiệp');
text('Tiếp tục xây các sản phẩm phần mềm hữu ích, đặc biệt ở giao diện điều khiển phức tạp, AI-assisted workflows và công cụ cá nhân hoá. Ưu tiên môi trường cho phép học nhanh, làm việc thật và chịu trách nhiệm với chất lượng cuối cùng.', { size: 9.1 });

doc.moveDown(0.9);
doc.font('mono').fontSize(7.2).fillColor(muted).text(
  'CV công khai an toàn: không ảnh chân dung, không số điện thoại, không ngày sinh đầy đủ, không thông tin liên hệ của người tham chiếu.',
  { width },
);

doc.end();

// Keep the archived legacy copy byte-identical when it exists as part of the public repository.
await new Promise((resolve, reject) => {
  output.once('finish', resolve);
  output.once('error', reject);
});
const { copyFile } = await import('node:fs/promises');
await copyFile(out, 'legacy/CV Professionnel Minimaliste Bleu.pdf').catch(() => {});
