export interface Clock {
  now(): number;
  schedule(fn: () => void, delay: number): unknown;
  cancel(handle: unknown): void;
}
export class Ticker {
  private handle: unknown;
  private generation = 0;
  private active = false;
  constructor(
    private clock: Clock,
    private move: () => void,
    private stall: () => void,
  ) {}
  start() {
    this.stop();
    this.active = true;
    this.schedule(this.clock.now() + 200, this.generation);
  }
  stop() {
    this.active = false;
    this.generation++;
    if (this.handle !== undefined) this.clock.cancel(this.handle);
    this.handle = undefined;
  }
  private schedule(due: number, generation: number) {
    this.handle = this.clock.schedule(
      () => {
        if (!this.active || generation !== this.generation) return;
        this.handle = undefined;
        const now = this.clock.now();
        if (now < due) {
          this.schedule(due, generation);
          return;
        }
        if (now - due > 100) {
          this.stop();
          this.stall();
          return;
        }
        this.move();
        if (this.active && generation === this.generation)
          this.schedule(this.clock.now() + 200, generation);
      },
      Math.max(0, due - this.clock.now()),
    );
  }
}
