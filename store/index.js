/** Factory: Redis when REDIS_URL is provided, otherwise the in-memory store. */
import { MemoryStore } from './memoryStore.js';

export async function createStore(redisUrl) {
  if (!redisUrl) {
    console.warn('[store] REDIS_URL not set → using in-memory store (single process only).');
    return new MemoryStore();
  }
  const { RedisStore } = await import('./redisStore.js'); // loaded lazily
  console.info('[store] using Redis.');
  return new RedisStore(redisUrl);
}
