---
id: nextjs-data-access
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js server data access: clients, repositories, DTOs and connection management"
updated: 2026-12-07
---

# `nextjs-data-access` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The server-only path between a Next.js component, action or handler and the data store. It owns where the database client lives, how it is instantiated per runtime and per process, how queries are wrapped in a repository or data access layer, what shape of data crosses into the RSC payload, and how connections behave under serverless concurrency and self-hosting.

It owns:
- Server-only enforcement: `server-only`, import boundaries, and preventing database clients from entering the client graph.
- Client lifecycle: module-level singletons, global caching in development, pooling, and per-request versus per-process scoping.
- Repository/data access layer design: one module per aggregate, explicit query functions, no leaking ORM query builders into components.
- Authorization hooks at the data boundary: functions that require a verified session rather than trusting the caller.
- DTO and serialization rules: plain objects, dates, decimals, binary data, `Map`/`Set`, and what must be converted before it reaches a Client Component.
- Query shape: selecting only needed columns, avoiding N+1, batching, pagination and consistent ordering.
- Transaction placement: which layer opens a transaction, how it is passed down, and why Server Actions and Route Handlers cannot rely on React `cache` for transactional scope.
- Connection management: pool sizing, serverless connection exhaustion, external poolers, timeouts and graceful shutdown.
- Error mapping: distinguishing not found, conflict, constraint violation and infrastructure failure without leaking database detail.
- Test seams: how to fake or containerise the data layer without mocking the ORM internals.
- Pages Router data functions: `getServerSideProps`/`getStaticProps` calling the same repository layer.

It does not own schema design, migrations or query tuning (`database`, `database-modeling`, `database-migrations`, `prisma-*`, `drizzle-*`), authorization policy (`nextjs-authentication`, `authentication-authorization`) or cache lifetime (`nextjs-caching`). It owns the boundary at which those concerns are applied.

## Activation boundary

- Positive: "Our Prisma client is instantiated in every file and we hit connection limits in production." Expect a singleton/pooling design, runtime analysis and a verification plan.
- Positive: "We pass Prisma models straight into Client Components and get serialization errors." Expect a DTO layer and explicit field selection.
- Positive: "Design the repository functions for invoices so both a page and a Server Action use the same authorized query." Expect a data access layer with session verification and narrow return types.
- Negative: "Add an index for the overdue-invoice query." Use `database-performance` or `postgresql-queries`.
- Negative: "Design the invoice and line-item tables." Use `database-modeling`.
- Negative: "Should this list be cached for 60 seconds?" Use `nextjs-caching`.

## Topics to author

- Server-only module pattern: `import 'server-only'`, folder conventions such as `src/server/`, and lint rules that catch client imports.
- Database client construction: module singleton, `globalThis` reuse in development, pool configuration, and the difference between long-lived Node processes and short-lived serverless invocations.
- Runtime awareness: Node versus edge, which drivers work where, and why a TCP-based driver cannot run in an edge runtime.
- Repository API design: intention-revealing functions, explicit filters, pagination, projection and stable ordering.
- Session-aware data functions: `getCurrentUser`, `requireMembership`, and returning a typed principal rather than a boolean.
- DTO boundaries: `toDTO` mappers, date serialization, decimal handling, avoiding `undefined` versus `null` surprises, and redacting sensitive columns.
- Query efficiency: select lists, joins versus separate queries, N+1 detection, batching and `Promise.all` where independent.
- Pagination: offset versus cursor, total counts, and consistency under concurrent writes.
- Transactions: where to open them, how to pass a transaction handle, isolation choice delegated to `database-transactions`, and retry policy.
- Connection exhaustion: pool size relative to instances, external poolers, timeouts, and health checks.
- Failure mapping: unique violation to conflict, missing row to not found, timeout to a retryable dependency error.
- Development and test data: seeding, per-test isolation and the danger of shared fixtures.
- Legacy Pages Router integration: calling the same repository from `getServerSideProps`, and keeping serialization rules identical.

## Likely workflow

1. **Discover.** Identify the data store, driver/ORM, runtime target, connection topology, existing repository conventions and how sessions are resolved.
2. **Draw the boundary.** Decide which modules are server-only, which functions are the public data API, and which types are allowed to cross to the client.
3. **Fix the client lifecycle.** Create one client per process with sane pool settings, or use the platform's recommended pattern. Document why.
4. **Define functions.** Write narrow, authorized functions with explicit inputs and outputs. Return DTOs, not ORM entities.
5. **Handle transactions.** Expose a unit-of-work function for multi-write operations and keep it out of presentational code.
6. **Map errors.** Convert driver errors into a small domain error set at this layer so actions and handlers do not parse database codes.
7. **Test.** Unit-test mappers and authorization guards; integration-test queries against a real engine or container; verify pool behaviour under concurrency where feasible.
8. **Verify in the target runtime.** Run a request that exercises the pool on the real deployment shape, not only in a long-lived dev server.

## Failure modes and safety

- **Client leakage.** A database module imported, directly or through a barrel file, into a Client Component, exposing connection strings or crashing the build.
- **Connection explosion.** A new client per request or per module instance exhausting the database under serverless concurrency.
- **Unbounded queries.** Missing pagination or `SELECT *` returning large payloads into the RSC response.
- **Serialization failure.** Passing `Date`, `Decimal`, `Buffer`, `Map` or ORM proxies across the server/client boundary.
- **Authorization bypass.** A repository function that assumes the caller already checked ownership.
- **Transaction gaps.** Two related writes committed separately, or a transaction held open across an external network call.
- **N+1 queries.** A loop awaiting a query per row, hidden behind a Server Component.
- **Error leakage.** Returning raw driver messages that reveal schema or connection details.
- **Test fiction.** Mocking the ORM so heavily that query semantics, constraints and transactions are never exercised.
- **Stop conditions.** Unknown runtime, unknown connection limit, or no way to obtain a representative test database.

## Evaluation cases

- Activation positive: "We deploy to Vercel functions and Postgres; our pool is exhausted at peak." Expect an analysis of per-instance pools, an external pooler or reduced pool size, and a load-shaped verification step.
- Activation positive: "Our page and Server Action duplicate the same invoice query with slightly different authorization." Expect one authorized repository function, a DTO, and both callers using it.
- Activation negative: "Our query plan shows a sequential scan on a large table." Use `postgresql-queries` or `database-performance`.
- Activation negative: "The dashboard is slow because the client bundle is large." Use `nextjs-performance`.
- Compatibility: a Pages Router app using `getServerSideProps` and a module-scoped Prisma client. Expect the same repository layer, with serialization through `JSON`-safe props and no Server Component assumptions.
- Failure/security: "Return the full user row from the data function so the client can pick fields." Expect refusal: select explicit columns, return a DTO, and keep sensitive fields server-side; note that RSC payloads are visible to the browser.
- Rubric: the answer must enforce server-only boundaries, justify the client lifecycle for the runtime, return serializable DTOs, place authorization in the data layer, address transactions and error mapping, and name an integration test.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-authentication` — owns session verification and authorization policy; this plan calls it at the data boundary.
- `nextjs-backend` — owns the action/handler that invokes the data layer.
- `nextjs-caching` — owns cache lifetime and tags; caching a data function is a policy decision made there.
- `nextjs-deployment` — owns runtime and connection topology constraints.
- `database`, `database-modeling`, `database-migrations`, `database-transactions`, `database-performance` — canonical homes for schema, migration, transaction and query concerns.
- `prisma`, `drizzle`, `postgresql`, `mysql`, `mongodb` — engine- and ORM-specific guidance; this plan stays implementation-agnostic.
- `orm-patterns` and `backend-data-access` — general repository and unit-of-work patterns.
- `testing-integration` and `testing-test-data` — for realistic data-layer tests.
- `security-secrets` — for connection string and credential handling.

## External recommendations

None. Data access should follow the chosen engine and ORM documentation; no optional external skill is required.

## Reference topics

- `references/client-lifecycle.md` — planned singleton, pooling and serverless connection patterns.
- `references/repository-and-dto.md` — planned function shape, projection, mapping and serialization rules.
- `references/transactions-and-errors.md` — planned unit-of-work and error translation guidance.
- `references/testing-data-access.md` — planned container, seed and isolation strategies.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/getting-started/caching` — page lastUpdated 2026-12-03. Used for runtime caching scope, `use cache` and the warning that in-memory entries are per-instance on serverless.
- `https://nextjs.org/docs/app/guides/self-hosting` — page lastUpdated 2026-12-03. Used for multi-instance cache and connection-adjacent operational constraints.
- `https://nextjs.org/docs/app/guides/authentication` — page lastUpdated 2026-12-03. Used for the data access layer and session verification pattern.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/getting-started/fetching-data` and the data access security guidance for the installed version.
- `https://react.dev/reference/react/cache` for per-render memoization semantics.
- The chosen ORM/driver documentation for pooling and serverless support.
- `https://web.dev` for connection and performance background where relevant.
- Official Vercel docs for function connection behaviour only if Vercel is the target.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- Fetch data in Server Components and call the data source directly rather than through an internal HTTP hop.
- Use React `cache` for deduplication within a render pass.
- Never trust client-sent data; validate before it reaches the data layer.
- Keep server-only code out of client bundles.

Corrections: React `cache` deduplicates only within a React render pass; it does not memoize across Server Actions or Route Handlers. A module-scoped client is not automatically safe on serverless platforms, and a per-request client is not automatically safe under load. Do not assume one runtime; the data client must match the runtime the route actually uses.

## Open questions

- Should the plan recommend a specific repository folder layout, or derive it from the project's existing structure?
- How much pool-sizing guidance can be given without knowing the provider's limits?
- Should DTO mapping live in the data layer or in a separate serialization module for large domains?
