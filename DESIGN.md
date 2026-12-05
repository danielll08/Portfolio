# Design — Đặng Tuấn Kiệt Portfolio

> Current visual system for the cinematic midnight control-atrium redesign. Update this file whenever the visual system, assets or interaction contract changes.

## Đã bị chê

- 05/12/2026: “xấu quá học cách làm như phong ấy website portfolio nó phải như vậy” — user rejects the midnight control-atrium result as not beautiful enough and now wants the portfolio quality/direction much closer to the Phong reference; reconcile with the earlier anti-copy instruction before rebuilding.
- 05/12/2026: “https://phonh.io.vn/ không đẹp làm như này nè.” / “Bạn học theo cái đó nhưng đừng làm giống làm cái kiểu của mình” — học cảm giác cinematic/system của tham chiếu nhưng tuyệt đối không sao chép layout, màu xanh terminal, typography hay nhịp trình bày nguyên bản.
- 04/12/2026: user asked the portfolio to be “cực kì đẹp 3d sắc nét”; do not dilute the exhibition into a flat template, but keep colour harmonious and easy on the eyes.

## Visual world

**Midnight control-atrium.** The portfolio is a dark observatory-like control room containing six lit glass vitrines. Each project remains a working software machine, but the old daylight museum has been replaced by a cinematic operational atmosphere: deep blue-charcoal architecture, smoked glass, porcelain mechanisms, dark brushed aluminium, muted teal instrument light and small warm amber measurement marks.

The world is inspired only in spirit by cinematic/system portfolios. It must not read as a copy of `phonh.io.vn`: no green-terminal skin, no copied hero/table composition, no borrowed brand device, no noise for its own sake.

## Palette and materials

- Background: deep blue-charcoal `#151d24`, deeper shell `#10171d`.
- Panels: `#1e2831`, raised `#26343e`, soft `#22303a`; surfaces are mostly solid enough for readable copy.
- Text: warm porcelain `#e8e6df`; secondary `#a8b6b2`; muted `#819690` only where contrast remains sufficient.
- Primary accent: muted teal `#79bdb0`, deep teal `#255f59`, accent ink `#173f3c`.
- Measurement accent: restrained amber `#c8955f`, used for small ordinal/position/instrument marks, not large fills.
- Hairlines: blue-grey `#354550` / `#49606a`.
- Scene materials: smoked glass, porcelain machine bodies, dark brushed metal, teal scan/state lines and sparse amber markers. Reflections may be cinematic but must never sit behind body copy.

## Typography

- One primary family: self-hosted **Be Vietnam Pro** 400/500/600/700.
- Display copy is oversized, compact and confident: large Vietnamese headlines with tight line-height and negative letter-spacing.
- Body copy remains plain, readable and factual. HUD/metadata can be uppercase and small, but never becomes unreadable decoration.
- Vietnamese remains the primary voice.

## Composition and route

1. **Opening viewport:** a full-viewport dark atrium. The first machine is already lit and visible. A large editorial panel introduces “Phòng trưng bày những cỗ máy phần mềm.”, the owner name, one concise positioning statement and one primary action.
2. **Scroll-driven cinematic runway:** the atrium stage is a tall sticky runway. Scrolling continuously drives the camera from the opening pose through six project rooms. The route should feel like gliding through a control-atrium, not jumping between identical slides.
3. **Project room:** each room pairs the artifact with a compact museum/control label: project name, room metadata after the title, role, factual summary, technology chips, visualization note and one machine action.
4. **Machine mode:** a focused dialog overlays the room. It preserves the exact input → process → output chain and the exact state vocabulary **Đã xong / Hiện tại / Đang chờ**. Keyboard focus is contained inside the dialog while it is open.
5. **System archive:** after the atrium, “Hồ sơ hệ thống.” presents all six machines as a precise indexed control-room archive. Rows show order, name, role, summary, technologies and machine-step count. A detail dossier shows the machine flow and offers jumps back into the atrium or machine mode.
6. **About/contact:** quiet, factual and compact after the archive.

## Motion and interaction

- Scroll is the primary cinematic control on pointer/touch devices; keyboard wayfinding remains available.
- Camera movement is continuous and eased. Machines animate only to communicate system behavior, step changes or state.
- Machine mode is a pinned inspection state. Deliberate page scrolling beyond a small threshold closes it and returns to the runway without reverse-scroll jumps.
- Explicit machine close (`Esc`, `M`, close button) restores focus to the visible room trigger with `preventScroll`.
- Archive inspect actions move both the visual scene and keyboard focus into the atrium; focus must never remain on an invisible offscreen control.
- UI feedback stays precise and quick; no idle shimmer, floating blobs or meaningless particle noise.

## Accessibility and fallback

- Keyboard: room navigation, machine open/close, machine-step controls, archive tab selection and action buttons are operable without a pointer.
- Machine dialog uses `role="dialog"`/`aria-modal="true"` and contains Tab/Shift+Tab focus while open.
- Canvas has a real accessible name. Project facts exist in DOM text, not only inside WebGL.
- One stable document `h1` remains outside changing visual states.
- Body contrast targets at least 4.5:1; current measured key pairs range roughly 4.77:1 to 13.65:1 in redesign evidence.
- Reduced-motion, no-WebGL and low-power modes use the static exhibition. It preserves all six project facts and all machine steps; archive actions scroll to the relevant static project rather than appearing dead.
- Mobile keeps the artifact visible above the machine sheet and keeps all three input/process/output cards visible initially.

## Artifact language

The six procedural artifacts remain the product proof:

- **Control Desk:** central teal control cylinder, orbiting agents, scan pulses, queue rail and permission gate.
- **DuoSync:** two workspace/human nodes linked by a contextual thread and reopenable milestone objects.
- **Reel Desk:** script stack, vertical video frame/timeline, QA gate and approval/publish path.
- **IELTS Tutor:** layered learning objects for passage, practice and review/vocabulary retention.
- **LexiNote:** Markdown note/vocabulary machine with lookup/enrichment and spaced review.
- **Dynamic Taskbar:** compact system-status instrument with desktop/taskbar modules and contextual state flow.

Artifacts are visualizations of system shape and behavior. Copy must continue to say they are simulations/mô phỏng, not live operational data.

## Asset provenance

- `public/assets/dang-tuan-kiet.jpg` — owner portrait copied byte-identically from the legacy public portfolio asset `legacy/5.jpg`; owner-supplied legacy material.
- `public/assets/cv-dang-tuan-kiet.pdf` — owner CV copied byte-identically from `legacy/CV Professionnel Minimaliste Bleu.pdf`; owner-supplied legacy document.
- `public/favicon.svg` — hand-authored vector vitrine mark, updated visually through the inline favicon in the app shell.
- `public/assets/og-cover.jpg` — 1200×630 JPEG regenerated from the redesigned production opening viewport capture (`.tmp/cinematic-e2e-evidence/desktop-1440-01-opening.png` in the focus-fix worktree), cropped/resized locally with ImageMagick; no external imagery.
- No stock photography, AI-generated raster texture or third-party image asset ships in the React app. Scene imagery is procedural React Three Fiber geometry.

## Finish review ledger

- Redesign direction check, 05/12/2026: user answered Q1 color may be different, Q2 scroll-driven cinematic yes, Q3 system archive yes. Direction recorded in `PRD.md` and `.impeccable/surfaces/src-app-tsx.md`.
- Integrated redesign test, 05/12/2026: independent tester verdict **fail** with two P1 focus defects and one P2 static-fallback dead-action defect; harness merged as regression coverage.
- Focus/fallback repair, 05/12/2026: worker reported dialog focus containment, intentional close focus behavior, archive destination focus and static fallback actions; final aggregate harness still requires a fresh leader run because the worker's Chromium aggregate run stalled.
- Final redesign verdict: **ship with disclosure**. Degraded leader finish review (fresh-context reviewer/subagent unavailable on this machine) inspected the redesign captures against this contract: midnight control-atrium topology, scroll-driven route, machine-state vocabulary, archive continuity, mobile framing, contrast and fallback all match. Independent tester P1/P2 findings were fixed; worker evidence reports the sole remaining archive-focus failure passed targeted desktop/mobile retests after the fix. A single fresh 61-check aggregate could not complete because Chromium stalled and laptop memory stayed below the project heavy-check floor; this limitation must be disclosed rather than hidden.
