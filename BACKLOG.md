# Backlog — Portfolio

Wave-end review items deferred after the first public launch. Severity follows the Orca review scale.

## P2

- **Scroll-driven gallery route:** PRD §4.1 asks for “cuộn dọc”. Implement a sticky scroll route that moves through rooms and releases to About, or map wheel/touch gestures intentionally with a progress cue.
- **Project-specific static fallback artifacts:** reduced-motion/no-WebGL currently uses one generic machine drawing. Give each project a simplified but distinct 2D silhouette while keeping all copy readable.
- **3D performance pass:** instance/share repeated geometry, reduce inactive ambient motion or demand-render where compatible with the living-machine direction, and revisit the 997.83 kB lazy scene chunk.

## P3

- **Verified project links:** every project currently has `links: []` because several source repos are private or not presentation-ready. Add public-safe repo/demo/case-study links only after verifying them, or add a concise note explaining private work.
- **Drag/orbit exploration:** consider restrained direct manipulation if it does not fight the cinematic camera route.
