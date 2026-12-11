import { randomUUID } from 'node:crypto';

const RELEASE_LOCK = `
if redis.call('get', KEYS[1]) == ARGV[1] then
  return redis.call('del', KEYS[1])
else
  return 0
end`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Cache-aside with a versioned namespace, TTL + jitter, single-flight rebuild
// through a short Redis lease, and explicit invalidation on write.
export function createCache(
  client,
  {
    namespace = 'cache:catalog',
    ttlMs = 30_000,
    jitterMs = 5_000,
    lockTtlMs = 2_000,
    waitAttempts = 20,
    waitMs = 25,
  } = {},
) {
  const generationKey = `${namespace}:generation`;

  async function generation() {
    return (await client.get(generationKey)) ?? '0';
  }

  async function keyFor(logicalKey) {
    return `${namespace}:v${await generation()}:${logicalKey}`;
  }

  async function store(key, value, ttl) {
    const current = await generation();
    const tracker = `${namespace}:keys:v${current}`;
    await client
      .multi()
      .set(key, value, { PX: ttl })
      .sAdd(tracker, key)
      .pExpire(tracker, ttl)
      .exec();
  }

  return {
    async getOrLoad(logicalKey, loader) {
      const key = await keyFor(logicalKey);
      const hit = await client.get(key);
      if (hit !== null) return JSON.parse(hit);

      const lockKey = `${key}:lock`;
      const token = randomUUID();
      const acquired = await client.set(lockKey, token, { NX: true, PX: lockTtlMs });

      if (!acquired) {
        for (let attempt = 0; attempt < waitAttempts; attempt += 1) {
          await sleep(waitMs);
          const value = await client.get(key);
          if (value !== null) return JSON.parse(value);
        }
        // The lease holder crashed or is slow: do the work, but never wait forever.
        return loader();
      }

      try {
        const value = await loader();
        const ttl = ttlMs + Math.floor(Math.random() * jitterMs);
        await store(key, JSON.stringify(value), ttl);
        return value;
      } finally {
        await client.eval(RELEASE_LOCK, { keys: [lockKey], arguments: [token] });
      }
    },

    async invalidate() {
      const current = await generation();
      const tracker = `${namespace}:keys:v${current}`;
      const keys = await client.sMembers(tracker);
      if (keys.length > 0) await client.del(...keys);
      await client.del(tracker);
      await client.incr(generationKey);
    },

    async ttl(logicalKey) {
      return client.pTTL(await keyFor(logicalKey));
    },
  };
}
