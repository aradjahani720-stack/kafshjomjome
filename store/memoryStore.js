/**
 * In-memory key-value store with TTL.
 * Implements the same small interface as RedisStore, so the OTP logic never
 * knows which one it is talking to.
 *
 * ⚠ Works for ONE Node process only. With PM2 cluster / multiple containers use Redis.
 *
 * Interface (all async, TTL in milliseconds):
 *   get(key) · set(key, value, ttlMs) · setNX(key, value, ttlMs) → boolean
 *   del(key) → number deleted · ttl(key) → ms left · incr(key, ttlMsIfNew) → number
 */
export class MemoryStore {
  #data = new Map();   // key -> { value, expiresAt }
  #sweeper;

  constructor() {
    // Periodically drop expired keys so memory doesn't grow forever.
    this.#sweeper = setInterval(() => this.#sweep(), 30_000);
    this.#sweeper.unref(); // don't keep the process alive just for the sweeper
  }

  /** Return the live entry or null (and lazily delete it if expired). */
  #live(key) {
    const entry = this.#data.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.#data.delete(key);
      return null;
    }
    return entry;
  }

  #sweep() {
    for (const key of this.#data.keys()) this.#live(key);
  }

  async get(key) {
    return this.#live(key)?.value ?? null;
  }

  async set(key, value, ttlMs) {
    this.#data.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  /** "Set if Not eXists" – the atomic primitive behind our rate limiter. */
  async setNX(key, value, ttlMs) {
    if (this.#live(key)) return false;
    await this.set(key, value, ttlMs);
    return true;
  }

  async del(key) {
    const existed = Boolean(this.#live(key));
    this.#data.delete(key);
    return existed ? 1 : 0;
  }

  async ttl(key) {
    const entry = this.#live(key);
    return entry ? entry.expiresAt - Date.now() : 0;
  }

  /** Atomic increment (single-threaded JS makes this safe). Keeps the existing TTL. */
  async incr(key, ttlMsIfNew) {
    const entry = this.#live(key);
    if (!entry) {
      await this.set(key, 1, ttlMsIfNew);
      return 1;
    }
    entry.value = Number(entry.value) + 1;
    return entry.value;
  }

  async close() {
    clearInterval(this.#sweeper);
    this.#data.clear();
  }
}
