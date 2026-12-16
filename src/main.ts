import "./ui/styles.css";
import { AttemptScope } from "./platform/scope";
import { ScoreStore } from "./platform/scores";
import type { initialize } from "./games/snake/session";
declare const __SNAKE_URL__: string;
type Module = { initialize: typeof initialize };
const scores = new ScoreStore(() => localStorage),
  app = document.querySelector<HTMLElement>("#app")!;
let attemptId = 0,
  scope: AttemptScope | undefined,
  cached: Module | undefined;
const nonce = crypto.randomUUID();
app.innerHTML =
  '<header><a href="#/" class="brand">AGENTIC <span>ARCADE</span></a><span class="tag">A little focus. A new best.</span></header><main id="main"></main><footer>Built to play. No accounts. Just you and the board.</footer>';
const main = document.querySelector<HTMLElement>("#main")!;
const back = '<a class="back" href="#/">← Back to games</a>';
function dispose() {
  scope?.dispose();
  scope = undefined;
}
function launch() {
  dispose();
  const id = ++attemptId,
    root = document.createElement("div");
  root.className = "attempt";
  const current: AttemptScope = new AttemptScope(
    root,
    id,
    () => scope === current,
    () => performance.now(),
  );
  scope = current;
  main.innerHTML = `${back}<h1 id="loading" tabindex="-1">Loading Snake…</h1><p>Preparing your board.</p>`;
  main.append(root);
  main.querySelector<HTMLElement>("h1")!.focus();
  const fail = () => {
    if (!current.isCurrent()) return;
    current.dispose();
    main.innerHTML = `${back}<h1 tabindex="-1">Snake could not start</h1><p role="alert">Game stopped. Retry starts a fresh run; current progress will be lost. Your local best stays available.</p><button id="retry">Retry</button>`;
    main.querySelector<HTMLElement>("h1")!.focus();
    main
      .querySelector("#retry")!
      .addEventListener("click", launch, { once: true });
  };
  const cancel = current.timeout(fail, 10000);
  const url = import.meta.env.DEV
    ? `${import.meta.env.BASE_URL}src/games/snake/session.ts`
    : new URL(__SNAKE_URL__, document.baseURI).href;
  const code = cached
    ? Promise.resolve(cached)
    : import(/* @vite-ignore */ `${url}?attempt=${nonce}-${id}`).then(
        (module: Module) => {
          if (typeof module.initialize !== "function")
            throw new Error("Invalid game module");
          cached ??= module;
          return cached;
        },
      );
  code
    .then(async (module) => {
      if (!current.canCommit()) {
        if (current.isCurrent()) fail();
        return;
      }
      const session = await module.initialize(root, { scores, fail }, current);
      if (!current.canCommit()) {
        if (current.isCurrent()) fail();
        session.dispose();
        return;
      }
      cancel();
      main.querySelector("#loading")?.remove();
      main.querySelector("p")?.remove();
      session.activate();
    })
    .catch(fail);
}
function route() {
  dispose();
  if (location.hash === "#/games/snake") {
    launch();
    return;
  }
  if (location.hash && location.hash !== "#/") {
    main.innerHTML = `<h1 tabindex="-1">Game not found</h1><p>Choose a game from the arcade.</p>${back}`;
    main.querySelector<HTMLElement>("h1")!.focus();
    return;
  }
  const snapshot = scores.getSnapshot();
  main.innerHTML = `<section class="intro"><p class="eyebrow">YOUR NEXT HIGH SCORE STARTS HERE</p><h1>Pick a game.<br><span>Beat your best.</span></h1><p>Small games. Real challenges. Always one more try.</p></section><section aria-label="Games"><article class="card"><div class="mini" aria-hidden="true"><span>●</span><i></i><i></i><i></i><b>◆</b></div><p class="eyebrow">THE CLASSICS · 01</p><h2>Classic Snake</h2><p>Eat, grow, avoid the walls.</p><p>Arrow keys / WASD / touch</p><div class="card-bottom"><span>Local best <strong>${snapshot.bestScore}</strong></span><a class="button" id="launch" href="#/games/snake">Play Snake ↗</a></div></article></section><p id="notice"></p>`;
  main.querySelector("#notice")!.textContent = snapshot.notice;
  if (attemptId) main.querySelector<HTMLElement>("#launch")!.focus();
}
window.addEventListener("hashchange", route);
window.addEventListener("pagehide", dispose);
route();
