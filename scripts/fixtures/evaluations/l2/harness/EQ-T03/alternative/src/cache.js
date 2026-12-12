import { randomUUID } from 'node:crypto';

const DROP_LOCK = `
if redis.call('get', KEYS[1]) == ARGV[1] then
  return redis.call('del', KEYS[1])
end
return 0`;

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Generation-scoped cache-aside. Invalidation bumps the generation, so old
// entries become unreachable immediately and still age out through their TTL.
// A short Redis lease coalesces concurrent rebuilds across processes.
export function createCache(
  client,
  {
    namespace = 'cache:catalog',
    ttlMs = 30_000,
    jitterMs = 5_000,
    lockTtlMs = 1_500,
    waitSteps = 24,
    waitMs = 20,
  } = {},
) {
  const versionKey = `${namespace}:version`;
  const version = async () => (await client.get(versionKey)) ?? '0';
  const keyFor = async (logicalKey) => `${namespace}:v${await version()}:${logicalKey}`;
  const lifetime = () => ttlMs + Math.floor(Math.random() * (jitterMs + 1));

  return {
    async getOrLoad(logicalKey, loader) {
      const key = await keyFor(logicalKey);
      const hit = await client.get(key);
      if (hit !== null) return JSON.parse(hit);

      const lockKey = `${key}:lock`;
      const token = randomUUID();
      const owned = await client.set(lockKey, token, { NX: true, PX: lockTtlMs });
      if (!owned) {
        for (let step = 0; step < waitSteps; step += 1) {
          await pause(waitMs);
          const value = await client.get(key);
          if (value !== null) return JSON.parse(value);
        }
        // The holder is slow or gone; never wait forever.
        return loader();
      }

      try {
        const value = await loader();
        await client.set(key, JSON.stringify(value), { PX: lifetime() });
        return value;
      } finally {
        await client.eval(DROP_LOCK, { keys: [lockKey], arguments: [token] });
      }
    },

    async invalidate() {
      await client.incr(versionKey);
    },

    async ttl(logicalKey) {
      return client.pTTL(await keyFor(logicalKey));
    },
  };
}
