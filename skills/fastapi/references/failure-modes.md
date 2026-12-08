# Failure modes

## When to load this reference

Load when a FastAPI symptom needs a cause, a detection method and a recovery that does not weaken the service: latency under load, leaked sessions, worker-specific behavior, inconsistent errors, OpenAPI drift or a startup that only fails in production. Use it with the skill body; execution depth is in `fastapi-concurrency`, request-path depth in `fastapi-security`.

## Diagnostic table

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| One request blocks all others | Blocking SDK, file I/O or CPU work inside `async def` | Event-loop lag rises with concurrency; the handler contains a sync call | Move to plain `def`, use an async client, or offload with a bounded thread call; re-measure |
| Throughput plateaus below CPU capacity | Threadpool saturation from sync endpoints or dependencies | Threadpool wait or queue depth grows; many slow `def` dependencies | Shorten sync work, move I/O to async drivers, bound concurrency; do not only raise the pool |
| Connections leak over hours | `yield` dependency without `finally`, per-request client creation, or missing close | Pool checkout wait climbs; connection count grows; restart clears it | Release in `finally`; create pools once in lifespan; force an exception in a test |
| Works in tests, fails in production | Lifespan not run by the test client, import-time state, or different settings | `TestClient` used without a context manager; module-level clients; missing env key | Use `with TestClient(app)`; move state to lifespan; validate settings at startup |
| State differs per request or worker | Module-level mutable dict, in-memory cache or scheduler | Values reset on deploy; counters multiply by worker | Move to a shared store; keep per-worker state bounded and documented |
| `/users/me` returns 422 | Parameterized route declared before the literal route | Route table order | Move the literal route above `/{user_id}`; add a regression test |
| Clients see 307 on a known path | `redirect_slashes=True` and a missing/extra slash | Redirect chain in access logs | Choose the canonical path, fix clients or disable redirects deliberately; test both forms |
| 422 body echoes a password | Default validation handler includes `input` | Inspect a failing request with a secret field | Redact `input` in a `RequestValidationError` handler; log server-side with a correlation ID |
| Response includes internal fields | Returning ORM objects or sharing an input/output model | Compare JSON with the declared schema | Explicit output model plus `response_model`; assert the payload per role |
| `/docs` differs from behavior | OpenAPI generated but never compared; hand-edited examples | Snapshot diff or a request that contradicts the schema | Generate from the app, diff in CI, review schema changes with the contract |
| Startup fails only in one environment | Missing required setting with a code default, or a dependency unreachable | Compare resolved config and startup logs | Remove secret defaults, fail fast with the key name, verify connectivity before ready |
| Shutdown hangs or drops work | Client without timeout, task ignoring cancellation, cleanup waiting on a lock | Grace period expires; stacks show the wait | Add timeouts, propagate cancellation, close in reverse order, observe the real worker command |

## Recovery principles

1. **Stop the harm before refactoring.** A leaked credential, cross-tenant response or unauthenticated admin path is contained first; structural cleanup follows.
2. **Preserve evidence.** Capture the request ID, status, headers, OpenAPI snapshot and logs before changing code. Do not paste tokens or personal data into a ticket.
3. **Fix one boundary.** A response leak is fixed with an output model, not by rewriting the ORM layer; a blocking call is fixed at the call site, not by adding workers.
4. **Verify the failure path.** Reproduce the exception, denial or shutdown and assert the resource is released or the error is safe.
5. **Label unverified work.** If the real worker command, proxy or database was unavailable, say so; a unit test is not a production observation.

## Safe reproduction

| Scenario | Safe method | Never do |
|---|---|---|
| Invalid token | Generate a token with a test key and wrong claims | Disable signature verification in a shared environment |
| Dependency failure | Point a test app at a closed port or use a fault-injecting fake | Break a shared staging dependency |
| Pool exhaustion | Bound the pool in a test app and hold sessions | Exhaust production connections |
| Shutdown | Run the real server locally with a slow endpoint and send SIGTERM | Kill a production process to "see what happens" |
| Permission denial | Use a fixture user with the lower role | Use a real customer account |

## Reporting blocked work

State:

- the exact versions and environment inspected;
- the command that failed and whether it was run;
- the missing dependency or access that blocks verification;
- the smallest safe next check and who can perform it;
- any residual risk that remains unmeasured.

Never present a conditional guess, a tutorial default or a test that was not run as observed evidence.

## Sources

- FastAPI, *Dependencies with yield* — cleanup order and exception behavior. https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/ — accessed 2026-12-08.
- FastAPI, *Testing Events* — lifespan execution in tests. https://fastapi.tiangolo.com/advanced/testing-events/ — accessed 2026-12-08.
- FastAPI, *Handling Errors* — validation handler and error responses. https://fastapi.tiangolo.com/tutorial/handling-errors/ — accessed 2026-12-08.
- FastAPI, *Concurrency and async / await* — threadpool behavior for plain `def`. https://fastapi.tiangolo.com/async/ — accessed 2026-12-08.
- Uvicorn, *Settings* — graceful shutdown and proxy trust. https://raw.githubusercontent.com/encode/uvicorn/master/docs/settings.md — accessed 2026-12-08.
- OWASP, *Logging Cheat Sheet* — values that must not enter logs or error payloads. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-08.
