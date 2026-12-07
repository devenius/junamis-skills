# Shutdown, drain and termination

## When to load this reference

Load when wiring `enableShutdownHooks()`, when a deploy drops or duplicates in-flight jobs, when configuring `gracefulShutdown`/`gracePeriod`, or when a platform's termination grace period must be aligned with worker drain. Generic signal handling belongs to `nestjs-deployment`; this reference covers NestJS worker ordering.

## NestJS lifecycle facts

| Fact | Consequence |
|---|---|
| Shutdown hooks are disabled by default | Call `app.enableShutdownHooks()` or `SIGTERM` will not run `onModuleDestroy`, `beforeApplicationShutdown` or `onApplicationShutdown` |
| Hooks run in order: `onModuleDestroy` → `beforeApplicationShutdown` → connections close → `onApplicationShutdown` | Stop intake in the first, wait for work in the second, release pools in the last |
| Shutdown hooks run in reverse module order | Do not rely on one module's hook running before another's without an explicit dependency |
| `beforeApplicationShutdown` and `onApplicationShutdown` receive the signal | Use it for logging and idempotent cleanup |
| `app.close()` does not terminate the process | Active intervals, timers or open handles keep Node.js alive; clear them |
| Request-scoped providers do not receive lifecycle hooks | Do not put drain logic in a request-scoped consumer |

`enableShutdownHooks()` adds signal listeners. In a process that hosts several Nest applications or in parallel tests, this can produce listener warnings; enable it once per real application.

## Recommended drain sequence

1. **Fail readiness.** Stop the load balancer or orchestrator from sending new work. Allow for propagation delay; a pod can still receive traffic after readiness flips.
2. **Stop intake.** Pause producers or stop claiming new jobs. For BullMQ, stop adding to the queue and prevent the worker from taking new jobs; do not close the broker yet.
3. **Stop schedules.** In `onModuleDestroy`, stop cron and interval jobs so a tick cannot start new work during drain.
4. **Drain in-flight work.** Wait for active handlers to finish, bounded by a deadline shorter than the platform grace period. Record how many were still running at the deadline.
5. **Close consumers.** Call the worker's `close()`. BullMQ TypeScript waits for active jobs with no built-in timeout, so your deadline and forced-exit path must be explicit.
6. **Close transport clients.** Close microservice clients and shared adapters after consumers stop, so a handler cannot use a closed connection.
7. **Release data resources.** Close database pools, Redis clients and HTTP agents in `onApplicationShutdown`, after handlers and consumers are done.
8. **Exit.** If handles remain, exit deliberately; the platform will send `SIGKILL` when the grace period expires.

The order is the contract. Closing the database first turns a clean drain into a burst of failed jobs; closing the broker first can redeliver jobs whose handlers are still running.

## BullMQ specifics

| Action | Effect | Caution |
|---|---|---|
| `worker.close()` | Stops the worker and waits for active jobs | TypeScript has no built-in timeout; a stuck handler blocks shutdown forever |
| `queue.pause()` | Stops new jobs from being processed | Jobs already active continue; producers may still add |
| `queue.resume()` | Resumes processing | Do not resume during shutdown |
| Forced process exit | Kills active handlers | Jobs are recovered as stalled and may run again; side effects must be idempotent |
| Stalled recovery | Another worker picks up a job whose lock expired | Expect duplicates after ungraceful termination |
| `close()` before broker clients | Workers finish, then connections close | Closing Redis first causes handler errors |

A practical deadline: derive the longest acceptable job duration, add shutdown overhead, and set both the internal drain timeout and the platform grace period from it. If a job cannot finish in that window, checkpoint it or move it to a retryable state before exiting.

## Microservice transports

Many transporters support `gracefulShutdown: true` and a `gracePeriod` (default 10000 ms). With it enabled, a closing server keeps connections that have requests or events in flight until they finish, takes no new messages, and closes other connections immediately. Without it, shutdown can cut handlers off mid-flight.

| Setting | Default | Rule |
|---|---|---|
| `gracefulShutdown` | `false` | Enable it for consumers that mutate state |
| `gracePeriod` | 10000 ms | Must be less than the platform termination grace |
| `maxConcurrentMessages` | 1000 | Bound in-flight work so drain is predictable |
| `drainTimeout` | 30000 ms (TCP) | Verify the installed transport's options; not all have the same set |

Do not assume every transport implements the same drain semantics. Read the installed transport documentation and test with a real message in flight.

## Gateways and other servers

Gateways and HTTP servers close during the same lifecycle. The `WsAdapter` supports graceful shutdown with a grace period; new upgrades get `503` and clients close with `1001`. HTTP servers stop accepting connections after `beforeApplicationShutdown`. If a worker process also serves health checks, keep the health endpoint available long enough for the orchestrator to observe readiness failure before the server closes.

## Platform alignment

| Platform control | Rule |
|---|---|
| `terminationGracePeriodSeconds` | Greater than readiness propagation plus drain deadline plus overhead |
| `preStop` hook | Use a short delay or an explicit drain endpoint; do not sleep longer than the grace period |
| Readiness probe | Fail before closing the server, and keep the probe endpoint responsive during drain |
| Rolling update | Keep enough capacity for the reconnect or redelivery wave |
| Forced kill | Assume it happens eventually; make the handler safe under stalled recovery |

A drain that takes longer than the platform allows is a forced kill with extra steps. Measure the actual shutdown duration and alert when it approaches the budget.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Hooks not enabled | `SIGTERM` kills the process with no cleanup | Call `enableShutdownHooks()` in bootstrap and test the signal |
| Database closed first | Handlers fail during deploy | Reorder: stop intake, drain, then close consumers and pools |
| Worker close waits forever | Pod is killed at the grace deadline | Add an internal deadline and a safe forced-exit path |
| Cron still firing | New work starts during shutdown | Stop schedules in `onModuleDestroy` |
| Duplicate after forced kill | The same job runs on another worker | Make side effects idempotent; verify stalled recovery |
| `app.close()` hangs | The process stays alive after hooks | Clear timers, intervals and open handles; close clients |
| Grace period too short | Partial work on every deploy | Raise the platform grace or shorten the job; align both |
| Drain never observed | A latent ordering bug ships | Test with a real in-flight job and assert the order |

## Verification

1. Send `SIGTERM` while a job is processing. Expect readiness to fail, intake to stop, the job to finish, the process to exit, and no duplicate beyond at-least-once.
2. Send `SIGTERM` with a handler longer than the drain deadline. Expect a bounded wait, a recorded forced exit, and the job recoverable as stalled.
3. Stop the broker during drain. Expect the worker to close without hanging and the process to exit.
4. Assert hook order with logs: `onModuleDestroy` before `beforeApplicationShutdown` before `onApplicationShutdown`.
5. Run a rolling deploy with continuous traffic. Expect no lost jobs and a duplicate rate consistent with the documented guarantee.

## Sources

- NestJS documentation, *Lifecycle events* (hook order, `enableShutdownHooks`, `app.close()` behavior; checked 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- NestJS documentation, *Microservices* (`gracefulShutdown`, `gracePeriod`, transport options; checked 2026-12-07): https://docs.nestjs.com/microservices/basics
- NestJS documentation, *Adapters* (`gracefulShutdown` and `gracePeriod` for `WsAdapter`; checked 2026-12-07): https://docs.nestjs.com/websockets/adapter
- BullMQ documentation, *Graceful shutdown* (`worker.close()`, SDK timeouts, stalled recovery; checked 2026-12-07): https://docs.bullmq.io/guide/workers/graceful-shutdown
- BullMQ documentation, *Pausing queues* (pause does not stop active jobs; checked 2026-12-07): https://docs.bullmq.io/guide/workers/pausing-queues
- BullMQ documentation, *Stalled jobs* (lock expiry and redelivery; checked 2026-12-07): https://docs.bullmq.io/guide/workers/stalled-jobs
- Kubernetes documentation, *Pod lifecycle — container termination* (`SIGTERM`, grace period, `SIGKILL`; checked 2026-12-07): https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
