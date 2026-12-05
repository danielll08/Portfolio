# STATE history — Portfolio

Newest first. This file stores finished wave checkpoints so STATE.md remains compact.

---

## Archived checkpoint — black-console wave, before Phong-close rebuild (05/12/2026)

# STATE — Portfolio

## Leader and wave
- Leader workspace: `id:b1407c08-34c9-48b3-8520-4c6fe3638d67::/home/daniel/orca/projects/portfolio`.
- Leader terminal: `term_1858f581-886e-4cb9-a6d1-1c2cc161ac8e` (Devin). Note: this terminal was originally opened in the Control Desk workspace and is operating in the added Portfolio workspace; no separate Portfolio leader terminal exists yet.
- Integration branch: `main`; remote: public GitHub `danielll08/Portfolio`. Deploy means verified `main` pushed and the public Pages site updated.
- Mode: **Team**. Reason: new visual world + multi-project interactive content; too large for a small edit. Pattern: new look/redesign — UI owner first establishes tokens/shared components/reference scene, then project artifact developers parallelize.
- Direction check skipped: the user already chose “Khoe dự án đẹp” and “Phòng trưng bày 3D”, then said “tiếp tục đi”. Assumptions recorded here instead of another question round.
- Policy: `~/.claude/CLAUDE.md` 2026-12-02 revision 12. Project rules: `AGENTS.md`.
- Wave-only exception: user approved one constrained Chromium evidence pass for the black-console wave despite low RAM (05/12/2026).

## User checklist (quoted verbatim)
1. “tôi muốn xây dựng 1 portfolio cho riêng mình để khoe ra những dự án đắt giá của tôi.”
2. “nhưng mà nó phải hiệu ứng đẹp lên cực kì đẹp 3d sắc nét rồi chia sẻ ra những dự án tôi làm họat dộng như nào nói chung tôi gợi ý như vậy bạn dựa theo đó mà phát triển thêm nhiều nhiều thứ mới mẻ hơn”
3. “tieeps tujc di” — continue without another question round; user delegated unsettled implementation details.
4. “https://phonh.io.vn/ không đẹp làm như này nè.”
5. “Bạn học theo cái đó nhưng đừng làm giống làm cái kiểu của mình”
6. “xấu quá học cách làm như phong ấy website portfolio nó phải như vậy”

## Assumptions and settled choices
- User renewed approval on 05/12/2026 for one constrained headless layout-diagnostic pass after reporting “Layout vỡ/lệch”; applies to this repair wave only.
- User lifted the heavy-check memory floor for this black-console wave only on 05/12/2026: approved one constrained Chromium evidence pass despite low RAM.
- Redirected again after user rejected midnight control-atrium: “đúng” confirmed Q1 black console/cinematic near-Phong yes, Q2 remove heavy vitrine museum yes, Q3 closely learn reference but no copied text/assets/layout yes. Replacement direction: black console/cinematic system walkthrough using Kiệt content.
- Replace/redesign the existing public portfolio in `danielll08/Portfolio`; preserve factual identity, contact and CV assets where useful.
- Featured lineup: Control Desk, DuoSync, Reel Desk, IELTS Tutor, LexiNote, Dynamic Taskbar. Older student projects may appear only as a compact foundations note.
- Vietnamese-first; structure copy for English support.
- Use public-safe descriptions and stylized visualizations; never expose private operational details.
- Visual direction superseded: black console/cinematic system walkthrough, true-black background, controlled signal-green accent, mono HUD, project-first scroll scenes; no heavy museum vitrines.
- Technical direction delegated: Vite + React + TypeScript + Three.js/React Three Fiber, static deployment to GitHub Pages.

## Assignment board

| # | Assignment | Owner (agent, worktree) | Owned files | Checklist items | Waits for | Branch | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | Doctrine, shared contracts, scaffold, registry stubs, deployment architecture | Leader (Devin, root) | `AGENTS.md`, `PRD.md`, `PRODUCT.md`, `DESIGN.md`, `docs/**`, `package*`, config, `src/content/**`, `src/projects/registry.ts`, artifact stub files, `.github/**` | 1,2,3 | none | `main` | merged local `eb68768`; typecheck/test/build passed; not pushed |
| 1 | UI owner: design tokens, shared scene shell, navigation, machine-mode framework, responsive/fallback, reference artifact integration | Devin worker `ctx_16dd9c75b1b5`, `Dev-1-atrium-ui` (released) | `src/App.*`, `src/components/**`, `src/scene/**`, `src/styles/**` | 1,2 | row 0 | `danielll08/Dev-1-atrium-ui` | merged locally through shell-fix branch `79f4a66` in merge `779699f`; integrated harness 46/0 pass, console/http errors 0; wave-end tester/audit pending |
| 2 | Artifact developer A: Control Desk, DuoSync, Reel Desk artifacts and machine visuals | Devin worker `ctx_ad4551e6b71e`, `Dev-2-artifacts-a` | `src/projects/control-desk/**`, `src/projects/duosync/**`, `src/projects/reel-desk/**` | 1,2 | row 0; based on row 1 branch for integration context | `danielll08/Dev-2-artifacts-a` | merged locally in merge `2291ab3`; checks/UI evidence passed; vitrine-post occlusion mitigated by shell fix; wave-end review pending |
| 3 | Artifact developer B: IELTS Tutor, LexiNote, Dynamic Taskbar artifacts and machine visuals | Devin worker `ctx_c5b9ea745327`, `Dev-3-artifacts-b` | `src/projects/ielts-tutor/**`, `src/projects/lexinote/**`, `src/projects/dynamic-taskbar/**` | 1,2 | row 0; based on row 1 branch for integration context | `danielll08/Dev-3-artifacts-b` | worker done `bc7f54c`; merged locally in merge `c38c2b3`; checks/UI evidence passed; wave-end review pending |
| 4 | Tester: real build walkthrough, keyboard/reduced-motion/no-WebGL/mobile checks, screenshots and bugs | Devin worker `ctx_fd2d182918d5`, `Test-1-atrium-shell` (released) | `tests/e2e/**`, `.tmp/**` only | 1,2,3 | row 0, then rows 1–3 | `danielll08/Test-1-atrium-shell` | integrated retest done; harness extended `6c8abc8` cherry-picked locally as `f06b024`; verdict: P1 mobile machine framing + P2 focus/composition remain; fix row 5 started |
| 5 | Wave-end shell fixes: mobile machine framing, focus restoration, background-vitrine composition | Devin worker `ctx_2a4ca90d622e`, `Dev-4-waveend-shell-fixes` (released) | `src/App.*`, `src/components/**`, `src/scene/**`, `src/styles/**` | 1,2 | integrated rows 1–4 | `danielll08/Dev-4-waveend-shell-fixes` | merged locally; worker verification typecheck/unit/build and extended harness 46/0 pass; independent surgeon review verdict SHIP |
| 6 | Launch-audit shell polish: mobile machine flow readability, process-label contrast, gallery keyboard scope | Codex worker `ctx_b1b331ef3b09`, `Dev-5-mobile-machine-polish` (released) | `src/App.tsx`, `src/components/MachineModePanel.tsx`, `src/styles/global.css` | 1,2 | row 5 merge + launch audit | `danielll08/Dev-5-mobile-machine-polish` | merged locally from worker commit `ca6bed7`; worker reported typecheck/unit/build and harness 46/0 pass, all 18 mobile machine stages visible, process contrast 5.76:1 |
| 7 | Finish-review material polish: machine state vocabulary, brushed-metal fidelity, remove room eyebrow | Codex worker `ctx_118b96d65366`, `Dev-6-finish-polish` (released) | `src/components/MachineModePanel.tsx`, `MuseumLabel.tsx`, `StaticExhibition.tsx`, `src/scene/**`, `src/projects/**` as needed, `src/styles/global.css` | 1,2 | row 6 merge + finish review | `danielll08/Dev-6-finish-polish` | merged locally from worker commit `448b78c`; integrated verification typecheck/unit/build and harness 46/0 pass; verdict pass found flow chain + metadata resolved, vitrine labels/brushing still partial |
| 8 | Finish verdict round 2: visible vitrine state labels and readable directional brushed finish | Codex worker `ctx_e68fc9f39ba2`, `Dev-7-finish-vitrine-labels` (stopped after usage limit; completed diff rescued by leader) | `src/scene/Vitrine.tsx`, `src/scene/materials.ts` | 1,2 | row 7 merge + verdict pass | `danielll08/Dev-7-finish-vitrine-labels` | merged locally from `bc158c2`; typecheck/unit/build and harness 46/0 pass; final finish verdict **ship**, remaining clear |

| 9 | Cinematic UI owner: midnight control-atrium world, scroll-driven camera/journey, HUD/typography, responsive/fallback integration | Devin worker `ctx_e907476cb0d6`, `Dev-8-cinematic-atrium` | `src/App.tsx`, existing `src/components/*.tsx`, `src/scene/**`, `src/styles/global.css` | 1,2,4,5 | row 8 merge + direction answers | `danielll08/Dev-8-cinematic-atrium` | merged locally from `5780535`; worker verification typecheck/unit/build and 46/0 CDP pass; leader inspected screenshots and merged for wave-end testing |
| 10 | System archive: indexed control-room project archive, flow diagrams, jump-to-atrium/machine contract implementation | Devin worker `ctx_f3bdcb02f638`, `Dev-9-system-archive` | `src/components/SystemArchive.tsx`, `src/components/system-archive/**`, `src/styles/system-archive.css` | 1,2,4,5 | row 8 merge + archive contract | `danielll08/Dev-9-system-archive` | merged locally from `dcf08d6`; leader reviewed code/evidence and desktop/mobile screenshots; finish review deferred to integrated gate |
| 11 | Redesign tester: adapt production harness, validate scroll journey/archive/mobile/reduced/no-WebGL and report bugs | Devin worker, `Test-2-cinematic-redesign` | `tests/e2e/**`, `.tmp/**` only | 1,2,4,5 | rows 9–10 integration | `danielll08/Test-2-cinematic-redesign` | merged locally from `2028f77`; verdict FAIL with 2 P1 focus defects + P2 fallback dead actions; harness preserved |

| 12 | Redesign P1/P2 fixes: machine focus containment/restoration, archive destination focus, fallback archive actions | Devin worker, `Dev-10-redesign-focus-fixes` | `src/App.tsx`, `src/components/MachineModePanel.tsx`, `src/components/SystemArchive.tsx`, `src/styles/global.css` if needed | 1,2,4,5 | row 11 merged harness | `danielll08/Dev-10-redesign-focus-fixes` | merged locally from `2976003`; typecheck/unit/build pass; aggregate 60/1 then targeted P1 retests reported pass, full aggregate blocked by Chromium/memory |

| 13 | Black-console cinematic rebuild: boot intro, true-black console world, mono HUD, project-first scroll scenes, simplified artifact presentation, console archive restyle | Devin worker, `Dev-11-black-console-rebuild` (released) | `src/App.tsx`, `src/components/**`, `src/scene/**`, `src/styles/**`, `package*.json` for font dependency only | 1,2,4,5,6 | user confirmed closer Phong direction | `danielll08/Dev-11-black-console-rebuild` | merged and deployed; worker typecheck/unit/build and constrained UI evidence passed; leader visual review passed with degraded finish-review disclosure |

| 14 | Black-console layout/craft repair after user-reported layout breakage: boot replacement, project composition, mobile wayfinding, scene pacing, archive rhythm | Devin worker, `Dev-12b-layout-craft-repair` (released) | `src/App.tsx`, `src/components/**`, `src/scene/**`, `src/styles/**`, `tests/e2e/cinematic-redesign-cdp.mjs` only for intentional selector changes | 2,4,5,6 | diagnostic evidence captured | `danielll08/Dev-12b-layout-craft-repair` | merged and deployed; worker typecheck/unit/build, 61/61 CDP harness and multi-viewport visual evidence passed; leader screenshot review passed |

## Verification ledger
- Layout repair deployment verification, 05/12/2026: pushed `main` at `df5e49f`; GitHub Actions run `47499164868` build+deploy succeeded. Live title and core public assets returned 200 after deployment.
- Layout repair integration, 05/12/2026: merged worker commit `601ac5b`; leader typecheck passed and 4/4 unit tests passed. Worker evidence reports production build pass, full CDP harness 61/61 with zero console/page/HTTP/network failures, zero horizontal overflow and zero small targets across required viewports. OG cover regenerated from repaired opening viewport.
- Layout diagnostic, 05/12/2026: one approved constrained live-site Chromium pass completed across 1366x768, 1440x900, 1920x1080, 768x1024 and 390x844; zero console errors/page exceptions/HTTP errors. Visual evidence showed crude dominant boot panel, messy project composition/cropping, broken-looking mobile wayfinding, transition ambiguity and dead end-of-page space. Evidence in `.tmp/layout-diagnostic/`; row 14 started.
- Black-console deployment verification, 05/12/2026: pushed `main` at `3cf60b9`; GitHub Actions run `47490027841` build+deploy succeeded. Live `https://danielll08.github.io/Portfolio/` returns title `Đặng Tuấn Kiệt — Hành trình hệ thống`; old `Phòng trưng bày dự án`, `style.css` and Font Awesome are absent; OG cover, portrait, CV and favicon all return 200.
- Black-console integration verification, 05/12/2026: merged worker commits `1b6420f`/`7e15071`. Leader typecheck passed and 4/4 unit tests passed after merge. Worker production build passed before merge; local full build/browser aggregate deferred because laptop memory remained below the heavy-check floor after the single approved constrained pass was consumed by worker evidence. Harness labels/selectors updated for new black-console semantics.
- Deployment verification, 05/12/2026: pushed `main` at `36ff4df`; GitHub Actions run `47484422151` build+deploy succeeded. Live `https://danielll08.github.io/Portfolio/` returned the redesigned title, no legacy Font Awesome/style.css, and 200 responses for redesigned OG cover, portrait, CV and favicon.
- Leader wave-end redesign verification after focus-fix merge: typecheck passed, 4/4 unit tests passed; production build previously passed on the same integrated implementation and worker harness reached 60/1 with zero console/exception/HTTP/network errors. The sole failure was archive focus on mobile; worker reported final targeted desktop/mobile retests passed after fixing it, but a fresh aggregate run stalled in Chromium and laptop memory remained below the heavy-check floor. Degraded leader finish review verdict: ship with disclosure. OG cover regenerated from the redesigned opening viewport.
- Leader integration verification for cinematic redesign merge `755faaf`: typecheck passed, 4/4 unit tests passed, production build passed. Existing large Three.js chunk warning remains known/non-blocking. Worker evidence showed 46/0 CDP pass; independent redesign tester is running against integrated main.
- Leader verification after row 6 merge: typecheck passed, 4/4 unit tests passed, production build passed, production CDP harness 46/0 with zero console/exception/HTTP errors. The extended mobile flow visibility assertion also passed.
- Leader verification after row 7 merge: typecheck passed, 4/4 unit tests passed, production build passed, production CDP harness 46/0 with zero console/exception/HTTP errors.
- Leader verification after row 8 merge: typecheck passed, 4/4 unit tests passed, production build passed, production CDP harness 46/0 with zero console/exception/HTTP errors; final finish reviewer disposition **ship**. Known non-blocking warning: scene chunks still exceed 500 kB, tracked in `BACKLOG.md`.

## Open questions / risks
- Launch audit (Codex read-only worker `ctx_da006892864d`) scored 31/40 and found no P0; its P1 was mobile machine copy/flow truncation at 390 px. P2s: PageUp/PageDown captured from About, process-label contrast about 3.70:1, and scene visual complexity. Row 6 fixed the launch-blocking/mobile/contrast/keyboard items; deeper scene-material refinement is row 7.
- Independent review helper found no additional P0/P1 beyond row 5. Narrow shell findings were forwarded to row 5; larger P2/P3 items (scroll route, fallback-specific artifacts, performance pass, public project links, drag/orbit) are deferred in `BACKLOG.md`. LexiNote storage copy corrected to Markdown/JSON.
- GitHub profile resolved: `danielll08` exists at `https://github.com/danielll08`; legacy `dangkiell08` returns 404 and must not be linked.
- GitHub Pages is deployed by workflow. Verified push `3daaeea` triggered Pages deployment run `47413787858`: build and deploy succeeded; live HTML at `https://danielll08.github.io/Portfolio/` now serves the new Vite app title `Đặng Tuấn Kiệt — Phòng trưng bày dự án`, `/Portfolio/favicon.svg`, built `/Portfolio/assets/` files, portrait, CV and OG image all return 200.
- 3D performance on low-power devices must be checked early, not at the end.
