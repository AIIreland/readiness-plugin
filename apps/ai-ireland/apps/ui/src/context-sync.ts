/** Coalesces optional model context updates; deletion stays after an in-flight update. */
export class ContextSync {
  private pending: Record<string, unknown> | undefined;
  private syncing = false;
  private disposed = false;
  constructor(private readonly send: (value: Record<string, unknown>) => Promise<unknown>) {}
  async enqueue(value: Record<string, unknown>): Promise<void> {
    if (this.disposed) return;
    this.pending = value;
    if (this.syncing) return;
    this.syncing = true;
    try {
      while (this.pending) {
        const next = this.pending;
        this.pending = undefined;
        await this.send(next).catch(() => undefined);
      }
    } finally {
      this.syncing = false;
    }
  }
  dispose(): void {
    this.disposed = true;
    this.pending = undefined;
  }
}
