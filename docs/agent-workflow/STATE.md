# STATE — Portfolio

## Leader and wave
- Leader workspace: `id:b1407c08-34c9-48b3-8520-4c6fe3638d67::/home/daniel/orca/projects/portfolio`.
- Leader terminal: `term_1858f581-886e-4cb9-a6d1-1c2cc161ac8e` (Devin). Note: this terminal was originally opened in the Control Desk workspace and is operating in the added Portfolio workspace; no separate Portfolio leader terminal exists yet.
- Integration branch: `main`; remote: public GitHub `danielll08/Portfolio`. Deploy means verified `main` pushed and the public Pages site updated.
- Mode: **Team**. Reason: new visual world + multi-project interactive content; too large for a small edit. Pattern: new look/redesign — UI owner first establishes tokens/shared components/reference scene, then project artifact developers parallelize.
- Direction check skipped: the user already chose “Khoe dự án đẹp” and “Phòng trưng bày 3D”, then said “tiếp tục đi”. Assumptions recorded here instead of another question round.
- Policy: `~/.claude/CLAUDE.md` 2026-12-02 revision 12. Project rules: `AGENTS.md`.
- Wave-only exception: none.

## User checklist (quoted verbatim)
1. “tôi muốn xây dựng 1 portfolio cho riêng mình để khoe ra những dự án đắt giá của tôi.”
2. “nhưng mà nó phải hiệu ứng đẹp lên cực kì đẹp 3d sắc nét rồi chia sẻ ra những dự án tôi làm họat dộng như nào nói chung tôi gợi ý như vậy bạn dựa theo đó mà phát triển thêm nhiều nhiều thứ mới mẻ hơn”
3. “tieeps tujc di” — continue without another question round; user delegated unsettled implementation details.

## Assumptions and settled choices
- Replace/redesign the existing public portfolio in `danielll08/Portfolio`; preserve factual identity, contact and CV assets where useful.
- Featured lineup: Control Desk, DuoSync, Reel Desk, IELTS Tutor, LexiNote, Dynamic Taskbar. Older student projects may appear only as a compact foundations note.
- Vietnamese-first; structure copy for English support.
- Use public-safe descriptions and stylized visualizations; never expose private operational details.
- Visual direction: suspended glass atrium, bright ivory gallery, deep muted teal accent, crisp 3D rather than neon.
- Technical direction delegated: Vite + React + TypeScript + Three.js/React Three Fiber, static deployment to GitHub Pages.

## Assignment board

| # | Assignment | Owner (agent, worktree) | Owned files | Checklist items | Waits for | Branch | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | Doctrine, shared contracts, scaffold, registry stubs, deployment architecture | Leader (Devin, root) | `AGENTS.md`, `PRD.md`, `PRODUCT.md`, `DESIGN.md`, `docs/**`, `package*`, config, `src/content/**`, `src/projects/registry.ts`, artifact stub files, `.github/**` | 1,2,3 | none | `main` | merged local `eb68768`; typecheck/test/build passed; not pushed |
| 1 | UI owner: design tokens, shared scene shell, navigation, machine-mode framework, responsive/fallback, reference artifact integration | Devin worker `ctx_16dd9c75b1b5`, `Dev-1-atrium-ui` (released) | `src/App.*`, `src/components/**`, `src/scene/**`, `src/styles/**` | 1,2 | row 0 | `danielll08/Dev-1-atrium-ui` | worker done `620c779`; tester found P1 canvas label + P2 PageUp/PageDown, M-key and mobile-sheet issues; fix worker `ctx_3135b2fd8d48` in `Dev-1b-shell-fixes` on branch `danielll08/Dev-1b-shell-fixes` is working; not merge-safe yet |
| 2 | Artifact developer A: Control Desk, DuoSync, Reel Desk artifacts and machine visuals | Devin worker `ctx_ad4551e6b71e`, `Dev-2-artifacts-a` | `src/projects/control-desk/**`, `src/projects/duosync/**`, `src/projects/reel-desk/**` | 1,2 | row 0; based on row 1 branch for integration context | `danielll08/Dev-2-artifacts-a` | worker done `e21c2dd`; checks/UI evidence passed; leader integration review pending; known shell-level vitrine-post occlusion needs UI-owner review |
| 3 | Artifact developer B: IELTS Tutor, LexiNote, Dynamic Taskbar artifacts and machine visuals | Devin worker `ctx_c5b9ea745327`, `Dev-3-artifacts-b` | `src/projects/ielts-tutor/**`, `src/projects/lexinote/**`, `src/projects/dynamic-taskbar/**` | 1,2 | row 0; based on row 1 branch for integration context | `danielll08/Dev-3-artifacts-b` | working |
| 4 | Tester: real build walkthrough, keyboard/reduced-motion/no-WebGL/mobile checks, screenshots and bugs | Devin worker `ctx_fd2d182918d5`, `Test-1-atrium-shell` (released) | `tests/e2e/**`, `.tmp/**` only | 1,2,3 | row 0, then rows 1–3 | `danielll08/Test-1-atrium-shell` | first pass done `155b976` (test harness only); verdict: row 1 not merge-safe until P1/P2 fixes; retest pending |

## Open questions / risks
- GitHub profile resolved: `danielll08` exists at `https://github.com/danielll08`; legacy `dangkiell08` returns 404 and must not be linked.
- GitHub Pages currently uses legacy root deployment. Prefer Actions static deployment if configuration can be updated safely; otherwise document and use a compatible static output flow.
- 3D performance on low-power devices must be checked early, not at the end.
