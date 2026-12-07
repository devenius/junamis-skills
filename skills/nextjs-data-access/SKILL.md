---
name: nextjs-data-access
description: "Use when the server path between a Next.js component, action or handler and its data store needs a boundary: database clients that exhaust connections, ORM models leaking into Client Components, repository queries duplicated between pages and Server Actions, transaction scope, Dates and Decimals that fail to serialize, or authorization that must live in the data layer. Covers the App Router and the data functions of the Pages Router, with version gates for Next.js 14 through 16."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js data access

## Purpose and activation

Own the server-only boundary between a Next.js render, action or route and the data store. The deliverable is a data access layer with a justified client lifecycle, narrow authorized query functions, serializable DTOs, explicit transaction placement and a small mapped error set. Components, actions and handlers call this layer; they do not build queries.

Activate when:

- A new database client is created per module or per request and production hits connection limits.
- ORM records are passed straight to Client Components and serialization fails or leaks columns.
- A page and a Server Action duplicate the same query with different authorization.
- Dates, decimals, binary data, `Map`, `Set` or driver proxies cross into the RSC payload.
- A multi-write mutation has no clear transaction owner, or a transaction spans an external call.
- Driver errors are parsed in actions and handlers instead of being translated once.
- A data-layer test mocks the ORM so heavily that constraints and transactions are never exercised.

The task belongs here when the question is **where the data client lives, what shape leaves the server, and who authorizes the read or write**. It does not belong here when the question is schema, indexing, isolation policy or cache lifetime.

## When not to use

- **Schema, keys, constraints or migrations.** Use `database-modeling` (planned), `database-migrations`, or the engine skill (`postgresql`, `mysql`, `mongodb`; planned).
- **A slow query, index or execution plan.** Use `database-performance` (planned) or the engine's query skill.
- **Isolation level, deadlock policy or retry classification.** Use `database-transactions` (planned); this skill places the transaction and calls that policy.
- **ORM-specific API behaviour.** Use `prisma`, `drizzle` or the matching ORM skill (all planned); this skill defines the wrapper around it.
- **Session verification, CSRF or authorization policy.** Use `nextjs-authentication` for the Next.js mechanics and `authentication-authorization` (planned) for policy; this skill requires the check at the data boundary.
- **Cache lifetime, tags and revalidation.** Use `nextjs-caching`; caching a data function is a policy decision made there.
- **The endpoint contract, status codes and idempotency.** Use `nextjs-backend`; that skill owns the request surface and calls this layer.
- **Runtime and connection topology constraints for a host.** Use `nextjs-deployment`; it supplies the instance and pooling facts this skill consumes.
- **Repository and unit-of-work patterns outside Next.js.** Use `orm-patterns` or `backend-data-access` (planned).

## Project discovery

Record evidence; never infer a runtime or a driver from the folder name.

| Area | Evidence to collect |
|---|---|
| Framework | Installed `next` version from `package.json` and the lockfile; App Router, Pages Router or both; `next.config` runtime settings. |
| Runtime | Where each affected route executes: Node.js, edge, serverless function, container or long-lived server. Name the deployment shape, not just "production". |
| Data store | Engine and version, driver or ORM and version, connection string source, TLS and timeout settings. Do not print credentials. |
| Client construction | Every place a client is instantiated; whether it is module-scoped, request-scoped or created inline; development HMR behaviour. |
| Existing data layer | Folder conventions, public query functions, DTO mappers, return types, whether ORM types escape, and whether `server-only` is used. |
| Sessions and authorization | How the principal is resolved, which helper is authoritative, and whether queries filter by owner or tenant. |
| Transactions | Which operations write more than one row, where the transaction opens, and whether a handle is passed explicitly. |
| Serialization | Fields that are `Date`, decimal, `BigInt`, `Buffer`, `Map`, `Set`, enum objects or ORM proxies; what Client Components actually render. |
| Query shape | Select lists, pagination, ordering, N+1 loops, batch sizes, expected row counts. |
| Tests | Test database availability, migration command, seed strategy, isolation mechanism and existing fixtures. |
| Acceptance | The observable result: bounded connections under load, no client-bundle leak, a passing integration test, a DTO that round-trips. |

### Version gates

| Installed version | Behaviour that changes the design | Discovery and fallback |
|---|---|---|
| Next.js 16 | `cookies()`, `headers()`, `draftMode()`, `params` and `searchParams` are fully async; synchronous access is removed. `PageProps`, `LayoutProps` and `RouteContext` come from `next typegen`. | Run `next --version` and inspect generated types. On 15, await the same APIs but verify the helper types exist (15.5+). On 14 and earlier, do not apply the async `params` signature. |
| Next.js 16 | `connection()` from `next/server` defers work until a request arrives; it is the supported replacement for `unstable_noStore`. | It stabilized in 15.0.0. On 14, use the project's existing dynamic-rendering mechanism and record the difference. |
| Next.js 15 | `fetch` is not cached by default and a Route Handler `GET` is not cached by default. | This changed from 14. Confirm the installed major before copying any caching example; caching belongs to `nextjs-caching`. |
| Next.js 15 | Client router cache defaults changed; a mutation may not refresh every previously visited route. | Verify navigation behaviour in the installed version; use explicit revalidation rather than assuming a stale cache entry disappears. |

Add `await connection()` before a synchronous driver query that must not run during prerendering, and before reading a `process.env` value that must be request-time rather than build-time. Do not call it as a substitute for authorization or as a cache policy.

## Workflow

1. **Discover the runtime path.** Complete the table, then trace one representative request from component or action to the driver. Separate observed facts from assumptions.
2. **Draw the server-only boundary.** Put the client, repositories, DTO mappers and session-aware guards in a server-only module. Add `import 'server-only'` at the entry module and verify the build fails if a Client Component imports it. Avoid barrel files that re-export server modules into mixed graphs.
3. **Fix the client lifecycle.** Create one client per process for a long-lived Node server, reuse it across development HMR with a `globalThis` slot, and size the pool against the real instance count. On serverless, assume many short-lived instances and prefer a small per-instance pool plus an external pooler when the provider supports it. On edge, use only a driver that speaks over HTTP; a TCP driver cannot run there.
4. **Define the repository API.** One module per aggregate with intention-revealing functions: `getInvoiceForViewer`, `listInvoices`, `createInvoice`. Inputs are explicit scalars or validated objects; outputs are DTOs. Select only needed columns, order deterministically, and paginate every unbounded list.
5. **Put authorization in the function.** Resolve the principal from the session inside the data function, filter by owner or tenant in the query, and return a typed principal rather than a boolean. A caller may pass an ID; it may not pass ownership. Use a not-found result for resources the caller cannot see.
6. **Map to DTOs before the boundary.** Convert dates to a documented string or epoch, decimals to a string or integer minor unit, binary data to a URL or explicit encoding, and collections to arrays. Redact internal columns. The RSC payload is visible to the browser, so "the client will pick fields" is not a control.
7. **Place transactions deliberately.** Expose a unit-of-work function for multi-write operations and pass the transaction handle down explicitly. Do not hold a transaction open across an email, payment or HTTP call. Do not use React `cache` as a transaction or cross-request scope.
8. **Translate errors once.** Convert driver and ORM failures into a small domain set: not found, conflict, invalid reference, retryable dependency failure, unavailable and unexpected. Keep raw detail in server logs with a correlation ID.
9. **Test at the seam.** Unit-test mappers and guards; integration-test queries, constraints and transactions against the real engine or a container. Fake the repository, not the ORM internals.
10. **Verify in the target runtime.** Exercise the pool under concurrency on the deployment shape, confirm no server module appears in the client graph, and record what was not run.

### Decision points

| Situation | Safe default | Alternative | Decide by |
|---|---|---|---|
| Long-lived Node server | One module-scoped client with a bounded pool | Per-request client only with a measured reason | Process lifetime and pool overhead |
| Serverless functions | Small pool per instance plus an external pooler | Driver with HTTP-based pooling | Provider connection limit and concurrency |
| Edge runtime | HTTP-based driver only | Move the route to Node.js | Whether the driver needs TCP |
| Read used by several components | `React.cache` around the repository call | Plain call when only one consumer exists | Deduplication within one render pass |
| Multi-write mutation | Unit-of-work with an explicit transaction handle | Compensating writes only if atomicity is not required | Whether partial state is acceptable |
| List response | Cursor pagination with stable ordering | Offset for small, stable sets | Concurrent writes and total-count needs |
| Sensitive field not rendered | Exclude it from the select list and the DTO | Column-level encryption for storage | Whether the server itself needs the value |

## Correctness, security and operations

### Correctness

- One client per process unless the runtime proves otherwise. A per-request client is not automatically safe under load, and a module client is not automatically safe on serverless.
- Repository functions are the only public data API. Do not leak query builders, ORM entities or lazy relations into components.
- A transaction is owned by one function and passed down explicitly. Two related writes must not commit separately.
- `React.cache` deduplicates within a render pass only; it does not memoize across Server Actions, Route Handlers or separate requests.
- Keep time, money and identifiers explicit. Convert at the DTO boundary rather than teaching every component the driver's types.

### Security

- Treat every data function as reachable by an untrusted caller. Authenticate and authorize inside it, not only in the page that renders the result.
- Filter ownership in the query (`where: { id, ownerId }`) rather than fetching and comparing afterwards. Return not found when revealing existence would leak.
- Select explicit columns. A `SELECT *` or full ORM record in a DTO exposes new columns automatically.
- Keep connection strings and drivers in server-only modules. Do not import them through a shared `index.ts` used by Client Components.
- The RSC payload and Server Action return values are serialized to the browser. Redact secrets, internal flags and other users' data before they cross.
- Validate and normalize IDs, filters and pagination inputs at the edge of the data layer; do not concatenate them into SQL.

### Performance

- Project only the columns the caller renders; avoid unbounded lists and `SELECT *`.
- Prefetch independent queries in parallel and batch related rows instead of awaiting a query per row.
- Use a stable ordering key with pagination; cursor pagination is usually safer than offset under writes.
- Pool size is a shared budget: instances × pool size + migrations + background workers must stay below the database limit.
- Measure with the real engine and a representative dataset. Do not quote a query improvement that was not observed.

### Operations

- Set connect, statement and idle timeouts. A hung connection is worse than a fast failure.
- Close pools on shutdown where the process owns them; verify the host's termination behaviour.
- Log the operation, duration, row count and a correlation ID, never the connection string or full row.
- For self-hosting, confirm that in-memory caches and pools are per instance; for serverless, confirm the concurrency model before sizing.
- Version-dependent advice: async request APIs, `connection()`, fetch caching and Route Handler caching differ across 14, 15 and 16. Name the minimum version and verify it.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Client leakage | Build fails on a server-only import, or a connection string appears in a client bundle | Move the module behind `server-only`, remove the barrel export, rebuild and inspect the client graph |
| Connection explosion | `too many connections` at peak, rising latency, pool wait timeouts | Reduce per-instance pool, add or configure an external pooler, cap instances, load-test the new budget |
| Serialization failure | "Only plain objects can be passed" or a `Date`/`Decimal` renders incorrectly | Map to a DTO at the data boundary; test the exact payload |
| Authorization bypass | A repository function trusts its caller or filters after fetching | Resolve the principal inside the function and include ownership in the query |
| Transaction gap | One write succeeds and the related write does not | Introduce a unit-of-work and an explicit handle; test the failure path |
| Long transaction | Locks held during an external call, timeouts and deadlocks | Move the external call outside the transaction or use an outbox/job |
| N+1 queries | Query count grows with row count | Batch or join; assert query count in an integration test |
| Unbounded response | Large payload, slow RSC stream, memory growth | Add projection and pagination; reject a missing limit |
| Error leakage | Driver text or schema names reach the browser | Translate at the data layer; log raw detail server-side |
| Test fiction | Tests pass while constraints and transactions are broken | Run integration tests against the real engine or a container |

If the runtime, connection limit or a representative test database is unknown, stop and report the missing fact. Do not recommend a pool size or singleton pattern as if it were verified.

## Verification and completion criteria

- **Build boundary:** `pnpm build` (or the project's build) succeeds, and a deliberate Client Component import of the data module fails with the expected server-only error.
- **Serialization:** a test asserts each public DTO is JSON-safe and contains no `Date`, decimal class, binary buffer, `Map`, `Set` or ORM proxy; a Client Component renders from the DTO.
- **Authorization:** tests cover the owner, a different user, an unauthenticated caller and an admin path; the repository returns not found or forbidden without leaking existence.
- **Transactions:** a forced failure between two writes leaves no partial state; retries do not duplicate rows.
- **Connections:** a concurrency test on the deployment shape stays within the configured pool and the database limit; pool wait time and errors are recorded.
- **Query shape:** representative reads have a bounded query count, explicit projection and stable pagination; the test records the count rather than guessing.
- **Integration:** migrations, constraints and representative queries run against the real engine or a disposable container, not a mocked ORM.
- **Evidence:** record the commands, versions, instance count, pool settings and anything not exercised. Never claim an unrun check passed.

Complete when the server-only boundary is enforced, the client lifecycle is justified for the runtime, every caller uses an authorized repository function, DTOs are serializable and minimal, transactions have one owner, errors are translated once, and an integration test exercises the real data path.

## Related first-party skills

Load only what the task needs. Planned skills are marked `(planned)`; when one is unavailable, apply this skill's method and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `nextjs` | Version, router or project discovery is incomplete | Family context and sequencing |
| `nextjs-backend` | The action or handler that calls this layer is being designed | Endpoint contract and HTTP semantics |
| `nextjs-authentication` | Sessions, cookies or authorization policy are unresolved | This skill enforces the check at the data boundary |
| `nextjs-caching` | Cache lifetime, tags or revalidation affect the query | Data access supplies the function; caching owns the policy |
| `nextjs-deployment` | Runtime, instance count or connection topology is the constraint | Deployment supplies the facts used for pool sizing |
| `database` | The store, schema or access path is still open | Family entry point |
| `database-migrations` | The test or production schema must change | Migrations own schema evolution |
| `database-modeling` (planned) | Tables, keys, constraints or ownership are being designed | Schema design |
| `database-transactions` (planned) | Isolation, deadlock or retry semantics dominate | Transaction policy |
| `database-performance` (planned) | A measured query or index problem exists | Query tuning |
| `prisma`, `drizzle`, `postgresql`, `mysql`, `mongodb` (planned) | Driver or ORM-specific API behaviour is the blocker | Implementation details only |
| `orm-patterns`, `backend-data-access` (planned) | Repository or unit-of-work design outside Next.js is needed | General patterns |
| `testing-integration`, `testing-test-data` (planned) | The project lacks a real-database test harness | Test level and fixtures |
| `security` | Credential handling or data exposure crosses a trust boundary | Security owns the control decision |
| `security-secrets` (planned) | Connection strings and secret storage are the problem | Secret management |

## External recommendations

None. The chosen engine and ORM documentation is authoritative for driver behaviour, and no external skill is required. First-party fallback: this skill, its references, and the engine or ORM skill only for implementation details.

## Sources

- Next.js, *Data Security* (last updated 2026-11-11) and *Fetching Data* (2026-09-01) — accessed 2026-12-07.
- Next.js, *Server and Client Components* and *Route Handlers* (2026-12-03) — accessed 2026-12-07.
- Next.js, *connection* (2026-12-01), *Upgrading: Version 16* (2026-12-04) and *Self-hosting* (2026-12-03) — accessed 2026-12-07.
- React, *cache* and *Server Components* references — accessed 2026-12-07.
- Prisma, *Connection pool* and *Transactions* documentation; node-postgres, *Pooling* — accessed 2026-12-07, as implementation examples only.
- PostgreSQL, *Transaction Isolation* (current documentation) — accessed 2026-12-07, as an engine example only.

## Reference map

| File | Load when |
|---|---|
| [Client lifecycle](references/client-lifecycle.md) | Choosing singleton, per-request or pooled clients; sizing pools; diagnosing serverless exhaustion; handling edge runtimes and shutdown |
| [Repository and DTO](references/repository-and-dto.md) | Designing query functions, authorization filters, projections, pagination and the serialization boundary |
| [Transactions and errors](references/transactions-and-errors.md) | Placing a unit of work, passing a transaction handle, retrying safely and translating driver errors |
| [Testing data access](references/testing-data-access.md) | Building real-database tests, container strategy, seed isolation and concurrency checks |
| [Sources and version notes](references/sources.md) | Confirming which Next.js, React, driver and protocol behaviour applies to the installed version |
