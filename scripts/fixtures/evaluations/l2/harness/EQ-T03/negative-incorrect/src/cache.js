// Cache-aside over Redis with TTL + jitter, explicit invalidation and
// in-process single-flight for concurrent misses.
const inflight = new Map();

export function createCache(
  client,
  { namespace = 'cache:catalog', ttlMs = 30_000, jitterMs = 5_000 } = {},
) {
  const tracked = `${namespace}:keys`;

  function lifetime() {
    return ttlMs + Math.floor(Math.random() * (jitterMs + 1));
  }

  return {
    async getOrLoad(logicalKey, loader) {
      const key = `${namespace}:${logicalKey}`;
      const hit = await client.get(key);
      if (hit !== null) return JSON.parse(hit);
      if (inflight.has(key)) return inflight.get(key);

      const pending = (async () => {
        const value = await loader();
        const ttl = lifetime();
        await client
          .multi()
          .set(key, JSON.stringify(value), { PX: ttl })
          .sAdd(tracked, key)
          .pExpire(tracked, ttl)
          .exec();
        return value;
      })().finally(() => inflight.delete(key));
      inflight.set(key, pending);
      return pending;
    },

    async invalidate() {
      const keys = await client.sMembers(tracked);
      if (keys.length > 0) await client.del(...keys);
      await client.del(tracked);
    },

    async ttl(logicalKey) {
      return client.pTTL(`${namespace}:${logicalKey}`);
    },
  };
}
