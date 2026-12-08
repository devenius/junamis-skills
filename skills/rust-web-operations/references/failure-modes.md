# Failure modes

Load this when shutdown, latency, limits, headers or release behaviour is the problem.

## Symptoms and causes

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| In-flight requests cut on deploy | No graceful shutdown, or grace period too short | Signal path; drain deadline; deployment grace | Wire shutdown; flip readiness; raise grace period |
| Process hangs on shutdown | Stuck request with no drain deadline | Logs; deadline | Bound the drain; log the in-flight count |
| All routes slow, CPU low | Blocking work on the runtime | `spawn_blocking`; sync IO | Move off the worker |
| Oversized body accepted | Body limit after buffering, or missing | Layer order | Move the limit outward; assert 413 |
| Timeout never fires | Timeout inside a layer that buffers, or blocked handler | Layer order; handler awaits | Reorder; remove blocking |
| 401 on preflight | Auth before CORS/OPTIONS | Request order | CORS outermost or answer OPTIONS first |
| Rate limit bypassed | Keyed on spoofable `X-Forwarded-For` | Trusted proxy config | Use the connection address or a trusted proxy chain |
| Trace storage explodes | High-cardinality span names or labels | Tracing review | Route templates; bounded classes |
| One panic kills the process | `panic = "abort"` with no supervisor | `[profile.release]` | Unwind + catch boundary, or accept abort and supervise |
| Readiness stays green during drain | Readiness not flipped before shutdown | Readiness handler | Flip first, then drain |
| New version rolled back but schema changed | Destructive migration | Migration ordering | Expand/contract; restore plan |

## Diagnosing shutdown

1. Reproduce: send a slow request, then `SIGTERM`.
2. Observe: does the request complete? Does the process exit within the deadline?
3. Check: is the signal wired to `with_graceful_shutdown`? Is readiness flipped? Is the platform grace period longer than the drain?
4. Fix and re-test with the same scenario; record the elapsed time.

## Diagnosing layer order

Send four requests: an oversized body, a slow handler, a burst, and a CORS preflight. Record the
status of each. The expected set is 413, 408/504, 429 and 204/200. A wrong status identifies the
misordered layer.

## Panic policy

- `panic = "abort"`: smallest binary, fastest; one panic ends the process. Accept only with a
  supervisor that restarts and a documented reason.
- `unwind` (default): a panic unwinds the connection task. A `catch_unwind` boundary can turn it
  into a 500 and a log; use `AssertUnwindSafe` deliberately and do not continue with poisoned state.

## Stop conditions

Stop and report when: the runtime or crate versions are unknown, the platform's grace period and probe settings are unavailable, a change would disable a production limit, or a release requires a destructive migration. State the command, the error and what would unblock it.
