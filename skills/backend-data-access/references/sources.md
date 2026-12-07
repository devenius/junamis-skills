# Sources and version notes for backend data access

## When to load this reference

Load when a recommendation depends on the installed runtime, engine, driver, ORM or pooler: pool sizing, transaction semantics, read/write routing, migration ordering or a version-specific feature. Load it before repeating a version claim in a review or a deployment runbook.

## 1. Claim-to-source map

| Claim in the skill | Source | Caveat |
|---|---|---|
| Isolation defaults and anomalies differ by engine | PostgreSQL 19 *Transaction Isolation*; MySQL 8.4 *Transaction Isolation Levels* | Read the installed major; a default can be changed per session/role |
| Serializable/Repeatable Read transactions may need retry | PostgreSQL 19 *Transaction Isolation* | Retry policy belongs to `database-transactions` (planned) |
| A transaction holds one connection until commit | Driver/pool documentation | Pool math must count the transaction duration |
| PgBouncer has session, transaction and statement pooling | PgBouncer *Features* | Transaction pooling can break session state and some prepared statements |
| A repository mediates between domain and data mapping | Fowler, *Repository* | A pattern description, not a framework API |
| A unit of work tracks changes and resolves concurrency | Fowler, *Unit of Work* | Modern ORMs vary in nested-transaction behavior |
| A backing service is attached as a resource and should be swappable | 12factor, *IV. Backing services* | Treats the datastore as an attached resource; it does not prescribe a repository |
| Processes are stateless and share nothing | 12factor, *VI. Processes* | Session state must not live in an in-process pool or cache |
| Pool exhaustion is an overload failure, not a tuning opportunity | Google SRE *Handling Overload* | Apply the method; the numbers are environment-specific |
| Safe and idempotent methods guide retry and read routing | RFC 9110 section 9.2.2 | HTTP semantics only; they do not make a database transaction idempotent |
| Object-level authorization must be enforced at the data source | OWASP API Security Top 10 2023 API1 | Use the control as defense-in-depth enforcement; the policy decision stays at the application edge |
| Excessive data exposure and mass assignment are one property-level risk | OWASP API Security Top 10 2023 API3 | Projection and input allowlists are the mitigations |

## 2. Runtime and version gates

| Behavior | Applies to | Verify | Fallback |
|---|---|---|---|
| Module-scoped pool reuse | Long-lived Node/Java/Go service | Count connections under load; inspect construction sites | Per-request client only with a measured reason |
| Global reuse across development reload | Next.js/webpack HMR, nodemon | Reproduce a reload and count connections | A `globalThis` slot in development only |
| HTTP-based driver | Edge runtime | Check the driver's transport requirements | Move the route to a Node.js runtime |
| External pooler | Serverless or many short-lived instances | Confirm provider support and pooling mode | Small per-instance pool plus a connection limit |
| Transaction pooling compatibility | PgBouncer and similar | Test prepared statements, session settings, advisory locks | Session pooling, or remove the session dependency |
| Read replica routing | Managed database with replicas | Measure lag; reproduce a write-then-read | Primary for read-your-writes and security checks |
| Expand/contract DDL | Any live schema change | Check DDL transactionality and online DDL support | Rehearse and use a forward-repair step |

Do not state a numeric pool size, timeout or replica-lag threshold as universal. Those depend on instance count, server limit, workload and provider plan.

## 3. Repository, unit of work and ORM notes

- **Repository**: mediate between the domain and data mapping layers using a collection-like interface. The skill narrows this to intention-revealing functions returning DTOs, not a generic CRUD base class.
- **Unit of Work**: tracks objects affected by a business transaction and coordinates writes and concurrency resolution. Verify whether the installed ORM's nested callback joins the existing transaction, opens a savepoint or starts a new one; the answer changes rollback semantics.
- **ORM leakage**: lazy loading after a session closes, cyclic object graphs and automatic column exposure are implementation behaviors. They are not fixed by a naming convention; use explicit projections and DTOs.
- **Connection pool**: a pool checkout is held for the transaction duration. A pooler adds a second budget and may change session semantics. Test the real topology.

## 4. Read/write split constraints

A replica is eventually consistent. The lag is a property of the replication mechanism and load, not a fixed number. Reads that enforce authorization, balance or read-your-writes must use the primary or a proven sticky session. Reports can use replicas within a documented lag budget. Failover changes the endpoint; use the managed mechanism and rehearse it rather than pinning an IP.

## 5. Re-verification steps

1. Read the installed engine, driver, ORM and pooler versions from the running system or lockfile.
2. Open the documentation for that major, not a tutorial or the "latest" page if the project is pinned.
3. Reproduce pool behavior, transaction nesting and replica lag in a disposable environment.
4. Record effective pool values, server `max_connections`, instance count and pooler mode.
5. Run old code, expand, new code, backfill and contract against a production-like copy.
6. Record what was not exercised. Mark the claim unverified if the environment is unavailable.

## 6. Known limits

- This reference does not choose an isolation level or retry policy; use `database-transactions` (planned).
- It does not design schema, keys or constraints; use `database` and `database-modeling` (planned).
- It does not write or rehearse the migration; use `database-migrations`.
- It does not tune a query or index; use `database-performance` (planned).
- It does not define the HTTP contract or business invariant; use `api-design-rest`, `backend-http-api` and `backend-business-logic`.
- It does not size a pool without the real instance count and server limit.

## Sources

- PostgreSQL 19, *Transaction Isolation*, released 2026-11-19, accessed 2026-12-07: https://www.postgresql.org/docs/current/transaction-iso.html
- PostgreSQL 19, *Explicit Locking*, accessed 2026-12-07: https://www.postgresql.org/docs/current/explicit-locking.html
- MySQL 8.4 Reference Manual, *Transaction Isolation Levels*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html
- MySQL 8.4 Reference Manual, *InnoDB Locking and Transaction Model*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-transaction-model.html
- PgBouncer, *Features*, accessed 2026-12-07: https://www.pgbouncer.org/features.html
- Martin Fowler, *Repository*, accessed 2026-12-07: https://martinfowler.com/eaaCatalog/repository.html
- Martin Fowler, *Unit of Work*, 2003, accessed 2026-12-07: https://martinfowler.com/eaaCatalog/unitOfWork.html
- The Twelve-Factor App, *IV. Backing services* and *VI. Processes*, accessed 2026-12-07: https://12factor.net/backing-services
- Google SRE Book, *Handling Overload* and *Addressing Cascading Failures*, accessed 2026-12-07: https://sre.google/sre-book/handling-overload/
- RFC 9110, *HTTP Semantics*, June 2022, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- OWASP ASVS 5.0.0, published 2025-05-30, accessed 2026-12-07: https://owasp.org/www-project-application-security-verification-standard/
- OWASP API Security Top 10 2023, accessed 2026-12-07: https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- Martin Kleppmann, *Designing Data-Intensive Applications* (O'Reilly, 2017), chapters on replication and consistency.
