# Backend request-path implementation guide

## When to load this reference

Load when you must map a server request or job to the layer that owns it, choose among the ten backend children by symptom rather than by topic, order the work, or write an acceptance check that proves the change. It supplies the working tables; each child supplies its own procedure.

## Discovery commands

Run the command that matches the repository. Record the output, not the README claim.

| Fact | Evidence |
|---|---|
| Node runtime | `node --version`, `.nvmrc`, `engines` in the manifest, container base image |
| Package manager and lockfile | `pnpm --version`, `pnpm why <pkg>`, lockfile diff |
| Framework | `node -p "require('<framework>/package.json').version"` or the framework's own `--version` |
| HTTP entrypoint | `src/main.ts`, `server.ts`, `app.ts`, the `start` script, the container `CMD` |
| Worker entrypoint | Separate `worker.ts`, `procfile` entry, queue consumer bootstrap, cron definition |
| Process count | Deployment replica count, process manager config, autoscaling policy |
| Datastore | Connection string source, driver and version, pool size, migration directory |
| Queue and cache | Broker URL, consumer group, visibility timeout, cache client and key prefix |
| Configuration | `.env.example`, schema module, secret manager binding, startup validation path |
| Quality gates | CI workflow, `package.json` scripts, migration and smoke commands |

If a command cannot run because the dependency is absent, say so. Do not substitute a remembered default.

## Request-path map

Fill one row per stage for a representative **write** request. Leave the stage blank only when it truly does not exist.

| Stage | Evidence to record | Question that exposes a gap | Owner |
|---|---|---|---|
| Ingress | Host, TLS termination, proxy limits, timeout | Is the body size limit enforced before the app? | `backend-http-api` |
| Routing | Method and path to handler | Is the method safe or idempotent, and is that intended? | `backend-http-api` |
| Authentication | Principal resolution and failure status | Can an unauthenticated caller reach the handler? | `security`, `authentication` (planned) |
| Validation | Schema, coercion, unknown-field policy | Can the client set a server-owned field? | `backend-validation` |
| Authorization | Ownership or tenancy predicate | Is the check at the resource, not only at the route? | `backend-business-logic` |
| Use case | Invariants, orchestration, transaction open/commit | Can a partial write survive an exception? | `backend-business-logic` |
| Persistence | Queries, unit of work, pool acquisition | Is the transaction held across a network call? | `backend-data-access` |
| Side effects | Email, payment, publish, file write | Is a dual write possible, and is the consumer idempotent? | `backend-background-work` |
| Response | Status, headers, body allow-list, error mapping | Does the body leak an ORM entity or internal message? | `backend-http-api`, `backend-validation` |
| Telemetry | Correlation ID, log fields, metric, trace span | Can one request be followed across the job boundary? | `observability` (planned) |

Repeat for one **job** with these stages: trigger, payload contract, enqueue, delivery, lock, side effect, retry, dead-letter, replay. Mark every stage that is safe to repeat and every stage that is not.

## Symptom-to-child selection

Use the symptom the operator reports, then confirm with the request map.

| Symptom | First child | Add when | Do not mistake for |
|---|---|---|---|
| Duplicate charge or email after a timeout | `backend-business-logic` | `backend-background-work` for delivery, `backend-data-access` for the unique constraint | A frontend double-submit alone |
| Job runs twice under two replicas | `backend-background-work` | `backend-architecture` for process model | A retry-policy problem |
| Latency climbs with traffic and connections queue | `backend-performance` | `backend-data-access` for pooling, `backend-resilience` for limits | A code-level micro-optimization |
| Cascading failure after one dependency slows | `backend-resilience` | `backend-configuration` for timeout values | A validation bug |
| Service will not start in one environment | `backend-configuration` | `devops-deployment` for injection | A code defect |
| Endpoint returns wrong status or header | `backend-http-api` | `backend-validation` for error mapping | API contract design |
| Client can set `role`, `ownerId` or `price` | `backend-validation` | `backend-business-logic` for authorization | A database permission issue |
| Handler imports the ORM and the SDK directly | `backend-architecture` | `backend-data-access` for the repository seam | A formatting concern |
| Cross-tenant read through a shared cache | `backend-architecture` | `backend-data-access` for key scope | A CDN configuration alone |
| No way to prove the fix | `backend-testing` | The owning child for the scenario | "Works on my machine" |

## Sequencing matrix

| Risk | First change | Acceptance evidence | Owner |
|---|---|---|---|
| Data leak or missing authorization | Enforce the predicate at the resource | Forbidden read and write both fail | `backend-business-logic` |
| Duplicate side effect | Idempotency key plus unique constraint | Same key twice yields one effect; different payload conflicts | `backend-business-logic` |
| Lost work after commit | Transactional outbox | Kill the publisher after commit; replay delivers once | `backend-background-work` |
| Retry storm | Error classification, attempt cap, budget, jitter | Error rate does not increase retry rate beyond budget | `backend-resilience` |
| Pool exhaustion | Bound concurrency and shorten transactions | Pool wait stays under the latency budget at peak | `backend-data-access` |
| Broken deploy | Drain, readiness, rollback | In-flight requests finish; rollback restores service | `backend-resilience`, `devops-deployment` |
| Unknown performance | Baseline at the target | Same-environment before/after with percentiles | `backend-performance` |
| Unproven behavior | Characterization test | Test fails before the fix and passes after | `backend-testing` |

Do not start two changes that share a rollback unit. If a migration and a code path must ship together, state the compatibility window and the expand/contract order.

## Acceptance check patterns

Write one check per change, in the project's own harness:

- **HTTP:** assert status, body code, `Location`, `Content-Type`, `Cache-Control` and `Allow`, not only "200".
- **Authorization:** call as anonymous, wrong owner and wrong tenant; each must fail before the data call.
- **Idempotency:** one key twice, then the same key with a different payload; assert one effect and a conflict.
- **Job:** deliver the same message twice and kill the consumer mid-run; assert one side effect and a recoverable state.
- **Pool:** hold the pool at peak concurrency and assert the wait timeout fires before the request deadline.
- **Config:** start with a missing required key and assert a non-zero exit naming the key, with no secret in the output.
- **Performance:** record p50/p95/p99, throughput and error rate before and after in the same environment.
- **Migration:** run forward, run backward where supported, and query the invariant that proves the data moved.

## Handoff contract

When selecting a child, pass it:

1. the runtime, framework and entrypoint evidence;
2. the relevant request-map rows and the exact file paths;
3. the acceptance check you expect back;
4. the constraints: compatibility window, migration tolerance, freeze, rollback;
5. the concerns deliberately not in scope.

## Non-selection record

State the rejected children explicitly. A short table is enough:

| Child | Why not now | Trigger to revisit |
|---|---|---|
| `backend-performance` | No baseline or target exists | A measured regression or an SLO breach |
| `backend-architecture` | Defect is local to one handler | A second deployable or a shared-state change |

Unowned concerns are recorded, not silently dropped. If a concern is outside the task, name the owner and the condition that would bring it back.

## Sources

- The Twelve-Factor App, *Config* and *Processes*, last updated 2017. Accessed 2026-12-07.
- Google SRE, *Site Reliability Engineering*, O'Reilly, 2017 — "Handling Overload" and "Addressing Cascading Failures". Accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022. Accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. Accessed 2026-12-07.
- OWASP ASVS 5.0.0, published 2025-05-30. Accessed 2026-12-07.
- OWASP API Security Top 10, 2023 edition. Accessed 2026-12-07.
- Node.js v26.14.0 documentation, *Process* and *Cluster*. Accessed 2026-12-07.
- PostgreSQL 19 documentation, *Connections and Authentication* and *Transaction Isolation*, published 2026-11-19. Accessed 2026-12-07.
