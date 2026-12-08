---
name: software-engineering-error-handling
description: "Design and review failure semantics in code: classify errors, choose typed results or exceptions, preserve cause while adding context, retry only safe and idempotent operations, and emit redacted logs and safe user messages. Use when error paths, retries, timeouts, fallbacks, logging, or recovery behavior are the subject of a change."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-engineering
  category: foundation
  kind: capability
---

# Software engineering: error handling

## Purpose and activation

Make failure behavior explicit: every error is classified, carries enough context to act on, is handled at a deliberate layer, and is observable without leaking secrets or confusing users. The outcome is an error contract with tested failure paths, bounded recovery, and logs and messages you can defend.

Activate when:

- Designing or reviewing error types, result types, exception hierarchies, or error codes.
- A change adds or alters retries, timeouts, fallbacks, circuit breakers, or degradation.
- The user-facing surface changes: API error responses, UI messages, notifications.
- Logging, alerting, correlation IDs, or redaction around failures is in scope.
- Deciding whether a failure should crash, degrade, retry, or be surfaced.
- A retried operation may run twice and you must reason about idempotency.

## When not to use

- Races, cancellation, backpressure, or shared-state safety belong to `software-engineering-concurrency`.
- Finding the root cause of a specific failure belongs to `software-engineering-debugging`.
- Assessing a whole diff read-only belongs to `software-engineering-code-review`.
- Logging pipeline, retention, or platform configuration belongs to `observability-logging`.
- Secret handling, rotation, or storage belongs to `security-secrets`.
- Incident response and rollback procedure belong to `reliability-incident-response` and `reliability-rollback`.
- Documenting an API's error contract belongs to `technical-documentation-api-documentation`.
- A normal feature whose error paths are incidental belongs to `software-engineering-implementation`.

## Project discovery

Establish these before changing error behavior, and record what you found:

1. **Runtime and language version** from the manifest or toolchain file, since error idioms differ by version.
2. **Existing error vocabulary**: base exception or error classes, result types, error codes, and the project's naming conventions.
3. **Boundaries**: HTTP or RPC handlers, background jobs, CLI entry points, library APIs, and the layer that owns each.
4. **Logging stack**: structured vs text, field names, correlation or trace propagation, retention, and what alerts already exist.
5. **Recovery configuration**: SDK, proxy, queue, and database-driver retry and timeout defaults already in effect.
6. **Idempotency guarantees** of outbound calls and message consumers.
7. **User-facing surfaces** and their current wording and status codes.
8. **Data sensitivity**: what must never appear in messages, logs, traces, or error payloads.
9. **Test conventions** for failure paths, fakes, and fault injection.
10. **Acceptance criteria**: the observable failure behavior that proves the change is done.

## Workflow

1. **Restate the failure scenario.** What fails, who observes it, and what outcome is desired: recover, degrade, or stop loudly.
2. **Classify every error** with the table below. Classification decides handling; do not treat all errors alike.
3. **Choose the contract.** Typed result, checked or unchecked exception, or process exit. Match the surrounding codebase rather than importing a different idiom.
4. **Add context without losing identity.** Wrap with the operation and key identifiers; keep the original cause reachable for programmatic inspection where the caller needs it.
5. **Decide the recovery.** Fail fast, retry, fall back, degrade, or crash. State which layer owns the decision so it is not handled twice.
6. **Make retries safe.** Retry only transient failures of operations that are idempotent or carry an idempotency key; bound attempts and total time; use backoff with jitter; respect a retry budget.
7. **Separate audiences.** One message for the user (what happened, what to do), full detail for operators.
8. **Log once, at the boundary.** Include correlation identifiers and structured fields; redact before writing.
9. **Test the failure paths**, not only the happy path, including a dependency that fails and one that times out.
10. **Verify and report** with evidence, and name what was not exercised.

### Error classes and default handling

| Class | Examples | Default handling |
|---|---|---|
| Expected / business | Validation failure, not found, insufficient funds, permission denied | Return a typed error; map to a stable user message and status; do not retry |
| Bug / programmer error | Nil dereference, invariant violation, impossible state | Fail fast with full context; never swallow; fix the cause |
| Dependency / transient | Timeout, connection reset, throttling, temporary unavailability | Retry with backoff and jitter if safe, or degrade; bound it |
| Dependency / permanent | Auth rejected, schema mismatch, 4xx from a dependency | Do not retry; surface or fail; record the dependency response |
| Fatal | Out of memory, corrupt state, unrecoverable startup | Stop, preserve evidence, let the supervisor restart if designed for it |

### The minimum error contract

Every error that crosses a boundary should answer:

- **What failed** — the operation, not just the library.
- **Where** — the component or dependency, with a correlation ID rather than a raw stack for users.
- **Why** — the preserved cause, when the caller can act on it.
- **Is it retryable** — stated explicitly, not inferred from a string.
- **What the user should do** — a stable, non-technical message.
- **What was not changed** — for partial failures, the state the caller can rely on.

### Decision points

- **Recover or crash?** Recover only when the code can restore a known-good state; otherwise crash and let a supervisor restart cleanly.
- **Retry or propagate?** Retry at one layer, not every layer; nested retries multiply load.
- **Exception or result?** Use results when failure is expected and part of the contract; use exceptions for exceptional or unrecoverable paths, following local convention.
- **Wrap or rethrow?** Wrap to add operational context; rethrow unchanged when the error already identifies the cause and wrapping adds noise.
- **Redact or omit?** When unsure whether a field is sensitive, omit it from logs and messages and keep it in secured diagnostics.

## Correctness, security and operations

- **Correctness**: handle every path, including partial success; release resources on failure; preserve the cause chain; make error equality and matching explicit; avoid catch-all handlers that hide bugs.
- **Security**: never place tokens, passwords, keys, session IDs, or personal data in messages or logs; do not expose stack traces or internal identifiers to untrusted users; distinguish authentication failure from authorization failure only where product policy allows; treat error text that echoes input as an injection risk.
- **Operations**: bound retries and total latency; propagate deadlines; alert on symptoms users feel, not on every exception; watch log volume and cardinality; make idempotency keys visible in traces; ensure a failure is visible rather than silent.
- **Version-dependent advice**: retry defaults and error APIs change across SDK and runtime versions. Confirm the discovered version before relying on a behavior, and mark it as version-dependent in the report.

## Failure modes and recovery

| Failure | Consequence | Recovery |
|---|---|---|
| Swallowing an error | Silent data loss or wrong result | Remove the empty handler; log and return or rethrow |
| Losing the cause | Root cause untraceable | Wrap while keeping the original error reachable |
| Retrying non-idempotent work | Duplicate charge, order, or message | Stop; add an idempotency key or compensate; retry only when safe |
| Retrying permanent errors | Wasted capacity, retry storm | Classify first; retry only transient failures |
| Unbounded retries | Cascading failure under load | Cap attempts and time; add jitter and a budget |
| Retry at several layers | Multiplicative amplification | Own the retry at one layer; make lower layers fail fast |
| Leaking internals to users | Information disclosure | Separate user message from internal detail |
| Logging secrets or PII | Irreversible exposure | Remove at source; rotate exposed secrets; fix redaction |
| Catching broad exceptions | Bugs hidden as normal failures | Narrow the handler to expected types |
| No failure-path test | Retry and fallback untested | Add deterministic tests with fakes |

If a failure cannot be safely handled or verified, report `blocked` with the exact gap instead of guessing.

## Verification and completion criteria

Run the project's own checks and record the exact command and result.

- Failure-path tests pass: expected error, transient-then-success, permanent failure, and timeout.
- A retried operation is proven idempotent, or an idempotency key is tested against a duplicate.
- Log and message assertions confirm no secret or personal field is emitted.
- The user-facing message is stable and does not reveal internal detail.
- Every error path either recovers to a known-good state or fails loudly.

Mark each check **passed**, **failed**, or **not run**. Complete when the error contract is documented in the change, the failure paths are tested, and the report names what was not exercised. Never claim a check passed unless it was run and its output seen.

## Related first-party skills

If a named skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `software-engineering` — parent workflow, risk classes, and reporting.
- `software-engineering-implementation` — when the error change is part of a larger feature.
- `software-engineering-code-review` — when reviewing someone else's error handling.
- `software-engineering-debugging` — when the cause of a failure is unknown.
- `software-engineering-concurrency` — when cancellation or shared state affects failure behavior.
- `observability-logging` and `reliability-incident-response` (ready) — for logging platforms and live incidents.
- `security-secrets` and `security` (ready) — when errors touch credentials or trust boundaries.
- `testing` (ready) — when a failure-path test strategy is needed.
- `git` (ready) — for inspecting the change and its history.

## External recommendations

None. Error semantics depend on the project's contracts, runtime, and data sensitivity; no reviewed external skill improves on the primary sources below.

## Sources

- Go blog, *Error handling and Go* (12 July 2011) and *Working with Errors in Go 1.13* (17 October 2019), go.dev/blog. Principles: errors as values, wrapping, preserving cause, not exposing implementation details. Read 2026-12-08.
- Google SRE, *Addressing Cascading Failures*, sre.google/sre-book. Retry amplification, randomized exponential backoff, retry budgets, deadline propagation. Read 2026-12-08.
- AWS Builders' Library, *Timeouts, retries, and backoff with jitter*, aws.amazon.com/builders-library. Timeout selection, idempotency prerequisites, capped backoff, jitter. Read 2026-12-08.
- Microsoft Azure Architecture Center, *Retry pattern*, learn.microsoft.com/azure/architecture/patterns. Transient-fault retry, when not to retry, layering caveats. Read 2026-12-08.
- OWASP, *Logging Cheat Sheet*, cheatsheetseries.owasp.org. Sensitive-data exclusion, log injection, event fields. Read 2026-12-08.
- Node.js *Errors* documentation, nodejs.org/api/errors.html; Python *Errors and Exceptions* tutorial, docs.python.org/3/tutorial/errors.html; Oracle Java *Exceptions* trail, docs.oracle.com/javase/tutorial. Language idiom examples. Read 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| `references/method.md` | Classifying errors, choosing typed results vs exceptions, deciding crash-only vs recoverable, or designing an error contract |
| `references/patterns.md` | Implementing retry, backoff, jitter, idempotency, fallback, circuit breaking, or deadline propagation |
| `references/observability.md` | Designing log fields, correlation IDs, redaction, alerting, or user-facing error messages |
| `references/failure-modes.md` | Diagnosing a subtle error-handling bug or reviewing a suspicious handler |
| `references/sources.md` | Checking what a cited source actually covers or its date |
