# Failure and async tests

## When to load this reference

Load when testing guards, pipes, interceptors or exception filters, controlling timers and retries, exercising a gateway through a real client, verifying shutdown, or diagnosing open handles and order-dependent failures.

## 1. The chain you are testing

Nest resolves a request through a fixed order. A test must target the point where the behaviour lives.

| Stage | What it can prove | What a direct method call misses |
|---|---|---|
| Middleware | Path matching, header mutation, early termination | Binding order and exclusions |
| Guards | Allow/deny decision, principal and metadata lookup | Global → controller → route order and short-circuit |
| Interceptors | Pre/post transformation, timing, error mapping | Observable LIFO response path and `catchError` |
| Pipes | Validation, coercion and transformation | Parameter order and global/route precedence |
| Handler | Business result | Everything above |
| Exception filters | Status, envelope and redaction | Nearest-filter selection and fallback |
| Response | Serialization and exclusions | Interceptor and serializer interaction |

Request flow is middleware → guards → interceptors → pipes → handler, then back through interceptors. Filters are selected from the nearest level outward: route-bound, then controller, then global.

### Guard tests

- Unit-test `canActivate` with a fake `ExecutionContext` that returns a real request object, a handler and a class. Assert the boolean or thrown exception.
- Cover missing identity, expired session, wrong role, wrong tenant and the allowed owner.
- A guard called directly proves the predicate, not binding or execution order. Add one real-app denial request per protected route family.
- Do not override authentication globally. Override one guard in one module and keep a separate E2E case with the real guard.
- If a guard reads metadata, assert the documented default for a handler without the decorator (usually deny).

### Interceptor tests

- Use `of(value)` and `throwError(() => error)` to drive the observable, then await the result with the project's RxJS helper.
- Assert the transformed value and the error mapping, not the internal operator chain.
- Test timeout and retry interceptors with fake timers or a controlled scheduler; assert the number of attempts and the final error.
- Test that a response interceptor does not leak fields intended for exclusion. A serializer bug is a data-exposure bug.
- Interceptors run in binding order inbound and reverse outbound; only integration proves the composition.

### Pipe and filter tests

- Test a custom pipe with `transform(value, metadata)` directly for validation and coercion rules.
- Exercise `ValidationPipe` through a real HTTP request when status, error shape, `whitelist` or `forbidNonWhitelisted` matter; use direct instantiation only for a narrow rule.
- Test an exception filter with a fake `ArgumentsHost` that exposes the adapter response and request. Assert status, body and redaction.
- Add one E2E case where an unhandled error must produce the production error envelope. A filter unit test cannot prove global registration.
- Confirm stack traces and internal messages are absent from production-shaped responses.

## 2. Timers and async control

| Behaviour | Control | Assert |
|---|---|---|
| Debounce or interval | Fake timers, advanced explicitly | One effect after the window; cleanup after close |
| Scheduled job | Invoke the handler directly or advance the scheduler | Job runs once per schedule, not on import |
| Retry with backoff | Fake timers plus a failing-then-succeeding fake | Attempt count, delay and final result |
| Timeout | Fake timers or a controlled promise | Deadline error, no late side effect |
| Duplicate delivery | Send the same message twice | One stored effect and a stable response |

Rules:

- Install fake timers before the code schedules work; advance with the runner API; restore in `afterEach`.
- Do not mix fake timers with real network promises. Advance the clock and flush promises, or keep the network mock deterministic.
- Replace `sleep` with an awaited condition, a readiness probe or a virtual clock.
- Never leave a scheduled task running after the test; a live interval keeps the process alive and can mutate later tests.
- Assert both that the work happened and, where idempotency is the contract, that it did not happen twice.

## 3. Queue and retry tests

| Case | Setup | Expected evidence |
|---|---|---|
| Success | One job, real or faithful broker | Consumed once, acknowledged, expected state |
| Retry | Handler fails N times, succeeds after | Attempt count, backoff bounded, one final effect |
| Terminal failure | Handler always fails | Failed/dead-letter state with a stored reason |
| Duplicate delivery | Same job or idempotency key twice | One effect, identical response |
| Poison message | Payload that cannot be parsed | Rejected or parked without blocking the queue |

A mocked queue proves the handler's branch, not delivery semantics. Keep one real-broker test for retry, duplicate and terminal failure, and drain workers in `afterAll`.

## 4. Gateway tests

| Behaviour | Test |
|---|---|
| Handshake authentication | Connect a real client with valid, missing and expired credentials |
| Per-message authorization | Send a message as an allowed and a forbidden principal |
| Room or channel isolation | Two clients subscribe; each receives only its room's events |
| Broadcast shape | Assert the event name and payload the client receives |
| Disconnect cleanup | Disconnect and assert presence, subscriptions and timers are removed |
| Backpressure or limit | Send above the configured limit and assert rejection or disconnect |

Nest does not wait for an async `handleConnection()` before it handles the client's messages, so the hook is not an authentication gate. Bind guards to message handlers, or reject at connection level (`server.use()` in `afterInit()` for Socket.IO, or `verifyClient` for `WsAdapter`).

Calling a gateway method directly proves only the body. Use a real client for handshake, guards, rooms and disconnect, then close client and app.

## 5. Shutdown and lifecycle

Verify:

- `onModuleInit` and `onApplicationBootstrap` run after `app.init()`, in dependency order.
- `onModuleDestroy`, `beforeApplicationShutdown` and `onApplicationShutdown` run on `app.close()`, in that order.
- `enableShutdownHooks()` is required for signal-triggered shutdown; it is not enabled by default.
- Request-scoped providers do not receive application lifecycle hooks.
- `app.close()` does not terminate the process; a remaining interval or client keeps it alive.

Test the drain path with an in-flight request or job: close the app, assert the operation completed or was safely aborted, and assert no new work was accepted.

## 6. Open handles and flake diagnosis

| Symptom | Likely cause | Check |
|---|---|---|
| Runner hangs after tests | Unclosed app, interval, pool or client | Close apps, clear timers, stop containers, close clients |
| "Cannot log after tests are done" | Background work still running | Drain workers and await promises before close |
| Passes alone, fails together | Shared schema, port or module state | Isolate per worker; remove module-level mutation |
| Port already in use | Fixed port or leftover listener | Use ephemeral ports or adapter injection |
| Timer test pollutes later tests | Fake timers not restored | Restore in `afterEach` and clear pending timers |
| Random failures near midnight | Real clock or timezone assumption | Inject the clock; assert in UTC |

Use the runner's leak detection and open-handle reporting when available. Capture the first failure with the seed, command and environment before adding retries. Retries hide order dependence and resource leaks; fix the cause or record a residual risk with an owner.

## Sources

- NestJS, *Request lifecycle* (Nest 12 docs; request order; accessed 2026-12-07): https://docs.nestjs.com/faq/request-lifecycle
- NestJS, *Guards* (Nest 12 docs; `canActivate`, `ExecutionContext`, binding levels; accessed 2026-12-07): https://docs.nestjs.com/guards
- NestJS, *Interceptors* (Nest 12 docs; observable composition and error handling; accessed 2026-12-07): https://docs.nestjs.com/interceptors
- NestJS, *Exception filters* (Nest 12 docs; filter scope and adapter response; accessed 2026-12-07): https://docs.nestjs.com/exception-filters
- NestJS, *Lifecycle events* (Nest 12 docs; hook order, shutdown hooks and request-scope limitation; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- NestJS, *Gateways* (Nest 12 docs; `handleConnection` is not a gate; connection middleware and `verifyClient`; accessed 2026-12-07): https://docs.nestjs.com/websockets/gateways
- NestJS, *Queues* (Nest 12 docs; BullMQ consumers, retries and job options; accessed 2026-12-07): https://docs.nestjs.com/techniques/queues
- Vitest, *Fake Timers* (installed major 5.1.2; accessed 2026-12-07): https://vitest.dev/api/vi.html#vi-usefaketimers
- Jest, *Timer Mocks* (installed major 30.5.2; accessed 2026-12-07): https://jestjs.io/docs/timer-mocks
