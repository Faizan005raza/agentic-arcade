# Architecture

The shell owns hash navigation, one attempt, and an app-lifetime ScoreStore. The game is a separately built self-contained ES module; the build hashes its exact bytes and embeds that relative URL in the shell. The shell uses a page nonce plus monotonic attempt sequence for failed import identities. First validated successful acquisition is reused across visits and initialization retries. Every visit still gets a fresh scope and session. There are no runtime imports from the game bundle and no module-level session effects.

`engine.ts` owns immutable geometry, food enumeration, queue and score arithmetic; it has no DOM/storage/time dependency. `session.ts` translates events, draws Canvas and patches stable status/actions. `Ticker` uses a monotonic clock, generation checks, one timer and 200ms intervals; >100ms late pauses before moving. `AttemptScope` owns listeners, ResizeObserver, timers and attempt DOM before initialization starts. Reverse cleanup is idempotent and drains even after a throwing cleanup. Late helpers cannot activate on a disposed scope. The shell commits only strictly before the shared ten-second deadline and after successful initialization; no tick exists before explicit Start.

Storage is synchronous and app-owned. Failures are nonblocking; read/write/reset and unsupported-version precedence are separate from game failures. Unknown input is parsed and validated, never injected as HTML. All template HTML is developer-authored; dynamic notices use textContent.

To add another approved game, write its independent engine/session/tests, add an explicit route and catalog entry, add a separate versioned score key, and extend the build manifest. Preserve disposal and verify leaving either game removes its resources and scores remain isolated. No generic engine or second game is implemented.

## Deliberate choices

Native DOM avoids a runtime framework for one small game. Canvas keeps logical geometry fixed under responsive sizing; text status and native buttons remain outside the board. System fonts and original CSS/Canvas assets remove third-party runtime requests. Vite emits a nested-base static artifact; hash routes work without a backend. The build never turns on deployment.
