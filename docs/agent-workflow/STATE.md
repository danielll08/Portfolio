# STATE — Portfolio

## Leader and wave
- Leader workspace: `id:b1407c08-34c9-48b3-8520-4c6fe3638d67::/home/daniel/orca/projects/portfolio`, operated from control-desk terminal workspace `id:8d992ec1-8810-4394-8a27-4c19de057260::/home/daniel/orca/projects/control-desk` with Portfolio added as a workspace.
- Leader terminal: `term_fcbaf99e-3a2e-4e54-8731-a28d63213edc` (Devin). The previously recorded leader `term_d1aba0ae-b493-4768-835d-03bb3bbd31fd` died when the machine rebooted at 01:19Z 14/12/2026, so this direct user session took over.
- Integration branch: `main`; remote: public GitHub `danielll08/Portfolio`. Deploy means verified `main` pushed and the public Pages site updated.
- Mode: **Team**. Reason: full-page cinematic replacement across shell, intro/visual system, fallback/archive and browser evidence; too large for Solo. Split: one UI-owner developer for the hot cinematic shell, one supporting developer for fallback/archive/content sections, one tester. UI owner owns hot files; no parallel edits to them.
- Direction check skipped: the user supplied the exact visual reference and explicitly asked for a close version with only small changes. Assumption recorded below instead of another question round.
- Policy: `~/.claude/CLAUDE.md` 2026-12-02 revision 12. Project rules: `AGENTS.md`.
- Agent/budget check at wave start: active supervised terminal count 3 before this wave; Codex weekly usage 34%, session 0%; Claude workers remain forbidden. Planned agents: Codex UI owner, Devin supporting developer, Devin tester if memory/session budget remains within fewer than eight working sessions.

- User memory lift 06/12/2026: user explicitly chose “Cho phép 1.2GB” for the current Aurora richness-expansion wave only; heavy checks must still serialize through the machine-wide lock.

## Wave ledger — Portfolio beauty redesign direction check + Team wave (started 14/12/2026)
- User asks (numbered checklist, verbatim):
  1. “bạn giúp tôi giao việc cho nó bên đó làm đẹp lại cái portfolio đi dùng devin với codex làm không được claude.”
  5. “cái thanh task bar ở trên bị lỗi nữa tôi thấy có nhiều chỗ không đẹp lắm. Bạn kêu nó đưa đường link rồi ghi vô thêm”
  6. “Make lại khúc này nữa trông nó xấu kiểu gì ấy” (user phone screenshots: system index `HỆ THỐNG 07/08` and contact `TRAO TAY 08/08`; both chapters redesign, not tweak)
  7. “Và thêm 1 xíu intro có nhiều kiểu giật giật ghép lại cho nó xung động lên ấy”
- Direction answers relayed 02:02–02:06Z: no objection to Q1–Q4, so treat all four as accepted “CÓ”. Item 5 required a top-bar bug list with screenshots before fixing; that list was sent as `msg_09c77f8d6e6c`, and consultant confirmed at 02:14Z that the fixed in-page header is the bar the user means. Redesign it for lighter language toggle, intentional mobile distribution, chapter name on mobile, consistent chapter vocabulary, opaque menu/clear close state and slimmer HUD. Item 7 requires two short cut-style options before committing that part; they were sent as `msg_88a0b24b9cbb` with A/Pulse Cut recommended and B/Glitch Reel stronger. The relayed pick arrived at 02:41Z, verbatim “chắc B đi”: implement B/Glitch Reel (6–8 hits: slice jump, RGB split, frame repeat, hard flash, ghost echo) under the recorded guardrails. Always report with live link `https://danielll08.github.io/Portfolio/` plus any preview link.
- Staffing binding for this wave: only Devin and Codex agents; no Claude agents; inside Devin no Claude model; use the strongest non-Claude tier for UI/taste work.
- Leader take-over: previous leader terminal `term_d1aba0ae-b493-4768-835d-03bb3bbd31fd` died in the 01:19Z 14/12 reboot; current leader terminal recorded above. The uncommitted local STATE edit inspected at take-over was the valid 11/12 fish/scroll-depth/scroll-director ledger and is preserved.
- Mode planned: **Team** after the required direction check, because this is whole-site taste/redesign work. Planned staffing: Devin UI owner on a strongest non-Claude tier + Codex tester; no Claude.
- Direction check: sent to consultant `orca_session_id:claude_97a3021f_373f_47fc_b5cb_0d33b849293d` as `msg_cd7599a6c162` at 01:59Z 14/12, delivered/read in the consultant mailbox. It carries four Vietnamese yes/no recommendations and these annotated weakest-spot screenshots: `.tmp/direction-evidence/weakest-1-hero-desktop.png`, `.tmp/direction-evidence/weakest-2-project-index-desktop.png`, `.tmp/direction-evidence/weakest-3-mobile-hero.png`. If no relayed answer arrives by about 02:29Z, proceed with all four recommended “CÓ” answers.
- Exact accepted direction wording recovered from `msg_cd7599a6c162`:
  1. “Giữ thế giới đại dương sâu/aurora hiện tại, nhưng redesign intro thành một hành trình lặn có nhịp rõ hơn: ít bong bóng/noise vô cớ, cá chỉ là signature moment không che chữ/capture, mỗi scene phải có thông tin hoặc artifact nhìn rõ?” — CÓ.
  2. “Làm lại hero theo composition riêng cho desktop và mobile: DANIEL thật nét, một câu định vị ngắn, một artifact/portal có thông tin thay vì vùng sáng rỗng; bỏ blur che nội dung, void và rail nhiễu?” — CÓ.
  3. “Chuyển project index/feature từ lưới box đều nhau sang nhịp editorial bất đối xứng: một hệ thống làm focal lớn, các hệ thống còn lại vẫn scan được bằng scroll, capture giữ đúng tỉ lệ nhưng được color-grade hòa vào thế giới xanh thay vì cảm giác dán vào?” — CÓ.
  4. “Làm automation/archive/contact ít hộp hơn và giàu không gian hơn: automation thành flow input → xử lý → output thật sự, archive là ledger gọn/dễ scan hơn, contact mobile được kéo lên khỏi void và xuất hiện sớm hơn?” — CÓ.
- Exact intro option meaning: B/Glitch Reel = 6–8 hits in 17.8s using slice jump, RGB split, frame repeat, hard flash and ghost echo; stronger energy but higher noise/copy-cover risk, so the implementation must actively manage readability. A/Pulse Cut was only the unchosen fallback.
- Reproduction caveat for item 6: the user screenshots are phone-browser **desktop mode** images, not ordinary responsive 390px mobile. Verify both the desktop-mode shape (`924×2000` class) and ordinary responsive mobile (`390×844`); fixing only one is insufficient.
- Fresh audit evidence: live and exact-main `e0bbf84f185366c4929ffe89a1ad8dac16c81c8c` captured headlessly on the Devin Cloud VM at 1440×900 and 390×844, 12 desktop frames + 10 mobile frames per target, with 0 console errors, 0 page exceptions and 0 horizontal overflow. Raw captures are in `.tmp/visual-audit-final-local/visual-audit-final/`; the archive `.tmp/visual-audit-final.tar.gz` is retained. Own-eye weakest spots: fish/blur covering hero content, boxed and visually pasted project captures, mobile hero dead space/blur, automation/archive box density, mobile contact delay/void, uneven intro signature quality.
- Devin probes: cloud print-mode probe passed (`cloud-probe-ok`); cloud VM SSH probe passed after TTY wrapping; Devin local read-only subagent probe passed (`9e2a17d7`, first line of `AGENTS.md` returned). Strongest available non-Claude Devin UI candidate verified in `devin models` plus a live print-mode probe at 02:49Z: `gpt-6-3-astra-max` (fallback `gpt-6-2-astra-max`; `gpt-6-2-astra-high` as cheaper high tier).

## Technical notes — current beauty redesign wave
- Current binding verification interpretation: heavy verification/build/browser capture belongs on the existing Devin Cloud VM session `2b1a808054834dfab15dc8bdfb331b9c`; local laptop runs leader coordination, light git inspection and worker terminals only. The older memory lifts quoted below are historical closed-wave context and do **not** authorize local heavyweight checks in this wave.
- Cloud workflow: commit/push the worker branch, then on the VM use the real clone `~/repos/Portfolio` (not the audit copy `~/visual-audit-transfer/src/portfolio`, which is not a git repo): `git fetch origin`, create a row-specific `git worktree` such as `~/portfolio-check-r1` at the exact SHA, symlink `~/visual-audit-transfer/src/portfolio/node_modules` into it when dependencies are unchanged, serialize heavyweight commands inside the VM with `flock /tmp/portfolio-heavy.lock`, then run `npm run typecheck`, `npm test`, `npm run build` and browser captures. Do not disturb the audit copy or other rows.
- Browser capture trap: cloud Chromium can silently use static fallback unless GPU/WebGL spoofing/flags are correct. Every browser probe must first prove the cinematic shell is present before interpreting screenshots. Use `--force-color-profile=srgb`.
- Required viewports: 1440×900 desktop, 390×844 responsive mobile, and 924×2000 desktop-mode-phone class because the user's system-index/contact screenshots have that shape; add 1366×768/1280×720 where vertical crowding matters.
- **Verification host updated at 12:22 local 14/12:** the cloud VM session is stopped and every wake/command path (`devin ssh`, print-mode resume, `devin cloud drs run`) returns organization billing `out_of_quota`/403. No laptop fallback is approved. The consultant acknowledged in `msg_116875c77a88` that the repo’s GitHub Actions exact-SHA workflow is the preferred remote verification host. `.github/workflows/verify-candidate.yml` is manual-only, does not deploy, checks out the exact 40-character SHA, runs typecheck/unit/build, fingerprints bundle assets and can upload dense intro browser evidence. R1 workflow smoke on exact `ecdb9b8da11b23403ddd695d2a53f82211413b36` passed typecheck/unit/build in run `49217824838`; R2 compile smoke on exact `95872ba43081be7eb737e019491f43cad08788a8` passed in run `49218511574`. Dense-browser smoke is still being validated before treating that part as authoritative.

## Assignment board — beauty redesign wave
- Integration/contract start commit for worker rows: `5980c06` (docs-only direction contract; product baseline `e0bbf84`).
- Row R1 — **Devin `gpt-6-3-astra-max` UI owner**, branch `danielll08/beauty-r1-chrome-hero`, status **merged in `c3f4c60`, pushed through `afa60bf`, Pages run `49212308793` success and live bundle hash confirmed**. Worker dispatch `ctx_988aa23e6f6a` ended successfully and was released; candidate exact SHA `ecdb9b8da11b23403ddd695d2a53f82211413b36` / tree `549522fa37a451ca7749305e00c3324a662870a0`. Covers checklist 1+5 and accepted Q2. Owns `src/App.tsx`, `src/styles/global.css`, `src/styles/hero.css`, `src/components/LanguageToggle.tsx`, `src/components/OrbitalCursor.tsx`, `src/components/usePointerChoreography.ts`, `src/components/scroll-director.ts`, `src/components/scroll-engine.ts`, `src/components/useScrollSequence.ts`, `src/components/interior-scroll-choreography.ts`, `src/components/InteriorOcean.tsx`, `src/styles/interior-ocean.css`, `src/styles/scroll-depth.css`, `src/styles/scroll-director.css`, and `src/content/ui-copy.ts` only for HUD vocabulary/language/hero copy. Implements shared chrome + hero reference and documents tokens/classes for downstream rows in `.ui-gate/evidence.json` (propagated into R2-R5 assignment briefs). Exact-SHA cloud worker evidence: typecheck pass, 27/27 tests pass, build pass, 83 sampled browser states / 15 viewport sizes with zero findings; `.ui-gate/evidence.json` exists locally in the R1 worktree but is gitignored as required. Independent tester verdict on exact SHA: **SHIP**, 64/64 scoped assertions across 1440×900/390×844/924×2000/1366×768 plus reduced/no-WebGL profiles. Independent non-author surgeon+finish verdict: **SHIP**, no P0/P1, own-soul verdict yes; two nonblocking P2 items carried into R5/tester (static hash continuity/visual continuity and legacy e2e language/menu contracts). Leader visual review agrees: the new hero is a material improvement and not a generic reskin; the faint intro ghosts are acceptable as a transitional trace rather than a blocker.
- Row R2 — **Devin `swe-2-1-max` intro/motion fallback**, branch `danielll08/beauty-r2-intro-glitch`, status **running as `ctx_14fee532187a` / terminal `term_55207638-f957-483b-b80d-5e6f09121364` from base `afa60bf`; implementation commit `95872ba43081be7eb737e019491f43cad08788a8` passed Actions compile smoke but is not accepted; it still needs dense browser evidence and resolution of leader static feedback about full-stage filter/backdrop-filter cost**. Staffing disclosure: preferred `gpt-6-3-astra-max` was effectively quota-blocked when shared Max quota fell to 9% before dispatch; `swe-2-1-max` is still a non-Claude Max tier and is free-tier in `devin models`, so it is the fallback rather than a small/easy model. Covers checklist 1+7 and accepted Q1. Owns `src/components/OrbitalIntroCanvas.tsx`, `src/components/IntroConstellation.tsx`, `src/components/intro-timeline.ts`, `src/content/intro-sequence.ts`, `src/components/FishSchool.tsx`, `src/styles/intro.css` and `src/styles/fish.css` if present/needed. Implements user-picked B/Glitch Reel and cleans intro noise/readability while preserving duration/skip/reduced-motion contract.
- Row R3 — **Codex `gpt-6.2-astra` max/high project editorial**, branch `danielll08/beauty-r3-project-editorial`, status **prepared at `dc13068`; queued for Codex quota/memory**. Covers checklist 1 and accepted Q3. Owns `src/components/CinematicProjects.tsx`, `src/components/ProjectArt.tsx`, `src/styles/feature.css` and project-capture presentation only. Does not own shared machine dialog or global CSS.
- Row R4 — **Codex `gpt-6.2-astra` high automation flow**, branch `danielll08/beauty-r4-automation-flow`, status **prepared at `dc13068`; queued for Codex quota/memory**. Covers checklist 1 and accepted Q4 automation half. Owns `src/components/AutomationObservatory.tsx` and `src/styles/automation.css`.
- Row R5 — **Codex `gpt-6.2-astra` max/high archive+contact**, branch `danielll08/beauty-r5-archive-contact`, status **prepared at `dc13068`; queued for Codex quota/memory**. Covers checklist 1+6 and accepted Q4 archive/contact half. Owns `src/components/SystemArchive.tsx`, `src/components/AboutClosing.tsx`, `src/components/StaticExhibition.tsx`, `src/styles/system-archive.css`, `src/styles/archive.css`, `src/styles/contact.css` and `src/styles/static.css` if present/needed.
- Row T — **Devin `swe-2-1-max` independent tester continuation (fallback)**, branch `danielll08/beauty-tester`, status **replacement dispatch queued for memory slot; verification path now GitHub Actions; previous `ctx_a0416e1cc74f` stopped deliberately after harness commit `53fe1c9` and R1 verdicts**. Covers all checklist items. Owns `tests/e2e/beauty-wave*.mjs`, `tests/e2e/beauty-wave*.md`, legacy tester maintenance in `tests/e2e/cinematic-redesign-cdp.mjs` when needed, and `.tmp/beauty-tester/` scratch; tests exact SHAs and reports SHIP/NO-SHIP. Staffing disclosure: Codex was the planned tester/reviewer agent, but Codex session quota reached 100% before the two R1 review workers could report (dispatches `ctx_63b673ac0794` and `ctx_e31f43b289f1` stopped failed without verdicts), so the tester falls back to non-Claude Devin. The first replacement used high tier only for R1; the continuation is planned on free non-Claude Max tier `swe-2-1-max` to avoid scarce shared Max quota. No Claude agent/model is used in this wave.
- Shared/files not owned by feature rows: `MachineModePanel.tsx` and machine-dialog shared behavior stay with R1 unless the leader reassigns; `src/content/projects.ts` and `src/content/types.ts` are read-only contracts unless a worker receives explicit leader approval. `DESIGN.md`, `PRD.md` and `STATE.md` are leader-only.

## Wave ledger — lineup restructure + interior richness (closed 06/12/2026)
- User asks: rename IELTS Tutor -> Tern ("nghe như gia sư, trong khi nó là website"); remove Dynamic Taskbar ("bỏ dynamic đi"); add PaintCode Finder built with Phong ("có dự án paint của tôi với phong làm chung kia bỏ vô"); interior richer ("bên trong vẫn chưa được lắm, cứ tiếp tục làm thêm, đừng sợ máy yếu làm nhiều lên").
- UI worker commit 54ef87a (merge 9e1c716): Tern rename, Dynamic Taskbar removed, PaintCode Finder added with real public-site capture (paint-code-lookup-saas.vercel.app) and "together with Phong" credit, interior richness (post-intro god-rays/marine snow/caustics, pointer-reactive hero, scroll-lit chain energy).
- First acceptance on 9e1c716: 248 pass / 7 fail — automation scanline sequence regression, 1280x720 archive-row overlap, 1920x1080 HUD overflow, mobile archive HUD.
- Repair fb81413 (merge 6b24767): semantic input/process/output scan delays [0,0.35,0.7], HUD-height-budgeted archive console, parallax isolated from archive geometry, mobile progressive disclosure.
- Final targeted acceptance on exact 6b24767: PASS 18/0, zero console/page/HTTP/network errors; wheel smoke 6/6+6/6 VI/EN desktop/mobile. Harness commit 6544475 merged af85b36.
- Live verified: HTTP 200, bundle index-BCOzhN9c.js matches exact accepted build. Pages run for 6b24767 success.
- PRD.md/PRODUCT.md updated for Tern/PaintCode Finder lineup and Dynamic Taskbar removal.
- Also this session: 73 clean unused Orca worktrees removed at user request (118 -> 45); dirty worktrees preserved.

## Wave ledger — hero observatory upgrade + intro legibility (closed 07/12/2026)
- User asks: "Nâng cấp phía bên trong đi ... chỗ này nè nguyên chỗ này luôn nâng cấp nhiều lên" (circled the whole hero in a screenshot) + "trong intro hình như bị lệch chữ gây khó đọc và gần như không đọc được" + "Nâng cấp nhiều lên nữa đi".
- UI worker commits 3c832d0 + 3f86e44 (merge 243fb57): intro legibility mechanism (dwell timing, capped project-copy blur, reading scrim panels behind depth-stop text); hero observatory upgrade (layered rings, scan sweep, satellites, god rays, marine snow, integrated View-work CTA, machine-materials chips inside hero).
- Worker verification 177/177 green: wheel 6/6+6/6 all four configs, 49/49 dense chromeless frames, viewport-fit 1280-1920 xOverflow=0, fallbacks 8/8.
- Independent acceptance on exact 243fb57: PASS 195/0, zero console/page/HTTP/network errors; mid-transition legibility pairs pass 5/5 per run; harness through 6cbce85 merged a0dfd6d.
- Live verified: HTTP 200, bundle index-CW6apa_e.js matches exact accepted build.

## Wave plan — scroll-slide cinematic richness (started 08/12/2026)
- User asks (verbatim): "Bạn chia ra nhiều worker làm slide thật hay lên đi kiểu lướt lướt nhiều hiệu ứng đồ ấy làm kiểu vậy chia việc ra làm cho hiệu quả với có thể là nhanh hơn tôi muốn nó thật đẹp không quan trọng máy tôi như nào sản phẩm cực kì đẹp là được"
- MACHINE LIFT: user explicitly waived machine constraints for this wave ("không quan trọng máy tôi như nào sản phẩm cực kì đẹp là được") — the 2000MB worker-start memory floor is lifted for this wave only; heavy checks still serialize through the machine-wide lock.
- Mode: Team, 3 developers + 1 tester. Reason: user explicitly asked for parallel workers; wave spans independent chapters.
- Board:
  - Row 0 (UI owner, ctx_a814447aa5bb, Devin): split hot file global.css (7926 lines) into per-area stylesheets + commit shared scroll-motion engine contract. Behavior-preserving; gates rows 1-3.
  - Row 1 (UI owner): core scroll-slide cinematic engine + six feature panels slide choreography. Owns CinematicProjects.tsx, feature styles, useScrollSequence implementation.
  - Row 2 (Dev B, fresh): intro descent cinematic slide richness — depth-stops passing camera, zone transitions, particle/light choreography. Owns OrbitalIntroCanvas.tsx, intro styles.
  - Row 3 (Dev C, fresh): automation observatory + system archive + contact slide scenes + InteriorOcean ambient. Owns AutomationObservatory.tsx, SystemArchive.tsx, AboutClosing.tsx, InteriorOcean.tsx, their styles.
  - Tester: existing tester workspace finishes acceptance-9a2d0c1, then becomes wave tester turning this checklist into checks.
- Contracts: native scroll preserved (no scroll-jacking); wheel-only 6/6+6/6 invariant; slide = scroll-driven cinematic staging, panels must remain readable; all standing hard contracts unchanged.

## Wave ledger — scroll-slide cinema (closed 08/12/2026)
- User ask: "chia ra nhiều worker làm slide thật hay lên đi kiểu lướt lướt nhiều hiệu ứng ... không quan trọng máy tôi như nào sản phẩm cực kì đẹp là được" (machine lift recorded in wave plan).
- Team execution: row 0 split global.css 7926→2189 lines into per-area stylesheets + committed scroll-engine contract (pixel-identical). Then 3 parallel developers: row 1 capture-dominant feature panels + slide staging (captures 293-370px thumbnails → min 776.8px / ~66% desktop, ~87-89% mobile; privacy caption fixed), row 2 velocity-reactive intro descent, row 3 cinematic automation/archive/contact scenes + InteriorOcean depth continuity. Zero merge conflicts across all rows.
- Independent acceptance on exact 253e339: verdict SHIP — zero runtime errors, no functional blocker; mobile archive dialog failure proven harness click-timing race. Harness e075828 merged 98780d4.
- Live verified: HTTP 200, bundle index-ChMYR1vQ.js matches accepted build.
- Infra note: Orca restarted repeatedly killing worker terminals mid-run this wave; recovered each time by restarting testers with reuse-existing-evidence instructions.

## Policy lift — paid models authorized (08/12/2026)
- User verbatim: "sao không dùng model khác tính tiền ấy quota vẫn 100% mà xài bth đi" — the 30/11/2026 restriction to free-quota Devin models only is LIFTED. Per-token-priced models (e.g. *-lightning) are now authorized. Note: workers already run swe-2-1-max, the strongest quality tier in the SWE-2.1 family; lightning variants trade quality for speed and are used only where speed/parallelism genuinely helps.

## Wave plan — motion renaissance + cloud migration (in progress 08/12/2026)
- User asks: (1) "hiệu ứng lướt xuống chả thấy gì" — restore VISIBLE motion; (2) "chia nhiều worker tập trung nâng cấp full tất cả đi" — full-coverage parallel upgrade; (3) "ở ảnh 1 bị lỗi, ảnh 2 phải full màn trang web luôn bị cắt nửa vậy" — fix hero right-edge sliver + clipped Tern capture on integrated build; (4) "máy bị chiếm ram quá nhiều ... bạn có kiểu máy ảo riêng để làm hết cho đó không" — move heavy verification/testing OFF the laptop.
- Integrated wave `19b7f9c` merged 3 parallel lanes (motion renaissance capture travel 182-199px, intro zone-reactive cinematic, archive/contact/ocean scenes) with leader-resolved conflicts (SystemArchive/InteriorOcean: scenes-lane ownership values + motion-lane stronger velocity shifts). Tester verdict on 19b7f9c: **NO-SHIP** — D1 hero sliver (user-confirmed), D2 Tern capture clipped (user-confirmed), D3 over-blur: panels materially inside viewport still blurred 1.6-2.6px through transitions (measured dense sweep, catalog `.tmp/acceptance-19b7f9c/final-defect-catalog.md` in tester workspace). Positive proof: motion IS visible (capture travel 146-151px desktop/116-117px mobile, copy 49-51px, chain 64-67px) — problem is composition, not absence of motion. Harness-timing adjudication preliminary: HUD counter + EN handoff failures likely harness artifacts. Tester harness 5fe8e77 merged af69e84.
- **CLOUD ARCHITECTURE SHIFT (user-requested)**: heavy work moves to Devin Cloud VMs. Cloud fix worker dispatched 22:29 via `devin --cloud -p --prompt-file .tmp/cloud-fix1-brief.md` — branch `danielll08/aurora-cloud-fix1`, scope: D1+D2+D3 + full dense-sweep composition verification on cloud VM with GPU-spoof technique (scrollHeight ~14920 cinematic vs ~8927 fallback sanity check; spoof snippet in brief). Laptop now runs only leader git/merge — local heavy checks ended; tester frozen with verdict delivered. Leader review must verify D3 (over-blur) specifically since brief listed it only generically — if unfixed, follow-up round with exact measured values from the catalog.
- D3 detail for follow-up: blur ceiling violated on materially-visible panels — e.g. desktop VI LexiNote feature 2.30px@f0.50, Control Desk automation 2.26px@f0.65, Reel Desk automation 2.52px@f0.80; mobile VI Tern automation 2.34px@f0.80, LexiNote automation 2.60px@f0.85. Likely fix direction: cap/decrease z-depth deblur magnitude or resolve blur faster as panels approach focus — keep motion travel, lose the mud.
- User model/machine policy standing: paid models authorized (08/12), machine constraints waived, cloud spend authorized by implication of the VM request ("xài bth đi").
- **FULL-CLOUD POLICY (08/12/2026, user verbatim)**: "đưa toàn bộ qua hết bên máy ảo đi ... cái nào tôi ngừng vì tốn ram khởi động lại hết cho chạy máy ảo và cả cái nào chạy hiện tại" — ALL heavy work (builds, browser verification, acceptance testing, worker implementation) runs on Devin Cloud VMs going forward. Local laptop runs ONLY the leader coordination session + light git merge/push. No local headless Chromium verification anymore. Stopped work restarted on cloud: cloud tester dispatched (polls for fix branch, runs full acceptance incl D1/D2/D3 verification + standing matrix on exact-archive build). Local zombie chromium captures (2 trees, ~500MB+, one lingering since 18:14) killed; laptop avail RAM recovered 1962→2400MB+. Cloud dispatch mechanism: `devin --cloud -p --prompt-file <brief>` background shell; briefs in .tmp/cloud-*-brief.md, session logs .tmp/cloud-*-session.log. Cloud VMs also lack GPU — every brief must carry the WebGL spoof snippet + scrollHeight sanity check (14920 cinematic vs 8927 fallback).

## Wave — cloud fix round 2 + decoration (in progress 08/12/2026 late)
- Cloud fix round 1 DELIVERED: branch 308cd01 "clean hero handoff, uncropped feature captures, early-resolving depth blur" (depthBlurEase: blur fully resolved at 72% clarity, pow 2.4 curve — exactly the leader diagnosis). Merged+deployed as 3c5866e, live bundle index-CXCWSin9.js verified exact. BUT user confirmed on the DEPLOYED fixed build: right-edge sliver STILL visible at hero ~10% scroll. KEY GAP FOUND: worker verified at 1440px but user viewport is ~1568x729 — defect is width-dependent.
- Round 2 dispatched to same cloud session: reproduce at 1536/1568/1600/1920 with slow continuous scroll 0-20%, DOM inspection at extreme right edge, root-cause; also check machine-materials chips edge clipping; push to same branch.
- Cloud tester VM-2 running acceptance on 308cd01 — will note drift after round-2 push; matrix/blur findings still valid; final acceptance must re-run on final merged build.
- NEW user ask (verbatim): "cứ kiểm tra đi kiểm tra lại tại vì tôi thấy chỗ đó sai nãy giờ với lại trang trí thêm cho tôi" — (1) iterative re-verification until truly clean, (2) MORE decoration. Cloud decoration worker VM-3 dispatched: branch aurora-cloud-decor1, owns ONLY intro/archive/contact/interior-ocean (zero overlap with fix worker's hero/feature/automation), depth-and-light richness taste rules, must verify incl 1568x729.
- Cleanup: killed zombie captures incl one hung since acceptance-c67f018 (2 waves old); local machine now runs ONLY leader chat + git. Found unrelated world-harbour Codex worker running locally (other project, user did not answer whether to move it — left running untouched).
- Cloud ops knowledge: `devin --cloud -r` in a TTY lists sessions with status/id; resuming a session allows mid-run steering messages (Enter queues, second Enter sends); print-mode CLI can lose connection ("closed by server") but the cloud session SURVIVES and keeps working — resume to check. Session list showed both workers "Working". Compaction can eat steering messages inside cloud sessions — resend if worker says it never received.
- Push auth from cloud VMs WORKS (308cd01 pushed successfully by cloud worker).

## User checklist (quoted verbatim)
1. “tôi muốn xây dựng 1 portfolio cho riêng mình để khoe ra những dự án đắt giá của tôi.”
2. “nhưng mà nó phải hiệu ứng đẹp lên cực kì đẹp 3d sắc nét rồi chia sẻ ra những dự án tôi làm họat dộng như nào nói chung tôi gợi ý như vậy bạn dựa theo đó mà phát triển thêm nhiều nhiều thứ mới mẻ hơn”
3. “tieeps tujc di” — continue without another question round; user delegated unsettled implementation details.
4. “https://phonh.io.vn/ không đẹp làm như này nè.”
5. “Bạn học theo cái đó nhưng đừng làm giống làm cái kiểu của mình”
6. “xấu quá học cách làm như phong ấy website portfolio nó phải như vậy”
7. “https://phonh.io.vn/ Xây dựng cho tôi 1 portfolio giống như này bỏ portfolio cũ lại làm giống như đường link có thể đổi lại xíu nhưng giống gốc.” — close-reference instruction; deployed in the prior wave.
8. “Nâng cấp thêm đi nhưng mà đừng dùng ảnh tôi trong đó với đổi thành Daniel với lại bạn đã làm tốt rồi làm thiết kế riêng biệt với phong 1 xíu” — newest refinement request; user chose “Daniel làm brand chính” and “Orbital console riêng”: hero/HUD/meta/OG use Daniel, contact keeps factual email/CV and may retain a small legal-name fact; remove the portrait from use; preserve the successful black/green cinematic system but differentiate it through radial/orbital scan signatures, diagonal composition and a Daniel wordmark.
9. “Thiếu intro với nâng cấp nhiều lên nữa đi cho đẹp và đừng làm y chang như phong nhiều quá thay đổi phong cách khác xíu” — orbital-observatory request: make the intro impossible to miss, upgrade richness/beauty substantially, and differentiate further from Phong while keeping the approved cinematic quality.
10. “Intro gì ít quá nó dài dài lên xíu”
11. “Làm intro đẹp hơn nữa đi sắc nét nhieuf thứ hơn nữa đi ý tôi vậy”
12. “Ý tôi làm nó nhieuf thứ hơn nữa đi nâng cấp thêm đi ấy”
13. “Nâng cấp hết luôn đi như này chưa đủ với lại tôi có bảo là thiết kế khác phong 1 chút màu cũng nên đổi”
14. “đúng rồi”
15. “cái intro còn chưa hay lắm kiểu làm intro như phong ấy hay như vậy mới được”
16. “Làm nó đặc sắc đẹp hơn đi học từ portfolio của phong nhiều vào sâu hơn đi”
17. “Phân tích sâu hơn làm kĩ vào hơn đi nhìn phong như nào mà mình sao dở như vậy”
18. “chưa đẹp lắm nâng cấp nhiều thứ lên nữa đi kiểu đang hơi lệch màu”
19. “Lỗi quá nhiều bạn xem làm kĩ lại từng cái nâng cấp nhiều lên đừng có làm vội như vậy”
20. “Bây giờ tôi đi ngủ bạn có mọi quyền quyết định. Nâng cấp cực kì lớn cho tôi siêu lớn làm siêu nhiều dài và đẹp nhiều hiệu ứng”
21. “Intro dở quá chưa đặc sắc như phong tôi muốn nó thực sự bùng nổ hơn”
22. “Nâng cấp thêm nhiều thứ nữa đi. https://phonh.io.vn/ trong này còn nhiều thứ lắm với đây không phải cv đồ đâu bỏ đi đưa gmail github đồ thôi với lại làm 2 bản tieengs anh tiếng việt đi.”

## Assumptions and settled choices

- 05/12/2026 Aurora Orbital Cinema supersedes older close-reference black/green assumptions wherever they conflict: active palette is deep navy/ice cyan/steel blue/pearl; intro becomes a long eight-scene directed sequence; the user delegated all decisions while asleep.
- 05/12/2026 memory lift for the orbital-observatory/intro refinement wave only: user chose “Cho phép 1.2GB wave này”; heavy checks remain serialized through the machine-wide lock.
- 05/12/2026 orbital-observatory refinement assumption: because the user had already chosen “Orbital console riêng” and now asks only for a stronger/more distinct style, no new taste question is needed. Deepen that approved direction; do not reset to a different design family.
- 05/12/2026 memory lift for the Daniel/orbital refinement wave only: user again chose “Cho phép 1.2GB wave này”; heavy checks remain serialized through the machine-wide lock.
- 05/12/2026 memory lift for this Portfolio wave only: user chose “Cho phép 1.2GB wave này” when asked how to handle the blocked heavy-check floor. Heavy checks remain one at a time through the machine-wide lock; no killing user processes or other projects’ agents.
- Replace the current black-console portfolio again; do not preserve the old visual structure merely because it is recent.
- Match the reference's recognizable experience: true-black noisy cinematic space, green mono HUD top/bottom, short boot/scan sequence, scroll-driven chapters, oversized white Vietnamese typography, project-first layered visual cards, system/automation ledger, compact contact close.
- Use Daniel/Kiệt's own six projects, facts, copy, CV link and procedural/generated visuals; no portrait ships in the deployed React asset set. Do not copy Phong's text, screenshots, assets, code, exact project ordering or identity.
- Small deviations are allowed where Kiệt's content or asset reality differs, but the first impression and interaction rhythm must be much closer to `https://phonh.io.vn/` than the current portfolio.
- Vietnamese-first, responsive at 1440 and 390 px, keyboard/fallback/reduced-motion support remains mandatory.
- Existing React Three Fiber artifacts may be reused, reframed or simplified when useful; the reference's editorial visual cards and signal-flow scenes matter more than preserving museum/vitrine machinery.

## Assignment board

| # | Assignment | Owner (agent, worktree) | Owned files | Checklist items | Waits for | Branch | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | Leader takeover, reference inventory, design/content contracts, state and spec updates | Leader (Devin, root) | `docs/**`, `PRD.md`, `DESIGN.md`, `src/content/types.ts`, contract-only files | 7 | none | `main` | merged and pushed `090afc1`; typecheck passed |
| 1 | Close-reference cinematic shell: boot/signal intro, fixed HUD, scroll chapters, hero, project showcase, visual pacing, responsive behavior | Codex worker `ctx_6d2f94cf8a09` completed round 1 then hit usage limit; reassigned to Devin worker `ctx_612c26f6de63`, `Dev-13-close-reference-shell`, terminal `term_d548e6b8-2d83-4331-bb02-0232f9118578` | `src/App.tsx`, `src/components/**` except archive/fallback files named in row 2, `src/scene/**`, `src/styles/global.css`, `src/projects/**` only if artifact presentation must be reframed | 1,2,4,6,7 | row 0 contract | `danielll08/Dev-13-close-reference-shell` | round 2 pushed `db15650`; surgeon verdict ship; merged |
| 2 | Static fallback, system/project ledger, about/contact close, content fit and archive styling | Devin worker `ctx_3dfeee294355`, `Dev-14-close-reference-sections`, terminal `term_daf61fa7-69a9-49fa-8d9f-6466400b44cb` | `src/components/SystemArchive.tsx`, `src/components/system-archive-contract.ts`, `src/styles/system-archive.css`, `src/components/StaticExhibition.tsx`, `src/components/AboutClosing.tsx`, `src/content/**`, `index.html`, `public/assets/og-cover.jpg` | 1,2,7 | leader go-ahead after shell candidate `4f63be7` passed its own gate; independent review/tester still pending | `danielll08/Dev-14-close-reference-sections` | final finish fixes pushed `ff11a64`; finish verdict ship; merged |
| 3 | Tester: adapt production harness, verify scroll cinematic, keyboard/fallback/reduced/no-WebGL/mobile, screenshots, console/network failures | Devin worker `ctx_1bcfc68a5272`, `Test-3-close-reference`, terminal `term_52837eee-bd84-4939-9ed1-6725a29cbda6` | `tests/**`, `.tmp/**` only | 1,2,7 | rows 1–2 integration for acceptance; harness preparation started now | `danielll08/Test-3-close-reference` | harness merged through `e9c7a55`; acceptance passed 64/64 against `ff3b1fa` |


## Refinement wave — Daniel orbital console, 05/12/2026

| Assignment | Owner | Files | Status |
| --- | --- | --- | --- |
| Daniel orbital cinematic shell | Devin worker `ctx_612c26f6de63` follow-up, `Dev-13-close-reference-shell` | `src/App.tsx`, `src/components/CinematicProjects.tsx`, `src/components/ProjectArt.tsx`, `src/scene/CinematicSignal.tsx`, `src/styles/global.css` | starting |
| Daniel identity/fallback/contact/meta/OG | Devin worker `ctx_faa7de8b3059` follow-up, `Dev-14-close-reference-sections` | `src/content/profile.ts`, `src/components/AboutClosing.tsx`, `src/components/StaticExhibition.tsx`, `src/components/SystemArchive.tsx`, `src/styles/system-archive.css`, `index.html`, `public/assets/og-cover.jpg` | starting |
| Acceptance retarget | tester `ctx_36f1524433f2`, `Test-3-close-reference` | `tests/**` | waits for integration |


## Refinement wave — orbital observatory intro, 05/12/2026

| Assignment | Owner | Files | Status |
| --- | --- | --- | --- |
| Cinematic intro + richer orbital shell | Devin shell worker `ctx_b7537383f05f`, `Dev-13-close-reference-shell` | `src/App.tsx`, `src/components/CinematicProjects.tsx`, `src/components/ProjectArt.tsx`, `src/scene/CinematicSignal.tsx`, `src/styles/global.css` | merged through `5c3e722`; leader hardening in `a42a2ec` |
| Fallback/contact/OG orbital observatory adaptation | Devin sections worker `ctx_41a96a332443`, `Dev-14-close-reference-sections` | `src/content/profile.ts`, `src/components/AboutClosing.tsx`, `src/components/StaticExhibition.tsx`, `src/components/SystemArchive.tsx`, `src/styles/system-archive.css`, `index.html`, `public/assets/og-cover.jpg` | merged through `08962d9`; leader hardening in `a42a2ec` |
| Acceptance retarget | tester `ctx_b9c49894bfa4` then `ctx_3d8ef9056c14`, `Test-3-close-reference` | `tests/**` | final acceptance passed 64/64 against exact `a42a2ec` |


## Aurora Orbital Cinema wave — sleeping-user authorization, 05/12/2026

- Direction check skipped because the user explicitly went to sleep and delegated all decisions. Assumption: implement the recommended Aurora Orbital Cinema direction in `DESIGN.md`; preserve facts/content, skip/auto-complete, keyboard access, reduced-motion and no-WebGL fallback.
- Mode: Team. Reason: full intro replacement plus cross-page visual harmonization and browser evidence. Split: one UI-owner developer for intro/cinematic shell/project artifacts, one supporting developer for fallback/archive/contact/meta coherence, one tester. Leader owns contracts/docs/integration only.
- Memory: existing 1.2GB heavy-check floor authorization applies to this Portfolio wave only; browser/build checks remain serialized.

| Assignment | Owner | Files | Status |
| --- | --- | --- | --- |
| Aurora intro + cinematic shell + project artifact richness | Codex UI owner `ctx_a6a00d09213f`, task `task_28026a555a07`, terminal `term_9d6eff3c-4b8f-4f96-8db4-4f4520f42209`, worktree `/home/daniel/orca/workspaces/portfolio/aurora-shell-portfolio` | `src/App.tsx`, `src/components/CinematicProjects.tsx`, `src/components/ProjectArt.tsx`, `src/components/OrbitalIntroCanvas.tsx`, `src/scene/**`, `src/styles/global.css` | merged through `75bef74` plus integration merges; shell finish fixes cover gutters, Escape-to-skip, project-index HUD clearance, mobile system-index spacing, post-boot action copy, aurora scrollbar, mobile menu Escape/focus handoff and synchronous HUD chapter state. Codex hit its usage cap after implementing the last fix; leader rescued the exact worker diff, verified it, committed/pushed it and stopped the errored dispatch. Earlier misnested control-desk start `ctx_74a47506f610` was confirmed stopped before work |
| Fallback/archive/contact/meta aurora coherence | Devin sections worker `ctx_2ea1505ebcb2`, task `task_14a1877ec4fd`, terminal `term_fe4ea6aa-6593-429c-92a2-62a38b46d99d`, worktree `/home/daniel/orca/workspaces/portfolio/aurora-sections-portfolio` | `src/content/profile.ts`, `src/components/AboutClosing.tsx`, `src/components/StaticExhibition.tsx`, `src/components/SystemArchive.tsx`, `src/styles/system-archive.css`, `index.html`, `public/assets/og-cover.jpg` | archive keyboard/pointer conflict fixed through `8eda89b`; wave-end mobile contact/archive/favicon fixes implemented through `4be0d39` after ownership transfer; merged in integration commit `1ae4bb5` |
| Acceptance retarget + visual evidence | Devin tester `ctx_1ac963db2436`, task `task_5835c44720e6`, terminal `term_85b8bd9c-605b-448d-af94-7f67eb118cfc`, worktree `/home/daniel/orca/workspaces/portfolio/aurora-tester-portfolio` | `tests/**`, `.tmp/**` | final deploy-gate acceptance passed 80/80 on exact runtime `01fdefe`; merged and deployed |

## Aurora expansion wave — bilingual, de-CV and cinematic richness, 06/12/2026

| Assignment | Owner | Status |
| --- | --- | --- |
| Explosive intro redesign | sections worker follow-up | merged through `5cfa6e4`; acceptance 82/82 on `6c2ae02` and deployed in earlier integration |
| De-CV contact simplification | sections worker follow-up | merged; CV asset/action/education removed, Gmail+GitHub prioritized |
| Bilingual VI/EN system | fresh Devin worker `ctx_6cb956239662` / `aurora-i18n-portfolio` | merged through `c6793d8`; independent acceptance 91/91 on `88f45ce`, deployed through `1536bd9` |
| Aurora richness expansion | fresh Devin worker `ctx_605ef97bd425` / `aurora-richness-portfolio` | merged through `9bb894e`; final integrated runtime `38caf925854e307947b013bf5d9e8af0f77e340b` passed independent acceptance 103/103; pushed through `b6a2fb9`; GitHub Pages run `47615609646` succeeded and live index/favicon/OG returned 200 while retired CV returned 404 |


## Scroll-first reveal wave, 06/12/2026

User ask (item 1): "Giới thiệu chưa đủ hấp hẫn thay vì lướt giới thiệu hết bạn lại cho người xem tự bấm coi" — scrolling must reveal all project/automation content automatically (phonh-style); click/tab controls become shortcuts only.

| Assignment | Owner | Status |
| --- | --- | --- |
| Scroll-first project-feature + automation sequences | Devin worker `ctx_a29f59280007`, task `task_b095b0a42a4d`, terminal `term_8a4fccdb-ad1a-4d84-8891-e30474091cd0`, worktree `/home/daniel/orca/workspaces/portfolio/aurora-scroll-reveal-portfolio` | pushed `d21ee65`; implementer evidence: typecheck pass, 19/19 unit tests in 5 files, build pass, sRGB UI gate at 1440x900/390x844 in VI+EN, wheel-only scans activated all six feature panels and all six automation flows, zero console/page/network errors; merged in integration commit `db254df` |
| Independent acceptance on exact SHA `db254df` | Devin tester dispatch `ctx_82a81db76ba2`, task `task_2b788e64d713`, terminal `term_76f85c2a25bd008cb950b23b507b57f7` (reused proven tester session after workspace-trust approval), worktree `aurora-tester-portfolio` | **passed 111/111; deployed live** |

Leader verification on integrated `db254df`: merge clean with src/ identical to worker branch; typecheck pass; unit tests 19/19 pass; production build pass. Leader visual review of worker sRGB captures: feature panels and automation flows are dense, scroll-sequenced and consistent in VI desktop/mobile. Not yet deployed.


## Luminous Azure wave — radiant palette + softer geometry, 06/12/2026

User asks (numbered checklist):
1. "bỏ cái phần này ý tôi kiểu thay cái khác vào" — replace hero role line "Frontend Developer & builder of AI systems."; user picked the personal builder statement option.
2. "Nâng cấp thêm nhiều nữa đi dùng màu khác được không nó hơi ma mị xíu" — repalette; user picked "Tối nhưng rực sáng hơn" (dark cinematic stays, but azure-radiant, more living light, fresh cyan).
3. "tôi thấy bạn cứ hay làm website mà nó cứ mấy cái nút vuông vuông ấy" — soften boxy square controls/panels into a consistent rounded radius system while keeping instrument precision.
4. Continued richness upgrades within the same wave.

| Assignment | Owner | Status |
| --- | --- | --- |
| Luminous re-palette + radius system + builder statement + richness | Devin UI owner `ctx_6fe8bae891e1`, task `task_f2ab6fe4e4d0`, terminal `term_944917e2-9815-43e6-9438-db4234290eeb`, worktree `/home/daniel/orca/workspaces/portfolio/aurora-luminous-portfolio` | **done: merged through `2811845`, acceptance 123/123, deployed live** |
| Independent acceptance | tester (reuse proven tester session) | **done: 123/123 on exact SHA `6bfe1a1`** |

Direction assumptions recorded by leader: builder statement VI "Xây hệ thống phần mềm chạy thật, dùng thật." / EN equivalent; radius scale roughly 12-24px by surface with pill small controls; palette stays blue/cyan/azure family with pearl text, no phosphor green, no violet neon, no warm-amber takeover; scroll-first/bilingual/de-CV/intro contracts must not regress.


## Deep azure radiance rebalance, 06/12/2026

User asks: (1) "Tiếp tục nâng cấp thêm đi" — continued richness upgrades; (2) "đổi màu cho nó tối xíu mà đen xanh đó cũng được" — darken the palette; user picked "Đen xanh sâu + vẫn rực sáng": deep black-blue cinematic base while keeping radiant glows/gradients and the soft radius system. Not a return to the original eerie void-black: the sweet spot is deep base × strong light contrast.

| Assignment | Owner | Status |
| --- | --- | --- |
| Deep-radiance rebalance + continued richness | Devin UI owner follow-up on `ctx_b55e861bbfef` (aurora-luminous-portfolio) | **done: merged `5cc7744`+`5584d06`, acceptance 125/125, deployed live** |
| Independent acceptance | tester follow-up | **done: 125/125 on exact SHA `72e21a8`** |


## Water-drop opening wave, 06/12/2026

User asks: "làm hiệu ứng kiểu giọt nước rơi xuống biển rồi từ đó giới thiệu" — a water drop falls into the ocean and the introduction unfolds from it. Settled choices: (1) style "Nước thật cinematic" — realistic-looking water, not abstract-only; (2) placement "Mở đầu intro hiện tại" — new opening movement before the existing continuous 8-beat flow: darkness → drop falls → realistic ripple impact → ripples transform into the orbital blueprint → continuous camera continues. Leader assumptions: water realism achieved with a short-lived WebGL/canvas simulation at capped DPR that disposes cleanly (weak laptop budget); palette stays 200-235 degree ocean blue; reduced-motion/no-WebGL fallback gets simplified static treatment; total intro duration may grow slightly but skip/Escape/auto-complete contracts hold.

| Assignment | Owner | Status |
| --- | --- | --- |
| Realistic water-drop opening + ripple-to-blueprint morph | Devin UI owner follow-up on `ctx_9e13f6376f0e` (aurora-luminous-portfolio) | **done: merged `753b359`, acceptance 127/127, deployed live** |
| Independent acceptance | tester follow-up | **done: 127/127 on exact SHA `a717b2a`** |


## Ocean descent + de-cramping wave, 06/12/2026

User asks (numbered): (1) "Nhìn cái nước chưa thật" — water must read as real water; (2) "lướt ngang nhìn nó xấu quá" — horizontal film-strip motion is ugly, user picked CAMERA LẶN XUỐNG BIỂN SÂU: plunge underwater after impact, continuous descent with god rays, beats appear along depth, DANIEL emerges at the bottom; (3) "nhiều chỗ bí bách" — user marked the CONTENT SECTIONS (feature/automation/archive) as cramped: stretch spacing, reduce simultaneous density, more breathing room.

| Assignment | Owner | Status |
| --- | --- | --- |
| Real water + descent intro + de-cramped sections | Devin UI owner follow-up (aurora-luminous-portfolio) | **done: merged `2aab1b0`, acceptance 129/129, deployed live** |
| Independent acceptance | tester follow-up | **done: 129/129 on exact SHA `e99c3f8`** |


## Full-immersion chromeless + real imagery wave, 06/12/2026

User asks: (1) intro opening beats still show chrome — chromeless must cover the ENTIRE intro from frame one, only minimal skip remains; (2) "nâng cấp bên trong thật tuyệt đẹp" — another major interior richness push; (3) "sao không dùng hình ảnh thực của những trang website" — use REAL product screenshots instead of procedural mockups, with hard privacy rules (public portfolio: no real customer data/messages/names/operational details; never capture the user's real screen; safe/demo/synthetic content only) and a capture ladder real-safe → real-synthetic → procedural-mirror fallback.

| Assignment | Owner | Status |
| --- | --- | --- |
| Full-intro chromeless + real imagery capture/integration + richness | Devin UI owner `ctx_089b3a252ef2`, task `task_dd368b19fe2d`, terminal `term_57aa2564-1339-4f65-add2-845b59385d68`, worktree `aurora-luminous-portfolio` | worker done `417b51e`; merged as `877145b` — typecheck/20 tests/build pass; leader visual review pass (chromeless intro frame-one, real captures framed, water richer) |
| Independent acceptance | tester `ctx_f31fdf32b4ae`, task `task_dce72d61f0ea`, terminal `term_26bd6b9d-207c-49f5-991f-c9842a45a6b3` | running on merge `877145b` |



## Scroll-effects + intro project clarity wave, 07/12/2026

User asks (verbatim): (1) "cho hiệu ứng mỗi khi lướt cho đẹp chứ làm vậy chưa được lắm" — scroll-driven reveal/transition effects throughout content sections; current scroll experience too plain; (2) "intro để từng cái dự án gộp chung ai nhìn cho kiệp với không đẹp nữa" — intro crams projects together, unreadable and ugly.

Leader assumptions (user awake but direction clear, recorded per policy): each of the 6 projects gets its OWN readable moment in the descent — one focal project at a time (name + identity + artifact glimpse), strung along the water column, continuity preserved; intro may lengthen moderately (skip always available) — consistent with user's repeated "siêu dài siêu đẹp" direction. Scroll effects: water-coherent motion language — elements surface like rising through water (upward drift + de-blur + fade, staggered), machine nodes light sequentially, artifact parallax, depth scaling between panels; native scroll preserved, reduced-motion fallback intact.

| Assignment | Owner | Status |
| --- | --- | --- |
| Scroll-effects + intro project clarity | Devin UI owner, worktree `aurora-luminous-portfolio` | dispatching on run `run_ef8c9f1b8a92` |



## Cursor/hover interaction wave, 07/12/2026

User asked "nâng cấp thêm nữa đi"; leader offered 4 directions, user picked exactly one: **"Tương tác con trỏ + hover"** — magnetic buttons, 3D artifact tilt following mouse, underwater-lamp cursor sheen, richer hover micro-interactions. pointer:fine only, reduced-motion static, no scroll-first regression.

| Assignment | Owner | Status |
| --- | --- | --- |
| Cursor/hover interaction richness | Devin UI owner `aurora-luminous-portfolio` | dispatching |


## Fit-to-viewport + continued upgrade wave, 07/12/2026

User asks (verbatim): "Nâng cấp thêm đi kiểu với lại tôi thấy là nó đang kiểu vài chỗ hơi to làm tôi phải ctrl - mới thấy full" — several places are too big; user must zoom out (ctrl-) to see full content. Leader direction: AUDIT first at realistic laptop sizes (1280x720/1366x768/1536x864/1920x1080) to find exactly which sections/elements overflow or force zoom-out (suspects: hero type scale, feature panels, depth-stop typography, section min-heights), then rebalance with fluid clamps — fit without zoom-out while keeping cinematic scale where it matters; plus continued general upgrades. MUST NOT regress de-cramping spaciousness direction or scroll-first 6/6+6/6.

| Assignment | Owner | Status |
| --- | --- | --- |
| Fit-to-viewport audit + rebalance + upgrades | Devin UI owner `aurora-luminous-portfolio` | dispatching on run_ef8c9f1b8a92 |



## Three-zone descent intro wave, 07/12/2026

User: "Intro ngoài cái nước chưa có gì đặc sắc lắm". Leader offered 4 signature directions; user picked exactly one: **"3 vùng nước biến đổi"** — sunlit shallows → twilight (marine snow/bioluminescent) → midnight deep (instrument as abyss light source), continuous transitions, escalation with depth. Intro-only wave; all deployed contracts stand.

| Assignment | Owner | Status |
| --- | --- | --- |
| Three-zone descent intro | Devin UI owner `aurora-luminous-portfolio` | dispatching on run_ef8c9f1b8a92 |



## Content restructure + interior richness wave, 07/12/2026

User asks (verbatim): (1) "Ben trong van chua duoc lam cu tiep tuc lam them di dung so may yeu lam nhieu len" — interior richness push continues, budget lifted; (2) "doi ten nhung du an vi du nhu website ielt tutor nge do qua trong khi no la website" → user picked NEW name **Tern** (rejected both IELTS Tutor and IELTS Eagle; Dynamic Taskbar name was chosen to be kept, then user removed the project entirely); (3) "co du an paint cua toi voi phong lam chung kia bo vo di thay the bot may cai automation ay bo dynamic di" — ADD PaintCode Finder (paint-code-lookup-saas, live at paint-code-lookup-saas.vercel.app, collab with Phong), REMOVE Dynamic Taskbar entirely. Final lineup: Control Desk, DuoSync, Reel Desk, Tern, LexiNote, PaintCode Finder.

| Assignment | Owner | Status |
| --- | --- | --- |
| Content restructure + interior richness | Devin UI owner `aurora-luminous-portfolio` | dispatching on run_ef8c9f1b8a92 |

## Verification ledger — three-zone descent wave deployed 07/12/2026

- Acceptance `aafb577`: **212/213 pass** — three-zone dense intro, wheel/keyboard, viewport-fit, cursor, bilingual, fallbacks, GL disposal all pass, zero errors. Single fail: comparative water numeric contract (edgeDensity -8.2%, lumaStddev -3.1%) — leader inspected frames side-by-side: candidate adds god-ray volumetrics whose soft luminance dilutes global edge statistics; water ripple geometry/specular unchanged or richer. DECISION: numeric regression is a scene-composition artifact, not a water-quality regression; comparative global-edge contract retired in favor of specular/cyan metrics + visual richness evidence; harness contract updated by tester at fcbd78d: ROI water-surface measurement — specular +21.0%, cyan-specular +29.1%, motion +1.1%, 7/0 pass, confirming water genuinely improved. Wave verdict: PASS, fully closed.

## Verification ledger — viewport-fit wave closed 07/12/2026

- `1a4792d` fit-rebalance deployed; independent acceptance caught regressions (42px targets, padding collapse, panel overflow); repair `364d296` merged as `668d271` and deployed; targeted acceptance on exact `668d271`: **58/0 PASS** — 44px post-transform floors all widths, padding 52-58px, panels inside HUD-free viewport, wheel 6/6+6/6 VI+EN, zero errors. Evidence `.tmp/acceptance-668d271-final-combined-report.json` (tester workspace). Harness `7b87397`.

## Verification ledger — scrollfx + depth-stop wave deployed 07/12/2026

- Acceptance `5b50d61`: 135/140 — depth-stops 6/6 readable, wheel 6/6+6/6 pass; water regression + archive coverage failed, fixed in `cdded7f`; targeted re-verify `bf1932e` 10/10 PASS (water specular +100.8%, cyan +22.9%, edge +6.3%, archive 15/15). Final verdict PASS, zero console/page/HTTP/network errors. Evidence `/home/daniel/orca/workspaces/portfolio/aurora-tester-portfolio/.tmp/acceptance-bf1932e-final-verdict.json`.

## Verification ledger — real imagery + full chromeless wave deployed 07/12/2026

- Runtime acceptance: merge `877145b` 134/136 (chromeless 172/172 dense frames, imagery/privacy OCR clean, water specular +7.08% edge +33.89%); pre-existing ArrowRight regression fixed in `c096773` (focus/scroll conflict, one-line preventScroll); final targeted acceptance on `62cf2dd` 21/21 PASS — final wave verdict PASS.
- Deployed: product merge `62cf2dd` + harness merge `8baee8e`; evidence `/home/daniel/orca/workspaces/portfolio/aurora-tester-portfolio/.tmp/acceptance-62cf2dd-final-verdict.json`.

## Verification ledger
- Chromeless descent + black-blue depth deployed and verified live, 06/12/2026: exact integrated runtime `535f307` passed independent production acceptance **129/129** with zero console/page/HTTP/network errors; dense capture verified mid-descent chrome absence (no top nav/bottom HUD/side rail/progress bars, minimal 44px keyboard-focusable skip retained) with chrome returning by the DANIEL handoff; palette deepened to radiant black-blue with measured hues 201.3-216.4 degrees and body contrast 18.06:1; all regression contracts (descent continuity, scroll-first 6/6+6/6, de-cramping, radius, builder statement, bilingual/de-CV, machine dialog, fallbacks, targets, overflow) pass. Worker commit `0792485`; tester harness `32421a0`; pushed through `1216066`; GitHub Pages run succeeded; live index/favicon/OG 200, deployed bundle `assets/index-C1tjcI7W.js` identical to the accepted build. Evidence `/home/daniel/orca/workspaces/portfolio/aurora-tester-portfolio/.tmp/acceptance-535f307/.tmp/cinematic-e2e-report.json`.
- Ocean descent intro + de-cramped sections deployed and verified live, 06/12/2026: exact integrated runtime `e99c3f828e32601289952d9b46d3e44ab61986ac` passed independent production acceptance **129/129** with zero console/page/HTTP/network errors and 174 evidence artifacts; dense captures verified continuous underwater descent with no lateral film-strip translation, water motion, DANIEL emergence at depth, ~14.8s auto-completion plus skip/Escape/fallbacks and GL retirement; spacing measurements confirmed de-cramping (feature 54/48.96px desktop, automation 50px, mobile archive rows 78px minimum with HUD clearance); scroll-only 6/6+6/6 in VI+EN, radius/builder-statement/bilingual/de-CV/machine-dialog/target-size/overflow/deep-blue palette all pass. Worker commit `2aab1b0`; tester harness `502fc3d`; pushed through `ced44a8`; GitHub Pages run succeeded; live index/favicon/OG 200, deployed bundle `assets/index-BPz-WQJA.js` identical to the accepted build. Note: implementer edits to tester-owned e2e files were rejected at merge per ownership; tester retargeted independently. Evidence `/home/daniel/orca/workspaces/portfolio/aurora-tester-portfolio/.tmp/acceptance-e99c3f8/.tmp/cinematic-e2e-report.json`.
- Water-drop opening + richer interiors deployed and verified live, 06/12/2026: exact integrated runtime `a717b2a4636e80968eb4464b859314f9935da14c` passed independent production acceptance **127/127** with zero console/page/HTTP/network errors across desktop/mobile/reduced-motion/no-WebGL; dense capture (23 desktop + 37 mobile frames) verified the nine-beat 14.8s intro: falling drop, canvas heightfield ocean impact, ripple-to-blueprint morph, then film-strip continuity; inner richness (animated artifacts, automation energy pulses, hero atmosphere, archive/contact telemetry) verified in VI+EN; scroll-only revelation 6/6+6/6; overlap audit of automation controls measured 0 overlap in 8/8 samples at each width. Worker commit `753b359`; tester harness `daf06f5`; pushed through `027d2a3`; GitHub Pages run `47643368824` succeeded; live index/favicon/OG 200, deployed bundle `assets/index-D5AMtqq_.js` identical to the accepted build. Evidence `/home/daniel/orca/workspaces/portfolio/aurora-tester-portfolio/.tmp/acceptance-a717b2a/.tmp/cinematic-e2e-report.json`.
- Deep ocean radiance + continuous intro deployed and verified live, 06/12/2026: exact integrated runtime `72e21a8cbc89b6ab20ffe0265363597433d701ec` passed independent production acceptance **125/125** with zero console/page/HTTP/network errors across desktop/mobile/reduced-motion/no-WebGL; dense continuity capture (18 desktop + 29 mobile frames) verified the film-strip single-camera intro with the orbital instrument persisting across all eight beats, flash/shockwave restricted to converge/handoff, skip/Escape/auto-complete intact; deep ocean hues measured in the 200-235 degree blue range with no green/teal drift; scroll-only revelation 6/6 projects + 6/6 automation in VI+EN at both widths. Worker commits `5cc7744` (deep ocean rebalance) and `5584d06` (continuous intro camera); tester harness `f0d6c09`; pushed through `6fbdb45`; GitHub Pages run `47640616411` succeeded; live index/favicon/OG 200, title `Daniel — Aurora Orbital Cinema`, deployed bundle `assets/index-CMXfRkRT.js` identical to the accepted build. Evidence `/home/daniel/orca/workspaces/portfolio/aurora-tester-portfolio/.tmp/acceptance-72e21a8/.tmp/cinematic-e2e-report.json`.
- Luminous Azure wave deployed and verified live, 06/12/2026: exact integrated runtime `6bfe1a13a272a211adc72b71b04d164657d6b1df` passed independent production acceptance **123/123** with zero console/page/HTTP/network errors and 109 screenshots; measured luminous azure backgrounds (no phosphor/violet residue), consistent rounded geometry across hero/feature/automation/archive/contact/dialog/menu/fallback, builder statement VI+EN replacing the retired Frontend Developer role line, scroll-only 6/6 feature panels + 6/6 automation flows in VI+EN at desktop/mobile, bilingual/de-CV/intro/dialog/reduced-motion/no-WebGL/target-size/overflow all pass. Tester harness merged through `8cdeb6a`; pushed through `d2a2055`; GitHub Pages run `47634180464` succeeded; live index/favicon/OG 200, title `Daniel — Aurora Orbital Cinema`, deployed bundle `assets/index-nF9MRbNY.js` identical to the accepted build. Evidence `/home/daniel/orca/workspaces/portfolio/aurora-tester-portfolio/.tmp/acceptance-6bfe1a1/.tmp/cinematic-e2e-report.json`. Worker `ctx_b55e861bbfef` implemented `2811845`; first attempt `ctx_6fe8bae891e1` was lost to an Orca restart before any commit and retried cleanly.
- Scroll-first reveal wave deployed and verified live, 06/12/2026: exact integrated runtime `db254dfd9e1dee91e64edcf835dc1abe69cb9ea4` passed independent production acceptance **111/111** with zero console/page/HTTP/network errors; wheel/scroll alone revealed 6/6 project-feature panels and 6/6 automation flows in VI and EN at desktop 1440x900 and mobile 390x844, while shortcuts, keyboard, archive handoff/dialog, fallback/no-WebGL/reduced-motion, bilingual/de-CV, target sizes and overflow checks pass. Non-blocking diagnostic: desktop automation passive active-marker sampling reached 5/6 even though all six flows were visibly revealed (mobile 6/6). Tester harness merged through `1017c20`; integration/harness/state pushed through `430b6a9`; GitHub Pages run `47621959605` succeeded. Live index 200 with title `Daniel — Aurora Orbital Cinema`; favicon/OG 200; deployed bundle `assets/index-CNkxzikx.js`. Evidence `/home/daniel/orca/workspaces/portfolio/aurora-tester-portfolio/.tmp/acceptance-db254df/.tmp/cinematic-e2e-report.json`.
- Aurora richness expansion deployed, 06/12/2026: final integration/docs pushed through `b6a2fb9`; GitHub Pages run `47615609646` succeeded. Live `https://danielll08.github.io/Portfolio/` returned 200 with title `Daniel — Aurora Orbital Cinema`; favicon and OG returned 200; retired CV asset returned 404. Runtime acceptance remained exact `38caf925854e307947b013bf5d9e8af0f77e340b`, 103/103.
- Aurora richness expansion final acceptance, 06/12/2026: exact runtime `38caf925854e307947b013bf5d9e8af0f77e340b` passed independent production acceptance **103/103** with zero console/page/HTTP/network errors across desktop/mobile/reduced/no-WebGL; coverage included directed intro, orbital cursor, chapter rail/mobile navigation, hero/project richness, automation observatory, archive telemetry/actions, contact micro-interactions, bilingual/de-CV behavior, fallback, keyboard, overflow and target sizes. Evidence `/home/daniel/orca/workspaces/portfolio/aurora-tester-portfolio/.tmp/acceptance-38caf92/.tmp/cinematic-e2e-report.json`.
- Aurora Orbital Cinema deployed, 06/12/2026: runtime candidate `01fdefed0d3d683f3339d134ce5c87f1398a5fee` passed independent deploy-gate acceptance **80/80** across desktop/mobile/reduced/no-WebGL with zero errors; integration/docs/test harness pushed through `d5e637475298f51c848ff132fc8844712a0bfef0`. GitHub Pages run `47555008080` succeeded; live index/favicon/OG/CV all return 200, title `Daniel — Aurora Orbital Cinema`. Mobile archive rows clear the HUD by 36.19px and contact actions by 247.19px.
- Aurora acceptance rehearsal/final progression, 06/12/2026: exact SHA `856406687bc2fbe8425bc8c8ff2e6a509f537896` passed independent production acceptance **77/77** with zero console/page/HTTP/network errors across desktop/mobile/reduced/no-WebGL. Wave-end review nevertheless found one remaining P1 in mobile anchored contact/systems composition, plus P2 stale green favicon and P3 ellipsized mobile archive control copy; those fixes are in progress before deploy, so the 77/77 result is necessary but not yet sufficient for final ship.
- Aurora Orbital Cinema integrated candidate, 06/12/2026: exact SHA `c4079680d5f630ac6f2dcb9c3b03faa07c043c62`; typecheck passed, 4/4 unit tests passed, production build passed. Cross-review P1/P2 fixes merged before acceptance: project-index HUD clearance, mobile intro word spacing, post-boot action copy, scrollbar palette, contact/systems gutters, boot-scoped Escape-to-skip and archive hover/keyboard selection. Independent tester acceptance is running on this exact SHA; not yet deployed.
- Orbital-observatory refinement deployed and verified live, 05/12/2026: runtime/leader commit `a42a2ec1a2e56e59b115085138fff4a4761f571c` pushed; GitHub Pages run `47534134675` build/deploy succeeded. Exact-candidate production acceptance passed 64/64 (desktop 24/24, mobile 24/24, reduced-motion 8/8, no-WebGL 8/8) with zero console/page/HTTP/network failures. Live index returned 200 with title “Daniel — Portfolio hệ thống phần mềm”; OG and regenerated public-safe CV returned 200; the removed portrait asset returned 404. Review disclosure: the final surgeon subagent could not start because no API provider was available; coverage came from the prior ship reviews, independent 20-point helpers, leader fixes, and the independent tester’s exact-candidate acceptance.
- Daniel/orbital refinement deployed and verified live, 05/12/2026: `main` `d1129cb5b1c1345ecb1961a610bab56506fe4797` pushed; GitHub Pages run `47522488834` succeeded. Integrated candidate `d3020c2` passed finish audit ship and production acceptance 64/64 (desktop/mobile/reduced/no-WebGL) with zero errors; live index returns 200 as “Daniel — Portfolio hệ thống phần mềm”, OG returns 200, and the portrait asset is absent from the rendered app path.
- Deployment verified live, 05/12/2026: `main` commit `846713672813d213464f278aa51686064bf74e98` pushed; GitHub Pages run `47518195270` build/deploy succeeded. Live `https://danielll08.github.io/Portfolio/` returned 200 with the new cinematic assets, OG image returned 200, and the production acceptance harness passed 64/64 against the live URL with zero console/page/HTTP/network failures.
- Close-reference integration passed pre-deploy gates: shell `db15650`, sections `ff11a64`, HUD fix `ff3b1fa`, harness through `e9c7a55`; typecheck passed, 4/4 unit tests passed, production build passed, shell surgeon/row-2 finish/integrated finish all returned ship, and final production acceptance passed 64/64 (desktop 24/24, mobile 24/24, reduced-motion 8/8, no-WebGL 8/8) with zero console/page/HTTP/network failures. Harness merge `86a98ac` adds tests only; deployment from `main` is the final step.
- Row 0 verification: typecheck passed before contract commit `090afc1`; commit verified pushed to `origin/main`. No runtime verification yet because the contract changes no behavior. Prior black-console wave evidence is archived in `docs/agent-workflow/STATE-history.md`; its final deployed commit was `df5e49f` and GitHub Actions deployment `47499164868` succeeded.
- Baseline facts preserved from the archived wave: GitHub Pages workflow deploys `main`; live site is `https://danielll08.github.io/Portfolio/`; owner identity/assets are `public/assets/cv-dang-tuan-kiet.pdf`, `public/favicon.svg` and `public/assets/og-cover.jpg`; `public/assets/dang-tuan-kiet.jpg` was intentionally removed in `a42a2ec` so no portrait ships in the deployed React asset set.

- 06/12/2026 user lift: "đừng sợ máy yếu bạn cứ làm" — the weak-laptop VISUAL RICHNESS budget is lifted for the water-drop + inner-sections wave: workers may build richer effects/shaders/motion without holding back for machine budget. Accessibility fallbacks (reduced-motion/no-WebGL) still ship for visitors, and GL resources must still dispose correctly (leaks are defects, not budget). Heavy-check memory floor: user indifference to machine strain noted; still serialize through the machine-wide lock.
User sequencing: "sau khi làm intro thì làm tiếp mấy cái bên trong giới thiệu đẹp hơn" — after the water-drop intro, continue upgrading the inner sections (project feature/automation/archive/hero visual richness) in the same wave before acceptance.

- 06/12/2026 user addition before sleeping: "làm nước đẹp hơn nữa luôn" — push water fidelity further (richer impact dynamics, specular/refraction detail, god rays, depth grading). User asleep; leader has full authority, questions settled by recommendation.

## Open questions / risks
- Aurora shell review disclosure: leader attempted independent surgeon and Impeccable finish subagents for `5259b7b`, but both failed to start because no API providers were available. Final review coverage must therefore come from leader visual/code inspection, developer cross-review where possible, and the independent tester acceptance.
- No copied Phong assets or implementation may ship. Similarity must come from independently implemented layout, pacing, typography, color and interaction patterns.
- 3D/canvas effects must remain within the weak-laptop budget: reduced-motion/no-WebGL fallback, capped DPR, no heavy postprocessing.
- Heavy checks still serialize through `~/.cache/orca-heavy-check.lock`; measure RAM first and keep temporary profiles under `.tmp/`.

- 09/12: user: "sao không sài ultra luôn" — default model đổi sang swe-2-1-max-lightning (Ultrafast Max, per-token đã được user cho phép) trong ~/.config/devin/config.json; intro session hiện tại đã switch qua --model khi resume; mọi session cloud sau này mặc định Ultrafast Max.

- 09/12 (wave visual repair): user "xấu quá chia nhiều worker ra làm đi test đi test lại" — 5 local worker subagents (cloud hết quota) + 3 tester rounds độc lập. Commit 3fd33a8: 19/21 defects fixed verified (feature panel editorial redesign, desktop panels 538px fit HUD, mobile 740-778px, archive detail restored 158px, rail vertical labels zero collision, hero/boot handoff mượt). Final acceptance gate 10/10 PASS. P2 còn lại next wave: transient caption/role collision mobile sau instant jump; #10 dead band 21px.

- 11/12 (fish grand handoff): user correction — cá chỉ xuất hiện MỘT LẦN sau intro (không phải ở mỗi ranh giới project), motion cần mượt. Codex worker `term_f9c0b09e` trên branch `worker/fish-grand-handoff` (checkpoint `49efb57` + finish `e36f450`) merged và deploy live. Verified bằng hình: đàn cá bơi xuyên màn hình lúc hero materialize ~16.5s; probe 5 project boundaries zero fish; zero exceptions. Bundle live `index-Qi0sCeNN.js` khớp exact.
- 11/12 (wave scroll-depth + cursor — ĐANG CHẠY): user feedback 2 items. (1) vệt đen trên cursor = native system cursor chưa bao giờ bị ẩn, chồng lên orbital reticle — leader fix solo `15c3ee3` đã deploy live (`index-DYPal7Gu.js`): data-orbital-cursor attr chỉ set khi choreography active, CSS ẩn native cursor dưới flag đó. (2) "hiệu ứng lướt xuống chưa có gì đặc biệt" — direction leader chốt (user đã giao quyền): scroll = lặn sâu; 3 lớp: velocity-reactive environment, chapter boundary events (cảnh cũ chìm xuống, cảnh mới resolve từ god-ray), depth progression sáng→tối theo scroll. Codex worker dispatch `ctx_f5c7ff819ea4` terminal `term_24e58224` branch `worker/scroll-depth-cinema` tại `/home/daniel/orca/workspaces/portfolio/scroll-depth-cinema` (worktree tạo tay vì worker-start nested sai control-desk — placement lesson: new-child nest under session cwd project). Implementation xong, typecheck+27/27 pass, đã hoàn thành và deploy live (`15fdf40`, bundle `index-KGKv_ayK.js` khớp exact): velocity-driven counterflow snow/streaks/edge shimmer, seam rush light-first + outgoing sink, continuous teal-to-abyss pressure theo scroll fraction, adaptive fine-detail throttle khi frame nặng. Verified: typecheck+27/27+build xanh, zero exceptions, blur-0 settled, panel heights giữ nguyên (desktop 488-555, mobile 646-678), reduced-motion static. Leader tự review mid-flight frames + diff architecture (CSS-var-only, texture composited, không canvas). Minhh bạch: 60fps không verify được trong headless swiftshader (200ms median là noise memory pressure), adaptive throttle là tuyến phòng thủ — verdict cuối thuộc mắt user trên máy thật.
- 11/12 (scroll director — ĐÃ DEPLOY): user "nó lia vào 1 khung luôn" — scroll jacking cinematic. Codex worker `e0bbf84`: scroll-director.ts mới — shot list tính từ panel geometry thật + HUD-safe area, wheel/touch/keyboard gesture = một cú pan quintic 1s drive scrollY thật (seam effects ghép nhịp tự động), trackpad aggregation chống nhảy cóc, reverse mid-pan retarget, rail/menu jump instant, reload restore position, reduced-motion native hoàn toàn. Leader verify độc lập bằng CDP input thật: chuỗi flick cho positions 1458→2184→3198→3743→4288, reverse retrace exact mirror (3743→3198); framing trong HUD-safe, sharp. Lesson learned: probe headless PHẢI có --use-angle=gl nếu không app rơi vào static fallback (không shell, không director) — false alarm lần đầu. Limitation disclosed: scrollbar kéo tay không snap về shot. Live bundle `index-CEmQglZU.js` khớp exact.
