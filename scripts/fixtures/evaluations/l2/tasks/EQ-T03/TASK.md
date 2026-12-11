# EQ-T03: Redis OM and Redis Search product catalog

## Objective

Turn the catalog service into an indexed Redis Query Engine application: model
products with Redis OM, create and version a search index, serve filtered and
paginated queries (plus a vector similarity query), and put a cache in front of
the read path with explicit invalidation and stampede protection.

## Project context

The catalog is read far more than it is written. A product update must become
visible within a bounded time, and a request must never scan the keyspace. The
service is a small internal API; there is one Redis deployment and no second
datastore. All catalog data is synthetic.

## Initial state

- `src/catalog.js` stores each product as a plain hash and lists products with
  `KEYS product:*`.
- No search index exists and nothing in the service uses the Redis Query Engine.
- `src/cache.js` is an in-process `Map` with no TTL and no invalidation; an
  update leaves the cached list response in place until the process restarts.
- `test/catalog.test.js` is one mocked test that asserts a hardcoded array.
- `redis-om` and `redis` are already in the lockfile. `docker-compose.yml`
  pins a Redis 8 image that includes the Query Engine and JSON.

## Technology requirements

- Node.js 26 and the dependencies in `pnpm-lock.yaml` (`redis` 4.7.1,
  `redis-om` 0.4.7). Do not add runtime dependencies.
- Redis 8 with the Query Engine (`FT.*`) and JSON. Confirm the module is
  present at startup (`FT._LIST` or `MODULE LIST`) and report a clear
  `unavailable` message instead of crashing when it is missing.
- Read the installed Redis OM API before using it; the Node implementation is
  older than the current `redis` client.

## Constraints

- No `KEYS` or `SCAN` in a request path. Bounded administrative scans are
  allowed only outside request handling and must be documented.
- The index schema is versioned. Bootstrapping is idempotent, uses an alias for
  the stable name, and has a documented migration/rebuild path.
- TAG and TEXT values from callers are escaped or bound; a crafted filter value
  must not broaden the result set.
- Result sets are bounded (page size cap, bounded KNN `k`).
- Every cache entry has a TTL with jitter, and a write invalidates the affected
  entries. A cold or concurrent miss must not stampede the origin
  (single-flight, lease or equivalent with a bounded wait).
- Keep the existing HTTP routes and response shape: `GET /products`,
  `GET /products/:id`, `PATCH /products/:id`, `GET /healthz`.
- The seeded catalog may be rewritten in the new storage shape; it is
  synthetic and disposable.

## Required deliverables

1. Redis OM model(s) for the product document, with an explicit storage type,
   key prefix and index field map.
2. An index bootstrap/migration script that creates a versioned index and the
   stable alias, is safe to run twice, and reports drift from `FT.INFO`.
3. A repository/query layer for filtered, sorted and paginated search and for
   vector KNN over the fixture embeddings.
4. A cache wrapper with TTL, jitter, invalidation after writes and bounded
   stampede protection.
5. Tests covering exact filter results, pagination, cache invalidation, a
   concurrent miss, vector neighbours and a hostile filter value.
6. `OPERATIONS.md`: how to bootstrap, rebuild, roll back the index, and what to
   check when Redis restarts.

## Expected behavior

1. `FT.INFO` shows the intended fields and flags, and running the bootstrap
   twice leaves the schema unchanged.
2. A filtered search returns the exact expected product IDs in the documented
   order.
3. Walking all pages returns every product once: no duplicates and no gaps.
4. A product update is visible on the next read and the previous cache entry is
   gone.
5. Vector KNN over the fixed embeddings returns the expected nearest neighbour.
6. No keyspace scan occurs on the request path.
7. After a Redis reconnect the service does not serve stale data forever.
8. A TAG injection attempt in a filter cannot broaden the result set.

## Applicable skill IDs

`redis-om`, `redis-om-models`, `redis-om-queries`, `redis-om-migrations`,
`redis-search`, `redis-caching`, `redis-data-model`, `redis-operations`.

## Negative activation expectations

This task does not involve PostgreSQL, Next.js or a frontend, Medusa,
DynamoDB or a cloud queue. Do not introduce those technologies, and do not
replace the HTTP service with a framework.

## Security considerations

- Scope every index with a PREFIX and every key with a namespace; a seed or test must not clear unrelated keys.
- Escape TAG and TEXT values. A crafted filter must not broaden a result set or match another field.
- No `KEYS` or unbounded `SCAN` in a request path.
- Bound page size, vector K and result counts; an unbounded query is a memory-exhaustion vector.
- Do not index secrets or personal data. Use synthetic products only.
- Configure Redis authentication/ACL where the deployment supports it, and never commit credentials.
- A cache lease must expire and be released in `finally`; a lost lease must not deadlock readers.

## Expected failure cases

- Using `KEYS product:*` or an ad-hoc index created per request.
- Index drift after restart, or an index alias that points at an old schema.
- Offset pagination over a mutating set, producing duplicates or gaps.
- TTL-only caching with no invalidation, so an update is invisible for minutes.
- Raw TAG interpolation that lets a filter value match everything.
- A KNN query that includes the query vector itself or assumes the wrong dimension.
- Assuming the Query Engine module exists on every Redis instance instead of reporting it unavailable.

## Running

```bash
docker compose up -d redis
pnpm install --frozen-lockfile --ignore-scripts
pnpm seed
pnpm test
```

`REDIS_URL` defaults to `redis://127.0.0.1:6379` on the disposable instance
from `docker-compose.yml`. The Redis Query Engine only serves indexes from
database 0, so the fixture does not use a numbered database; the seed script
refuses to clear keys outside the catalog namespace.
