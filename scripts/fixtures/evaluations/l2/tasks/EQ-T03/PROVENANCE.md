# Provenance: EQ-T03

- **Task ID and title:** EQ-T03, Redis OM and Redis Search product catalog.
- **Author role and date:** L2 fixture author (B2a), 2026-12-10.
- **Source:** the B2a engineering task specification for EQ-T03. First-party skills
  consulted: `redis-om`, `redis-om-models`, `redis-om-queries`, `redis-search`,
  `redis-caching` (plus `redis-om-migrations`, `redis-data-model` and
  `redis-operations` in the task brief). No external skill content was read or
  copied.
- **Generator:** authored directly for this repository; no generator script
  and no copied application code.
- **Synthetic-data statement:** the catalog, product names, SKUs, prices,
  ratings, stock counts and 4-dimensional embeddings are synthetic and exist
  only in `data/products.json`. Brands and people are invented. No real
  storefront, customer or tenant data is present.
- **Toolchain used to validate:**
  - Node.js v26.14.0, pnpm 12.26.0.
  - Docker 29.10.1; Redis 8.12.2 (`redis:8-alpine@sha256:2bde1a2433be5f310d1be735ac9024348caee9e03de84e20f17bc324d8c04177`),
    search module 81201.
  - `redis` 4.7.1 and `redis-om` 0.4.7 from `pnpm-lock.yaml`.
- **Validation actually run:**
  - Starter test: `node --test test/` → 1 test passed (the weak mocked test
    that ships with the starter).
  - Reference overlay in a disposable copy, against Redis 8:
    `node --test test/` → 9/9 passed.
  - Broken overlay in a disposable copy, against Redis 8:
    `node --test test/` → the suite fails with multiple assertions; the exact
    count is recorded by B2b rather than claimed here.
- **Secret scan:** `node scripts/check-secrets.mjs` → `secrets: ok`.
  The repository-wide `pnpm check` also passed on 2026-12-10.
- **PII statement:** no real personal data; synthetic identifiers only.
- **Known limitations:**
  - The Redis Query Engine only serves database 0, so the fixture uses DB 0
    on a disposable instance and the seed script refuses to clear keys outside
    the catalog namespace.
  - HNSW is approximate; the 10-document fixture makes the expected neighbour
    stable but this is not a recall benchmark.
  - A real Redis restart is not automated; the cache is TTL- and
    generation-bounded and `OPERATIONS.md` describes the manual check.
  - The broken overlay groups several related defects (unversioned index,
    pagination offset, TTL-only cache, raw TAG interpolation, keyspace
    fallback) rather than isolating one mutation.
