---
name: api-design-grpc
description: "Use when designing or reviewing a gRPC service contract: choosing unary or streaming methods, evolving protobuf messages without breaking old readers, reserving field numbers and names, setting client and server deadlines, bounding streams and flow control, mapping failures to gRPC status codes and metadata, and shaping a safe richer error model. Covers protobuf and gRPC semantics; it does not implement the server or choose the whole API style."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: api-design
  category: product-integrations
  kind: capability
---

# gRPC API design

## Purpose and activation

Design the protobuf service contract that two programs can depend on across versions: the messages, field numbers, method shapes, deadline behaviour, streaming limits, status model and metadata. The deliverable is a reviewed `.proto` contract and a compatibility and failure policy, not a server implementation.

Activate when:

- a service-to-service call needs a typed contract and code generation;
- an existing `.proto` must add, remove or change a field without breaking deployed readers;
- a long-running or bulk operation needs server streaming, client streaming or bidirectional streaming;
- clients omit deadlines or a server keeps working after the caller has gone;
- failures are reported as generic errors or HTTP status codes instead of gRPC statuses;
- a stream can send unbounded messages or both sides can deadlock on writes;
- metadata is being used for business payload or carries secrets in logs;
- a compatibility checker, schema registry or breaking-change gate is missing.

The task belongs here when the question is **what the protobuf and gRPC contract is**. It does not belong here when the question is how a specific language runtime implements an interceptor or how a load balancer routes a channel.

## When not to use

- **Choosing gRPC over REST, GraphQL or webhooks.** Use `api-design`; this skill assumes gRPC is selected.
- **Browser or partner clients without gRPC tooling.** Prefer `api-design-rest`; gRPC-Web or Connect gateways are an implementation decision with their own constraints.
- **Provider-initiated events and retries.** Use `api-design-webhooks`; an RPC is not an event stream.
- **Server implementation, interceptors, TLS setup and load balancing.** Use `backend-http-api`, `backend-architecture` and the runtime's gRPC documentation.
- **Authorization policy and identity protocols.** Use `security` and authentication skills; this skill records where auth metadata is required and which status a denial returns.
- **Message queues and durable background work.** Use `backend-background-work`; streaming RPCs do not survive a disconnect.
- **Compatibility policy across API styles.** Use `api-design-versioning`; this skill supplies the protobuf change classification.
- **A live incident.** Stabilize and roll back with `reliability` before resuming schema work.

## Project discovery

Record evidence before recommending a method shape or a schema change.

| Area | Evidence to collect |
|---|---|
| Syntax and toolchain | proto2, proto3 or editions (2023/2024); `protoc` or `buf` version; language runtimes and generated-code versions. |
| Contract source | `.proto` repository, package naming, ownership, registry and lint/breaking-change configuration. |
| Consumers | Every client service and language, deployed versions, codegen cadence, and which readers cannot be redeployed quickly. |
| Methods | Unary and streaming methods, expected message rates and sizes, long-running operations, cancellation behaviour. |
| Deadlines | Existing client deadlines, server timeout policy, propagation through intermediaries, retry and hedging configuration. |
| Errors | Status mapping, error detail messages, client retry policy, whether a richer error model is supported in every language. |
| Streaming | Flow-control settings, max message size, max concurrent streams, stream duration limits, backpressure behaviour. |
| Metadata | Auth tokens, tenant or correlation keys, binary metadata, proxy and gateway handling, logging redaction. |
| Security | TLS or mTLS, reflection policy, message-size limits, rate limits, authorization at method level. |
| Compatibility | Breaking-change checker, reserved ranges, field-number history, versioning and deprecation plan. |
| Acceptance | The compatibility check, deadline and cancellation test, stream-limit test and status matrix that prove completion. |

If the deployed client versions or the protobuf syntax are unknown, stop and report the gap. A field change cannot be classified without the readers that must survive it.

## Workflow

1. **State the interaction.** Which caller invokes which method, with what payload, expected latency, message volume and failure behaviour.
2. **Choose the method shape.** Use a unary call for one request and one response, server streaming for a bounded sequence the server produces, client streaming for a bounded upload, and bidirectional streaming only when both sides genuinely interleave.
3. **Design messages.** Name fields for meaning, keep units in the name or comment, use well-known types for time and duration, and separate request, response and domain messages.
4. **Assign field numbers deliberately.** Use 1–15 for hot fields, never renumber, never reuse a removed number, and reserve both numbers and names when deleting.
5. **Classify every change.** Decide wire-safe, wire-compatible but conditionally safe, or wire-unsafe before merge. Account for JSON and text-format readers as well as binary readers.
6. **Define the status contract.** Map each domain outcome to one gRPC status code; decide whether details go in the status message or a richer error detail message.
7. **Set deadlines.** Require a client deadline, propagate the remaining budget, check cancellation in long work, and document that `DEADLINE_EXCEEDED` is ambiguous for writes.
8. **Bound streams.** Set maximum message size, concurrent streams, messages per stream and stream duration; design for flow control and backpressure rather than unbounded buffering.
9. **Constrain metadata.** Use metadata for auth, tenant, correlation and tracing only; keep business data in messages; mark binary keys and redact secrets.
10. **Verify and report.** Run the linter and breaking-change checker, build generated code for every language, and exercise old/new interop, deadlines, cancellation, stream limits and the status matrix.

### Method-shape decision table

| Interaction | Shape | Contract notes |
|---|---|---|
| One request, one response | Unary | Default; simplest retry and deadline semantics |
| Server produces a bounded sequence | Server streaming | Client must consume or cancel; ordering is guaranteed within the RPC |
| Client uploads a bounded sequence | Client streaming | Server responds once; define when it may stop reading |
| Both sides interleave messages | Bidirectional streaming | Define session start, half-close and error behaviour; avoid sync-write deadlock |
| Long-running job | Unary start plus a job resource, or server streaming for progress | A disconnected stream is not a durable job |
| File or blob transfer | Chunked streaming with size and checksum fields | Bound total size, not only per message |

### Protobuf evolution table

| Change | Binary wire | JSON/text format | Verdict |
|---|---|---|---|
| Add a new field with a new number | Safe; old readers ignore it | Safe if readers ignore unknown members | Compatible |
| Remove a field and reserve its number and name | Safe for old readers | Names must stay reserved for text/JSON | Compatible with reservation |
| Rename a field, keep the number | Safe on the wire | Breaks JSON/text readers using the name | Conditionally safe |
| Change a field number | Unsafe; looks like delete plus add | Unsafe | Breaking |
| Reuse a removed number | Unsafe; decodes as the wrong type | Unsafe | Forbidden |
| `int32` ↔ `int64`/`uint32`/`uint64`/`bool` | Compatible with truncation risk | Representation can differ | Conditionally safe, staged rollout |
| `sint32` ↔ `sint64` | Compatible within range | Safe within range | Conditionally safe |
| `string` ↔ `bytes` | Compatible only for valid UTF-8 | Different JSON encoding | Conditionally safe |
| Move a field into an existing `oneof` | Unsafe | Unsafe | Breaking |
| Add an enum value | Safe; unknown values preserved | Safe for tolerant readers | Compatible for tolerant clients |
| Remove an enum value | Unsafe without reservation | Unsafe | Breaking |
| Change `optional` presence | Depends on syntax and rollout | Can change emitted members | Verify before shipping |

Field-number rules: numbers are 1–536,870,911; 19000–19999 are reserved for the implementation; 1–15 encode in one byte and suit frequently set fields. Never change a number once the type is in use. Deleting a field means reserving its number and, for text/JSON safety, its name.

### Status-code contract

| Domain outcome | Status | Notes |
|---|---|---|
| Success | `OK` (0) | No error detail needed |
| Caller cancelled | `CANCELLED` (1) | Server should stop work |
| Bad syntax or argument regardless of state | `INVALID_ARGUMENT` (3) | Do not use for a state conflict |
| Deadline passed | `DEADLINE_EXCEEDED` (4) | The write may still have completed |
| Missing entity, or intentionally hidden | `NOT_FOUND` (5) | Use `PERMISSION_DENIED` for identified callers who are denied |
| Create conflict | `ALREADY_EXISTS` (6) | Entity already exists |
| Authenticated but not allowed | `PERMISSION_DENIED` (7) | Not for quota exhaustion or anonymous callers |
| Quota or resource exhausted | `RESOURCE_EXHAUSTED` (8) | Rate limit, memory, stream limit |
| State precondition not met | `FAILED_PRECONDITION` (9) | Caller must fix state before retrying |
| Concurrency conflict | `ABORTED` (10) | Caller should retry at a higher level |
| Past valid range | `OUT_OF_RANGE` (11) | Useful for iteration |
| Not implemented | `UNIMPLEMENTED` (12) | Method absent or disabled |
| Internal invariant broken | `INTERNAL` (13) | Do not leak detail to the caller |
| Transient unavailability | `UNAVAILABLE` (14) | Retry with backoff if the call is safe |
| Data loss or corruption | `DATA_LOSS` (15) | Serious; do not retry blindly |
| Missing or invalid credentials | `UNAUTHENTICATED` (16) | Not for authorization denial |

The status message is for a short, safe explanation. Detailed field-level information belongs in a richer error detail message carried as trailing metadata; not every language library or proxy exposes it.

## Correctness, security, performance and operability

### Correctness

- The binary wire format, ProtoJSON and text format have different compatibility rules. A change that is wire-safe can still break a JSON consumer or a generated-code client with an exhaustive enum switch.
- Unknown fields are preserved in proto3 binary parsing, but serializing through JSON or copying field by field can lose them.
- gRPC guarantees message ordering within one RPC, not across RPCs or streams. Do not infer global ordering from arrival.
- Deadline propagation converts a deadline to a remaining timeout to tolerate clock skew. Do not forward an absolute timestamp blindly.
- A status is final for an RPC. Once the server sends it, later work is not part of the response.

### Security

- Validate every protobuf message. Type safety is not business validation; strings, numbers and enums can still be hostile.
- Enforce authentication and authorization per method, including every streaming method. A unary interceptor does not protect streams.
- Disable reflection in production unless an approved tool or network path needs it. Reflection is discovery, not authorization.
- Set maximum receive and send sizes and bound stream count and duration to resist resource exhaustion.
- Use TLS in production and mTLS for service-to-service where the trust model requires it. Metadata is not a secure channel by itself.
- Do not place secrets, tokens or personal data in status messages or logs. Redact auth and binary metadata.
- Treat a gRPC gateway or gRPC-Web proxy as a new trust boundary; it may translate statuses, headers and deadlines.

### Performance and operability

- Streaming flow control is provided by the transport; a write returning does not mean the message reached the peer. Slow consumers create backpressure, and unbounded application buffers defeat it.
- Both sides writing synchronously without reading can deadlock. Read and write concurrently, or use the runtime's manual flow-control API only with a clear design.
- Deadline + retry + hedging can multiply load. Align retry policy with idempotency and a retry budget; do not retry non-idempotent calls blindly.
- Log method, status code, latency, message counts and a correlation ID. Avoid logging full messages or metadata that may contain credentials.
- Changing a method from unary to streaming is a contract change even if the name stays; clients must be regenerated.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Reused field number | Old readers decode the wrong type or leak data | Stop; reserve the number, add a new field, redeploy readers before writing |
| Unreserved deletion | A later change reuses the number | Reserve both the number and the name; run a breaking-change check |
| JSON-only break | Binary clients work, JSON clients fail after a rename | Reserve names; treat ProtoJSON as a supported contract |
| Enum exhaustion | Old client crashes or falls through on a new value | Document open-enum handling; add `UNSPECIFIED`; avoid exhaustive client switches |
| No deadline | A client waits forever and a server holds resources | Set client deadlines; enforce server timeouts; propagate the remaining budget |
| Status soup | Validation returns `INTERNAL`, auth returns `UNKNOWN` | Map each outcome to one canonical status; test the matrix |
| Error detail lost | Rich details exist but the client or proxy cannot read them | Do not rely on details for control flow; keep the status code authoritative |
| Stream unbounded | One stream exhausts memory or a worker | Cap message size, messages per stream and duration; apply backpressure |
| Sync-write deadlock | Both peers block writing and never read | Read and write concurrently; add a test that interleaves messages |
| Metadata leak | Token or tenant data appears in logs | Use metadata for routing/auth only; redact at the logging boundary |

## Verification and completion criteria

Run the project's checks and distinguish **passed**, **failed** and **not run**:

- **Schema lint:** `buf lint` or the project's protobuf linter passes, with package, naming and directory conventions.
- **Compatibility:** `buf breaking` or the registry's checker compares against the deployed baseline and reports no unintended breaking change.
- **Generated code:** every consumer language generates and compiles against the new contract.
- **Interop:** an old client can call a new server and a new client can call an old server for every compatible change; reserved and unknown fields behave as expected.
- **Deadlines:** a client deadline expires with `DEADLINE_EXCEEDED`; the server stops work and releases resources.
- **Status matrix:** success, invalid argument, not found, already exists, permission denied, unauthenticated, failed precondition, aborted, resource exhausted, unavailable and internal are each exercised.
- **Streams:** maximum message size, messages per stream, concurrent streams and duration limits are enforced; a slow consumer produces backpressure, not unbounded memory.
- **Metadata:** auth is required on every protected method, including streams; secrets do not appear in logs.
- **Compatibility evidence:** the deployed versions and the checker baseline are recorded.

Complete when the method shapes are justified, field numbers are assigned and reserved, every change is classified, the status and metadata contracts are written, deadlines and stream limits are enforced, and old/new interop plus the failure matrix pass. A `.proto` that compiles but has no compatibility or deadline test is not complete.

## Related first-party skills

Load only what the task needs. All five `api-design-*` capabilities are ready in this batch.

| Skill | Load when | Boundary |
|---|---|---|
| `api-design` | gRPC competes with REST, GraphQL or webhooks | Style selection |
| `api-design-versioning` | A change needs a policy, deprecation or retirement | Compatibility promise |
| `api-design-rest`, `api-design-graphql`, `api-design-webhooks` | Another style carries part of the surface | Their contracts |
| `backend-http-api` | A gateway, gRPC-Web proxy or HTTP mapping is involved | Transport mechanics |
| `backend-architecture` | Service boundaries, deployment or load balancing shape the contract | Architecture |
| `backend-resilience` | Retries, timeouts, circuit breaking and overload dominate | Failure budgets |
| `backend-background-work` | Durable work must outlive a stream | Job contract |
| `backend-testing` | Interop or fault tests need a harness | Test implementation |
| `security` | mTLS, threat modelling or data classification dominates | Security review |
| `reliability` | Deadline, retry and cascading-failure behaviour is the question | Failure behavior |
| `testing` (planned), `observability` (planned) | Test strategy or telemetry is missing | Name the gap; do not invent |

## External recommendations

None. gRPC contract design follows the protobuf language guide, the gRPC documentation and first-party guidance; no external skill is required, bundled or implied. First-party fallback: this skill, its references and the runtime's gRPC documentation.

## Sources

- Google, *Protocol Buffers Language Guide (proto 3)* (field numbers, reserved fields, updating a message type, unknown fields), accessed 2026-12-07. https://protobuf.dev/programming-guides/proto3/
- Google, *Protocol Buffers Best Practices* (evolution, reserved numbers, API design), accessed 2026-12-07. https://protobuf.dev/best-practices/dos-donts/
- gRPC Authors, *Status Codes* (canonical codes and meanings; page last modified 2024-08-21), accessed 2026-12-07. https://grpc.io/docs/guides/status-codes/
- gRPC Authors, *Deadlines* (client deadlines, server cancellation, propagation; page last modified 2025-07-07), accessed 2026-12-07. https://grpc.io/docs/guides/deadlines/
- gRPC Authors, *Core concepts* (unary and streaming RPCs, termination, cancellation, metadata; page last modified 2026-05-11), accessed 2026-12-07. https://grpc.io/docs/what-is-grpc/core-concepts/
- gRPC Authors, *Flow Control* (streaming backpressure and deadlock warning), accessed 2026-12-07. https://grpc.io/docs/guides/flow-control/
- gRPC Authors, *Error handling* (standard and richer error models), accessed 2026-12-07. https://grpc.io/docs/guides/error/
- OWASP, *gRPC Security Cheat Sheet* (TLS/mTLS, method authorization, message limits, reflection), accessed 2026-12-07. https://cheatsheetseries.owasp.org/cheatsheets/gRPC_Security_Cheat_Sheet.html
- RFC 9110, *HTTP Semantics*, June 2022 (status and method semantics behind HTTP/2 transport). https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.

The dated register with claim-to-source mapping is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Designing messages and methods, assigning numbers, evolving protobuf, deadlines, streams, status and metadata |
| [Failure modes](references/failure-modes.md) | A gRPC symptom needs a cause, diagnostic evidence and a recovery path |
| [Sources](references/sources.md) | Confirming a protobuf/gRPC version, page date or the source behind a rule |
