# Design — Portfolio 3D Gallery

> Initial direction recorded before feature code, required by the Orca UI workflow. Update this file at finish so it describes the shipped system exactly.

## Visual world

**Suspended glass atrium.** The portfolio is a calm ivory exhibition space with precise glass, brushed metal and fine ink linework. Each project is a working machine displayed as a sharp 3D artifact, not a flat screenshot. The beauty comes from material clarity, reflections controlled at low intensity, measured motion and the feeling of walking through a small museum of systems.

The base design's default ban on 3D is overridden here by the user's explicit request: “hiệu ứng đẹp … cực kì đẹp 3d sắc nét” and the selected direction “Phòng trưng bày 3D”. Calm colour remains the first rule.

## Scene and palette

Physical scene: a quiet private gallery in daylight, ivory walls, glass vitrines, brushed aluminium rails, small museum labels. The light is crisp but never harsh; reflections are controlled and do not reduce text contrast.

- Background: warm ivory `#f7f4ed` to porcelain `#fbfaf6`.
- Main text: warm near-black `#171713`; secondary `#5e5d59`.
- Primary accent: deep muted teal `#1f5f5b`, used sparingly for active states, the primary action, and small measurement marks.
- Secondary surfaces: pale green-grey `#e9efeb`, warm white `#fffdf7`, hairline `#d9d6cc`.
- Materials: translucent glass with low opacity, frosted edges, brushed metal, ink-like linework. No neon glow, electric blue on black, halos behind titles or gradient text.
- Status/project identity hues must remain muted and subordinate to the teal accent.

## Type

- One primary family with excellent Vietnamese rendering: **Be Vietnam Pro** for interface, body and display until a better verified display companion is chosen.
- Display type is large, tight and medium-to-semibold rather than thin. Body text stays readable and never drops below normal weight.
- Small uppercase labels use restrained tracking and are used like museum captions, not decorative noise.

## Composition

- The first viewport is the gallery itself: a full-screen 3D atrium with the featured project artifact already visible, a concise title, and one clear action to enter the exhibition.
- Navigation behaves like gallery wayfinding: a slim top bar or side index, project numbers, active room state, keyboard-accessible controls.
- Content sections are paced like a museum route: opening hall → project rooms → process/machine detail → about/contact. Dense scenes are followed by quiet reading panels.
- Cards are not equal rectangles. Each project receives a custom 3D artifact, a short factual summary, and a “how it works” sequence.

## Motion

- Motion is a material: camera glides, artifacts rotate or open only when the visitor scrolls, selects, drags or enters a room.
- No idle floating blobs, endless shimmer or decorative particle noise. Small ambient motion is allowed only when it communicates a working system.
- Transitions are quick and precise: 180–420 ms UI feedback; longer camera moves only for scene transitions.
- `prefers-reduced-motion` disables camera flights and continuous motion; the same content appears as crisp stills and readable panels.

## 3D rules

- Sharpness over spectacle: high-contrast silhouettes, clean edges, restrained bloom or no bloom, no blurry depth-of-field that hides detail.
- Geometry must carry meaning: pipelines look like pipelines, agent systems look like coordinated machines, learning tools look like layered knowledge objects.
- Reflections and transparency must never sit behind body copy. Text lives on solid or nearly solid museum-label surfaces.
- Mobile may simplify geometry and camera behavior but may not become a generic card list without a visual artifact.

## Accessibility and fallback

- Keyboard: project navigation, scene controls and detail overlays are operable without a pointer.
- Every 3D scene has a text equivalent and a static/2D fallback when WebGL is unavailable or performance is poor.
- Body contrast at least 4.5:1; focus is visible and uses the accent plus shape, not colour alone.
- Touch targets at least 44 px.

## Signature interactions

1. **Enter the atrium:** the opening camera moves from the doorway toward the central artifact, then releases control to the visitor.
2. **Machine mode:** selecting “Xem cách hoạt động” opens a layered sequence showing input → processing → output inside the project's 3D artifact.
3. **Exploded evidence:** project detail can separate the artifact into labelled layers: interface, logic, data/automation, result.
4. **Bilingual museum labels:** concise Vietnamese primary copy with English support where ready; labels remain short and factual.

## Raises from the concept roll

Seed reference: `seed:e3657bd797967147` (candidate 5, self-answered because the user said “tiếp tục đi” and delegated creative development).

- From orizuru: process must unfold as discrete, recoverable steps; every project machine gets an intelligible sequence rather than continuous decoration.
- From jackfield: system states use precise link lines, labels and state vocabulary; a visitor can tell what is connected, active, waiting or complete.
- From darkroom: reveal important output progressively at the moment it is produced, not all at once.
- From ikebana: preserve charged negative space; not every viewport should be filled.
- From deco cinema: project entrances are real thresholds, but without adopting its dark brass/velvet clothes.

## Đã bị chê

- 04/12/2026: user asked the portfolio to be “cực kì đẹp 3d sắc nét”; do not dilute the exhibition into a flat template, but keep colour harmonious and easy on the eyes.
