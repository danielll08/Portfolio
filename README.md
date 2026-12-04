# Đặng Tuấn Kiệt — 3D Portfolio Gallery

Portfolio public của Đặng Tuấn Kiệt, được thiết kế như một phòng trưng bày 3D: mỗi dự án là một artifact/cỗ máy riêng và có thể xem cách hệ thống hoạt động thay vì chỉ đọc mô tả.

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
- `src/scene/` — scene shell, camera, lighting và quality/reduced-motion contract.
- `src/projects/` — artifact 3D riêng của từng dự án; `registry.ts` là contract chung.
- `src/components/` — overlay UI, navigation, machine-mode panels, fallback.
- `src/styles/` — tokens và global CSS.
- `legacy/` — portfolio tĩnh cũ giữ làm nguồn facts, không phải trải nghiệm hiện tại.
- `public/assets/` — CV/portrait public-safe.

## Nội dung và an toàn

Không commit secrets, token, dữ liệu khách hàng, tin nhắn riêng tư hoặc chi tiết vận hành nhạy cảm từ các project khác. Machine mode là visualization/mô phỏng cách hoạt động, không phải dữ liệu production trực tiếp.

## Deploy

`.github/workflows/pages.yml` build bằng Node 22, chạy typecheck/test/build rồi deploy `dist/` lên GitHub Pages. Repo trước đây dùng legacy root Pages; khi chuyển Pages sang workflow, push `main` là đường deploy chính.
