# STATE — Portfolio

## Leader and wave
- Leader workspace: `/home/daniel/orca/projects/portfolio`; this session operated directly from the Portfolio project workspace. Previous Devin leader terminal `term_82507ad9-fac3-4dbb-95e7-f257ac4135d4`; no workers active for this wave.
- Mode: **Solo** — one full-page Deep Signal implementation wave, verified remotely on the exact candidate SHA through GitHub Actions.
- Policy: `~/.claude/CLAUDE.md` (Orca project workflow revision 23); project rules: `AGENTS.md`.
- Integration branch: `main` at `498c06fbd872f248d74202646e277adaac28180c` (untouched).
- Staging branch: `redesign/phonh-20261215` at `17986a483d48b24d9c2a3a13a3cd881730cf5093` (pushed).
- Older checkpoints (Aurora/Glitch wave, pause ledger) archived in `docs/agent-workflow/STATE-history.md`.

## User request (verbatim)
1. User selected direction **“B — Trường tín hiệu sâu”**.
2. “Nhiệm vụ đầu tiên của bạn là nâng cấp cái portfolio của tôi lên lại đi.”

## Approval gate
- The user must see the final exact-SHA screenshots and explicitly approve before any merge/push to `main` or GitHub Pages deploy.
- `main` remains `498c06fbd872f248d74202646e277adaac28180c`; live `https://danielll08.github.io/Portfolio/` is unchanged.
- Local heavy browser checks were not run on the weak laptop; exact-SHA GitHub Actions is the approved remote verification path.

## Delivered on staging (Deep Signal — Trường tín hiệu sâu)
- **Palette:** background `#07121e`, deep `#030a12`, surfaces `#0d1d2c` / `#13283a`, text `#edf4f7`, secondary `#bfd1d9`, muted `#8fa5b1`, accent `#91c9d8`, accent ink `#06121c`.
- **Type:** Be Vietnam Pro for VI/EN display and body; JetBrains Mono for ordinals, states and machine labels.
- **Five-part structure:** opening/hero with `DANIEL.` + interactive CSS `SignalRack` + lazy Three.js `SignalRackBackdrop`; selected work with six project cases and safe WebP captures; separate automation-systems section with six three-step simulated machine chains (18 steps, explicitly labelled simulations) plus compact six-row system ledger; how-I-work four principles; contact/footer with copy-email feedback, live Vietnam clock, open-channel handshake and fitted `DANIEL.` wordmark.
- **Interactions/fallbacks:** smooth scrolling with reduced-motion fallback; scroll reveals; rack pointer tilt/sheen; project hover lift; native `<details>` context; lazy WebGL field with disposal and complete CSS fallback on no-WebGL/error; mobile modal menu with scroll lock, focus into nav, arrow/Tab/Escape handling and focus restoration; bilingual VI/EN structural parity.
- **Accessibility:** semantic landmarks, one `h1`, AA contrast (measured minimum 7.28:1), touch targets ≥40 px wide / ≥44 px tall on mobile, zero horizontal overflow at all tested viewports.
- **Copy/safety:** all copy in `src/content/redesign-copy.ts`; factual data from existing project/profile sources; no invented metrics, private operational data or copied phonh.io.vn content/assets; machine chains labelled simulations; six real safe captures under `public/assets/project-captures/`.
- **Docs updated:** `PRD.md` section 12, `DESIGN.md` Deep Signal identity card, `PRODUCT.md`, `README.md`.
- **New entrypoints:** `src/components/{SiteHeader,Hero,SignalRack,WorkSection,FlowSection,PrinciplesSection,ContactSection}.tsx`, `src/scene/SignalRackBackdrop.tsx`, `src/styles/deep-signal.css`, `src/content/redesign-copy.ts`; legacy Aurora modules retained untouched for old regression tests but not imported by `src/main.tsx`.

## Assignment board (all done on staging)
| Row | Assignment | Owned files | Status |
| --- | --- | --- | --- |
| DEEP-1 | Copy contract + full Deep Signal UI, scenes, styles and entrypoints | `src/content/redesign-copy.ts`, `src/components/**` (new), `src/scene/SignalRackBackdrop.tsx`, `src/styles/deep-signal.css`, `src/App.tsx`, `src/main.tsx`, `src/content/language.tsx`, `index.html`, `public/favicon.svg`, `public/assets/og-cover.jpg`, `scripts/generate-og.mjs` | DONE in `e6f60e0`; extended in `f8b8b4a` |
| DEEP-2 | Unit contracts + exact-SHA browser harness | `tests/unit/redesign-contract.test.ts`, `tests/unit/redesign-source-contract.test.js`, `tests/e2e/beauty-wave-cdp.mjs` | DONE; 10 files / 46 tests pass |
| DEEP-3 | Fix mobile evidence failures: footer overflow, language/copy touch targets, menu focus, lazy capture assertion, fallback harness arg; refresh OG cover | `src/styles/deep-signal.css`, `src/components/SiteHeader.tsx`, `tests/e2e/beauty-wave-cdp.mjs`, `scripts/generate-og.mjs`, `public/assets/og-cover.jpg` | DONE in `f8b8b4a` |
| DEEP-4 | Align docs and harness mobile-menu link count; push staging | `PRD.md`, `DESIGN.md`, `PRODUCT.md`, `README.md`, `tests/e2e/beauty-wave-cdp.mjs` | DONE in `17986a4` |
| DEEP-5 | Exact-SHA remote verification run `51716041357` | evidence artifact only | DONE — 57/57 checks, 0 errors, 54 screenshots |

## Verification evidence (exact SHA `17986a483d48b24d9c2a3a13a3cd881730cf5093`)
- GitHub Actions run `51716041357` at `https://github.com/danielll08/Portfolio/actions/runs/51716041357` — conclusion **success**; row `deep-signal-final`; exitCode 0; `harnessSha256` `872b3622c282e661e6b9ee9eaf5a2868c18e6ce14827322a69edb4b838cfc161`.
- Remote typecheck, 10 unit test files / 46 tests, production build, and browser harness all passed.
- Browser harness: **57/57 checks pass, 0 errors, 54 screenshots** across 1440×900, 390×844, 924×2000, 1366×768, reduced-motion and no-WebGL fallback paths.
- Minimum measured contrast 7.28:1 (`.sim-chip`); no horizontal overflow at 390×844; mobile footer `DANIEL.` fits; language buttons 40 px wide, copy button 44 px tall; menu opens inside nav with focus on “01 Giới thiệu”; all six lazy captures loaded after scroll; CTA navigation, language round-trip, details disclosure and zero console/page/HTTP errors verified.
- Earlier runs `51714639056` (11 errors) and `51715592477` (1 error, stale link-count expectation) were fixed; their artifacts were scratch.
- Local checks before push: `npm run typecheck`, `npx vitest run` (10 files / 46 tests), `npm run build`, `node --check tests/e2e/beauty-wave-cdp.mjs`.
- Final artifact directory: `.tmp/gh-artifact-51716041357/beauty-deep-signal-final-17986a483d48b24d9c2a3a13a3cd881730cf5093/.tmp/beauty-tester/17986a483d48-deep-signal-final-1798168806050/` (`evidence.json` + 54 PNGs).
- Build fingerprint: `dist/index.html` `db09355802d1556541886abb5a276770b48509c4f6c10e35e61859575651a0a4`; CSS `index-B-dq4YkS.css` `439bf92fad455ee0ad84d5505b703f82cf0fd97b4397b0926958017da34a9de1`; JS `index-Br25lGnL.js` `a0ef3b3698871157ebb7f7a64b501ddaf63f5e792176c468a49ee604174f560d`; scene `SignalRackBackdrop-BM3x2b9V.js` `daef09de094abf5188b673440f470ff814cc919b00bb50d08a8f3b17c78b2de2`.

## Current status — paused after user criticism
- 25/12/2026 user verbatim: "thôi tôi nghĩ bạn không nên làm giao diện xấu quá." Recorded at the top of `DESIGN.md` "Đã bị chê".
- Staging `redesign/phonh-20261215` is not merged; `main` stays `498c06fbd872f248d74202646e277adaac28180c`; live GitHub Pages untouched.
- Temporary Tailscale gallery server was stopped and its scratch copy removed; final exact-SHA artifact remains under `.tmp/gh-artifact-51716041357/`.
- Await the user's direction/choice before any further UI changes.

## Next move
1. Ask the user which direction they want: (A) lighter, cleaner, higher-contrast redesign, (B) rework Deep Signal visuals substantially for more depth/contrast/impact, or (C) abandon Deep Signal and keep the live site / follow a new reference.
2. Do not merge, deploy or start another redesign wave until the user answers.
