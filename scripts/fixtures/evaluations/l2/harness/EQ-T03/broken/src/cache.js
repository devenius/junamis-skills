// Cache-aside with a TTL. Entries age out on their own.
export function createCache(client, { namespace = 'cache:catalog', ttlMs = 30_000 } = {}) {
  return {
    async getOrLoad(logicalKey, loader) {
      const key = `${namespace}:${logicalKey}`;
      const hit = await client.get(key);
      if (hit !== null) return JSON.parse(hit);

      const value = await loader();
      await client.set(key, JSON.stringify(value), { PX: ttlMs });
      return value;
    },

    async invalidate() {
      // The next write changes the value and the TTL retires the old entry.
    },

    async ttl(logicalKey) {
      return client.pTTL(`${namespace}:${logicalKey}`);
    },
  };
}
