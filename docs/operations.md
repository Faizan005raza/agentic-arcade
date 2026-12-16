# Candidate and release operations

Build with pinned Node/npm and `npm ci`; run README checks. Retain the reviewed git SHA, `sha256sum dist/index.html dist/assets/*`, lockfile, logs and this evidence report. Do not rebuild a released candidate with floating dependencies. Local preview is a test environment, not deployed staging.

CI uses read-only contents permission, no deployment credentials and standard `ubuntu-24.04` runners. Repository was verified public on 2026-12-16; GitHub documents standard runners free for public repositories: https://docs.github.com/en/actions/reference/runners/github-hosted-runners . The job refuses private repositories, sets a timeout and does not upload billable artifacts. Review billing/visibility again before changing this policy. No paid runner, external load test or hosting action is configured.

Before production, CEO must obtain independent QA and technical review, user product acceptance, and explicit candidate-bound approval. Agree host eligibility/default domain, logs (categories/retention/access/location/deletion limitations), owner/support hours, escalation, monitoring samples/notification route, observation duration from deployment completion, error/performance thresholds, response deadlines and rollback executor/authority. No unresolved operating value is implied by the proposed GitHub Pages design. Do not change visibility, connect hosting or enable auto deployment.

Serve the **identical** reviewed artifact on the agreed staging origin/base path, verify dashboard → ready → Start → food/score → loss → restart → dashboard, and separately verify controlled win. Rehearse restoring a previous retained artifact with its base configuration and verify revision and journey. For the first release, agree a safe withdrawal/recovery procedure in lieu of a nonexistent known-good release. Storage v1 must remain compatible; rollback never deletes scores.

Only after explicit production go/no-go deploy that artifact, record URL/time/revision, perform live full-game smoke and monitor through the agreed window. Failure, threshold breach or missing monitoring triggers the agreed escalation/rollback; verify the restored artifact and journey. Record support handover acknowledgement. L1–L4 remain open until evidenced. Capacity/load and monthly availability targets N4/N5 are deferred and unachieved.

## Local evidence collection

After the README checks and production build, run `node scripts/artifact-manifest.mjs` to record source and artifact hashes/byte counts in `evidence/build-manifest.json`. Keep that file with the exact built output. Start `npm run preview` in a second terminal; do not rebuild or replace the served artifact during collection.

With the documented browser cache environment when needed, run `node scripts/endurance.mjs` (ten real minutes), then `node scripts/measure.mjs` (cold loads, 100 accepted inputs per viewport, real ticks). Keep the collecting process alive until it exits; a task monitor does not keep local processes running. Run these sequentially in the foreground without other browser tests competing for the reference machine. `node scripts/capture.mjs` captures visual states and the accessibility tree separately. These helpers are test tooling and introduce no production telemetry or state setter.

Input evidence uses screenshots cropped to the persistent accepted direction/sequence node. Both event receipt and the timestamp obtained after screenshot completion use the same page's monotonic clock; completion is a conservative upper bound for a frame already captured with that acknowledgement. Keep all 100 samples, including slow/uncertain samples, and the matching PNGs. It is not a DOM-commit/rAF paint claim. Compare each viewport separately with the accepted 95/100<=100ms threshold. Preserve earlier runs when changing measurement methods; a new capture cannot retroactively turn an earlier nonpass into a pass.

The recorded `sourceCommit` identifies the source checkout when evidence was collected. Documentation/test-only commits can follow; verify recorded source hashes against the final review head. Artifact hashes identify the particular build, not an assumption that an independently rebuilt bundle is byte-identical.

### Durable endurance check

The Candidate endurance workflow runs on feature-branch pushes, builds the exact head, generates its manifest, and runs `node scripts/endurance-ci.mjs` for ten minutes. It retains the result, manifest and dist as a commit-named CI artifact for 30 days, including on failure. The wrapper checks elapsed duration, page errors and the first 100 tick intervals; inspect handled pauses and all raw intervals separately before claiming stability. This is laboratory CI evidence, not deployed uptime. A running job has no verdict.
