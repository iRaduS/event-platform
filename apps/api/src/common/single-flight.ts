/**
 * Concurrent loads of one key in this process share a single call. A load is forgotten once it
 * settles, so its error reaches every waiter and is never kept.
 */
export class SingleFlight {
  private readonly loading = new Map<string, Promise<unknown>>();

  run<T>(key: string, load: () => Promise<T>): Promise<T> {
    const pending = this.loading.get(key) as Promise<T> | undefined;
    if (pending) return pending;
    const started = load().finally(() => {
      this.loading.delete(key);
    });
    this.loading.set(key, started);
    return started;
  }
}
