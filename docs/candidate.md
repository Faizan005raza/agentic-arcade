# Snake implementation candidate

This is a review candidate, not product acceptance or production permission. The exact git SHA and PR are recorded on USP-13 after publication; build byte identities are in `evidence/build-manifest.json`.

| Requirements | Evidence / current result |
| --- | --- |
| F1–F5, S1–S4, S7 | 25 Vitest checks: geometry, food boundaries, walls, body, vacating tail, atomic first/sixth scores, 2530 full-board win, queue/timing/storage/cleanup; Chromium built journeys include actual food→10→loss→reload, keyboard/pointer, restart and 20 mixed cycles. |
| F6, E1–E4, addendum A1–A5 | Built Chromium intercepts five resource failures with six distinct URL identities, then Ready. Re-entry uses cached code. Five partial initializer failures release root/listener/timer/observer ownership; sixth Ready. Pending-init deadline/late work test included. Scope tests cover strict deadline, throwing cleanup, stale ticks, late ownership, observer acquisition failure. |
| P1–P6 | Invalid/unknown data, protected reread, max merge, reset/current/deletion failure, write recovery and memory fallback tests; ordinary score survives reload. No unrelated key is touched. |
| F7–F9, A1/A2/A4–A8/A11–A13 | Chromium keyboard/focus/native buttons, pause details, responsive 360×800/800×360/768×1024, resize pause and ≥44px buttons. Screenshot inspection of ready/paused/error/reset, 200% text zoom (no horizontal overflow), monochrome and accessibility-tree snapshot. These are automated/visual checks, not assistive-technology certification. No decorative animation/audio/flashing. |
| A3/A9/A10 | Stable polite transition-only status; input acknowledgement is outside live regions. Contrast calculation in `evidence/contrast.json`: text pairs ≥7.28:1; border surface ≥4.37:1; focus surface ≥12.77:1. Screen-reader announcement behavior still needs an available human/browser pair. |
| N2 | `evidence/performance.json`: 20 desktop +20 phone-emulated Chromium cold contexts, cache disabled, 10Mbps down/1Mbps up/100ms CDP latency, no CPU throttle. 40/40 met dashboard≤3s and ready≤2s. Max desktop 321/254ms; phone 297/229ms. Built total 21,556 raw bytes / 8,840 gzip bytes, under 1MiB even without compression. Lab localhost evidence, not deployed performance. |
| N3 input / addendum A6–A7 | 100 inputs per viewport: 25 arrows,25 WASD,50 pointer/tap; deterministic safe board through ordinary inputs/200ms ticks, no production setter. Desktop 95/100 screenshot-return upper bounds≤100ms; phone 100/100. All slow samples retained. Raw event and capture/return times in performance.json, 200 visible frames in the task attachment `input-frames.zip`. Screenshot receipt bounds the already-visible matching direction/sequence conservatively; no rAF-only paint claim. |
| S6 / N3 duration | Ten-minute deterministic ordinary-input session and 100-interval distribution are recorded separately when the run completes. |
| N6 | No runtime dependency, third-party assets, analytics or score uploads. `evidence/dependencies.json` records exact dependency URLs/licenses; npm audit returned zero reported vulnerabilities on 2026-12-16. Original CSS/Canvas/system fonts; no product license invented. Host-log policy/HTTPS headers remain preproduction decisions. |
| N7 / T9 | Pinned tools/lockfile; fresh npm ci passes; lint/type/unit/build checked. Read-only public-repository CI tests built Chromium and Firefox. CEO must coordinate independent QA/Architect review and authorized integration. |

## Known gaps and limits

Firefox downloaded successfully but cannot launch inside this runner: headless startup reports “Could not find profile folder,” including with a workspace-local TMPDIR. Its tests have **no product verdict locally**. CI must run the required Firefox suite on the standard Linux runner; a Firefox failure remains blocking until resolved.

Physical devices, Safari and a screen-reader/browser pair are unavailable here. Browser automation/tree snapshots do not establish screen-reader announcements or physical touch certification. Not every failure-injection permutation in A7/V1 is exhaustively implemented: tests cover representative partial acquisition, exception, deadline and late-work paths; independent QA should assess residual coverage. The separate controlled-win unit fixture proves rules, while a browser-controlled win journey remains a QA gap. No external staging/rollback rehearsal, product acceptance, production approval, host connection, deployment or live observation has occurred. N4/N5 remain deferred/unachieved.

CI status and independent review are separate evidence and must be verified on the exact PR head before authorized merge. Known gaps are disclosed for review, not silently waived.
