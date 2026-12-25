# Daniel — Portfolio

Portfolio cá nhân của Daniel / Đặng Tuấn Kiệt: sáu hệ thống phần mềm đang chạy thật được trình bày trong một giao diện tín hiệu gọn, có chiều sâu và hỗ trợ song ngữ Việt/Anh.

## Công nghệ

- Vite + React + TypeScript
- Three.js / React Three Fiber cho phần nền 3D (có fallback không WebGL)
- Be Vietnam Pro + JetBrains Mono (self-hosted)

## Chạy local

```sh
npm ci
npm run dev
```

Kiểm tra và build:

```sh
npm run typecheck
npm test
npm run build
```

Vite dùng `base: '/Portfolio/'` để deploy tại `https://danielll08.github.io/Portfolio/`.

## Cấu trúc chính

- `src/content/` — nội dung song ngữ, hồ sơ cá nhân và dữ liệu sáu dự án
- `src/components/` — giao diện trang chủ và các phần dự án
- `src/scene/` — cảnh 3D và hiệu ứng nền
- `src/styles/` — token, bố cục và chuyển động
- `public/assets/` — favicon, ảnh chia sẻ và ảnh chụp giao diện dự án
- `scripts/generate-og.mjs` — tạo lại ảnh OG

## Deploy

Workflow `.github/workflows/pages.yml` chạy typecheck, test, build rồi deploy `dist/` lên GitHub Pages khi `main` thay đổi.
