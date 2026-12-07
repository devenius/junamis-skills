# gRPC failure modes

## When to load this reference

Load when a gRPC call fails, hangs, corrupts data across versions or exhausts a server. Each row names the evidence to collect before changing the `.proto` or the runtime configuration, so the fix addresses the contract rather than a single build.

## Diagnostic table

| Failure | Symptom | Evidence to collect | Recovery |
|---|---|---|---|
| Reused field number | New reader decodes an old field as a different type | Field-number history, reserved list, deployed reader versions | Stop writing; reserve the number, add a new field, redeploy all readers |
| Unreserved deletion | A later change silently reuses the number | `reserved` statements and the schema diff | Add number and name reservations; add a breaking-change gate |
| JSON-only regression | Binary clients work; ProtoJSON clients fail | The exact change; JSON fixture tests | Reserve names; test ProtoJSON as a separate contract |
| Enum surprise | Old client crashes on an unknown enum value | Client enum handling and language | Document open-enum handling; add `UNSPECIFIED`; avoid exhaustive switches |
| Silent truncation | Large `int64` value becomes a different number after a type change | Type diff and value range in production | Stage the rollout; keep old values in range until all readers upgrade |
| No deadline | A call waits indefinitely; server resources accumulate | Client interceptor config and server concurrency | Set a client deadline; add a server timeout and cancellation checks |
| Work after cancel | CPU or database work continues after the caller left | Server logs after cancellation; context checks | Check `ctx` in loops and downstream calls; stop spawned work |
| Deadline retry storm | Retries amplify load during an outage | Retry policy, backoff, retry budget, hedge config | Retry only safe/idempotent calls; add jitter and a budget |
| Ambiguous write | Client receives `DEADLINE_EXCEEDED` but the write committed | Idempotency key or a status lookup | Make writes idempotent or query state before retrying |
| Status soup | The same condition returns different codes | Status mapping table and call logs | Map each domain outcome to one canonical code; test the matrix |
| Auth bypass on stream | Unary calls are protected but a stream is not | Interceptor registration for unary and stream | Add the stream interceptor; authorize before the handler |
| Metadata leak | Tokens or tenant IDs appear in logs | Log fields and metadata serialization | Restrict metadata use; redact secrets and binary values |
| Reflection exposed | Anyone can enumerate methods and messages | Server reflection registration per environment | Disable or restrict reflection in production |
| Stream exhaustion | Memory or concurrency grows without bound | Messages per stream, bytes, stream count, duration | Cap message size, stream count and duration; apply backpressure |
| Sync-write deadlock | Both peers block writing and neither reads | Interleaving test and stream code | Separate read and write paths; never buffer unboundedly |
| Flow-control stall | Sender blocks and never resumes | Slow consumer, buffer size, window | Consume, cancel or bound; do not spin on a blocked write |
| Rich detail lost | Error details exist but the client sees only the code | Proxy, gateway and client library support | Keep the status code authoritative; log details server-side |
| Gateway drift | A gRPC-Web or HTTP gateway changes status or metadata | Gateway mapping config | Treat the gateway as part of the contract; test through it |
| Shape change unnoticed | Unary method becomes streaming; old client fails | Method signature diff | Add a new method; deprecate the old one with a migration window |

## Status triage

| Observed status | First question | Common cause |
|---|---|---|
| `UNKNOWN` | Did the server throw without a status? | Unhandled exception; a bug, not a validation result |
| `INTERNAL` | Is an invariant broken or a parse failing? | Serialization mismatch, decompression failure, bug |
| `UNAVAILABLE` | Is the service reachable and not shutting down? | Restart, overload, connection loss |
| `DEADLINE_EXCEEDED` | Did the work actually complete? | Slow dependency, no server timeout, clock issue |
| `CANCELLED` | Who cancelled, and did work stop? | Client deadline/cancel; server did not check context |
| `RESOURCE_EXHAUSTED` | Which resource? | Quota, rate limit, stream or message limit |
| `FAILED_PRECONDITION` | Can the caller fix state and retry? | Wrong state transition |
| `ABORTED` | Is this a concurrency conflict? | Optimistic concurrency failure |
| `PERMISSION_DENIED` | Was the caller authenticated? | Policy denial; do not use for anonymous |
| `UNAUTHENTICATED` | Are credentials present and valid? | Missing/expired token, mTLS failure |

If a status cannot be mapped to one of these questions, the error contract is incomplete. Fix the mapping before adding retries.

## Review checklist

- Every field number is unique, and every removed number and name is reserved.
- The compatibility checker runs against the deployed baseline on every change.
- ProtoJSON and text-format consumers are included in the change review.
- Enum addition and unknown-value handling are documented per client language.
- Every client sets a deadline; the server checks cancellation and propagates the remaining budget.
- Writes are idempotent or paired with a status lookup before retry.
- Authentication and authorization run on unary and streaming methods.
- Message size, stream count, messages per stream and duration are bounded and tested.
- Metadata carries only auth, tenant, correlation and tracing data; secrets are redacted.
- Reflection is disabled or restricted in production.
- The status matrix is documented and exercised end to end, including through any gateway.

## Recovery order

1. Stop the harm: disable the method, roll back the schema deploy, or shed load.
2. Preserve evidence: the `.proto` versions, generated-code versions, status, status message, metadata (redacted), trace and server log.
3. Classify: compatibility, deadline/retry, stream/resource, status/error or metadata/auth.
4. Apply the smallest contract fix; never reuse a number or silently change a method shape.
5. Add a regression test: old/new interop, a deadline expiry, a stream limit or a status case.
6. Re-run the linter and breaking-change checker; record what was not checked.

## Sources

- Google, *Protocol Buffers Language Guide (proto 3)* (consequences of reusing numbers, reserved fields, updating a message type), accessed 2026-12-07. https://protobuf.dev/programming-guides/proto3/
- Google, *ProtoJSON Format* (JSON wire safety), accessed 2026-12-07. https://protobuf.dev/programming-guides/json/
- gRPC Authors, *Status Codes*, page last modified 2024-08-21. https://grpc.io/docs/guides/status-codes/ — accessed 2026-12-07.
- gRPC Authors, *Deadlines* (server cancellation, propagation, clock skew), page last modified 2025-07-07. https://grpc.io/docs/guides/deadlines/ — accessed 2026-12-07.
- gRPC Authors, *Flow Control* (backpressure and deadlock warning), accessed 2026-12-07. https://grpc.io/docs/guides/flow-control/
- gRPC Authors, *Error handling* (standard and richer error models), accessed 2026-12-07. https://grpc.io/docs/guides/error/
- OWASP, *gRPC Security Cheat Sheet* (mTLS, method authorization, message limits, reflection), accessed 2026-12-07. https://cheatsheetseries.owasp.org/cheatsheets/gRPC_Security_Cheat_Sheet.html
- RFC 9110, *HTTP Semantics*, June 2022 (transport-level status and method semantics). https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
