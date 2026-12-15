export class AttemptScope {
  readonly abort = new AbortController();
  readonly deadlineAt: number;
  private disposed = false;
  private cleanups = new Set<() => void>();
  readonly cleanupErrors: unknown[] = [];
  constructor(
    readonly root: HTMLElement,
    readonly attemptId: number,
    private current: () => boolean,
    private now: () => number,
    t0 = now(),
  ) {
    this.deadlineAt = t0 + 10000;
    this.own(() => root.remove());
  }
  isCurrent = () => !this.disposed && this.current();
  canCommit = () =>
    this.isCurrent() &&
    !this.abort.signal.aborted &&
    this.now() < this.deadlineAt;
  own(cleanup: () => void): () => void {
    if (this.disposed) {
      this.release(cleanup);
      return () => {};
    }
    this.cleanups.add(cleanup);
    return () => {
      this.cleanups.delete(cleanup);
    };
  }
  private release(f: () => void) {
    try {
      f();
    } catch (e) {
      this.cleanupErrors.push(e);
    }
  }
  dispose = () => {
    if (this.disposed) return;
    this.disposed = true;
    this.abort.abort();
    for (const f of [...this.cleanups].reverse()) this.release(f);
    this.cleanups.clear();
  };
  listen(target: EventTarget, type: string, fn: EventListener) {
    if (!this.isCurrent()) return;
    this.own(() => target.removeEventListener(type, fn));
    target.addEventListener(type, fn);
  }
  timeout(fn: () => void, delay: number): () => void {
    if (!this.isCurrent()) return () => {};
    let handle: ReturnType<typeof setTimeout> | undefined; // eslint-disable-line prefer-const
    const unregister = this.own(() => clearTimeout(handle));
    handle = setTimeout(() => {
      unregister();
      if (this.isCurrent()) fn();
    }, delay);
    return () => {
      clearTimeout(handle);
      unregister();
    };
  }
  observe(target: Element, fn: ResizeObserverCallback) {
    if (!this.isCurrent()) return;
    let observer: ResizeObserver | undefined; // eslint-disable-line prefer-const
    this.own(() => observer?.disconnect());
    observer = new ResizeObserver((...args) => {
      if (this.isCurrent()) fn(...args);
    });
    observer.observe(target);
  }
}
