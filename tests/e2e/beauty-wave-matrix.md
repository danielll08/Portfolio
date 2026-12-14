# Beauty wave acceptance matrix

Test the candidate, not the developer's screenshots. The target is the current
beauty contract in DESIGN.md. A row verdict is about the branch build, not
the deployed site. A link to the running app is a separate leader deliverable.

| Row / checklist | Enter as a visitor | Required evidence |
| --- | --- | --- |
| R1 / 1, 5 | Escape the opening, read DANIEL, use a map station, switch VI/EN, open the phone menu, visit contact, close with Escape. | Six distinct usable stations and a sharp name, not a glow or fish over text. HUD, counter, destination, and open menu use the same words in each language. Menu opaque; visibly different close state. Tab can reach controls; Escape restores focus. Measure 44px hit areas, contrast, and viewport coverage. Inspect both desktop and phone compositions. |
| R2 / 1, 7 | Fresh visit without skipping; separately skip with pointer and Escape. | Uninterrupted descent around 17.8s, all six projects, 6-8 brief designed hits adjacent to transitions, none across reading holds. Compare hit, adjacent clean frames, actual runtime clock and effect identity. Reject pervasive flash/noise, frozen water or a still image used as evidence of motion. |
| R3 / 1 | From index pick an early and a late project. Walk all six features; activate machine, step through and close. | One editorial focal exhibit; each capture has the correct aspect ratio, no cut-off or overlap with text; copy beside image on wide screens, stacked on mobile. The six links land on the correct project. Escape returns focus. Check Tern and PaintCode bright backgrounds explicitly. |
| R4 / 1 | Choose different systems in automation; traverse input, process and output, then next chapter. | Three visibly ordered and connected stations, directional movement across two timed frames, system-specific facts and simulation label. No indistinguishable stack of panels. |
| R5 / 1, 6 | Navigate to systems; reach first, middle and last project by keyboard. Enter contact from preceding chapter. | All six names and useful descriptions can be read completely between HUDs, including after any necessary natural scrolling. No text ellipsis/clamp replacing facts. Email visible on entry, GitHub secondary, usable links and facts; not a key/value panel or void with a giant email outline. |
| Cross-row / 1, 5, 6, 7 | Visit neighbours, move between chapters, reload clean profiles with reduced motion and separately without WebGL. | Cinematic shell positively identified on every cinematic run. Both fallback runs render all six project facts/steps and contact actions; no glitch overlay. No horizontal overflow, console errors, exceptions or missing resources. VI and EN remain usable. |

Use headless Chromium in sRGB at 1440x900, 390x844 (responsive), 924x2000
(desktop-mode phone), and 1366x768 (height pressure). Inspect the PNGs: a
geometric pass alone says nothing about boxed, pasted, cramped, noisy or empty
surfaces. Measure against the exact base before calling a finding a regression.
P0: broken core route or unsafe exposure. P1: required flow or explicit design
criterion fails. P2: non-blocking local polish. Record steps, width/height,
image and raw measurement for every finding.

Run the relevant probe from the *candidate's clean detached worktree* after its
cloud build. The harness itself can live outside the candidate; the CDP helper,
preview server and dist are resolved from the candidate. Use only the authorized
VM under the shared heavy lock. For example:

```sh
CHROMIUM_BIN=/usr/bin/chromium node /path/to/beauty-wave-cdp.mjs "$(git rev-parse HEAD)" R1
```

Keep the check log, output fingerprint, viewport JSON and images together in
`.tmp/beauty-tester`. Record mechanical results and visual judgment separately.
