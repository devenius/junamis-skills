# NestJS cross-boundary failure modes

## When to load this reference

Load when a NestJS symptom could belong to more than one boundary, when a change works locally but fails in the target, or when you must decide whether to fix, revert or block.

## Triage order

1. **Confirm the version and stack.** Major, adapter, transport, ORM and validation stack explain most wrong advice.
2. **Reproduce on the real surface.** HTTP, gateway, consumer and scheduler have different guards, filters and shutdown behavior.
3. **Locate the boundary.** Decide whether the defect is module/DI, the HTTP edge, enforcement, data, background work, realtime or delivery.
4. **Fix the cause, not the symptom.** Disabling a pipe, adding `forwardRef()` or making a module global usually moves the failure.
5. **Add the proof.** A negative request, duplicate delivery, forced failure or second-tenant check belongs to the fix.

## Failure catalogue

| Failure | Symptom | Likely cause | Recovery | Proof |
|---|---|---|---|---|
| Wrong stack assumption | Code imports an ORM, adapter or transport the project does not use. | Discovery skipped; advice came from a tutorial. | Re-read `package.json`, `main.ts` and the module tree; restate the stack and the fallback. | Typecheck, build and the narrow test pass on installed packages. |
| Module cycle | Startup fails, or `forwardRef()` spreads across the graph. | Two modules own the same data or decision. | Move the invariant to one owner; export a narrow provider or extract a contract; keep `forwardRef()` only with a removal plan. | Build succeeds; dependency graph has no cycle; startup log is clean. |
| Missing provider or export | `Nest can't resolve dependencies of ...` at boot or in a test. | Provider is not in the module, or is not exported by the imported module. | Register it in the owner and export the token; import that module where it is injected. | Application and `TestingModule` both compile. |
| Duplicate provider instance | State diverges between two consumers; two connections or caches exist. | Provider declared in multiple modules instead of exported once. | Declare once in the owner, export it, and import that module everywhere else. | A test asserts the same instance via `useExisting` or identity. |
| Validation gap | Unknown fields pass, numbers arrive as strings, or decorators never run. | DTO is an interface, pipe is route-local, or `whitelist` is off. | Use a DTO class or schema; apply the global pipe or the same options per route; reject unknown fields. | A request with an extra field fails with the documented error. |
| Validation disabled to "fix" an error | Invalid payloads reach the service after the pipe is removed. | The DTO shape, not validation, is wrong. | Restore the pipe; fix the DTO, coercion or client payload; add the failing case as a test. | The invalid request fails; the valid request succeeds. |
| Transaction loss | A write commits but its audit row, outbox row or related update does not. | Repository commits per call; async work runs outside the request transaction; a second connection is used. | Establish one unit-of-work owner; pass the transactional client; use an outbox when work crosses the commit. | A forced failure rolls back every row; replay produces one side effect. |
| Duplicate background work | Redelivery charges twice, sends twice or decrements twice. | At-least-once delivery without an idempotency key or state guard. | Add a dedupe key, unique constraint or state transition; test the duplicate delivery path. | The same job delivered twice yields one side effect. |
| Fire-and-forget promise | Work disappears after the response or during deploy. | Promise not awaited and not owned by a durable queue. | Enqueue durably or await; add retry, dead-letter and shutdown drain. | Kill the process mid-job and verify recovery. |
| Shutdown loses in-flight work | Deploy drops requests, jobs or socket messages. | Shutdown hooks not enabled, no drain, or hooks assumed on request-scoped classes. | Enable hooks; stop accepting; drain server, consumers and gateway; close resources. | SIGTERM during load completes in-flight work and exits cleanly. |
| Migration at boot | Every replica runs the same migration; locks, races or partial schema. | Migration invoked from application bootstrap. | Run one migration job before the rollout; use a lock or version table; rehearse rollback. | Two replicas start against an already-migrated schema without contention. |
| Adapter mismatch | Middleware, streaming or error behavior differs in production and tests. | E2E application created without the production adapter. | Pass the same adapter instance in tests; verify platform-specific APIs. | The E2E test exercises the production adapter. |
| Scope leak | Latency rises, memory grows, or a singleton holds request data. | Request-scoped provider injected into a widely used singleton, or mutable per-request state stored globally. | Move scope to the boundary, use a per-request store, or pass tenant/principal explicitly. | Scope graph is documented; a two-tenant test shows no cross-talk. |
| Health check restart loop | The process restarts while an optional dependency is down. | Readiness dependencies included in liveness. | Liveness checks the process; readiness checks serving ability; exclude optional dependencies from liveness. | A dependency outage marks unready without restarting. |
| Version fiction | An API, flag or default does not exist or behaves inversely. | Claim came from memory or the latest docs while the project is older. | Check `nest info` and the lockfile; state the minimum version and fallback; plan the upgrade separately. | Build and tests pass on the installed major. |
| Over-composition | The answer never names a decision and touches everything. | Whole family plus several catalogs loaded. | Return to the selection table; justify each child by an artifact or check; drop the rest. | The plan names one owner per boundary and a minimal set. |
| Unknown evidence | The advice depends on an adapter, ORM or policy that was not provided. | Guessing to appear complete. | Report blocked with the smallest missing decision and the safest temporary posture. | The report names the unknown and the next check. |

## Recovery sequence

1. **Stabilize.** If data is leaking or a destructive migration is running, stop the action, revoke exposed credentials and preserve logs.
2. **Bound the impact.** Identify affected tenants, routes, jobs and the time window from access logs and queue state.
3. **Revert or isolate.** Roll back the deployment or disable the feature before attempting a forward fix in production.
4. **Fix at the owning boundary.** Correct the module/export, the DTO, the transaction owner, the idempotency guard or the lifecycle path.
5. **Prove with a negative or duplicate case.** Forbidden access must fail; redelivery must produce one side effect; SIGTERM must drain.
6. **Record.** Note the installed major, adapter, root cause, evidence and the check that prevents recurrence.

## Stop conditions

Stop and report rather than guessing when:

- the `@nestjs/core` major or adapter is unknown and the advice differs by version;
- the transport surface (HTTP, gateway, consumer, scheduler) is unknown;
- the ORM and transaction owner are unknown for a write that spans records;
- authorization or tenant policy is missing for a security-sensitive change;
- migrations, backups or an approved window are unavailable for a destructive operation;
- the only evidence is a local single-process run while the failure involves replicas, shutdown or a shared adapter.

## Reporting a blocked result

State what was observed, what is missing, which decision it blocks, the safest temporary posture and the smallest next step. Example: "Blocked on the queue contract: at-least-once delivery with no idempotency key can charge twice. Temporary posture: retries off. Next step: confirm the provider's idempotency key."

## Sources

- NestJS documentation, "Modules", "Custom providers", "Injection scopes", "Dynamic modules", "Circular dependency" and "Lifecycle events", living v12 documentation. https://docs.nestjs.com/modules and https://docs.nestjs.com/fundamentals — accessed 2026-12-07.
- NestJS documentation, "Validation", "Exception filters", "Guards", "Interceptors", "HTTP adapters", "Queues", "Task scheduling", "Gateways" and "Microservices", living v12 documentation. https://docs.nestjs.com — accessed 2026-12-07.
- NestJS documentation, "Health checks" and "Testing", living v12 documentation. https://docs.nestjs.com/reliability/terminus and https://docs.nestjs.com/fundamentals/testing — accessed 2026-12-07.
- NestJS documentation, "Version compatibility", v12 documentation. https://docs.nestjs.com/faq/versions — accessed 2026-12-07.
- `nestjs/nest` release `v12.6.3`, published 2026-11-26. https://github.com/nestjs/nest/releases/tag/v12.6.3 — accessed 2026-12-07.
