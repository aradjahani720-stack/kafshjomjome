/**
 * Redis implementation of the same store interface (see memoryStore.js).
 * Each operation maps to ONE atomic Redis command, which is what makes the
 * rate limiter and the attempt counter safe across many Node processes.
 */
import Redis from 'ioredis';

export class RedisStore {
  constructor(url) {
    this.client = new Redis(url, { maxRetriesPerRequest: 2, enableOfflineQueue: false });
    this.client.on('error', (err) => console.error('[redis]', err.message));
  }

  async get(key) {
    return this.client.get(key);
  }

  async set(key, value, ttlMs) {
    await this.client.set(key, String(value), 'PX', ttlMs);
  }

  /** SET key value PX ttl NX  → 'OK' only if the key did not exist. */
  async setNX(key, value, ttlMs) {
    return (await this.client.set(key, String(value), 'PX', ttlMs, 'NX')) === 'OK';
  }

  async del(key) {
    return this.client.del(key);
  }

  async ttl(key) {
    return Math.max(await this.client.pttl(key), 0);
  }

  /** INCR is atomic; only the first increment (value 1) needs to set the expiry. */
  async incr(key, ttlMsIfNew) {
    const value = await this.client.incr(key);
    if (value === 1) await this.client.pexpire(key, ttlMsIfNew);
    return value;
  }

  async close() {
    await this.client.quit();
  }
}
