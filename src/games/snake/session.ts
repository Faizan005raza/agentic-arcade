import * as engine from "./engine";
import type { Direction, Reason } from "./engine";
import type { AttemptScope } from "../../platform/scope";
import type { ScoreStore } from "../../platform/scores";
import { Ticker } from "../../platform/ticker";
export interface Dependencies {
  scores: ScoreStore;
  fail(error: unknown): void;
}
export async function initialize(
  root: HTMLElement,
  deps: Dependencies,
  scope: AttemptScope,
) {
  if (!scope.canCommit()) throw new Error("Expired attempt");
  let state = engine.createReady(Math.random),
    sequence = 0,
    lastNotice = "";
  root.innerHTML = `<h1>Classic Snake</h1><div class="scores"><span>Score <strong id="score">0</strong></span><span>Local best <strong id="best">0</strong></span></div><div class="game-grid"><section class="play" tabindex="0" role="group" aria-label="Snake gameplay" aria-describedby="instructions"><canvas aria-label="Snake playing board" role="img"></canvas><h2 id="state" tabindex="-1">Ready</h2><p id="accepted">Last accepted turn: —</p><div class="actions"><button id="primary">Start</button><button id="restart">Restart</button></div><div class="pad" aria-label="Direction controls"><button data-dir="up">↑ Up</button><div><button data-dir="left">← Left</button><button data-dir="down">↓ Down</button><button data-dir="right">→ Right</button></div></div><button id="details-button" hidden>Show paused board details</button><p id="details" hidden></p></section><aside id="instructions"><h2>How to play</h2><p>Eat the diamond. Grow your snake. Beat your best.</p><ul><li>Arrow keys or W/A/S/D, or direction buttons.</li><li>One cell every 200 ms. Food earns 10 points.</li><li>Walls and your body end the run. Fill all 256 cells to win.</li><li>Queue up to two turns. Accepted turns execute on subsequent ticks.</li><li>P or Escape pauses from gameplay. Resume explicitly after interruptions.</li></ul><p>Real-time play requires seeing the board. Controls and text status are accessible; there is no independent nonvisual mode.</p><h2>Your local best</h2><p>Scores stay in this browser profile and origin. Private mode, clearing data or browser policy may remove them. No cloud save or cross-device recovery. Tabs can race; the surviving saved record is read on reload.</p><button id="reset">Reset saved best</button><div id="confirm" hidden><p>Reset this game's saved best? Your current score stays.</p><button id="confirm-reset">Confirm reset</button><button id="cancel-reset">Cancel</button></div></aside></div><p id="storage"></p><p class="sr-only" id="live" role="status" aria-live="polite"></p>`;
  const get = <T extends HTMLElement>(id: string) =>
    root.querySelector<T>(`#${id}`)!;
  const play = root.querySelector<HTMLElement>(".play")!,
    canvas = root.querySelector("canvas")!,
    ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const primary = get<HTMLButtonElement>("primary"),
    status = get("state"),
    live = get("live");
  const guard = (fn: () => void) => {
    if (!scope.isCurrent()) return;
    try {
      fn();
    } catch (e) {
      deps.fail(e);
    }
  };
  const ticker = new Ticker(
    {
      now: () => performance.now(),
      schedule: (fn, delay) => scope.timeout(fn, delay),
      cancel: (h) => (h as () => void)(),
    },
    () =>
      guard(() => {
        const old = state;
        state = engine.step(state, Math.random);
        if (state.score > old.score) deps.scores.observe(state.score);
        const terminal = state.status === "lost" || state.status === "won";
        render(terminal ? `${state.status === "won" ? "You won" : "Game over"}. Final score ${state.score}.` : "");
        if (terminal) {
          ticker.stop();
          status.focus();
        }
      }),
    () => pause("stall"),
  );
  scope.own(() => ticker.stop());
  function draw() {
    const size = Math.max(
      1,
      Math.round(canvas.getBoundingClientRect().width * devicePixelRatio),
    );
    canvas.width = size;
    canvas.height = size;
    const cell = size / 16;
    ctx!.fillStyle = "#080D18";
    ctx!.fillRect(0, 0, size, size);
    ctx!.strokeStyle = "#26324a";
    ctx!.lineWidth = 1;
    for (let i = 0; i <= 16; i++) {
      ctx!.beginPath();
      ctx!.moveTo(i * cell, 0);
      ctx!.lineTo(i * cell, size);
      ctx!.stroke();
      ctx!.beginPath();
      ctx!.moveTo(0, i * cell);
      ctx!.lineTo(size, i * cell);
      ctx!.stroke();
    }
    state.snake.forEach((p, i) => {
      ctx!.fillStyle = i === 0 ? "#F3F6FC" : "#B9F56B";
      ctx!.fillRect(p.x * cell + 2, p.y * cell + 2, cell - 4, cell - 4);
      if (i === 0) {
        ctx!.fillStyle = "#080D18";
        const v = state.direction;
        const x = p.x * cell + cell / 2,
          y = p.y * cell + cell / 2;
        ctx!.font = `bold ${cell * 0.65}px system-ui`;
        ctx!.textAlign = "center";
        ctx!.textBaseline = "middle";
        ctx!.fillText({ up: "↑", right: "→", down: "↓", left: "←" }[v], x, y);
      }
    });
    if (state.food) {
      const x = (state.food.x + 0.5) * cell,
        y = (state.food.y + 0.5) * cell;
      ctx!.fillStyle = "#FFBD73";
      ctx!.beginPath();
      ctx!.moveTo(x, y - cell * 0.36);
      ctx!.lineTo(x + cell * 0.36, y);
      ctx!.lineTo(x, y + cell * 0.36);
      ctx!.lineTo(x - cell * 0.36, y);
      ctx!.closePath();
      ctx!.fill();
    }
  }
  function render(transition = "", announce = true, repeatNotice = false) {
    const scores = deps.scores.getSnapshot();
    get("score").textContent = String(state.score);
    get("best").textContent = String(scores.bestScore);
    get("storage").textContent = scores.notice;
    if (announce) {
      // Publish once per action so a synchronous transition cannot erase a new notice.
      const notice = repeatNotice || scores.notice !== lastNotice ? scores.notice : "";
      lastNotice = scores.notice;
      const message = [transition, notice].filter(Boolean).join(" ");
      if (message) live.textContent = message;
    }
    status.textContent =
      state.status === "paused"
        ? `Paused — ${state.pauseReason}`
        : (
            {
              ready: "Ready",
              running: "Running",
              lost: "Game over",
              won: "You won!",
            } as Record<string, string>
          )[state.status];
    primary.textContent =
      state.status === "running"
        ? "Pause"
        : state.status === "paused"
          ? "Resume"
          : "Start";
    primary.disabled = state.status === "lost" || state.status === "won";
    get("details-button").hidden = state.status !== "paused";
    if (state.status !== "paused") get("details").hidden = true;
    get("details").textContent =
      `Heading ${state.direction}. Length ${state.snake.length}. Head (${state.snake[0].x}, ${state.snake[0].y}). Food ${state.food ? `(${state.food.x}, ${state.food.y})` : "none"}.`;
    draw();
  }
  function pause(reason: Reason) {
    if (state.status !== "running") return;
    ticker.stop();
    state = engine.pause(state, reason);
    render(`Paused — ${reason}. Resume when ready.`);
  }
  function turn(direction: Direction) {
    const next = engine.enqueue(state, direction);
    if (next === state) return;
    state = next;
    get("accepted").textContent =
      `Last accepted turn: ${direction[0].toUpperCase() + direction.slice(1)} · input ${++sequence}`;
  }
  function bind(target: EventTarget, type: string, fn: (event: Event) => void) {
    scope.listen(target, type, (e) => guard(() => fn(e)));
  }
  bind(primary, "click", (e) => {
    if (state.status === "running") {
      pause("manual");
      return;
    }
    const next =
      state.status === "paused" ? engine.resume(state) : engine.start(state);
    if (next === state) return;
    state = next;
    render("Running.");
    ticker.start();
    if ((e as MouseEvent).detail === 0) play.focus();
  });
  bind(get("restart"), "click", () => {
    ticker.stop();
    state = engine.createReady(Math.random);
    sequence = 0;
    get("accepted").textContent = "Last accepted turn: —";
    render("Ready. Start a new run.");
    primary.focus();
  });
  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-dir]"))
    bind(button, "click", () => turn(button.dataset.dir as Direction));
  bind(play, "keydown", (event) => {
    const e = event as KeyboardEvent,
      target = e.target as HTMLElement;
    if (
      target.closest('input,textarea,select,[contenteditable="true"]') ||
      e.repeat
    )
      return;
    const direction = (
      {
        ArrowUp: "up",
        w: "up",
        ArrowRight: "right",
        d: "right",
        ArrowDown: "down",
        s: "down",
        ArrowLeft: "left",
        a: "left",
      } as Record<string, Direction>
    )[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (
      state.status === "running" &&
      (direction || e.key.toLowerCase() === "p" || e.key === "Escape")
    ) {
      e.preventDefault();
      if (direction) turn(direction);
      else pause("manual");
    }
  });
  bind(window, "blur", () => pause("blur"));
  bind(document, "visibilitychange", () => {
    if (document.hidden) pause("hidden");
  });
  let width = innerWidth,
    height = innerHeight;
  bind(window, "resize", () => {
    if (innerWidth !== width || innerHeight !== height) {
      width = innerWidth;
      height = innerHeight;
      pause("resize");
      draw();
    }
  });
  scope.observe(canvas, () => guard(draw));
  bind(get("details-button"), "click", () => {
    get("details").hidden = !get("details").hidden;
  });
  bind(get("reset"), "click", () => {
    pause("manual");
    get("confirm").hidden = false;
    get("confirm-reset").focus();
  });
  const close = () => {
    get("confirm").hidden = true;
    get("reset").focus();
  };
  bind(get("cancel-reset"), "click", close);
  bind(get("confirm-reset"), "click", () => {
    const result = deps.scores.reset(state.score);
    render(result.notice ? "" : `Saved best reset to ${result.bestScore}.`, true, true);
    close();
  });
  render("", false);
  if (!scope.canCommit()) throw new Error("Expired attempt");
  return {
    dispose: scope.dispose,
    activate: () => {
      primary.focus();
      render("Ready. Start when ready.");
    },
  };
}
