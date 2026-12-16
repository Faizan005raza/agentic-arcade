import { describe, it, expect, vi } from "vitest";
import * as e from "../../src/games/snake/engine";
import { ScoreStore, SCORE_KEY } from "../../src/platform/scores";
import { AttemptScope } from "../../src/platform/scope";
import { Ticker, type Clock } from "../../src/platform/ticker";
const ready = () => e.createReady(() => 0);
const running = () => e.start(ready());
describe("Snake rules S1–S4/S7", () => {
  it("starts static with exact geometry and enumerated free food", () => {
    const s = ready();
    expect(s.snake).toEqual([
      { x: 8, y: 8 },
      { x: 7, y: 8 },
      { x: 6, y: 8 },
    ]);
    expect(s.food).toEqual({ x: 0, y: 0 });
    expect(e.step(s, () => 0)).toBe(s);
    expect(e.foodFor(s.snake, () => 0.9999)).toEqual({ x: 15, y: 15 });
  });
  it("validates two queued intents against their predecessor", () => {
    let s = running();
    expect(e.enqueue(s, "left")).toBe(s);
    expect(e.enqueue(s, "right")).toBe(s);
    s = e.enqueue(s, "up");
    expect(e.enqueue(s, "down")).toBe(s);
    s = e.enqueue(s, "left");
    expect(e.enqueue(s, "down")).toBe(s);
    s = e.step(s, () => 0);
    expect(s.direction).toBe("up");
    expect(e.step(s, () => 0).direction).toBe("left");
    expect(e.pause(s, "manual").queue).toEqual([]);
  });
  it.each([
    { x: 15, y: 8, d: "right" },
    { x: 0, y: 8, d: "left" },
    { x: 8, y: 0, d: "up" },
    { x: 8, y: 15, d: "down" },
  ] as const)(
    "keeps the last valid board on $d wall collision",
    ({ x, y, d }) => {
      const s = { ...running(), snake: [{ x, y }], direction: d };
      const lost = e.step(s, () => 0);
      expect(lost.status).toBe("lost");
      expect(lost.snake).toBe(s.snake);
      expect(lost.score).toBe(0);
      expect(e.enqueue(lost, "up")).toBe(lost);
    },
  );
  it("allows the vacating tail but rejects other body and eating tail collisions", () => {
    const s = {
      ...running(),
      snake: [
        { x: 1, y: 1 },
        { x: 1, y: 2 },
        { x: 0, y: 2 },
        { x: 0, y: 1 },
      ],
      direction: "left" as const,
      food: { x: 15, y: 15 },
    };
    expect(e.step(s, () => 0).status).toBe("running");
    expect(e.step({ ...s, food: { x: 0, y: 1 } }, () => 0).status).toBe("lost");
    expect(e.step({ ...s, direction: "down" }, () => 0).status).toBe("lost");
  });
  it("increments first and sixth food atomically without ending", () => {
    let s = running();
    for (let i = 1; i <= 6; i++) {
      s = e.step(
        { ...s, food: { x: s.snake[0].x + 1, y: s.snake[0].y } },
        () => 0,
      );
      expect(s.score).toBe(i * 10);
      expect(s.snake).toHaveLength(3 + i);
      expect(s.status).toBe("running");
    }
  });
  it("wins with 2530 and no food/queue on last free cell", () => {
    const cells = [];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) if (x !== 1 || y !== 0) cells.push({ x, y });
    const s = { ...running(), snake: cells, food: { x: 1, y: 0 }, score: 2520 };
    const win = e.step(s, () => 0);
    expect(win.status).toBe("won");
    expect(win.score).toBe(2530);
    expect(win.snake).toHaveLength(256);
    expect(win.food).toBeNull();
    expect(win.queue).toEqual([]);
    expect(e.step(win, () => 0)).toBe(win);
  });
  it("maintains occupancy and arithmetic across deterministic play", () => {
    let seed = 7;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let game = 0; game < 100; game++) {
      let s = e.start(e.createReady(rng));
      for (let i = 0; i < 300 && s.status === "running"; i++) {
        s = e.enqueue(
          s,
          (["up", "right", "down", "left"] as const)[Math.floor(rng() * 4)],
        );
        s = e.step(s, rng);
        expect(new Set(s.snake.map((c) => `${c.x},${c.y}`)).size).toBe(
          s.snake.length,
        );
        expect(s.score).toBe((s.snake.length - 3) * 10);
        expect(s.snake.some((c) => s.food && e.same(c, s.food))).toBe(false);
      }
    }
  });
});
function storage(initial: string | null = null) {
  let value = initial;
  return {
    getItem: vi.fn(() => value),
    setItem: vi.fn((_k: string, v: string) => {
      value = v;
    }),
    removeItem: vi.fn(() => {
      value = null;
    }),
  };
}
describe("P1–P6 score precedence", () => {
  it.each([
    "null",
    "{}",
    "bad",
    '{"version":1,"bestScore":11}',
    '{"version":1,"bestScore":2540}',
  ])("falls back from invalid %s", (v) => {
    const store = new ScoreStore(() => storage(v));
    expect(store.getSnapshot().bestScore).toBe(0);
    expect(store.getSnapshot().notice).toContain("unavailable");
  });
  it("preserves an unknown schema until explicit reset", () => {
    const port = storage('{"version":2,"bestScore":900}'),
      s = new ScoreStore(() => port);
    s.observe(20);
    expect(port.setItem).not.toHaveBeenCalled();
    expect(s.getSnapshot().bestScore).toBe(20);
    s.reset(10);
    expect(port.removeItem).toHaveBeenCalledWith(SCORE_KEY);
    expect(JSON.parse(port.getItem()!).bestScore).toBe(10);
  });
  it("rereads max and never lowers valid persisted best on ordinary observe", () => {
    const port = storage(),
      s = new ScoreStore(() => port);
    port.setItem(SCORE_KEY, '{"version":1,"bestScore":120}');
    expect(s.observe(10).bestScore).toBe(120);
    expect(JSON.parse(port.getItem()!).bestScore).toBe(120);
    s.reset(20);
    expect(s.getSnapshot().bestScore).toBe(20);
  });
  it("protects unknown versions discovered on reread", () => {
    const port = storage(),
      s = new ScoreStore(() => port);
    port.setItem(SCORE_KEY, '{"version":8}');
    port.setItem.mockClear();
    s.observe(10);
    expect(port.setItem).not.toHaveBeenCalled();
  });
  it("keeps memory on failed read/write and recovers on a later high", () => {
    const port = storage(),
      s = new ScoreStore(() => port);
    port.setItem.mockImplementationOnce(() => {
      throw Error("quota");
    });
    expect(s.observe(10).notice).toContain("could not save");
    expect(s.observe(20).notice).toBe("");
    const unavailable = new ScoreStore(() => {
      throw Error("denied");
    });
    expect(unavailable.observe(30).bestScore).toBe(30);
  });
  it("reset bypasses max, retains current and discloses failed deletion", () => {
    const port = storage('{"version":1,"bestScore":200}'),
      s = new ScoreStore(() => port);
    port.removeItem.mockImplementationOnce(() => {
      throw Error("denied");
    });
    expect(s.reset(10)).toEqual({
      bestScore: 10,
      notice: expect.stringContaining("may return"),
    });
    expect(port.setItem).toHaveBeenCalledWith(
      SCORE_KEY,
      '{"version":1,"bestScore":10}',
    );
  });
});
describe("transactional scope", () => {
  it("releases partial listeners, timers and DOM before any session returns", () => {
    vi.useFakeTimers();
    const remove = vi.fn(),
      target = new EventTarget(),
      callback = vi.fn(),
      scope = new AttemptScope(
        { remove } as unknown as HTMLElement,
        1,
        () => true,
        () => 0,
      );
    scope.listen(target, "test", callback);
    scope.timeout(callback, 10);
    scope.own(() => {
      throw Error("cleanup");
    });
    scope.dispose();
    scope.dispose();
    target.dispatchEvent(new Event("test"));
    vi.runAllTimers();
    expect(callback).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledOnce();
    expect(scope.cleanupErrors).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
    const late = vi.fn();
    scope.own(late);
    expect(late).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
  it("commits only strictly before shared deadline and while current", () => {
    let now = 9999,
      current = true;
    const scope = new AttemptScope(
      { remove: vi.fn() } as unknown as HTMLElement,
      1,
      () => current,
      () => now,
      0,
    );
    expect(scope.canCommit()).toBe(true);
    now = 10000;
    expect(scope.canCommit()).toBe(false);
    now = 10001;
    expect(scope.canCommit()).toBe(false);
    now = 1;
    current = false;
    expect(scope.canCommit()).toBe(false);
    scope.dispose();
  });
});
describe("S6 tick policy", () => {
  function setup() {
    let now = 0,
      job: (() => void) | undefined,
      delay = 0;
    const clock: Clock = {
      now: () => now,
      schedule: (fn, d) => {
        job = fn;
        delay = d;
        return fn;
      },
      cancel: () => {
        job = undefined;
      },
    };
    const move = vi.fn(),
      stall = vi.fn(),
      ticker = new Ticker(clock, move, stall);
    return {
      ticker,
      move,
      stall,
      fire: (time: number) => {
        now = time;
        const fn = job;
        job = undefined;
        fn?.();
      },
      delay: () => delay,
      job: () => job,
    };
  }
  it("waits a full interval, reschedules early callbacks and accepts exactly +100ms", () => {
    const s = setup();
    s.ticker.start();
    expect(s.delay()).toBe(200);
    s.fire(100);
    expect(s.move).not.toHaveBeenCalled();
    expect(s.delay()).toBe(100);
    s.fire(300);
    expect(s.move).toHaveBeenCalledOnce();
    expect(s.delay()).toBe(200);
  });
  it("retains timer B cancellation after stale A fires across stop/start", () => {
    let id = 0;
    const pending = new Map<number, () => void>();
    const move = vi.fn(), stall = vi.fn();
    const ticker = new Ticker({
      now: () => 0,
      schedule: (fn) => { pending.set(++id, fn); return id; },
      cancel: (handle) => { pending.delete(handle as number); },
    }, move, stall);
    ticker.start();
    const staleA = pending.get(1)!;
    ticker.stop();
    expect(pending.size).toBe(0);
    ticker.start();
    const timerB = pending.get(2);
    staleA();
    expect(pending.get(2)).toBe(timerB);
    expect(move).not.toHaveBeenCalled();
    expect(stall).not.toHaveBeenCalled();
    ticker.stop();
    expect(pending.size).toBe(0);
  });
  it("pauses at +101 without catch-up, and stale callback cannot move", () => {
    const s = setup();
    s.ticker.start();
    s.fire(301);
    expect(s.stall).toHaveBeenCalledOnce();
    expect(s.move).not.toHaveBeenCalled();
    expect(s.job()).toBeUndefined();
    s.ticker.start();
    const old = s.job();
    s.ticker.stop();
    old?.();
    expect(s.move).not.toHaveBeenCalled();
  });
});

describe("late work and observer ownership", () => {
  it("disconnects acquired observers after an acquisition failure, then isolates newer scope", () => {
    let active = 0;
    class Observer {
      constructor(_callback: ResizeObserverCallback) {
        void _callback;
      }
      observe() {
        active++;
        throw Error("partial acquisition");
      }
      disconnect() {
        active--;
      }
    }
    vi.stubGlobal("ResizeObserver", Observer);
    const old = new AttemptScope(
      { remove: vi.fn() } as unknown as HTMLElement,
      1,
      () => true,
      () => 0,
    );
    expect(() => old.observe({} as Element, () => {})).toThrow();
    expect(active).toBe(1);
    old.dispose();
    expect(active).toBe(0);
    const newerRemove = vi.fn(),
      newer = new AttemptScope(
        { remove: newerRemove } as unknown as HTMLElement,
        2,
        () => true,
        () => 0,
      );
    old.dispose();
    old.listen(new EventTarget(), "ignored", vi.fn());
    expect(newerRemove).not.toHaveBeenCalled();
    expect(newer.canCommit()).toBe(true);
    newer.dispose();
    vi.unstubAllGlobals();
  });
});
