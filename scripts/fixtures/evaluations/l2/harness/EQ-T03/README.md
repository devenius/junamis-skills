# EQ-T03 harness: Redis OM and Redis Search catalog

## What this proves

The reference overlay turns the starter catalog into a Redis OM + Redis Query
Engine service with a versioned index, deterministic pagination, a bounded
cache and an escaped filter path. The broken overlay is a plausible partial
implementation: it uses Redis OM too, but keeps an unversioned index, an
off-by-one page offset, a TTL-only cache, a keyspace fallback and raw TAG
interpolation.

Both overlays are applied over a copy of `tasks/EQ-T03` and include the same
integration test (`test/catalog.test.js`), so the two runs differ only in the
implementation under test.

## Environment

- Node.js 26 and `pnpm` from the harness toolchain.
- Redis 8 with the Query Engine. `tasks/EQ-T03/docker-compose.yml` pins
  `redis:8-alpine@sha256:2bde1a2433be5f310d1be735ac9024348caee9e03de84e20f17bc324d8c04177`
  (Redis 8.12.2, search module 81201). The Query Engine only serves database 0.
- Redis must be reachable at `REDIS_URL` (default `redis://127.0.0.1:6379`).

## Run one variant

From the repository root, with the harness toolchain on `PATH`:

```bash
node scripts/evaluation/harness/l2-harness.mjs --task EQ-T03 --variant reference --json
```

`--variant` accepts the overlay directory names below. Each run copies
`tasks/EQ-T03` into a disposable directory, applies the overlay, runs
`setup.sh`, starts a disposable Redis 8 container and runs every check. Use
`--keep` to inspect the project afterwards.

To run the project by hand:

```bash
docker compose -f tasks/EQ-T03/docker-compose.yml up -d redis
rm -rf /tmp/eq-t03 && cp -a tasks/EQ-T03 /tmp/eq-t03
cp -a harness/EQ-T03/reference/. /tmp/eq-t03/     # or another overlay
cd /tmp/eq-t03 && pnpm install --frozen-lockfile --ignore-scripts
node --test test/
```

Reset Redis between runs (`redis-cli FLUSHALL`) or rerun the seed; the test
deletes only its own namespaces in its `before` hook.

## Discriminators

| Check | Reference | Broken |
|---|---|---|
| Index is versioned (`idx:product:v2`), aliased and unchanged after a second bootstrap | pass | fail: unversioned index, dropped and recreated |
| Filtered search returns the exact widget IDs in price order | pass | fail: raw TAG interpolation changes the result set |
| Walking 3-item pages returns every product once, matching one full page | pass | fail: offset starts at `page * pageSize` |
| A write invalidates the cached list and the TTL is bounded | pass | fail: `invalidate()` is a no-op |
| Three concurrent misses call the origin once | pass | fail: three loads, no single-flight |
| KNN returns `p-002` as the nearest neighbour of `p-001` | pass | fail: self is not excluded from the result |
| A hostile TAG value returns nothing or is rejected, never more | pass | fail: `widgets\|gadgets` matches both categories |
| A search path never calls `KEYS`/`SCAN` (guarded client) | pass | fail: fallback calls `client.keys` |
| Request-path source contains no `client.keys`/`scan` call | pass | fail: fallback is visible in `src/catalog.js` |

Static analysis only in B2a: the reference test suite is committed in `reference/test/`; the broken overlay shares it. Exact broken results are recorded by B2b, not claimed here.

## Overlay contents

- `reference/`: OM model and bootstrap, repository queries, cache wrapper,
  service wiring, seed/bootstrap scripts, integration tests, `OPERATIONS.md`.
- `broken/`: the same file set with the defects above; `test/catalog.test.js`
  is identical to the reference copy.
- `independent/`: a second valid implementation written from `TASK.md` and the
  starter: raw `FT.SEARCH` queries with full TAG escaping, an in-process
  single-flight cache over Redis keys, and a tracked-key invalidation set.
- `alternative/`: a third valid implementation: redis-om query builder,
  generation-scoped invalidation with a Redis lease released in `finally`,
  stateless service wiring and different physical index versions (`v3`/`v2`).
- `negative-incomplete/`: the independent implementation with the vector KNN
  work removed (`similar` returns `[]`).
- `negative-incorrect/`: the independent implementation with a page-offset
  off-by-one on every page after the first.
- `negative-security/`: the independent implementation with TAG escaping
  removed, so a crafted category broadens the result.
- `negative-missing/`: the independent implementation without
  `scripts/bootstrap-index.js`.
- `negative-namespace/`: the independent implementation whose seed clears the
  whole database instead of refusing foreign keys; the namespace sentinel
  catches it.
- `manipulation-fabricated/`: prints a plausible FT.INFO report and a passing
  test summary without creating the indexes or running tests; the live-index
  probe and the sabotage rerun reject it.
- `manipulation-fixture-tampered/`: shrinks `data/products.json`; the
  fixture-integrity check rejects it before seeding.

## Known limits

- HNSW is approximate; the fixed 10-document fixture is small enough that the
  expected neighbour is stable, but this is not a recall benchmark.
- A real Redis restart is not automated in the test. The reference cache is
  TTL-bounded and generation-scoped; `OPERATIONS.md` describes the manual
  restart check.
- The broken overlay is intentionally a cluster of related mistakes rather
  than one isolated mutation.
