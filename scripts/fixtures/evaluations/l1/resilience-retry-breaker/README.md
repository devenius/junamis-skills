# resilience-retry-breaker

L1 fixture for `backend-resilience`. It runs a loopback-only flaky HTTP server and a client with bounded retry, capped exponential backoff with jitter, a stable idempotency key, a deadline, and a circuit breaker with an injected clock.

## Shared scenario

The same scenario also exercises `api-design-webhooks` (idempotent delivery, dropped response after a committed side effect) and `backend-background-work` (bounded attempts, cancellation, no leaked worker thread).

## Run

```bash
python3 -m unittest discover -s tests -v
```

The server binds `127.0.0.1:0` only. The manifest declares `network: none`, `requires: [python3, ip]` and a 120-second timeout.

## What it proves

- Exactly one side effect despite retries and a dropped response.
- Attempts are bounded and permanent errors are not retried.
- Backoff stays within its floor, cap and jitter bounds.
- Breaker transitions closed -> open -> half-open -> closed.
- A deadline cancels the in-flight call and the worker is joined.

## Limits

- The breaker is in-process with an injected clock; real concurrency is not exercised.
- Timeout cancellation depends on `socket.shutdown` interrupting the blocked read; a leak is reported as a failure, not silently ignored.
- The runner's resource limits are userspace approximations, not cgroup v2.
