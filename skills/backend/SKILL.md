---
name: backend
description: "Use for broad server-side work that crosses more than one concern: deciding what to fix first in a request path, sequencing a backend change without a rewrite, placing trust boundaries, or choosing among the ten backend capabilities. Entry point to the backend family; discovers the runtime, framework, datastores, queue and deployment target, traces one request and one background job, then selects and orders the smallest useful set of children while naming what it deliberately leaves out."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: backend
  category: backend
  kind: domain
---

# Backend

## Purpose and activation

Plan and review server application work at the level where transport, application logic, persistence, background work, configuration and operations meet. The family exists because these concerns are coupled: a retry policy is unsafe without idempotency, a second replica breaks in-memory sessions, and a readiness check that includes a non-critical dependency turns an outage into a restart loop. Fixing each symptom locally produces a service that passes its own tests and fails under load or during a deploy.

The outcome is a scoped decision record plus an ordered change plan with one observable acceptance check per change — not a rewrite, not a tour of every backend topic.

Activate when:

- the request is broad ("review our checkout service", "make this production ready") and no single backend concern owns it;
- several concerns interact: HTTP handling, validation, business rules, data access, jobs, configuration and resilience;
- the same symptom could belong to more than one layer, such as duplicate charges from either a retry, a missing lock or a dual write;
- a second deployable, a new queue consumer or a traffic increase changes assumptions about process state;
- the task asks what to fix first, what to leave alone, and how to prove the change is safe.

Deactivate once the task resolves to one concern; load that child directly. Do not carry the family for a narrow bug fix.

## When not to use

- **Public API contract design** (resources, status semantics, OpenAPI, versioning): use `api-design` and its children; return here only for server-side enforcement.
- **Schema, query plans, indexes or isolation mechanics**: use `database` or `database-*`.
- **Identity protocols, sessions, credentials or authorization policy**: use `authentication` and `security`; this family only places the enforcement point.
- **One narrow backend concern**: use the owning child from the selection table instead of running a family review.
- **A local code refactor inside an accepted design**: use `software-engineering` or `software-engineering-refactoring`.
- **A live outage**: stabilize and roll back with `reliability` first; resume design after recovery.
- **Frontend, build tooling or deployment pipeline mechanics**: use `frontend`, `devops` or `devops-deployment`.

## Project discovery

Record evidence, not a memory of "a typical Node service". Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Runtime and framework | `node --version`, the framework's version command or `package.json`, the lockfile, and the process manager. Do not infer versions from the README. |
| Entrypoints | HTTP bootstrap, CLI, worker and scheduler entry files; what each process actually runs; how many replicas run in production. |
| Deployment target | Container, PaaS, serverless, VM or bare process; instance count; autoscaling rules; request timeout; shutdown grace period. |
| Datastores and queues | Engine and version, connection method, pool size, cache, broker, object storage, and which process owns each connection. |
| Configuration | Environment variable source, schema validation, secret injection, per-environment defaults, and what happens when a required key is missing. |
| Request path | One representative write: router, middleware, validation, authorization, transaction scope, side effects, serialization and error mapping. |
| Background work | One representative job: trigger, payload, retry policy, locking, idempotency key, dead-letter path and replay procedure. |
| Trust boundaries | Edge authentication, application authorization, tenant scoping, service-to-service identity, admin surfaces and public ingress. |
| Observability | Structured logs, correlation IDs, RED/USE metrics, traces, health and readiness endpoints, alert ownership. |
| Quality gates | The exact type-check, lint, test, migration and smoke commands CI enforces, and whether they run against real dependencies. |
| Acceptance | The observable outcome: a failing test, a fault scenario, a metric threshold or a migration verification query. |

If the runtime, deployment target or trust boundary cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user or operator, and how it will be observed.
2. **Inventory the stack.** Complete the discovery table. Run the version commands and record the deployment target.
3. **Trace one request.** Follow a representative write from router to datastore and back. Note validation, authorization, transaction scope, side effects and error translation.
4. **Trace one job.** Follow a background task through enqueue, delivery, retry and completion. Mark every non-idempotent side effect.
5. **Map state and failure.** List process-local state, external calls, retry points and shared resources. Mark which steps are safe to repeat.
6. **Rank gaps.** Score each gap by user impact, blast radius and reversibility. Separate correctness and security defects from structural preferences.
7. **Select children.** Use the table below. Name the owner for each fix, the order of work, and the concerns deliberately left unowned.
8. **Define acceptance.** Write one observable check per change: a failing test, a load or fault scenario, a metric threshold or a verification query.
9. **Stage and verify.** Apply the smallest change behind a flag where possible, exercise the fault path, then confirm logs, metrics and rollback before reporting residual risk.

### Child selection

All ten children are independently selectable and ready. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `backend-architecture` | Module boundaries, dependency direction, process model, statelessness or a multi-deployable split shape the task. | The defect is inside one handler or one query. | `backend-http-api`, `backend-data-access` |
| `backend-http-api` | Server-side HTTP mechanics: methods, status codes, headers, content negotiation, streaming, CORS, cookies, compression, request limits, pagination or error-envelope implementation. | The question is contract design for external consumers. | `api-design-rest` |
| `backend-validation` | Request input needs schema validation, coercion, strictness, output allow-lists, mass-assignment protection or size/depth limits. | Inputs are already parsed and trusted at a reviewed boundary. | `backend-http-api` |
| `backend-business-logic` | Use-case orchestration, invariants, transaction boundary, concurrency control, idempotency records or domain-to-transport error mapping dominate. | The question is engine isolation behavior or schema design. | `database`, `database-transactions` (planned) |
| `backend-data-access` | Repository/unit-of-work boundaries, connection lifecycle, pooling, read/write split, ORM leakage or migration ordering dominate. | The question is index design, query plans or engine features. | `database`, `database-migrations` |
| `backend-background-work` | Job contracts, outbox, at-least-once delivery, idempotent consumers, retries, overlap locking, scheduling, dead-letter or replay dominate. | Work is synchronous and must finish inside the request. | `backend-resilience` |
| `backend-resilience` | Timeout budgets, retry classification and budgets, circuit breakers, bulkheads, backpressure, graceful shutdown or ambiguous writes dominate. | The failure is a logic bug with no dependency interaction. | `backend-business-logic` |
| `backend-configuration` | Environment schema, precedence, startup validation, secret injection, per-environment defaults, fail-fast or reload dominate. | A single value is missing and its source is already known. | `devops-deployment` |
| `backend-performance` | A measured latency, throughput or resource problem needs triage and before/after evidence. | No baseline or target exists yet. | Measure first, then return |
| `backend-testing` | Integration, contract, fault or load test layers, real dependencies, fixture isolation or CI topology dominate. | The request is a single unit test for known behavior. | `testing` |

### Sequencing rules

Order work by risk, not by layer diagram:

1. **Stop active harm first.** Data leakage, duplicate charges and unauthenticated admin paths precede structure.
2. **Make writes safe before making them retryable.** Add an idempotency key, unique constraint or state check before enabling retries or a queue redelivery.
3. **Make work durable before acknowledging it.** A transactional outbox precedes "return 202 and hope".
4. **Make configuration fail fast before scaling out.** A missing key must stop startup, not surface as a partial feature.
5. **Make the process stateless before adding replicas.** Move sessions, uploads, locks and caches to shared stores.
6. **Measure before optimizing.** A performance change needs a baseline and a target from the same environment.
7. **Extract a boundary only when it removes a real coupling.** Structural work follows correctness and security work.

Record the inverse too: which sibling is *not* being loaded and why. "No `backend-performance` because no baseline exists" is a decision, not an omission.

## Correctness, security, performance and operability

- **One write, one boundary.** A request may touch several tables, but it needs one transaction owner. Dual writes to a database and a broker require an outbox or a compensating action.
- **Idempotency is a property of the operation.** Define the key, the storage, the conflict response and the replay window before retries are enabled.
- **Authorize at the resource.** Edge authentication is not authorization. Every read and write checks ownership or tenancy at the layer that can see the data.
- **Validate at the edge, shape at the exit.** Reject unknown fields, derive server-owned fields, and return allow-listed response shapes rather than ORM rows.
- **Timeouts are budgets.** Every outbound call gets a deadline, and the request deadline is shorter than the caller's. A retry without a budget amplifies overload.
- **Health is two questions.** Liveness asks whether the process should restart; readiness asks whether it can serve traffic. Do not include optional dependencies in liveness.
- **Configuration is code.** Validate the environment at startup, keep secrets out of the image and logs, and fail closed on missing required values.
- **Operate what you build.** Structured logs with correlation IDs, RED/USE metrics, a drain path and a tested rollback belong to the change, not to a later hardening sprint.
- **Version-dependent advice.** Runtime, framework, ORM and platform defaults change. Name the version and the discovery command; never present one framework's API as universal.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Business logic in controllers | One handler contains validation, authorization, persistence and response mapping. | Extract the use case, keep the handler thin, add a characterization test first. |
| Dual write | Database commit succeeds and broker publish fails, or the reverse; retries produce duplicates. | Add an outbox or compensation; make the consumer idempotent before replay. |
| Retry amplification | Retry rate rises with error rate; latency and queue depth climb together. | Classify retryable errors, cap attempts and budget, add jitter and a circuit breaker. |
| Pool exhaustion | Requests queue on connection acquisition; pool wait time becomes the dominant latency. | Bound concurrency, shorten transactions, size the pool to the database limit, add a timeout. |
| Non-idempotent job | Redelivery charges, emails or decrements twice. | Add a dedupe key or state transition guard; test the duplicate delivery path. |
| Readiness restart loop | The process restarts while a non-critical dependency is down. | Separate liveness from readiness; exclude optional dependencies from liveness. |
| Configuration drift | Behavior differs by environment with no code change. | Diff resolved config, validate at startup, version the schema and defaults. |
| Broad refactor for a narrow defect | The diff touches unrelated modules and cannot be verified. | Bound the change, preserve behavior, and stop if the runtime or dependency cannot be verified. |

The cross-boundary catalogue with detection queries and rollback steps is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
node --version
pnpm exec tsc --noEmit
pnpm test
pnpm build
# plus the project's migration, worker and smoke commands
```

Add task-specific evidence:

- a request trace showing the changed path, including one failure and one unauthorized case;
- a duplicate-delivery or replay test proving one side effect;
- a forced dependency failure proving timeout, readiness and recovery behavior;
- a before/after measurement in the same environment for any performance claim;
- a rollback or flag-off rehearsal for a structural or migration change.

Complete when:

- the runtime, framework, entrypoints and deployment target are recorded with evidence;
- one request and one job were traced end to end;
- correctness and security defects are separated from structural preferences;
- every selected child has a named owner and position in the sequence;
- concerns deliberately left out are stated with a reason;
- each proposed change has one measurable acceptance check;
- the checks that ran are reported with their result, and unrun checks are labeled;
- residual risk and the next check are listed.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children, all ready: `backend-architecture`, `backend-http-api`, `backend-validation`, `backend-business-logic`, `backend-data-access`, `backend-background-work`, `backend-resilience`, `backend-configuration`, `backend-performance`, `backend-testing` — select with the table above.
- `api-design`, `api-design-rest`, `api-design-versioning`, `api-design-webhooks` — contract design and compatibility; this family enforces the server side.
- `database`, `database-migrations` — schema, query and migration mechanics.
- `security`, `software-engineering`, `software-engineering-code-review` — threat modelling, safe change and review severity.
- `devops`, `devops-deployment`, `reliability`, `reliability-incident-response`, `reliability-rollback` — pipeline, rollout, SLOs and recovery.
- `nodejs`, `typescript` — runtime and type-level behavior of the sampled stack.
- `authentication` and `authentication-authorization` for identity and policy; `security-secrets` for secret handling; `testing` and `observability` for test strategy and telemetry; `database-transactions` (planned) for cross-engine transaction theory — record the gap rather than inventing the procedure.

## External recommendations

None. This family uses official documentation and first-party guidance only; no external skill is required, bundled or silently applied.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022 — method safety, idempotency and status semantics. Accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023 — error envelope shape used for cross-boundary reporting. Accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012 — 429 and rate-limit semantics. Accessed 2026-12-07.
- The Twelve-Factor App, *Config*, *Backing Services*, *Processes*, *Disposability*, *Logs* and *Admin Processes*, last updated 2017. Accessed 2026-12-07.
- Google SRE, *Site Reliability Engineering*, O'Reilly, 2017 — "Handling Overload", "Addressing Cascading Failures" and "Release Engineering". Accessed 2026-12-07.
- OWASP Application Security Verification Standard 5.0.0, published 2025-05-30 — boundary verification checklist. Accessed 2026-12-07.
- OWASP API Security Top 10, 2023 edition — broken object-level authorization and unrestricted resource consumption. Accessed 2026-12-07.
- Node.js v26.14.0 documentation, *Process* and *Cluster* — process model and signal handling. Accessed 2026-12-07.
- PostgreSQL 19 documentation, *Connections and Authentication* and *Transaction Isolation* — pool and isolation constraints referenced by children. Accessed 2026-12-07.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Mapping a request path, choosing among the ten children by symptom, sequencing work, or writing an acceptance check |
| [Failure modes](references/failure-modes.md) | A cross-boundary symptom such as duplicate writes, retry storms, pool exhaustion or a partial deploy needs a cause, detection query and rollback |
| [Sources](references/sources.md) | Checking the exact page, edition or date behind a claim, or recording dated evidence |
