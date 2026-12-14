# Backlog — Portfolio

Wave-end review items deferred after the first public launch. Severity follows the Orca review scale.

## P2

- **3D material legibility pass:** launch audit noted that intersecting vitrine frames, reflections and shadows sometimes compete with small moving parts. Soften secondary frames/shadows or improve local material contrast without losing the glass-atrium world.
- **Enlarged-text sweep:** run an explicit browser text-zoom/large-font check at mobile and desktop; current layout was designed with scrolling panels but the audit did not exercise enlarged text.
- **Scroll-driven gallery route:** PRD §4.1 asks for “cuộn dọc”. Implement a sticky scroll route that moves through rooms and releases to About, or map wheel/touch gestures intentionally with a progress cue.
- **Project-specific static fallback artifacts:** reduced-motion/no-WebGL currently uses one generic machine drawing. Give each project a simplified but distinct 2D silhouette while keeping all copy readable.
- **3D performance pass:** instance/share repeated geometry, reduce inactive ambient motion or demand-render where compatible with the living-machine direction, and revisit the 997.83 kB lazy scene chunk.
- **Tall systems-index metadata scan pass:** at 924×2000 the archive technology labels still wrap into about four narrow lines despite available horizontal room; rebalance the row meta layout without returning to cramped rows.
- **Mobile archive detail jump:** after selecting a system on a phone, the detail panel can begin well below the initially visible row; add a restrained jump-to-detail affordance or otherwise make continuation explicit.
- **Feature artifact framing pass:** the real Control Desk capture remains right-cropped and can sit under a HUD chip at 1440/924; re-frame real captures and reserve chip clearance.
- **Feature title/material polish:** PaintCode Finder's settled title still reads dimmer than the supporting copy in some frames; strengthen title material without flattening the cinematic metal/water treatment.
- **Automation microtype legibility:** automation step copy measures around 9–10px and low contrast at 924×2000; raise size/contrast while preserving the instrument density.
- **Archive status semantics:** the NOW SHOWING/active-project marker can disagree with the user-selected detail row; either synchronize it with selection or rename it so its machine-scene meaning is unambiguous.
- **Tall project-index density:** 924×2000 project rows have loose internal gaps; tighten the editorial rhythm without removing the intended spaciousness.
- **Systems top-HUD proximity check:** verify whether the previous chapter headline at the top of 924×2000 systems captures is only transition residue or a real resting overlap/crowding issue.
- **Interaction evidence expansion:** add exact-SHA evidence for clipboard output, external-link activation, complete keyboard traversal, and index/machine/archive CTA activation.

## P3

- **Verified project links:** every project currently has `links: []` because several source repos are private or not presentation-ready. Add public-safe repo/demo/case-study links only after verifying them, or add a concise note explaining private work.
- **Drag/orbit exploration:** consider restrained direct manipulation if it does not fight the cinematic camera route.
- **Tall contact residual negative space:** the repaired centered contact composition still leaves a large but bounded lower water field at 924×2000; consider a subtle connector/beacon only if real-device review finds it too empty.
- **Contact CTA hierarchy:** make the mailto action visually primary without sacrificing copy-email convenience.
- **Tall-static and interaction-state evidence:** extend browser evidence for 924×2000 static fallback captures and independent hover/pressed/disabled states.
- **Glitch evidence fingerprints:** include build/tree fingerprints directly in the Glitch Reel evidence schema.
- **Public legal-name review:** confirm whether the full legal name in the contact facts should remain public, or whether the shorter public name is preferred.
