# gRPC implementation guide

## When to load this reference

Load when gRPC is selected and you must produce the `.proto`: method shapes, field numbers, evolution, deadlines, streams and status.

## 1. Design the service and messages

A gRPC service is a set of typed methods. Model the remote capability, not the local class hierarchy.

| Design question | Preferred shape | Avoid |
|---|---|---|
| Request and response | Separate `XRequest` and `XResponse` messages | Reusing one entity message for every method |
| Identity | An opaque `string id` or a documented ID message | Passing a database row as the message |
| Time | `google.protobuf.Timestamp` with a documented timezone | A string date with an implicit zone |
| Duration | `google.protobuf.Duration` | An integer with an undocumented unit |
| Optional scalar | `optional` where presence matters | Implicit presence when zero is a real value |
| Large list | A streaming method or pagination fields | One message with an unbounded repeated field |
| Error detail | A documented detail message in trailing metadata | Stuffing detail into the status string |

Naming: packages are stable; names read as domain terms; enum values carry the enum-name prefix and a zero `UNSPECIFIED`. ProtoJSON uses field names, so a rename is a JSON contract change.

## 2. Field numbers and reservation

| Rule | Detail |
|---|---|
| Valid range | 1 to 536,870,911 |
| Implementation-reserved | 19,000 to 19,999; the compiler rejects them |
| Hot fields | 1 to 15 encode in one byte; use them for frequently set fields |
| Uniqueness | Unique within a message, and never shared with an extension |
| Immutability | The number identifies the field on the wire and cannot change once in use |
| Deletion | Reserve the number and the name; `reserved 2, 15, 9 to 11;` and `reserved "old_name";` |
| Reuse | Never take a reserved number back for a new field |

Deleting without reserving is the most common source of silent corruption: a later field reuses the number, old readers decode the new type, and values truncate, leak or corrupt. Reserve names as well as numbers because ProtoJSON and text format serialize names.

Enums: the first value must be zero and should be named `ENUM_NAME_UNSPECIFIED`; removed values are reserved by number and name. Unknown values are preserved in binary, but a closed enum or exhaustive client switch can break. Treat enum addition as compatible only for tolerant clients.

## 3. Classify evolution

| Change | Classification | Required action |
|---|---|---|
| Add a field with a new number | Wire-safe | Ship the reader first if old writers must be understood |
| Add an enum value | Wire-safe, application-dependent | Document unknown-value handling; avoid exhaustive switches |
| Remove a field | Wire-safe only with reservation | Reserve number and name; never reuse |
| Rename a field | Conditionally safe | Keep the number; treat JSON/text as a separate contract |
| Change a number | Wire-unsafe | Delete and add as a new field with a new number |
| Move a field into an existing `oneof` | Wire-unsafe | Create a new field or a new `oneof` |
| `int32`/`int64`/`uint32`/`uint64`/`bool` interchange | Wire-compatible, lossy | Stage rollout; never write values outside the old range early |
| `string`/`bytes` interchange | Compatible only for UTF-8 bytes | Verify encoding; JSON differs |

ProtoJSON and text format have their own wire-safety rules. If a consumer reads JSON, a field rename, a default-value change or a presence change can break it even when binary readers are fine. Run the checker against every format the contract supports.

## 4. Method shapes and streaming

| Shape | Contract | Operational notes |
|---|---|---|
| Unary | One request, one response, one status | Best default; simplest deadline and retry semantics |
| Server streaming | One request, a sequence of responses, then one status | Ordering is guaranteed within the RPC; client must consume or cancel |
| Client streaming | A sequence of requests, then one response | Define whether the server may stop reading early and what status it returns |
| Bidirectional | Both sides stream independently | Order within each stream is preserved; the two streams are not lock-stepped |

Streaming rules:

- A write returning means the message was handed to the framework, not that the peer received it. Transport buffers and flow-control windows decide when it goes out.
- A slow reader creates backpressure. Do not put an unbounded queue between the application and the stream.
- Both peers writing synchronously without reading can deadlock. Use separate read and write paths and test an interleaved conversation.
- A stream is a progress channel, not a durable job. If the connection drops, the work must be restartable or owned by a background system.

## 5. Deadlines and cancellation

- Always set a deadline on the client. By default a call can wait effectively forever.
- The server should derive its own timeout from the remaining deadline and periodically check cancellation in long loops.
- Propagate the deadline to downstream calls as a remaining timeout, not as an absolute timestamp; this tolerates clock skew.
- `DEADLINE_EXCEEDED` is ambiguous for state-changing calls: the operation may have completed before the client gave up. Pair writes with an idempotency key or a status lookup.
- Retries and hedging multiply load. Apply them only to safe or idempotent calls, with a retry budget and backoff.

## 6. Status and error model

Start from the canonical status codes and map each domain outcome to exactly one.

```text
VALIDATION        -> INVALID_ARGUMENT
MISSING/HIDDEN    -> NOT_FOUND
DUPLICATE CREATE  -> ALREADY_EXISTS
AUTH MISSING      -> UNAUTHENTICATED
AUTH DENIED       -> PERMISSION_DENIED
QUOTA/LIMIT       -> RESOURCE_EXHAUSTED
STATE PRECONDITION-> FAILED_PRECONDITION
CONCURRENCY       -> ABORTED
TRANSIENT OUTAGE  -> UNAVAILABLE
```

The standard model carries only a code and a string. For field-level detail, use the richer error model: a `google.rpc.Status` with `details` messages in trailing metadata. Confirm every library in the path supports it; proxies may not see trailing metadata, large details can hit header limits, and details can worsen header compression. Never make control flow depend on detail a gateway might drop.

Never put stack traces, SQL, internal hostnames, tokens or another tenant's data in a status message. Log detail server-side with a correlation ID and return a short, safe message.

## 7. Metadata

Metadata is a case-insensitive key/value list. Use it for authentication, tenant/routing, correlation and tracing only; put business data in the request message. Validate a tenant key against the authenticated principal, never trust a client-supplied tenant alone. Binary values use a `-bin` key; keys must not start with `grpc-`. Metadata is not encrypted by gRPC itself, and a gateway may add, drop or rewrite it, so do not depend on an undocumented hop.

## 8. Compatibility and operations

- Run `buf lint` and `buf breaking` (or the registry equivalent) in CI against the deployed baseline. A schema that compiles is not a compatible schema.
- Keep a field-number history so reuse is visible in review, not only at runtime.
- Generate code for every consumer language in CI. A change that compiles in one language can break another.
- Disable reflection in production unless an approved tool needs it; reflection exposes the method and message surface.
- Set maximum receive and send sizes, concurrent streams and stream duration; verify runtime defaults rather than assuming them.
- Log method, status code, latency, message count and correlation ID; do not log payloads.
- When a method changes shape, deprecate it with a new method name and a migration window; do not silently reinterpret the old method.

## Sources

- Google, *Protocol Buffers Language Guide (proto 3)* (field numbers, reserved fields, updating a message type, unknown fields), accessed 2026-12-07. https://protobuf.dev/programming-guides/proto3/
- Google, *Protocol Buffers Best Practices* and *Proto Best Practices*, accessed 2026-12-07. https://protobuf.dev/best-practices/dos-donts/
- Google, *ProtoJSON Format* (JSON wire safety and field names), accessed 2026-12-07. https://protobuf.dev/programming-guides/json/
- gRPC Authors, *Status Codes*, page last modified 2024-08-21. https://grpc.io/docs/guides/status-codes/ — accessed 2026-12-07.
- gRPC Authors, *Deadlines*, page last modified 2025-07-07. https://grpc.io/docs/guides/deadlines/ — accessed 2026-12-07.
- gRPC Authors, *Core concepts* (RPC life cycle, cancellation, metadata), page last modified 2026-05-11. https://grpc.io/docs/what-is-grpc/core-concepts/ — accessed 2026-12-07.
- gRPC Authors, *Flow Control*, accessed 2026-12-07. https://grpc.io/docs/guides/flow-control/
- gRPC Authors, *Error handling* (standard and richer error models), accessed 2026-12-07. https://grpc.io/docs/guides/error/
- OWASP, *gRPC Security Cheat Sheet*, accessed 2026-12-07. https://cheatsheetseries.owasp.org/cheatsheets/gRPC_Security_Cheat_Sheet.html
- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
