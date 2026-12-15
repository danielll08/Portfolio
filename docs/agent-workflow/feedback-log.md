# Feedback log — Portfolio

## 2026-12-14 — beauty-redesign closeout

- `verify-candidate.yml` stages browser harnesses from the default branch before checking out the candidate. A harness assertion committed only on a candidate branch therefore does not run pre-merge; either land harness-only changes first or run the same exact SHA again after merge. The final R5c closeout used the post-merge rerun and caught the count difference honestly (285 pre-merge versus 286 post-merge).
- Tailscale `funnel <target>` is not a passive “enable Funnel” switch: it writes a serve target. On a port with an existing root proxy, use an explicit correct target or declarative config, and always compare `tailscale serve status --json` before and after. The closeout briefly wrote the wrong root target with `funnel 443` and immediately restored `http://127.0.0.1:4190`.
- Green GitHub Actions status alone was repeatedly insufficient in this wave. Exact-SHA evidence had to be downloaded and parsed for `sourceSha`, `exitCode`, check counts, artifact contents and key frames; this caught hidden `.tmp` artifact uploads, pipefail masking, harness/candidate mismatch and stale harness assertions.
- Worker sessions that read broadly before writing often stalled or hit quota. Recovery improved when briefs required small inspectable increments, early commits and immediate push preservation after every commit.

## 2026-12-15 — phonh-informed redesign restart

- A screenshot pass that waits only for application boot can still capture a cinematic intro overlay rather than the settled page. The first reference capture looked successful in Actions but the frames showed scene `03/08` of the reference intro; inspect captures with your own eyes before handing them off, wait for the explicit completion state (`fx-intro-done` there), and rerun. Remote run `49453043711` replaced discarded run `49452741850`.
