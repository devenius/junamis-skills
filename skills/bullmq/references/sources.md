# BullMQ sources and version notes

## When to load this reference

Load when a recommendation depends on a BullMQ version, an option name, a documented default or an upgrade path, or when you need to record dated evidence for a queue decision. Also load it when current documentation and the installed package disagree.

## Verified facts

| Fact | Value checked | Source |
|---|---|---|
| Latest JS release observed | `bullmq` 6.7.13, published 2026-12-06 | npm registry |
| Default backend | Redis 6.2 or newer; Valkey and Dragonfly are documented compatible | docs.bullmq.io |
| Alternative backend | PostgreSQL 13 or newer in current docs | docs.bullmq.io |
| Delivery guarantee | At-least-once; duplicate processing possible after crash or lock loss | docs.bullmq.io |
| Atomicity | Every state transition is atomic (Lua on Redis, SQL functions on PostgreSQL) | docs.bullmq.io |
| Job states | `wait`, `prioritized`, `delayed`, `active`, `waiting-children`, `completed`, `failed` | docs.bullmq.io |
| Stalled state | No persistent stalled state; a `stalled` event is emitted | docs.bullmq.io |
| `maxStalledCount` default | 1, per "Stalled jobs" | docs.bullmq.io |
| Default lock expiration | 30 seconds, per "Troubleshooting" | docs.bullmq.io |
| Default stalled check duration | 30 seconds, per "Stalled jobs" | docs.bullmq.io |
| QueueScheduler | Deprecated from BullMQ 2.0; not needed for delayed, stalled or rate-limit checks | docs.bullmq.io |
| Priority range | 1 to 2,097,151; lower number is higher priority; 0 means none | docs.bullmq.io |
| Custom job id rules | Unique per queue; no `:`; not all digits | docs.bullmq.io |
| v6 repeatable APIs | Removed; use `upsertJobScheduler` and `tz` | docs.bullmq.io |
| v6 debounce | Removed; use deduplication | docs.bullmq.io |
| v6 minimum Node.js | 14.18.0 or newer, per migration page | docs.bullmq.io |
| Worker Redis requirement | `maxRetriesPerRequest: null` with ioredis | docs.bullmq.io |
| Redis production policy | AOF preferred; `maxmemory-policy noeviction` | docs.bullmq.io |
| Cluster key placement | Hash tag in prefix or queue name | docs.bullmq.io |

The check date is when the page was read, not when the behavior shipped. The installed package and datastore contract win over public documentation.

## Version gates

| Version | Relevant behavior | Guard |
|---|---|---|
| Pre-2.0 | `QueueScheduler` required for delayed, retry and rate-limit promotion | Check for the class and keep one scheduler per queue |
| 2.x–5.x | Scheduler class not required; legacy `repeat` options exist in v5 | v5 can still hold legacy repeatable metadata |
| 5.x | Job Schedulers exist; legacy repeatable APIs still accepted | Migrate before v6 |
| 6.x | Legacy repeat APIs and `debounce` removed; `resume()` async; flow ids become UUIDs | All producers and workers must use Job Schedulers |
| Language ports | Independent versions and API names | Confirm the port's own reference, not the JS guide |
| PostgreSQL backend | Available in current docs; SQL functions and `LISTEN`/`NOTIFY` | Confirm the package version and migrations |

## Discovery commands

```bash
node -p "require('bullmq/package.json').version"
node -p "require('ioredis/package.json').version"
redis-server --version
redis-cli INFO server
redis-cli CONFIG GET maxmemory maxmemory-policy appendonly appendfsync save
```

For other runtimes, read the lockfile or package manifest with that ecosystem's tool. Record the Redis client adapter and server mode (standalone, Sentinel, Cluster, managed) as well as the BullMQ version.

## Interpreting a claim

1. Name the SDK and version: JS `bullmq`, Python `bullmq`, .NET `BullMQ`, Go `bullmq-go`, Rust, Elixir or PHP.
2. Name the backend and version: Redis server or PostgreSQL, plus the client adapter.
3. Name the queue major, because repeatable, deduplication and telemetry APIs changed.
4. Name the exact option and where it is set: queue default, job option or worker option.
5. Distinguish a documented default from a project value.
6. Mark crash, duplicate, stall and shutdown drills as **not run** when they were not executed.

## Claims to avoid

- "BullMQ guarantees exactly-once processing." It documents at-least-once.
- "A `jobId` makes the job idempotent." It only suppresses a duplicate while the job exists.
- "The failed set is a dead-letter queue with replay built in." It is a retained set; replay is manual and privileged.
- "Attempts means retries after the first run." In the documented examples, `attempts` is total attempts.
- "The scheduler fires exactly every interval." The next job is produced when the last begins processing.
- "Delayed jobs run at the exact millisecond." Promotion depends on load.
- "QueueScheduler is required." It has been deprecated since 2.0.
- "Redis eviction is fine because the queue is small." Eviction can delete jobs and locks.
- "The default retention keeps failures forever." Defaults and removal options are version- and configuration-dependent.

## Sources

- BullMQ documentation, "What is BullMQ" — https://docs.bullmq.io/ — accessed 2026-12-08.
- BullMQ documentation, "Architecture" — https://docs.bullmq.io/guide/architecture — accessed 2026-12-08.
- BullMQ documentation, "Stalled jobs" — https://docs.bullmq.io/guide/workers/stalled-jobs — accessed 2026-12-08.
- BullMQ documentation, "Troubleshooting" — https://docs.bullmq.io/guide/troubleshooting — accessed 2026-12-08.
- BullMQ documentation, "Job Ids" — https://docs.bullmq.io/guide/jobs/job-ids — accessed 2026-12-08.
- BullMQ documentation, "Job Schedulers" — https://docs.bullmq.io/guide/job-schedulers/ — accessed 2026-12-08.
- BullMQ documentation, "Migrate from v5 to v6" — https://docs.bullmq.io/guide/migrations/migrate-from-v5-to-v6 — accessed 2026-12-08.
- BullMQ documentation, "Going to production" — https://docs.bullmq.io/guide/going-to-production — accessed 2026-12-08.
- npm registry, `bullmq` package metadata — https://registry.npmjs.org/bullmq — accessed 2026-12-08.
- Redis documentation, "Redis persistence" — https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ — accessed 2026-12-08.
- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-08.
