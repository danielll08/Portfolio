# Design — Đặng Tuấn Kiệt Portfolio

> Current visual system for the black-console cinematic rebuild. Update this file whenever the visual system, assets or interaction contract changes.

## Đã bị chê

- 05/12/2026: “https://phonh.io.vn/ Xây dựng cho tôi 1 portfolio giống như này bỏ portfolio cũ lại làm giống như đường link có thể đổi lại xíu nhưng giống gốc.” — latest direction overrides the looser earlier interpretation: the replacement must feel close to the reference in structure, pacing and cinematic finish, with only small deviations required by Kiệt’s own content and assets.
- 05/12/2026: “xấu quá học cách làm như phong ấy website portfolio nó phải như vậy” — user rejected the midnight control-atrium as not beautiful enough and required a portfolio much closer to the cinematic/system quality of the Phong reference.
- 05/12/2026: “https://phonh.io.vn/ không đẹp làm như này nè.” / “Bạn học theo cái đó nhưng đừng làm giống làm cái kiểu của mình” — learn the reference’s craft, clarity and pacing, but do not copy its text, assets, identity, exact layout or proprietary implementation.
- 04/12/2026: user asked the portfolio to be “cực kì đẹp 3d sắc nét”; the result must feel premium and cinematic, not like a flat template or a generic dashboard.


## Close-reference direction — 05/12/2026 latest

The newest user instruction supersedes any interpretation that treated the Phong reference as loose inspiration only. The target is now close experiential parity with `phonh.io.vn`: black filmic space, fine noise/grid texture, green mono HUD fixed at the edges, a short signal/boot sequence, scroll-driven chapters, very large white Vietnamese typography, project-led layered visual cards, an automation/system flow moment, a compact system ledger and a quiet contact close. Kiệt’s version may change details, project order, shapes and copy, but the first impression must be recognizably the same class of cinematic portfolio.

Hard boundary: do not copy Phong’s text, screenshots, image assets, implementation code or personal identity. Use independently built procedural visuals and Kiệt’s factual project content. Similarity is in composition, pacing, restraint, contrast and finish quality.

## Visual world

**Black-console system walkthrough.** The portfolio is a cinematic operating console for six software systems. The screen is nearly black, quiet and spacious; mono HUD instruments frame a scroll-driven sequence in which each project dominates the viewport as a lit machine artifact. The experience should feel like walking through a high-end systems portfolio: precise, confident, engineered and slightly theatrical.

This direction intentionally learns from the feel of `phonh.io.vn`: black cinematic space, disciplined neon signal color, mono HUD, timer/counter/section numbers, strong negative space, project-first pacing and a console-style index. It must remain Kiệt’s own portfolio: Vietnamese-first factual copy, different project content, different artifact forms, different archive composition, no copied assets or text.

## Palette and materials

- True-black background: `#010402`; deepest black `#000000`.
- Console surfaces: `#06120b`, `#08160e`, `#0b1a11`; surfaces remain restrained outlines/panels, never heavy glass furniture.
- Primary text: soft phosphor white `#e9f0e6`; secondary `#a7b9a9`; muted `#89a48d` only where contrast remains sufficient.
- Primary accent: controlled signal green `#52ff9a`; dim `#2bd477`; deep accent `#0a3d22`; accent ink `#03160c`.
- Secondary signal: lime `#b8f26f`, used sparingly for progress/readout details.
- Hairlines: translucent green `rgb(82 255 154 / 0.22–0.46)` or quiet porcelain `rgb(233 240 230 / 0.12)`.
- Scene materials: dark technical metal, glowing green instrument edges, porcelain/emissive machine cores, sparse rings and scan pulses. No heavy museum vitrines, no ivory gallery, no amber/teal control-atrium remnants.

## Typography

- Display family: self-hosted **Be Vietnam Pro** 400/500/600/700 for Vietnamese headlines and body copy.
- Mono family: self-hosted **JetBrains Mono** 400/500/700 for HUD, metadata, timers, ordinals, controls and machine labels.
- Display copy is oversized, compact and confident. Vietnamese line breaks are intentional and must remain readable at mobile widths.
- HUD copy is small uppercase mono, but all operational controls and project facts remain legible.

## Composition and route

1. **Boot/calibration intro:** a fast sparse signal console reads “HIỆU CHỈNH TÍN HIỆU.”, with SYS/06, total machine steps, a thin progress line and a small skip control. It must feel like a lightweight system calibration overlay, never a bulky centered card; it auto-completes quickly, does not require sound and must not trap keyboard users.
2. **Opening viewport:** pure black cinematic console. The first lit artifact is visible behind a very large Vietnamese headline: “Kiệt xây những cỗ máy phần mềm.” The HUD shows SYS/06, elapsed time, active system and journey percentage. One primary action starts the walkthrough.
3. **Scroll-driven project sequence:** scrolling continuously moves the camera through six systems. Each project owns the frame with giant type, compact role/summary, technology readout, central machine visual and one machine action.
4. **Machine console:** opening a project overlays a precise machine panel. It preserves the exact chain **đầu vào → xử lý → kết quả** and state vocabulary **Đã xong / Hiện tại / Đang chờ**. On mobile the artifact remains visible above the sheet and all three flow cards are visible initially.
5. **System index:** after the cinematic sequence, “Chỉ mục hệ thống.” presents all six systems as a console ledger with order, name, role, summary, technologies and machine-step count. A detail panel exposes flow and actions back into the journey or machine console.
6. **About/contact:** compact and factual after the index; it must not interrupt the project-first sequence.

## Motion and interaction

- Scroll is the primary cinematic control; keyboard wayfinding remains available.
- Camera movement is continuous and eased. Machines animate only to communicate scanning, state, flow or process.
- Machine mode is a pinned inspection state. Deliberate page scrolling beyond a small threshold closes it without reverse-scroll jumps.
- Explicit close (`Esc`, `M`, close button) restores focus to the visible room trigger with `preventScroll`.
- Archive inspect actions move both visual scene and keyboard focus into the journey; focus must never remain on an invisible offscreen control.
- Scanline/noise treatment is extremely subtle and atmospheric. It must never reduce text readability or turn the page into a noisy terminal parody.

## Accessibility and fallback

- Keyboard: room navigation, machine open/close, machine-step controls, archive selection and action buttons are operable without a pointer.
- Machine dialog uses `role="dialog"`/`aria-modal="true"` and contains Tab/Shift+Tab focus while open.
- Canvas has the accessible name “Bản đồ console 3D các hệ thống phần mềm của Đặng Tuấn Kiệt”. Project facts exist in DOM text, not only inside WebGL.
- One stable document `h1` remains outside changing visual states.
- Measured redesign contrast: body/hero 17.73:1, secondary 9.96:1, accent 15.82:1, primary button 14.35:1.
- Reduced-motion, no-WebGL and low-power modes use the static exhibition. It preserves all six project facts and all 18 machine steps; archive actions scroll to the relevant static project rather than appearing dead.
- Mobile evidence must show no horizontal overflow and no interactive target below 40 px.

## Artifact language

The six procedural artifacts remain the product proof, now presented as lit machines inside the console rather than objects inside museum furniture:

- **Control Desk:** central control cylinder, orbiting agents, scan pulses, queue rail and permission gate.
- **DuoSync:** two workspace/human nodes linked by a contextual thread and reopenable milestone objects.
- **Reel Desk:** script stack, vertical video frame/timeline, QA gate and approval/publish path.
- **IELTS Tutor:** layered learning objects for passage, practice and review/vocabulary retention.
- **LexiNote:** Markdown note/vocabulary machine with lookup/enrichment and spaced review.
- **Dynamic Taskbar:** compact system-status instrument with desktop/taskbar modules and contextual state flow.

Artifacts are visualizations of system shape and behavior. Copy must continue to say they are simulations/mô phỏng, not live operational data.

## Asset provenance

- `public/assets/dang-tuan-kiet.jpg` — owner portrait copied byte-identically from the legacy public portfolio asset `legacy/5.jpg`; owner-supplied legacy material.
- `public/assets/cv-dang-tuan-kiet.pdf` — owner CV copied byte-identically from `legacy/CV Professionnel Minimaliste Bleu.pdf`; owner-supplied legacy document.
- `public/favicon.svg` — hand-authored vector console signal mark, updated visually through the inline favicon in the app shell.
- `public/assets/og-cover.jpg` — 1200×630 JPEG regenerated from the black-console production opening viewport capture (`.ui-gate/desktop-1440-first-viewport.png` in the Dev-11 evidence), cropped/resized locally with ImageMagick; no external imagery.
- No stock photography, AI-generated raster texture or third-party image asset ships in the React app. Scene imagery is procedural React Three Fiber geometry.

## Finish review ledger

- Direction check, 05/12/2026: user answered “đúng” to black console/cinematic near-Phong, removal of the heavy vitrine museum structure, and close learning without copying exact text/assets/layout.
- Dev-11 implementation evidence, 05/12/2026: typecheck passed, 4/4 unit tests passed, production build passed, constrained production screenshot evidence at 1440/390 captured, fallback captured, measured lowest contrast 9.96:1, zero small targets, no console errors or page exceptions. Evidence path in worker worktree: `.ui-gate/evidence.json`.
- Dev-12b layout/craft repair, 05/12/2026: replaced bulky boot card with sparse signal console, recomposed artifact/camera scale and lighting, redesigned mobile/tablet wayfinding, tightened archive/contact rhythm and repaired archive focus restoration. Worker verification: typecheck pass, 4/4 unit tests pass, production build pass, full CDP harness 61/61 with zero console/page/HTTP/network failures, focused final visual verification across 1366/1440/1920/768/390 with zero overflow and zero small targets. Leader inspected boot, opening, project scene, machine console, mobile and archive screenshots; degraded finish verdict: ship.
- Constrained-environment disclosure: laptop memory stayed below the normal heavy-check floor; the user approved one constrained Chromium evidence pass for this wave. The broad legacy CDP suite was not rerun by the worker. Harness copy/selector expectations were updated by the leader for the new black-console semantics, but a fresh full browser aggregate remains pending memory/approval.
- Leader visual review, 05/12/2026: inspected boot, first viewport, Control Desk, Reel Desk, machine console, system index and mobile captures. Verdict: replacement direction matches the approved black-console cinematic brief and is materially closer to the reference’s clarity/pacing while retaining Kiệt’s own content and artifact forms. Degraded leader finish review used because a fresh-context reviewer was not available within the machine/budget constraints; disclosed rather than hidden.
