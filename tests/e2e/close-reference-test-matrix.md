# Close-reference cinematic production test matrix

Harness: `tests/e2e/cinematic-redesign-cdp.mjs` (production build or any `PORTFOLIO_URL`).
Evidence: `.tmp/cinematic-e2e-evidence/`; report: `.tmp/cinematic-e2e-report.json`.
Viewports: 1440×900 desktop and 390×844 mobile. Browser evidence uses headless Chromium with `--force-color-profile=srgb`.

## Contract interpretation used by the harness

- The cinematic DOM contract is machine-readable: each chapter element carries `data-cinematic-chapter="<id>"` in the exact order `boot`, `blueprint`, `hero`, `project-index`, `project-feature`, `automation`, `systems`, `contact`.
- Shared contract selectors are `[data-cinematic-shell]`, `[data-hud-top]`, `[data-hud-bottom]`, `[data-skip-intro]`, `[data-project-card]`, `[data-project-feature]`, `[data-automation-flow]`, and `[data-system-ledger]`.
- Six project cards are expected in the project-index chapter, in the stable project order Control Desk, DuoSync, Reel Desk, IELTS Tutor, LexiNote, Dynamic Taskbar.
- “Small critical target” means a visible button, `[role=button]`, non-inline link, project card, HUD/nav control, or ledger control smaller than 44×44 px. Inline prose links are excluded.
- Fallback parity means either the chapter contract remains available or a static/non-WebGL experience preserves all six project panels, all machine input/process/output facts, the system ledger/archive, contact links, visualization safety notes, owner identity, and one stable `h1`; the no-WebGL path must not leave a visible WebGL canvas as essential content.

## Matrix

| Area | Automated proof | Evidence |
| --- | --- | --- |
| Shell/HUD | Exactly one cinematic shell; top and bottom HUD exist, use `position: fixed`, span the viewport, stay pinned after scrolling, remain in the reference-like desktop/mobile height bands, contain live readable text | opening/contact screenshots, geometry in report |
| Chapter contract | Exactly eight chapter elements, exact IDs and DOM order, nonzero layout for blueprint through contact, one stable owner `h1`, safe copy without placeholders/Phong identity/secrets | DOM snapshot |
| Chapter counter | Every non-boot chapter exposes its `NN / 08` counter either in the chapter or in the fixed HUD | chapter snapshots |
| Boot/skip | Skip control is visible in the boot path, click and keyboard activation both retire/progress the intro, the user can continue into content, focus never lands on an invisible control | post-skip screenshots and focus snapshots |
| Scroll journey | Each chapter can be reached by scrolling and becomes materially visible; wheel/PageDown input moves the journey; HUD remains fixed through the route | one PNG per chapter per viewport |
| Cinematic look | True-black measured body background, body/HUD contrast ≥4.5:1, green signal color present in HUD instrumentation, hero/feature display type reaches cinematic scale thresholds | computed colors and font metrics |
| Project index | Exactly six laid-out project cards, correct order/names, cards live in the project-index chapter, no critical target below size | project-index PNG |
| Project interaction | Pointer activation of DuoSync and keyboard Enter activation of Control Desk produce a visible effect (scroll/route/feature/detail/selection); focus stays visible | before/after state in report |
| Project feature | At least one visible project feature scene with large typography, substantial viewport area, and non-text visual candidates; project names remain represented across cards/features | project-feature PNG |
| Automation flow | Automation chapter contains one visible flow with input/process/output vocabulary and at least three distinguishable nodes/steps in horizontal or vertical order | automation PNG and node geometry |
| System ledger | Systems chapter contains one visible ledger covering all six projects, at least six row-like entries, technology copy, and focusable/clickable controls that are not dead | ledger PNG and interaction result |
| Contact close | Contact chapter is reachable and contains owner identity plus correct email, GitHub, and CV links | contact PNG and href snapshot |
| Keyboard accessibility | Skip is keyboard operable; PageDown moves the journey; at least four Tab stops are visible with outline/box-shadow focus indication and in-viewport boxes | focus trail in report |
| Responsive safety | `documentElement.scrollWidth`/`body.scrollWidth` never exceed the viewport; horizontal offenders are recorded; critical target violations are zero at initial, chapter, interaction, fallback, and final states | per-scenario scroll snapshots |
| Reduced motion | `prefers-reduced-motion: reduce` is emulated; the experience delegates to static parity or preserves the chapter contract with all project facts, flow, ledger and contact; overflow and target checks still pass | reduced-motion PNGs |
| No WebGL | WebGL is disabled deterministically; no visible canvas carries the experience, while six project facts, machine input/process/output copy, ledger/archive and contact remain present | no-WebGL PNGs |
| Runtime cleanliness | Across every scenario: zero console errors, zero page exceptions, zero HTTP ≥400 responses, zero uncancelled network failures | aggregate report counters |

## Negative/control use

Against the pre-rebuild baseline this harness is expected to fail at the missing `[data-cinematic-shell]`/chapter contract. That is a control result only; acceptance requires a branch or production preview containing the close-reference implementation.

## Daniel-primary refinement notes

Portrait assertions must expect `profile.portraitUrl` to be absent because the user no longer wants the photo used. Before the integrated Daniel refinement is accepted, update harness identity expectations currently hardcoded at `cinematic-redesign-cdp.mjs` lines asserting `Đặng Tuấn Kiệt` in the document hero/body, contact chapter, and fallback copy; HUD/brand assertions must be reviewed for any `D.T. KIỆT` or old Vietnamese-name hero copy introduced by the final content contract. Do not weaken the DOM, project-fact, fallback, responsive, or runtime-cleanliness assertions while making that branding update.
