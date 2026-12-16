export type Direction = "up" | "right" | "down" | "left";
export type Cell = Readonly<{ x: number; y: number }>;
export type Reason = "manual" | "blur" | "hidden" | "resize" | "stall";
export type State = Readonly<{
  status: "ready" | "running" | "paused" | "lost" | "won";
  snake: readonly Cell[];
  direction: Direction;
  queue: readonly Direction[];
  food: Cell | null;
  score: number;
  pauseReason: Reason | null;
}>;
export type Random = () => number;
const vectors: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};
export const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
export function foodFor(snake: readonly Cell[], random: Random): Cell | null {
  const free: Cell[] = [];
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++)
      if (!snake.some((c) => same(c, { x, y }))) free.push({ x, y });
  if (!free.length) return null;
  const r = random();
  if (!Number.isFinite(r) || r < 0 || r >= 1)
    throw new Error("Invalid random source");
  return free[Math.floor(r * free.length)];
}
export function createReady(random: Random): State {
  const snake = [
    { x: 8, y: 8 },
    { x: 7, y: 8 },
    { x: 6, y: 8 },
  ];
  return {
    status: "ready",
    snake,
    direction: "right",
    queue: [],
    food: foodFor(snake, random),
    score: 0,
    pauseReason: null,
  };
}
export function enqueue(s: State, d: Direction): State {
  if (s.status !== "running" || s.queue.length >= 2) return s;
  const prev = s.queue.at(-1) ?? s.direction;
  if (
    d === prev ||
    (vectors[d].x + vectors[prev].x === 0 &&
      vectors[d].y + vectors[prev].y === 0)
  )
    return s;
  return { ...s, queue: [...s.queue, d] };
}
export const start = (s: State): State =>
  s.status === "ready" ? { ...s, status: "running" } : s;
export const pause = (s: State, r: Reason): State =>
  s.status === "running"
    ? { ...s, status: "paused", pauseReason: r, queue: [] }
    : s;
export const resume = (s: State): State =>
  s.status === "paused" ? { ...s, status: "running", pauseReason: null } : s;
export function step(s: State, random: Random): State {
  if (s.status !== "running") return s;
  const direction = s.queue[0] ?? s.direction,
    v = vectors[direction],
    head = { x: s.snake[0].x + v.x, y: s.snake[0].y + v.y };
  const eating = s.food !== null && same(head, s.food),
    occupied = eating ? s.snake : s.snake.slice(0, -1);
  if (
    head.x < 0 ||
    head.x > 15 ||
    head.y < 0 ||
    head.y > 15 ||
    occupied.some((c) => same(c, head))
  )
    return { ...s, status: "lost", queue: [] };
  const snake = [head, ...(eating ? s.snake : s.snake.slice(0, -1))];
  const food = eating ? foodFor(snake, random) : s.food;
  return {
    ...s,
    snake,
    direction,
    queue: food === null ? [] : s.queue.slice(1),
    food,
    score: s.score + (eating ? 10 : 0),
    status: food === null ? "won" : "running",
  };
}
