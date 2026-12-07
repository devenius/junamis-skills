# Next.js CI, data and cache isolation

## When to load this reference

Load when setting up the test pipeline, when tests pass locally but fail in CI or in parallel, when deciding how to seed a database or isolate tenants, or when the build gate must run Next.js-specific checks. It covers data and operations, not component-test mechanics.

## 1. Test data principles

| Principle | Practice |
|---|---|
| Unique | Factories generate unique emails, slugs and IDs per test |
| Isolated | One transaction, schema, database or tenant per worker |
| Real | Real engine and real migrations, not an in-memory imitation |
| Disposable | No production dump, no shared mutable seed row |
| Deterministic | Fixed clock, timezone, locale and randomness |
| Minimal | Only the rows the case needs, created through the domain API where practical |

Never copy customer data into fixtures. If a realistic shape is needed, synthesize it and mark it as test data.

## 2. Database isolation options

| Strategy | Use when | Cost |
|---|---|---|
| Transaction per test, rollback | Single connection and no cross-connection visibility required | Fast; breaks with code that commits or uses another connection |
| Unique tenant/schema per test | Parallel workers need isolation | Cleanup job; more setup |
| Truncate between tests | Schema is small and truncation is fast | Slower; order and foreign keys matter |
| Container per worker | Full isolation and real extensions | Slow startup; good for CI shards |
| Migrations before suite | Always | Required; never create schema from model sync alone |

Apply the same migration path production uses. A test database built by pushing the schema can hide a missing migration, a backfill or a destructive change.

## 3. Factories and sessions

- Build factories on the domain API or repository where possible; raw inserts drift from validation and defaults.
- Create two tenants and two sessions for isolation tests. Assert allowed access and denied access in the same spec.
- Use the real session creation path or a documented test signer. Keep the signing key in CI secrets, never in the repository.
- Expire sessions by moving the test clock, not by sleeping.
- Clean up in `afterEach` even when the test fails; use a fixture that rolls back or truncates.

## 4. Cache isolation

Next.js caches can leak between tests and hide defects.

| Cache | Isolation approach |
|---|---|
| Data cache / fetch cache | Unique URLs or tags; reset between tests; run a separate cold/warm spec |
| Full route cache / prerender | Rebuild or use unique routes; do not assume a fresh build between tests |
| Client router cache | New browser context or explicit navigation; do not reuse a warm tab |
| Tag cache | Unique tags per test; clear or version the tag namespace |
| CDN/reverse proxy | Bypass in tests or purge deliberately; never test against production cache |

Test cold and warm reads explicitly. A suite that only reads warm data can pass while invalidation is broken. A suite that invalidates a shared tag can break parallel workers; isolate the tag namespace.

Local single-instance tests cannot prove multi-instance cache coordination. Record that limit and cover it in staging or a deployed canary.

## 5. Build and gate sequence

Run in this order, stopping at the first failure:

```bash
pnpm typecheck
pnpm lint
pnpm test          # unit and integration
pnpm build         # production build
pnpm test:e2e      # against the built server
```

Use the project's actual script names. If lint moved off `next lint` in Next.js 16, the script must call ESLint or Biome directly; otherwise the gate silently loses linting.

Additional deterministic checks:

- route compile: every route in the manifest builds;
- type generation: `next typegen` on 15.5+ before type check;
- smoke: one request per critical route against the built server;
- schema: migrations apply cleanly to an empty database and to the previous release schema;
- bundle budget: measured, not inferred from the removed `size`/`First Load JS` output in Next.js 16.

## 6. CI topology

```yaml
# Shape, not a vendor-specific file
services:
  postgres:
    image: postgres:17
    env:
      POSTGRES_PASSWORD: test
    ports: ["5432:5432"]
  redis:
    image: redis:7
    ports: ["6379:6379"]

steps:
  - install dependencies from the lockfile
  - cache the package manager and browser binaries
  - apply migrations to the test database
  - run typecheck, lint and unit/integration shards
  - build the app
  - install only the browser needed for the smoke project
  - run E2E shards against the built server
  - upload traces, videos and reports on failure
```

- Pin service image versions; a floating `latest` changes the test environment silently.
- Use a health check before tests start. A race to connect is a flake, not a product failure.
- Shard by measured timing, not alphabetically, and keep one serial project for tests that cannot run in parallel.
- Install browsers explicitly in CI; a missing browser is a setup failure, not a skipped test.
- Cache browser binaries by version, and invalidate the cache when the Playwright version changes.
- Set `CI=true` so reporters, retries and colour behaviour are explicit.

## 7. Retries, traces and failure evidence

- Retry at most once or twice, and only in CI. Read the first failure's trace before accepting a pass.
- Capture a trace on first retry, a screenshot on failure and video only where it helps. Artefacts cost storage and time.
- Name the artefact with the shard and spec so a reviewer can find it.
- A retry that passes is a flake to fix, not a green result. Record its owner and age.
- Quarantine only with an owner, a reason and a date. Never delete a failing authorization or isolation test to make the pipeline green.

## 8. Parallelism and state

| Shared state | Failure | Fix |
|---|---|---|
| One database row | Tests overwrite each other | Unique tenant or factory per test |
| One session cookie | Role leakage | Separate context or storage state |
| One cache tag | Cross-test invalidation | Namespaced tag or reset |
| One uploaded file | Overwrite or missing file | Unique path per test |
| One browser context | Cookies and storage leak | New context per test |
| Module singleton | Stale connection or config | Reset in `afterEach`; one worker per module if needed |
| Fixed port | Collision across shards | Dynamic port or per-shard port |

Run the suite in randomized order and with more workers than the default before declaring isolation fixed.

## 9. Secrets and safety

- Use CI secrets for database passwords, signing keys and third-party test credentials.
- Never print a secret in a test name, assertion message, trace or screenshot. Mask request headers in traces where supported.
- Use test-only third-party sandboxes. If a service cannot be sandboxed, mock at the HTTP boundary and record the unverified integration.
- Do not point CI at a production database, production cache or production URL.
- Rotate any secret that appears in a committed fixture, log or trace.

## 10. CI review checklist

- [ ] Migrations run before tests, from the production migration path.
- [ ] Database, cache and browser services are pinned and health-checked.
- [ ] Type check, lint, unit/integration, build and E2E run in a defined order.
- [ ] Lint still runs after the Next.js 16 `next lint` removal.
- [ ] Type generation precedes type checking on 15.5+.
- [ ] Tests are isolated by tenant, session, cache tag and file path.
- [ ] Cold and warm cache cases are deliberate.
- [ ] Shards use measured timing; serial tests are explicit.
- [ ] Traces and failure artefacts are uploaded and retained briefly.
- [ ] Flaky tests have an owner and a date.
- [ ] No production data, URL or secret is present.

## Sources

- Next.js, *Testing* (page last updated 2026-02-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/testing
- Next.js, *How to set up Playwright with Next.js* (page last updated 2026-12-02; CI and build/start; checked 2026-12-07): https://nextjs.org/docs/app/guides/testing/playwright
- Next.js, *How to upgrade to version 16* (page last updated 2026-12-04; lint, Turbopack and build output; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *Caching* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/caching
- Next.js, *Self-hosting* (page last updated 2026-12-03; multi-instance cache; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- Playwright, *Continuous Integration* (checked 2026-12-07): https://playwright.dev/docs/ci
