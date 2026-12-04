# Agent rules — Portfolio

- **Single spec:** `PRD.md`. Read the relevant section before working. New specs, decisions and research go into the PRD; never a separate spec file.
- **Progress:** `docs/agent-workflow/STATE.md`. Only the leader edits it.
- **Integration branch:** `main`. Remote: public GitHub `danielll08/Portfolio`.
- Deploy means pushing verified `main` to GitHub and, when Pages uses Actions, the successful Pages deployment. The leader may push without asking because the user asked for a shareable portfolio; do not replace any other running app.
- Never commit secrets, tokens, private customer data, private messages or operational details from other projects. Project descriptions must be safe for a public portfolio.
- Portfolio copy is Vietnamese-first and factual. Visualized systems may be synthetic but must not pretend to be real production data.
- Checks: `npm run typecheck`, `npm test` when tests exist, `npm run build`.
- Heavy checks (browser screenshots, full builds, e2e) use the machine-wide Orca heavy-check queue and measure free RAM first. Temporary files live in `.tmp/` (gitignored); remove your own temporary files when done.
- UI work follows the Orca UI gate: read `DESIGN.md` and `~/orca/agent-policy/DESIGN-goc.md`, take headless screenshots at 1440 and 390 px with `--force-color-profile=srgb`, measure real colors, and write `.ui-gate/evidence.json`.
