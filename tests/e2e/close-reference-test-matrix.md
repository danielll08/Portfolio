# Aurora Orbital Cinema production acceptance matrix

Harness: `tests/e2e/cinematic-redesign-cdp.mjs` (production build or any `PORTFOLIO_URL`).
Evidence: `.tmp/cinematic-e2e-evidence/`; report: `.tmp/cinematic-e2e-report.json`.
Viewports: 1440×900 desktop and 390×844 mobile. Browser evidence uses headless Chromium with `--force-color-profile=srgb`.

The file name is retained for compatibility with earlier waves. The active contract is the Aurora Orbital Cinema direction in `PRD.md`, `DESIGN.md`, `src/content/cinematic.ts`, and `src/content/intro-sequence.ts`.

## Contract interpretation used by the harness

- The cinematic DOM contract is machine-readable: each chapter element carries `data-cinematic-chapter="<id>"` in the exact order `boot`, `blueprint`, `hero`, `project-index`, `project-feature`, `automation`, `systems`, `contact`.
- Shared contract selectors are `[data-cinematic-shell]`, `[data-hud-top]`, `[data-hud-bottom]`, `[data-skip-intro]`, `[data-project-card]`, `[data-project-feature]`, `[data-automation-flow]`, and `[data-system-ledger]`.
- The intro source contract must export eight contiguous scenes in the order `boot-signal`, `orbital-blueprint`, `project-reel-one`, `project-reel-two`, `automation-flow`, `system-index`, `converge`, `handoff`; the final scene ends at `introDurationMs` (about 11.8 seconds). The harness samples once inside every scene at desktop and mobile and compares aggregate cropped-frame differences rather than hardcoding fragile canvas pixels.
- Scene/HUD synchronization is checked adaptively: exact machine-readable scene metadata is used when the implementation exposes it; otherwise the harness requires observable changing scene/HUD content plus a synchronized final handoff into blueprint/hero. A merely decorative boot poster or a HUD that still claims boot after handoff fails.
- Palette acceptance is measured, not copied from source text: deep navy near `#010711`, pearl primary text near `#eef6ff`, ice cyan near `#55d7ff`, and steel blue near `#7aa7ff` must be present with tolerant distance/hue matching. Phosphor green and violet/neon magenta measured in active UI colours fail.
- Six project cards are expected in the project-index chapter, in the stable project order Control Desk, DuoSync, Reel Desk, IELTS Tutor, LexiNote, Dynamic Taskbar.
- “Small critical target” means a visible button, `[role=button]`, non-inline link, project card, HUD/nav control, or ledger control smaller than 44×44 px. Inline prose links are excluded.
- Fallback parity means either the chapter contract remains available or a static/non-WebGL experience preserves all six project panels, all 18 machine input/process/output facts, the system ledger/archive, contact links, visualization safety notes, owner identity, and one stable `h1`; the no-WebGL path must not leave a visible WebGL canvas as essential content.

## Matrix

| Area | Automated proof | Evidence |
| --- | --- | --- |
| Directed intro presence | Boot/intro is visible at first load; skip is visible and keyboard focus does not begin outside the viewport | `*-intro-01-boot-signal.png` at 1440/390 |
| Eight-scene pacing | One screenshot inside each of the eight contract scenes at 1440 and 390; consecutive cropped frames must show enough aggregate visual change for a directed sequence, including at least one strong cut/flash/leak transition | `*-intro-01..08-*.png`, frame-diff metrics in report |
| Explosive intro frames | Every sampled scene exposes the shot-impact animation and two shockwave rings without document overflow; boot exposes the detonation core and “TÍN HIỆU ĐÃ MỞ.” impact headline, both reel scenes expose the six-project index with the correct active pair, converge exposes the Daniel wordmark and lockframe while still inside the scene, and handoff exposes the scan layer | explosive-frame digest in report plus `*-intro-01..08-*.png` |
| Intro auto-completion | Without input, skip retires and blueprint/hero content becomes visible in a tolerant approximately-11.8s window; the page journey moves afterwards; focus is not left inside the retired intro | `*-intro-09-auto-complete-handoff.png`, measured completion ms |
| Scene/HUD synchronization | Machine-readable active-scene metadata must match the contract clock when exposed; otherwise visible scene/HUD content must progress observably. Final HUD state must hand off to blueprint/hero rather than remain boot-only | sample digest in report |
| Boot/skip | Pointer click on skip unlocks/progresses the intro; keyboard Enter on the focused skip does the same; Escape also exits the intro and PageDown journey movement works afterward | post-skip and keyboard journey PNGs, focus snapshots |
| No focus trap | Ten-step Tab trail has at least four visible button/link stops, at least three distinct controls, at least two non-skip controls, visible focus indication, and no invisible focus location | focus trail in report |
| Shell/HUD | Exactly one cinematic shell; top and bottom HUD exist, use `position: fixed`, span the viewport, stay pinned after scrolling, remain in the desktop/mobile height bands, contain timer, 3D/motion status and sound/skip instrumentation | chapter/contact screenshots, geometry in report |
| Chapter contract | Exactly eight chapter elements, exact IDs and DOM order, nonzero layout for blueprint through contact, one stable owner `h1`, safe copy without placeholders/Phong identity/secrets | DOM snapshot |
| Chapter counter | Every non-boot chapter exposes its `NN / 08` counter either in the chapter or in the fixed HUD | chapter snapshots |
| Scroll journey | Each chapter can be reached by scrolling and becomes materially visible; wheel/PageDown input moves the journey; HUD remains fixed through the route | `*-chapter-hero.png`, `*-chapter-project-index.png`, `*-chapter-project-feature.png`, `*-chapter-automation.png`, `*-chapter-systems.png`, `*-chapter-contact.png` at both widths |
| Aurora palette/contrast | Deep-navy measured body background, pearl text, ice-cyan and steel-blue measured accents, no phosphor green or violet/neon magenta; body/HUD contrast ≥4.5:1 | computed color evidence and ratios in report |
| Project index | Exactly six laid-out project cards, correct order/names, cards live in the project-index chapter, no critical target below size | project-index PNG |
| Project interaction | Pointer activation of DuoSync and keyboard Enter activation of Control Desk produce a visible effect (scroll/route/feature/detail/selection); focus stays visible | before/after state in report |
| Project feature | At least one visible project feature scene with large typography, substantial viewport area, and non-text visual candidates; project names remain represented across cards/features | `*-project-feature-detail.png` |
| Automation flow | Automation chapter contains one visible flow with input/process/output vocabulary and at least three distinguishable nodes/steps in horizontal or vertical order | `*-automation-flow-detail.png` and node geometry |
| System ledger | Systems chapter contains one visible ledger covering all six projects, at least six row-like entries, technology copy, and focusable/clickable controls that are not dead | `*-system-ledger-detail.png`, activation PNG |
| Mobile archive arrival | At 390 px, arrival in the systems chapter places all six archive rows fully between the fixed HUDs; the control copy remains the complete truthful Vietnamese text “Chạm, nhấp hoặc phím mũi tên” without ellipsis or clipping, and the English layout proof requires “Tap, click or arrow keys” | `mobile-390-systems-archive-arrival-composition.png`, `mobile-390-en-systems.png`, geometry/copy snapshots |
| Contact close | Contact chapter is reachable and contains owner identity plus exactly the correct Gmail and GitHub actions; any CV/PDF action fails | `*-contact-close.png` and href snapshot |
| Mobile contact arrival | At 390 px, arrival in the contact chapter places Email and GitHub fully above the bottom HUD, with unclipped action copy and correct hrefs, in both Vietnamese and English layout proofs | `mobile-390-contact-actions-arrival.png`, `mobile-390-en-contact.png`, geometry/href snapshots |
| Favicon | `/Portfolio/favicon.svg` is served over the production preview as SVG and uses the Aurora navy/cyan/steel/pearl orbital mark rather than the legacy green icon | status/content-type/body snapshot in report |
| Retired CV asset | `/Portfolio/assets/cv-dang-tuan-kiet.pdf` is not served as a PDF/asset by the production preview (a 404 or the SPA’s HTML fallback both prove absence); visible copy also excludes CV, résumé/curriculum-vitae and education framing | status snapshot in report |
| Bilingual contract | Vietnamese is the default; the VI/EN toggle switches visible copy, `document.documentElement.lang`, title/OG/Twitter metadata and `localStorage.portfolio-language`, and English persists across a same-browser reload without leaking the inactive language | language-state snapshots in report |
| Both-language layout | Desktop and mobile English proofs scroll hero, project index/feature, automation, systems and contact with zero horizontal overflow and zero small critical targets; mobile English archive rows and contact actions remain above the bottom HUD | `desktop-1440-en-*.png`, `mobile-390-en-*.png`, layout snapshots in report |
| Bilingual fallback | Reduced-motion/no-WebGL static fallbacks default to Vietnamese, toggle into English, preserve all project/machine/contact parity, update language metadata and persist English across reload | `*-english-static.png`, fallback language snapshots in report |
| Responsive safety | `documentElement.scrollWidth`/`body.scrollWidth` never exceed the viewport; horizontal offenders are recorded; critical target violations are zero at initial, chapter, interaction, fallback, and final states | per-scenario scroll snapshots |
| Reduced motion | `prefers-reduced-motion: reduce` is emulated; the experience delegates to static parity or preserves the chapter contract with all project facts, flow, ledger and contact; overflow and target checks still pass | reduced-motion PNGs at 1440/390 |
| No WebGL | WebGL is disabled deterministically; no visible canvas carries the experience, while six project facts, all 18 machine input/process/output facts, ledger/archive and contact remain present | no-WebGL PNGs at 1440/390 |
| Runtime cleanliness | Across every scenario: zero console errors, zero page exceptions, zero HTTP ≥400 responses, zero uncancelled network failures | aggregate report counters |
| Memory/serialization | Chromium `Performance.getMetrics` heap/node/document/layout counters are captured per scenario before close; the complete result is serialized to `.tmp/cinematic-e2e-report.json` | scenario `performanceMetrics` objects |

## Negative/control use

Against the pre-Aurora baseline this harness is expected to fail at least the 11.8s eight-scene intro, aurora palette, Escape/no-trap, or directed-frame checks. That is a control result only; acceptance requires the exact integrated candidate SHA supplied by the leader, tested from an isolated archive/worktree rather than the preparation checkout.

## Daniel-primary refinement notes

Portrait assertions must continue to expect `profile.portraitUrl` to be absent because the user does not want the photo used. Owner-facing hero/HUD/meta assertions use the primary brand “Daniel”; factual contact copy may retain the legal name Đặng Tuấn Kiệt where the content contract does so; the current de-CV contract permits only the Gmail and GitHub actions. Do not weaken DOM, project-fact, fallback, responsive, palette, keyboard, or runtime-cleanliness assertions while making branding updates.
