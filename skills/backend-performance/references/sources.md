# Sources and version gates

## When to load this reference

Load this when a claim depends on a version, a flag or a date, or when you need the official page behind a rule.

## 1. Source list

All pages were opened on 2026-12-07 unless stated otherwise. Versions are the ones presented by the page at access time; the project's installed version is authoritative.

| Source | Supports | Version / date | URL |
|---|---|---|---|
| Google SRE, *Handling Overload* | Client-side throttling, criticality, load shedding | Book chapter, accessed 2026-12-07 | https://sre.google/sre-book/handling-overload/ |
| Google SRE, *Addressing Cascading Failures* | Queueing, retries, resource exhaustion, recovery | Book chapter, accessed 2026-12-07 | https://sre.google/sre-book/addressing-cascading-failures/ |
| Google SRE Workbook, *Implementing SLOs* | Percentiles, error budgets, SLO windows | Book chapter, accessed 2026-12-07 | https://sre.google/workbook/implementing-slos/ |
| Brendan Gregg, *The USE Method* | Utilisation, saturation, errors per resource | Checked 2026-12-07 | https://www.brendangregg.com/usemethod.html |
| Brendan Gregg, *Flame Graphs* | Sampled stack visualisation and its limits | Checked 2026-12-07 | https://www.brendangregg.com/flamegraphs.html |
| PostgreSQL 19, *Connections and Authentication* | `max_connections`, reserved slots, connection cost | PostgreSQL 19 docs at access; version-dependent | https://www.postgresql.org/docs/current/runtime-config-connection.html |
| PgBouncer, *Configuration* | Pool modes, `max_client_conn`, `default_pool_size` | Current docs at access; version-dependent | https://www.pgbouncer.org/config.html |
| HikariCP, *About Pool Sizing* | Pool-size heuristic and oversized-pool cost | Wiki, checked 2026-12-07 | https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing |
| Grafana k6, *Open and closed models* | Arrival rate versus concurrency; coordinated omission | k6 current docs at access | https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/ |
| Node.js, *Command-line API* | `--cpu-prof`, `--prof` and diagnostic flags | Node.js 26.14.0 at access; version-dependent | https://nodejs.org/api/cli.html |
| AWS Builders' Library, *Timeouts, retries, and backoff with jitter* | Deadline, retry and jitter guidance | Checked 2026-12-07 | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ |
| Microsoft Azure Architecture Center, *Circuit Breaker pattern* | Open/half-open/closed states and failure handling | Checked 2026-12-07 | https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker |
| IETF RFC 9110, *HTTP Semantics* | Safe and idempotent methods, 503, `Retry-After` | RFC, checked 2026-12-07 | https://www.rfc-editor.org/rfc/rfc9110.html |

## 2. Version gates to check in the project

| Claim | Check before applying |
|---|---|
| Profiler flag or sampling API | Runtime major and flag availability; Node.js flags differ across lines |
| Pool defaults and metrics names | Driver and pool version; names change between majors |
| `max_connections` behaviour and defaults | Installed PostgreSQL version and server configuration |
| Pooler mode compatibility | PgBouncer (or other pooler) version and session-scoped features in use |
| GC or event-loop metric | Runtime version, collector and instrumentation library |
| Load-tool model and latency correction | Installed tool version; open-model support may be scenario-specific |
| Timeout and retry semantics | Project policy; HTTP idempotency and any idempotency-key implementation |

Never present a default from current documentation as the project's configured value. Read the configuration.

## 3. Citing rules

- Cite the page you opened, with the access date, and name the version when the page exposes one.
- Attribute a heuristic to its source ("HikariCP's heuristic is…"), not to universal practice.
- Do not cite a benchmark or improvement number unless the project measured it or the source states the conditions. This skill contains no measured throughput or latency results.
- Mark drafts as drafts. The `Idempotency-Key` header field is an Internet-Draft, not a standard; check its current status before relying on it.
- Prefer the repository's own benchmark harness, dashboards and runbooks over external examples; record the command and commit.
- When official documentation and a blog disagree, follow the official documentation and state the discrepancy.

## 4. Discovery targets for an unfamiliar stack

1. Runtime documentation: worker/thread pools, GC, event loop, profiler and diagnostics endpoints.
2. Database and driver documentation: connection limits, pool configuration, wait metrics, transaction behaviour.
3. HTTP client documentation: keep-alive, maximum sockets, connect and response timeouts.
4. Load-tool documentation: arrival model, latency correction, thresholds and abort behaviour.
5. The project's observability stack: metric names, query language, retention and sampling.
6. The deployment platform: replica counts, resource limits, autoscaling and rollout strategy.

Record the exact versions in the report. A source list without versions cannot support a version-specific recommendation.

## Sources

The table above is the authoritative list for this skill; every row is an official page opened on 2026-12-07. Canonical entry points:

- Google SRE, *Handling Overload*: https://sre.google/sre-book/handling-overload/
- Brendan Gregg, *The USE Method*: https://www.brendangregg.com/usemethod.html
- PostgreSQL 19, *Connections and Authentication*: https://www.postgresql.org/docs/current/runtime-config-connection.html
- Grafana k6, *Open and closed models*: https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- Node.js 26.14.0, *Command-line API*: https://nodejs.org/api/cli.html
- IETF RFC 9110, *HTTP Semantics*: https://www.rfc-editor.org/rfc/rfc9110.html
