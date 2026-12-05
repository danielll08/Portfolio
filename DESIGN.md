# Design — Portfolio 3D Gallery

> Finish documentation for the shipped suspended-glass-atrium direction. Update this file whenever the visual system, assets or interaction contract changes.

## Visual world

**Suspended glass atrium.** The portfolio is a calm ivory exhibition space with precise glass, brushed metal and fine ink linework. Each project is a working machine displayed as a sharp 3D artifact, not a flat screenshot. The beauty comes from material clarity, controlled reflections, measured motion and the feeling of walking through a small museum of systems.

The base design's default caution around 3D is overridden here by the user's explicit request: “hiệu ứng đẹp … cực kì đẹp 3d sắc nét” and the selected direction “Phòng trưng bày 3D”. Calm colour remains the first rule.

## Scene and palette

Physical scene: a quiet private gallery in daylight, ivory walls, porcelain plinths, glass vitrines, brushed aluminium rails and small museum labels. The light is crisp but never harsh; reflections stay restrained and never sit behind body copy.

- Background: warm ivory `#f7f4ed` to porcelain `#fbfaf6`.
- Main text: warm near-black `#171713`; secondary `#5e5d59`.
- Primary accent: deep muted teal `#1f5f5b`, used sparingly for active states, the primary action, flow progress and small measurement marks.
- Secondary surfaces: pale green-grey `#e9efeb`, warm white `#fffdf7`, hairline `#d9d6cc`.
- Materials: translucent glass with low opacity, frosted edges, brushed metal and ink-like linework. No neon glow, electric blue on black, halos behind titles or gradient text.
- Project identity hues remain muted and subordinate to the teal accent.

## Type

- One primary family with excellent Vietnamese rendering: self-hosted **Be Vietnam Pro** in 400/500/600/700.
- Display type is large, tight and semibold rather than thin. Body text stays readable and never depends on low contrast.
- Small uppercase labels use restrained tracking like museum captions; they are metadata, not decoration.

## Composition

- The first viewport is the gallery itself: a full-screen 3D atrium with the featured machine already visible, a concise museum label, owner name, one-line premise and one primary action.
- Navigation behaves like gallery wayfinding: a slim top index, project numbers, active room state and keyboard-accessible controls.
- The route is opening hall → six project rooms → machine detail → about/contact. Dense scenes are followed by quiet reading panels.
- Projects are not equal cards. Each one receives a distinct procedural 3D artifact, a short factual summary and a “how it works” sequence.
- Mobile keeps the artifact visible above a compact sheet. The sheet must preserve the input → process → output chain rather than hiding the core explanation behind an undiscoverable scroll.

## Shipped artifact language

- **Control Desk:** central teal control cylinder, orbiting agents, scan pulses, queue rail and permission gate.
- **DuoSync:** two workspace/human nodes linked by a contextual thread and reopenable milestone objects.
- **Reel Desk:** script stack, vertical video frame/timeline, QA gate and approval/publish path.
- **IELTS Tutor:** layered learning objects for passage, practice and review/vocabulary retention.
- **LexiNote:** personal note/vocabulary machine built around Markdown cards, lookup/enrichment and spaced review.
- **Dynamic Taskbar:** compact system-status machine with desktop/taskbar modules and contextual state flow.

Artifacts are procedural geometry. They visualize the shape of each system; they do not claim to be live operational data.

## Motion

- Motion is a material: camera glides, artifacts rotate, scan, open or advance only when the visitor selects, enters a room or changes a machine step.
- No idle floating blobs, endless shimmer or decorative particle noise. Small ambient motion is allowed only when it communicates a working system.
- UI feedback stays quick and precise: about 180–420 ms; longer camera moves only for scene transitions.
- `prefers-reduced-motion` disables camera flights and continuous motion; the same content appears as a readable static exhibition.

## 3D rules

- Sharpness over spectacle: clear silhouettes, clean edges, restrained reflections and no blurry depth-of-field that hides detail.
- Geometry must carry meaning: pipelines look like pipelines, agent systems look like coordinated machines, learning tools look like layered knowledge objects.
- Reflections and transparency never sit behind body copy. Text lives on solid or nearly solid museum-label surfaces.
- Mobile may simplify geometry and camera behavior but may not become a generic card list without a visual artifact.
- Outer-room depth is welcome, but a background vitrine must not read as part of the active machine.

## Accessibility and fallback

- Keyboard: room navigation, machine mode, machine-step controls, close behavior and focus restoration are operable without a pointer.
- Gallery shortcuts are scoped to the gallery/machine UI so they do not hijack normal scrolling or links in About/contact.
- Every 3D scene has a text equivalent and a static/2D fallback when WebGL is unavailable, reduced motion is requested or the device is low-power.
- Body contrast is at least 4.5:1; focus is visible and uses the accent plus shape, not colour alone.
- Touch targets are at least 44 px.
- The machine dialog keeps one stable document `h1` outside visual state changes; visual entry/room titles are lower-level headings.

## Signature interactions

1. **Enter the atrium:** the opening camera moves from the doorway toward the central artifact, then releases control to the visitor.
2. **Machine mode:** “Xem cách hoạt động” opens a stepped input → process → output sequence tied to emphasis or motion inside the artifact.
3. **Keyboard machine control:** while machine mode is open, arrow keys move through steps; `M` or `Escape` closes and focus returns to the visible trigger.
4. **Museum-label evidence:** concise Vietnamese primary copy, muted technology chips and a repeated note that the machines are visualizations, not live operational data.

## Raises from the concept roll

Seed reference: `seed:e3657bd797967147` (candidate 5, self-answered because the user said “tiếp tục đi” and delegated creative development).

- From orizuru: process unfolds as discrete, recoverable steps rather than continuous decoration.
- From jackfield: system states use precise link lines, labels and state vocabulary.
- From darkroom: important output emerges at the moment it is produced.
- From ikebana: preserve charged negative space; not every viewport should be filled.
- From deco cinema: project entrances are thresholds, without dark brass/velvet styling.

## Shipping asset provenance

- `public/assets/dang-tuan-kiet.jpg` — owner portrait copied byte-identically from the legacy public portfolio asset `legacy/5.jpg`; owner-supplied legacy material, not generated imagery.
- `public/assets/cv-dang-tuan-kiet.pdf` — owner CV copied byte-identically from `legacy/CV Professionnel Minimaliste Bleu.pdf`; owner-supplied legacy document.
- `public/assets/og-cover.jpg` — 1200×630 JPEG derived from a local headless sRGB screenshot of this build's first viewport (`.ui-gate/desktop-1440-01-initial.png`), cropped/resized with ImageMagick; no external imagery.
- `public/favicon.svg` — hand-authored vector vitrine mark using the shipped teal/ivory palette; not a raster.
- No stock photography, AI-generated raster texture or third-party image asset ships in the React app. Scene imagery is procedural React Three Fiber geometry.

## Finish review ledger

- Round 1, 05/12/2026: independent finish reviewer disposition **fix**. Matched: suspended-glass-atrium topology, first viewport, wayfinding, stepped machine narrative, Vietnamese typography, ivory/teal palette, negative space, truthful visualization notes. Material fixes required before ship: legible completed/current/waiting machine-state vocabulary in panel and vitrine; more credible brushed-aluminium material response; removal of the uppercase room eyebrow; mobile input → process → output chain. The mobile-chain item was already repaired in row 6 and verified by fresh harness/screenshots; the remaining items are assigned to row 7.
- Verdict pass 1, 05/12/2026: disposition **fix**. Resolved: 390 px input → process → output chain and room metadata after the title. Still partial: vitrine state marks needed visible state labels, and rails still needed readable directional brushing. No regression attributable to the fix batch. Row 8 owns those two remaining items.
- Final verdict pass, 05/12/2026: disposition **ship**. Vitrine state plaques now carry the exact visible vocabulary “Đã xong / Hiện tại / Đang chờ”; directional brushed-metal finish is readable at capture scale; remaining findings clear.

## Đã bị chê

- 05/12/2026: “https://phonh.io.vn/ không đẹp làm như này nè.” / “Bạn học theo cái đó nhưng đừng làm giống làm cái kiểu của mình” — học tinh thần/thủ pháp từ tham chiếu nhưng giữ ngôn ngữ riêng, không sao chép.
- 04/12/2026: user asked the portfolio to be “cực kì đẹp 3d sắc nét”; do not dilute the exhibition into a flat template, but keep colour harmonious and easy on the eyes.
