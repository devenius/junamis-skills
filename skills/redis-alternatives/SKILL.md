---
name: redis-alternatives
description: "Choose or migrate between Redis-protocol engines (Valkey, Dragonfly, KeyDB, Garnet) by verifying licence, maintenance and actual command and module compatibility instead of trusting a 'Redis-compatible' claim. Use when replacing Redis, evaluating a fork, or checking whether Search, JSON, time series, vector, or RDB/AOF persistence will survive a move."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis
  category: data-persistence
  kind: capability
---

# Redis-compatible alternatives

## Purpose and activation

Own the engine decision: whether to stay on Redis, move to a fork or a different Redis-protocol server, and what must be true before cutover. The deliverable is a written decision with a licence and maintenance verdict, a per-feature compatibility checklist backed by evidence from the actual workload, and a migration and rollback plan.

Activate when the task is to:

- replace Redis because of licence, cost, support or managed-availability concerns;
- evaluate Valkey, Dragonfly, KeyDB or Garnet for a new or existing deployment;
- verify a vendor's "Redis-compatible" or "drop-in" claim for a specific application;
- assess a fork that has stopped releasing, or one whose licence changed;
- plan a migration that must preserve Search, JSON, time-series, vector, probabilistic or persistence behaviour.

## When not to use

- **Operating the current Redis server.** Use `redis-operations` for memory, eviction, persistence, replication and failover; this skill decides which engine, not how to run it.
- **Hardening Redis or a fork.** Use `redis-security` for TLS, ACLs, exposure and secret handling.
- **Key and value shape.** Use `redis-data-model`.
- **Cache policy and invalidation.** Use `redis-caching`.
- **Atomicity, Lua or Functions semantics.** Use `redis-atomicity`.
- **Query-engine syntax and index design.** Use `redis-search` for Redis Query Engine work and `search-engines` for cross-engine search selection.
- **Client library behaviour.** Use `backend-data-access` and the language skill for the driver.
- **A general database choice unrelated to Redis.** Use `database`.

## Project discovery

Establish these before comparing engines. Record each as observed, configured or assumed.

| Area | What to find |
|---|---|
| Current engine | `INFO server`: `redis_version`, `valkey_version` if present, executable name and build. Do not infer the engine from the port. |
| Modules | `MODULE LIST`; every module name and version, and which commands depend on it. |
| Command surface | The commands the application actually calls, checked with `COMMAND INFO` and the slow log, not from memory. |
| Data types | Strings, hashes, lists, sets, sorted sets, streams, JSON, time series, vector sets, probabilistic structures, and key counts per type. |
| Persistence | RDB, AOF or both, fsync policy, snapshot size, and whether a restore has ever been tested. |
| Topology | Standalone, Sentinel, Cluster or managed; shard and replica counts; client discovery. |
| Clients | Driver and version per language, cluster support, reconnect and retry behaviour. |
| Constraints | Data residency, support contract, licence obligations, upgrade window, RTO and RPO. |
| Acceptance | The workload and query set that must pass, the latency budget and the rollback deadline. |

Useful discovery commands, where the deployment allows them:

```text
INFO server
MODULE LIST
COMMAND COUNT
COMMAND INFO <command> ...
CONFIG GET maxmemory
CONFIG GET appendonly
```

`CONFIG` and `INFO` fields are often restricted on managed services. Record what the provider exposes and treat its console as authoritative for its own limits.

## Workflow

1. **State the reason for the change.** Licence, cost, performance, managed availability, support or a hard technical limit. The reason determines which evidence matters.
2. **Inventory dependencies.** Commands, modules, Lua or Functions, keyspace notifications, persistence format, replication, cluster slots and client features. Include operational scripts and dashboards, not only application code.
3. **Shortlist engines against licence and maintenance first.** A dormant or source-available engine may be disqualified before any benchmark. See [engine comparison](references/engine-comparison.md).
4. **Verify compatibility per feature, not per marketing claim.** Exercise the real commands and modules against a candidate instance; confirm module presence with `MODULE LIST` and command support with `COMMAND INFO`. See [compatibility boundaries](references/compatibility-boundaries.md).
5. **Test persistence, not just serving traffic.** Write a production-shaped dataset, save, and restore into the candidate. Compare key counts by type and spot-check values.
6. **Measure the workload.** Run the project's own read/write mix and slow queries. Vendor benchmarks are not evidence for this workload.
7. **Write the decision.** Name the chosen engine, the rejected ones with reasons, the residual gaps, and who accepts them.
8. **Plan migration and rollback.** Use the [migration playbook](references/migration-playbook.md); define cutover, the verification window and the point after which rollback is no longer possible.
9. **Cut over and verify.** Drain clients, confirm replication or dual-write status, run the acceptance set, and keep the source read-only until the rollback deadline passes.

## Where compatibility usually ends

"Redis-compatible" reliably means the RESP wire protocol and a large core-command set. It does not automatically mean:

- **Modules** - Search, JSON, time series, Bloom, vector and other module commands are separately versioned and separately implemented, and may be absent or partial.
- **Query semantics** - an `FT.SEARCH` index may rebuild but return different ordering, scoring or aggregation results.
- **Persistence** - RDB and AOF formats are not guaranteed interchangeable, and a file may load while silently missing a module's data.
- **Server internals** - `INFO` fields, `CONFIG` names, keyspace-notification classes and `COMMAND` metadata differ.
- **Cluster behaviour** - slot handling, cross-slot rules and replica semantics can differ even when the protocol matches.
- **Client assumptions** - a driver may probe commands or parse replies that only Redis-shaped servers produce.

Treat each bullet as a test to run, not a label to accept.

## Licence and maintenance

- **Valkey** is BSD-3-Clause and actively released by the Linux Foundation project; support windows are published per minor.
- **Dragonfly** is source-available under the DSAL from v2.1, not OSI open source; production use is free only within the aggregate vCPU limit stated in the licence.
- **KeyDB** is BSD-3-Clause but has not released since 2023; treat it as stalled and a security liability until its maintainers prove otherwise.
- **Garnet** is MIT and active, but its Redis feature surface must be verified per command.
- **Redis** itself is tri-licensed (RSALv2, SSPLv1 or AGPLv3) from version 8; older lines had different terms.

Licence compatibility is a legal decision for the project, not a technical checkbox. Record the exact version and licence file inspected.

## Correctness, security, performance and operations

- **Correctness.** The same command name can have different edge-case semantics. Run the application's integration suite and compare results, not only exit codes.
- **Security.** A fork with no releases for years may carry unpatched vulnerabilities. Check ACL support, TLS, default binding and the project's security policy for the installed version. Do not repeat unconfirmed CVE claims as fact.
- **Performance.** Multi-threaded engines can win on throughput and lose on latency under some workloads. Measure p50, p99 and tail latency at the real data size.
- **Operations.** Confirm backup and restore, monitoring, upgrade path, cluster tooling and managed-service support before committing. An engine that cannot be restored is not a candidate.

Mark any statement that depends on a version, module or provider as version-dependent and re-check it at the installed version.

## Failure modes and recovery

- **Assuming a module exists because the engine is "Redis-compatible".** Verify with `MODULE LIST` and a real command; fall back to a documented unsupported path.
- **Restoring an RDB that loads but loses module data.** Compare key counts by type before and after; test with the module loaded.
- **Rebuilding a search index and accepting different query results.** Diff result sets for representative queries, including sort and aggregation.
- **Reading a vendor benchmark as a guarantee.** Re-measure; record hardware, dataset and configuration.
- **Misreading the licence.** "Source available", "free tier" and "open source" are different; read the licence file for the exact version.
- **Migrating writes to a new-only data type before rollback is decided.** Rollback becomes impossible once the source cannot represent the data; set the deadline explicitly.
- **Silent client incompatibility.** Run the driver's own test suite against the candidate.

When something cannot be verified, say so, name what would verify it, and do not present the migration as safe.

## Verification and completion criteria

A migration is complete only when all of these are evidenced:

1. Every command and module in the dependency inventory is exercised on the candidate, with the result recorded.
2. A production-shaped snapshot restores into the candidate and key counts by type match the source.
3. The application acceptance suite passes with no unexplained differences.
4. p99 latency and error rate meet the stated budget under the real workload.
5. Failover or restart is tested and clients reconnect.
6. Rollback to the source is tested, or the point of no return is documented and accepted.
7. The licence and support decision is recorded with the exact version.

Report the evidence, not the intention. "It should be compatible" fails the check.

## Related first-party skills

- `redis-operations` - run and observe the chosen engine; this skill owns the fork comparison that it links.
- `redis-security` - ACLs, TLS and exposure for whichever engine is chosen.
- `redis-data-model` - data types that determine what a migration must preserve.
- `redis-caching` - cache-specific loss tolerance during cutover.
- `redis-atomicity` - Lua and Functions behaviour that may differ across engines.
- `redis-search` - Query Engine index and query details when Search is in scope.
- `search-engines` - selecting a search backend across engines.
- `database` - durable-store and backup strategy context.
- `devops-deployment` - rollout, canary and rollback mechanics.

## External recommendations

None. No external Agent Skill in `catalog/external-skills.yaml` is verified for Redis-compatible engine selection; the first-party skills above are the fallback.

## Sources

Primary sources with versions checked on 2026-12-09: Valkey releases (9.2 line), Dragonfly v2.1, KeyDB 6.3.4, Garnet 2.2.15, Redis 8.12.2. Full URLs and what each supports are in [sources](references/sources.md). Versions drift; re-check the installed release before quoting one.

## Reference map

- [engine comparison](references/engine-comparison.md) - licence, maintenance, model and fit for each engine.
- [compatibility boundaries](references/compatibility-boundaries.md) - modules, search, persistence and command verification.
- [migration playbook](references/migration-playbook.md) - cutover, verification and rollback.
- [sources](references/sources.md) - dated source register.
