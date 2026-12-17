# Vercel release procedure

Status: preparation only; no hosted Vercel deployment verified.

## Configuration

Node 24.x (package requires 24.23.0), npm 11.6.4; install npm ci; build npm run build; output dist. Vercel sets VERCEL automatically: the application uses / there and /agentic-arcade/ on Pages. Hash routes require no SPA rewrite. The separately hashed Snake chunk stays relative to the document base. No runtime secrets or functions are needed.

vercel.json disables all Git-triggered deployments until the first-production gate is satisfied. Do not import through the dashboard or connect Git before confirming no automatic production build occurs. Create/link a project through the authenticated provider only after confirming Hobby entitlement, no charges, correct personal scope, and supported Node version. Do not accept a paid trial.

## Preview and approval

Deploy the feature branch with the pinned Vercel CLI 69.4.0, using an explicitly verified scope/project and preview target (never --prod). First inspect current CLI help. Record source SHA, Vercel configuration, deployment identity, build logs, dist checksums and preview URL. Inspect whether deployment protection requires login; use the approved free settings for public QA. No production alias/promotion is authorized.

CI runs lint, typecheck, units, production build and Chromium/Firefox in both Pages and Vercel path modes. It has read-only repository permissions and no deployment credentials. Git previews are not enabled yet. After tested preview and explicit production approval, enable Vercel Git deployment for feature branches while main remains disabled, verify a PR event creates preview only, and record actual settings. Enable main production automation only within the approved release action. Each PR merge needs separate approval. No secret-bearing pull_request_target workflow is used.

## Verification and recovery

Test public HTTPS and every emitted asset, dashboard, Snake load, food/score, loss, restart, return, reload and best-score persistence; keyboard and touch layouts; Chromium and Firefox; console/network failures. Check actual CSP, framing, nosniff and cache headers on the host. Local preview does not implement vercel.json headers. Retest with actual CSP.

Rehearse preview withdrawal and exact restore before asking for production approval: record prior deployment ID/artifact, withdraw the candidate preview using documented provider controls, verify access withdrawn, then restore the exact candidate and repeat smoke checks. Record exact commands after provider capabilities are known. Do not delete the project or local scores. A new deployment hostname has separate localStorage; scores from Pages do not migrate. Open tabs can retain loaded code; cache revalidation cannot force their replacement.

Production approval must bind tested source, configuration, project/scope, deployment, environment, independent QA, host-log facts and operating agreement. Named support ownership, observation duration, probes, failure thresholds and withdrawal authority are still undecided; proposed thresholds are not permission. No production deployment, promotion, main integration or merge before approval.

After approval, record production deployment ID and public URL, verify exact artifact and agreed observation. For rollback, use the verified prior deployment through provider rollback/promotion controls only with authorized withdrawal authority; verify HTTPS/assets and ordinary gameplay afterward. Keep Git source/config consistent through separately approved PRs. Until the rehearsal supplies exact IDs and verified provider commands this is a preparation procedure, not a completed rollback runbook.

Manual screen reader/browser speech: NOT RUN, deferred to USP-18. Load/capacity, monthly availability, physical devices and Safari are unverified. Engineering checks do not replace USP-21/USP-22 independent review.
