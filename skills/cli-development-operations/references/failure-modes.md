# CLI operations failure modes

## When to load this reference

Load when a CLI misbehaves at runtime: hangs, ignores interruption, duplicates work, leaks data, reports the wrong status, or cannot be diagnosed. Use the symptom table first, then the recovery detail.

## Symptom table

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| Ctrl-C does nothing | Listener installed without exit, or raw mode swallows the key | Restore default or exit deliberately; test with a real signal. |
| Ctrl-C exits but leaves a lock | Cleanup registered only on the success path | Add signal-aware cleanup and stale-lock recovery; test kill during write. |
| Second Ctrl-C still waits | Cleanup deadline too long or not bounded | Force exit on the second signal; document possible residue. |
| Retry creates duplicates | No idempotency key or reused request without one | Add a key or reconciliation read; test a lost response. |
| Resume corrupts output | Checkpoint from different input or tool version | Compare input identity and version; refuse mismatch. |
| Exit code zero on failure | Error caught and logged but status not set | Set `process.exitCode`; test exact status. |
| Exit code lost on async action | `process.exit()` before pending work, or unawaited handler | Await the command; set the code at the boundary. |
| JSON output unparseable | Banner, progress, or warning on `stdout` | Move all non-result output to `stderr`. |
| CI log full of ANSI frames | Progress rendered without TTY check | Detect TTY and degrade to periodic lines. |
| Color still emitted in a pipe | Only `stdout` checked, or `NO_COLOR` ignored | Check each stream; honor `NO_COLOR`, `TERM=dumb`, `--no-color`. |
| Token appears in logs | Logging whole headers, env, or args | Remove, redact at sink, rotate, add canary test. |
| Update check hangs startup | Synchronous network call on the hot path | Cache, timeout, defer, and make failure non-fatal. |
| Update executes unsigned payload | Trusting TLS alone or skipping verification | Verify signature or checksum before execution; refuse otherwise. |
| Telemetry blocks exit | Unflushed request or retry loop | Bound the send, flush asynchronously, never fail the command. |
| Support cannot reproduce | No version, config source, or operation ID | Add `doctor`; include version and redacted context. |

## Diagnosis order

1. Reproduce with the exact version and command from the report.
2. Capture `stdout` and `stderr` separately, plus the exit status.
3. Run with the project's verbose or debug mode and a log file.
4. Check whether the failure is usage, environment, permission, network, or defect.
5. Inspect the operation boundary: was the effect committed before the error?
6. Only then read the implementation.

Do not begin by changing retry counts or timeouts; that hides the classification problem.

## Recovery patterns

### Stale lock

Record owner, PID, host, and acquisition time in the lock. On acquisition failure, verify whether the owner is alive; if not, require an explicit `--force-unlock` or offer an automatic recovery with a warning. Never delete a lock held by a live process.

### Partial write

Write to a temporary file in the destination directory, fsync where the project requires durability, then rename atomically. Keep the previous artifact until the new one is verified. On startup, detect and report orphaned temp files rather than silently deleting them.

### Lost response

Reconcile with the remote system using the idempotency key or a natural key before retrying. If reconciliation is impossible, stop and report the uncertainty; do not create a second object.

### Redaction failure

Treat the leak as a security event: remove the field, rotate the exposed credential, preserve evidence, and add a regression test with a synthetic secret. Do not rewrite published logs without following the project's incident process.

### Broken diagnostics

Reduce the bundle to fields that are safe and stable. Version the format. Never "fix" a support problem by asking users to paste environment dumps or config files containing secrets.

## Reporting blocked work

State `blocked` with the exact missing input: framework or runtime version, a supported platform to test signals, a staging endpoint, a signing identity, or a policy decision on telemetry or retention. Do not claim a signal, TTY, retry, or update path was verified when it was not.

## Sources

- Node.js v26.14.0, *Process* — signals, exit, uncaught exceptions; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/process.html
- Command Line Interface Guidelines, output, errors and interactivity; accessed 2026-12-08: https://clig.dev/
- Semantic Versioning 2.0.0 — compatibility vocabulary for update and deprecation messages; accessed 2026-12-08: https://semver.org/
