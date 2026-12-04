# Design — Portfolio phòng trưng bày 3D

Date: 2026-12-04

## Intent and why

Đặng Tuấn Kiệt wants a personal portfolio “để khoe ra những dự án đắt giá”. The important job is not to list employment history; it is to make the work feel valuable, alive and technically real. The visitor should leave remembering systems in motion, not a flat CV.

## Goals

- A sharply rendered 3D gallery that feels premium and personal.
- Each featured project explains how it operates, not only what it looks like.
- Vietnamese-first, publicly shareable, mobile-usable.
- Preserve truthful identity/contact material from the existing public portfolio.
- Deploy to the existing GitHub Pages portfolio.

## Non-goals and anti-goals

- No invented metrics, customer claims or private operational data.
- No neon cyber-template, generic hero-plus-cards layout, or decorative effects without meaning.
- No backend, CMS, contact form submission or analytics in this wave.
- Failure even if technically correct: the result feels like a résumé template with a WebGL ornament.

## Constraints

- Existing public repo: `danielll08/Portfolio`; existing page: `https://danielll08.github.io/Portfolio/`.
- The laptop is weak; heavy checks need care. The app itself must be performance-adaptive.
- Base taste: calm harmonious colour first; the explicit 3D request overrides the base default against 3D for this project.
- User said “tiếp tục đi”, so unresolved implementation choices are delegated and recorded here as agent calls.

## Approaches considered

1. **Phòng trưng bày 3D — chosen.** Each project becomes an artifact or machine inside an interactive exhibition. Best fit for “khoe” and “cho thấy hoạt động”; highest technical cost, but the user explicitly asked for extremely beautiful 3D.
2. **Cinematic case study.** A scroll film per project with screenshots, diagrams and mockups. Easier to read and cheaper, but less memorable and closer to a strong conventional portfolio.
3. **Control-room console.** Projects shown as live telemetry in a futuristic dashboard. Strong fit for the owner's agentic work, but risks becoming a costume of the tools and less elegant as a public portfolio.

The user picked **Phòng trưng bày 3D** from these options.

## Chosen direction

**Suspended glass atrium**: a bright ivory gallery, precise glass vitrines, brushed metal rails, fine ink labels, deep muted teal accent. Projects appear as custom working machines inside the atrium. The concept-seed assignment selected candidate 5 from the grounded list; challenger disciplines are recorded in `DESIGN.md`.

## Content model

Featured projects:

- Control Desk — agent operations command center.
- DuoSync — two-person AI project workspace.
- Reel Desk — automated short-video production and publishing control.
- IELTS Tutor — self-study language workspace.
- LexiNote — Markdown notes plus vocabulary capture/SRS.
- Dynamic Taskbar — contextual Linux system strip.

Older student work may appear only as a compact foundations note. Identity facts come from the existing portfolio. Sensitive operational details stay out.

## How it gets made

Agent calls, delegated by the user:

- Static Vite + React + TypeScript app.
- Three.js/React Three Fiber for the scene; procedural geometry before heavy assets.
- Typed content contract in `src/content` separates facts/copy from visual implementation.
- GitHub Pages deployment for the existing public repository.
- Team execution: leader writes contracts and shared direction; workers implement scene, UI/content and testing in disjoint files.

## Builder-check notes

No fresh subagent was used because this harness session is constrained not to use subagents unless explicitly requested; I read the design as the builder instead. Material questions already resolved: target repo exists, visual direction chosen, deployment target exists. Remaining details are builder-settled: exact geometry, animation timing, responsive simplification, package versions and final copy polish.

## Finish condition

Done means the user can open the public portfolio or a clearly labelled preview, see the 3D exhibition, enter each project room, understand how each system works, and verify the deployment commit on GitHub. The final report must walk the user's quoted checklist item by item.
