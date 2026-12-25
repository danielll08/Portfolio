# Daniel — Deep Signal Portfolio

Portfolio public của Daniel / Đặng Tuấn Kiệt: sáu hệ thống phần mềm chạy thật được trình bày như một trường tín hiệu có kiểm soát — mở đầu bằng **Signal Rack** 3D/CSS, hồ sơ dự án editorial, luồng máy đầu vào → xử lý → kết quả, chỉ mục hệ thống, bốn nguyên tắc làm việc và một liên hệ dạng tín hiệu mở.

> Trạng thái 25/12/2026: bản **Deep Signal** đang nằm trên nhánh staging `redesign/phonh-20261215`. `main` và GitHub Pages chưa được cập nhật cho tới khi người dùng xem ảnh chụp cuối và đồng ý.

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

Vite dùng `base: '/Portfolio/'` vì site deploy tại `https://danielll08.github.io/Portfolio/`.

## Cấu trúc

- `src/content/redesign-copy.ts` — copy VI/EN có contract cấu trúc cho toàn bộ bản Deep Signal.
- `src/content/projects.ts`, `src/content/profile.ts` — dữ liệu thật của sáu dự án và hồ sơ cá nhân.
- `src/components/` — `SiteHeader`, `Hero`, `SignalRack`, `WorkSection`, `FlowSection`, `PrinciplesSection`, `ContactSection`.
- `src/scene/SignalRackBackdrop.tsx` — cảnh Three.js/R3F lazy-load cho sáu tuyến tín hiệu, có dispose và fallback.
- `src/styles/deep-signal.css` — toàn bộ token, layout, chuyển động và responsive cho bản hiện tại.
- `src/content/` + `src/styles/` của hướng Aurora cũ vẫn được giữ để không làm hỏng contract/regression tests cũ, nhưng không được import bởi `src/main.tsx`.
- `public/assets/project-captures/` — sáu ảnh WebP giao diện thật, an toàn để công khai.
- `tests/unit/redesign-*.test.*` — contract nội dung, palette, nguồn và cấu trúc.
- `tests/e2e/beauty-wave-cdp.mjs` — harness CDP chụp 1440×900, 390×844, 924×2000, 1366×768 cùng reduced-motion/no-WebGL, bám đúng SHA ứng viên.
- `legacy/` — portfolio tĩnh cũ, chỉ là nguồn facts lịch sử.

## Kiểm chứng từ xa

Browser evidence chạy trên GitHub Actions bằng workflow `.github/workflows/verify-candidate.yml` (typecheck, unit tests, build, headless Chromium, upload artifact). Không chạy browser/kiểm tra nặng trên laptop yếu khi chưa được duyệt; mọi kết quả phải gắn với đúng 40 ký tự SHA của commit ứng viên.

```sh
SHA=$(git rev-parse HEAD)
gh workflow run verify-candidate.yml --ref redesign/phonh-20261215 \
  -f sha="$SHA" -f row=deep-signal -f viewports=1440x900,390x844 \
  -f browser=false -f beauty=true -f glitch=false
```

## Nội dung và an toàn

Không commit secrets, token, dữ liệu khách hàng, tin nhắn riêng tư hoặc chi tiết vận hành nhạy cảm từ các dự án khác. Các chuỗi máy trong phần Automation systems là **mô phỏng cách hoạt động**, không phải dữ liệu production thật; giao diện dự án dùng ảnh chụp WebP an toàn đã được kiểm duyệt.

## Deploy

`.github/workflows/pages.yml` build bằng Node 22, chạy typecheck/test/build rồi deploy `dist/` lên GitHub Pages khi `main` thay đổi. Bản Deep Signal chỉ được merge/push vào `main` sau khi người dùng duyệt ảnh chụp cuối.
