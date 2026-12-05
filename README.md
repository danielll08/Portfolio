# Daniel — Aurora Orbital Cinema Portfolio

Portfolio public của Daniel/Đặng Tuấn Kiệt, được thiết kế như một cinematic orbital console: intro dài có biên đạo, project-first system cards, automation flow, system archive và machine mode input → xử lý → kết quả.

## Chạy local

```sh
npm ci
npm run dev
```

Build production:

```sh
npm run typecheck
npm test
npm run build
```

Vite dùng `base: '/Portfolio/'` vì site deploy tại `https://danielll08.github.io/Portfolio/`.

## Cấu trúc

- `src/content/` — facts/copy typed cho profile và 6 dự án.
- `src/scene/` — orbital signal scenes, WebGL lifecycle và quality/reduced-motion contract.
- `src/components/` — cinematic shell, intro canvas, project cards, machine dialog, archive và fallback.
- `src/content/intro-sequence.ts` — contract thời lượng/nhịp của tám intro scenes.
- `src/projects/` — artifact registry nền cũ còn được content tests kiểm chứng; runtime hiện tại dùng procedural system cards trong cinematic shell.
- `src/styles/` — tokens và global CSS.
- `legacy/` — portfolio tĩnh cũ giữ làm nguồn facts, không phải trải nghiệm hiện tại.
- `public/assets/` — CV và social image public-safe; không dùng ảnh chân dung trong UI/data path.

## Nội dung và an toàn

Không commit secrets, token, dữ liệu khách hàng, tin nhắn riêng tư hoặc chi tiết vận hành nhạy cảm từ các project khác. Machine mode là visualization/mô phỏng cách hoạt động, không phải dữ liệu production trực tiếp.

## Deploy

`.github/workflows/pages.yml` build bằng Node 22, chạy typecheck/test/build rồi deploy `dist/` lên GitHub Pages. GitHub Pages của repo đã được chuyển sang `build_type: workflow`; push `main` là đường deploy chính.
