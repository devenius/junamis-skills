# Cancellation and idempotency

## When to load this reference

Load when a command must stop cleanly on Ctrl-C, a retry might duplicate an effect, or a long operation needs resume. Also load before adding retry loops, locks, temporary files, or checkpoints.

## Cancellation path

1. Create one abort signal at the command boundary and pass it down. Do not let each layer invent its own cancellation flag.
2. Stop accepting new work at the first signal. Stop scheduling batches, claiming jobs, or opening new connections.
3. Abort in-flight requests and waits. Give cleanup a short, bounded deadline.
4. Release locks, close files, terminate child processes, and restore terminal state.
5. Write a final line to `stderr` naming the operation and its state: cancelled before commit, cancelled after partial write, or cleanup incomplete.
6. Exit with the project's cancellation status. On POSIX, interrupted processes conventionally report `128 + signal number`; Node's default `SIGINT`/`SIGTERM` behavior follows that convention only until a listener is installed.
7. On a second signal, exit immediately without waiting for cleanup. Document that resources may remain.

| Signal | Typical source | Notes |
|---|---|---|
| `SIGINT` | Ctrl-C | Available on supported platforms; raw terminal mode may suppress it. |
| `SIGTERM` | Service manager, container stop | Node documents that it can be listened to on Windows but is not supported there. |
| `SIGHUP` | Terminal close | Windows closes the console; behavior differs by platform. |
| `SIGBREAK` | Ctrl-Break on Windows | Needed when Windows is a supported interactive platform. |

Do not claim cross-platform cancellation until the signal path has been exercised on each supported platform.

## What cancellation must not do

- Leave a lock file that blocks every future run.
- Delete a completed output because a later optional step was cancelled.
- Report success after a partial commit.
- Swallow the signal and continue running background work.
- Kill a child process group without considering unrelated processes.

## Idempotency patterns

| Pattern | Use when | Guard |
|---|---|---|
| Client-generated idempotency key | Remote create/charge/deploy supports a key | Reuse the exact key on retry; persist it with the operation record. |
| Natural-key upsert | The target has a stable unique identity | Verify the update is a true upsert, not a duplicate insert. |
| Check-then-act under a lock | Local filesystem or single-host state | Lock must be atomic and stale locks recoverable. |
| Completion marker | Multi-step local workflow | Marker written only after the final durable effect; marker includes input identity. |
| Content-addressed write | Build, cache, artifact upload | Same content produces the same address; verify before publishing. |
| Dry run plus apply | Destructive or bulk change | Dry run lists exact targets; apply consumes the reviewed plan, not a re-query. |

An idempotency key is not a substitute for authorization, validation, or conflict handling. It prevents duplicate effects; it does not make a wrong request right.

## Retry classification

Retry only when the failure is transient and the operation is safe to repeat:

- connection reset, timeout, throttling, or a documented retryable server status;
- optimistic-concurrency conflict only with a re-read and a bounded attempt count;
- not validation, authentication, authorization, not-found, or a permanent conflict.

Use exponential backoff with jitter and a maximum elapsed time. Surface the attempt count and final cause. Do not retry a non-idempotent request without a key.

## Checkpoints and resume

A checkpoint must record:

- operation identity and version of the input;
- completed units and the last committed position;
- the tool version and relevant config fingerprint;
- a timestamp and whether the checkpoint is complete or partial.

Before resuming, compare the input identity and config fingerprint. On mismatch, refuse and offer restart. Never resume from a checkpoint written by an incompatible tool major without an explicit migration.

## Duplicate-effect test

1. Start the operation with a synthetic target.
2. Allow the first attempt to commit.
3. Force the client to believe the response was lost.
4. Retry with the same key.
5. Assert one effect, one audit record, and a success or "already done" result.
6. Repeat with a different key and assert the server rejects or creates a distinct intended object.

Record the test in the handoff. If the remote API has no idempotency mechanism, state the residual duplicate risk and prefer a read-back reconciliation step.

## Sources

- Node.js v26.14.0, *Process* — signal events, default handlers, `SIGTERM` on Windows and `128 + signal`; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/process.html
- Command Line Interface Guidelines, robustness and interactivity; accessed 2026-12-08: https://clig.dev/
- Node.js v26.14.0, *Command-line options* — runtime flags relevant to abort and unhandled rejections; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/cli.html
