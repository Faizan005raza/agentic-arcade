export const SCORE_KEY = "agentic-arcade.snake.scores";
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
export type ScoreSnapshot = Readonly<{ bestScore: number; notice: string }>;
type Parsed =
  | { kind: "valid"; best: number }
  | { kind: "invalid" | "protected" };
function parse(raw: string | null): Parsed {
  if (raw === null) return { kind: "valid", best: 0 };
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return { kind: "invalid" };
    const o = v as Record<string, unknown>;
    if ("version" in o && o.version !== 1) return { kind: "protected" };
    if (
      o.version === 1 &&
      Number.isInteger(o.bestScore) &&
      Number(o.bestScore) >= 0 &&
      Number(o.bestScore) <= 2530 &&
      Number(o.bestScore) % 10 === 0
    )
      return { kind: "valid", best: Number(o.bestScore) };
  } catch {
    /* untrusted record */
  }
  return { kind: "invalid" };
}
export class ScoreStore {
  private best = 0;
  private protected = false;
  private notice = "";
  constructor(private storage: () => StoragePort) {
    try {
      const p = parse(storage().getItem(SCORE_KEY));
      if (p.kind === "valid") this.best = p.best;
      else {
        this.protected = p.kind === "protected";
        this.notice = this.protected
          ? "Saved best uses an unsupported version; protected until you reset."
          : "Saved best unavailable; scores work for this visit.";
      }
    } catch {
      this.notice = "Saved best unavailable; scores work for this visit.";
    }
  }
  getSnapshot = (): ScoreSnapshot => ({
    bestScore: this.best,
    notice: this.notice,
  });
  observe(score: number): ScoreSnapshot {
    if (score <= this.best) return this.getSnapshot();
    this.best = score;
    if (this.protected) return this.getSnapshot();
    try {
      const storage = this.storage(),
        p = parse(storage.getItem(SCORE_KEY));
      if (p.kind === "protected") {
        this.protected = true;
        this.notice =
          "Saved best uses an unsupported version; protected until you reset.";
        return this.getSnapshot();
      }
      if (p.kind === "valid") this.best = Math.max(this.best, p.best);
      storage.setItem(
        SCORE_KEY,
        JSON.stringify({ version: 1, bestScore: this.best }),
      );
      this.notice = "";
    } catch {
      this.notice = "Best for this visit; could not save.";
    }
    return this.getSnapshot();
  }
  reset(score: number): ScoreSnapshot {
    this.best = score;
    this.protected = false;
    let deleted = false;
    try {
      this.storage().removeItem(SCORE_KEY);
      deleted = true;
    } catch {
      this.notice =
        "Reset for this visit; prior saved best may return on reload.";
    }
    if (deleted) this.notice = "";
    if (score > 0)
      try {
        this.storage().setItem(
          SCORE_KEY,
          JSON.stringify({ version: 1, bestScore: score }),
        );
      } catch {
        this.notice = deleted
          ? "Best for this visit; could not save."
          : "Reset for this visit; prior saved best may return on reload. Could not save current best.";
      }
    return this.getSnapshot();
  }
}
