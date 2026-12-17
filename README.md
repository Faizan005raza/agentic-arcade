# Agentic Arcade

A small, responsive browser arcade with one complete game: Classic Snake. TypeScript, native DOM/CSS and Canvas, built with Vite. No account, backend, analytics, remote fonts or runtime AI.

## Fresh setup

Install Node **24.23.0** (`nvm use`) and npm **11.6.4** (`npm install -g npm@11.6.4`), then:

```sh
npm ci
npm run dev
```

Open the printed `/agentic-arcade/` URL. Production output uses that same nested base path and hash navigation; no server rewrite required.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install --with-deps chromium firefox
npm run test:e2e
npm run preview
```

Playwright tests the **built** preview, not the development server. On restricted runners use `PLAYWRIGHT_BROWSERS_PATH=.browser-cache` consistently for installation and tests. Linux browser dependencies are required. Tests must report an unavailable browser honestly; do not silently skip it.

## Play

Choose Play Snake, read the instructions, then Start. Move with arrows/WASD while gameplay has focus, or the four named direction buttons. A press queues one perpendicular turn; at most two turns wait, with one executed per tick. Repeated/same/reverse/full-queue intents are ignored. The persistent “Last accepted turn” text acknowledges accepted input immediately.

The board is 16×16. Start at (8,8), heading right, length three. Eat diamond food for +10 and one segment. Walls/body end the run; entering a tail cell vacated on the same non-eating tick is legal. Filling the board wins at 2530. Movement is one cell per 200ms; no speed increase or catch-up. Pause/P/Escape freezes play. Blur, hidden document, viewport resize and delayed ticks pause automatically. Resume is explicit. Restart returns to static Ready; Start begins a new run.

Real-time board gameplay requires vision; named keyboard/touch controls and text status do not provide an independent nonvisual mode. Paused details exposes heading, length and coordinates. No sound, flashing or decorative motion.

## Local scores

Only `agentic-arcade.snake.scores` is stored, as `{"version":1,"bestScore":10}`. Current runs are never saved. New highs save immediately; failures retain best for this visit with a notice. Unsupported versions are protected until a confirmed reset. Reset touches only this key, keeps current score, and discloses failed deletion. Ordinary writes reread/max valid stored best; tabs can race and have no live consistency guarantee. Private browsing, clearing/eviction, another origin/profile/device and browser policy may remove or separate scores. No cloud recovery.

See [architecture](docs/architecture.md), [contributing](CONTRIBUTING.md), [operations](docs/operations.md), and [candidate evidence](docs/candidate.md). Product acceptance, independent review, authorized integration and production approval are separate gates. Vercel preparation and release gates are documented in [Vercel operations](docs/vercel.md). Git deployment remains disabled pending release approval.
