# Server runtime failure modes

## When to load this reference

Load when a server-side JavaScript symptom is known but the mechanism is not: a hang, a leak, a growing process, an aborted stream or a specifier that resolves differently by environment.

## Diagnostic sequence

1. Reproduce with the deployed runtime and module mode, not only the test runner.
2. Draw the request/job lifetime: creator, owner, canceller and closer.
3. Capture the actual error, the resolved specifier and the resource state.
4. Classify: async ownership, stream/backpressure, cancellation, cleanup, resolution or measured performance.
5. Fix the owner at the failing boundary, then test success, failure and cancellation.

Do not start by changing the module system, adding a retry layer, or increasing memory. Those often hide the defect.

## Symptom, cause and recovery

| Symptom | Evidence to capture | Likely cause | Recovery | Verification |
|---|---|---|---|---|
| Handler returns, then errors appear later | Log order; unhandled rejection | Detached promise or write | Await/track the task; tie it to a request signal | Error reaches the boundary; no write after response |
| Two responses / write after abort | Response headers; aborted request event | Work continues after cancellation | Propagate the signal; guard the write; clean up in `finally` | Client abort produces one controlled outcome |
| Memory grows with upload size | Heap/RSS; bytes read before limit | Whole-body buffering | Stream with backpressure; enforce a size limit before reading | Larger payload is rejected or streamed, not retained |
| Process hangs after tests | Open handles/timers/sockets | Uncleared interval, unclosed pool or watcher | Close servers, pools, handles and timers | Test process exits without a forced timeout |
| Stream error leaves a socket open | Error event; `destroyed` state | No pipeline/error listener | Use `pipeline`; destroy both sides; handle premature close | Pipeline rejects; destination destroyed |
| Timeout fires but work continues | Abort signal state; upstream calls | Signal not passed down | Propagate the signal; check `throwIfAborted` at checkpoints | Underlying resource stops after abort |
| Works in test, fails in prod | Resolved URL in both modes | Alias, conditions or cwd differ | Reproduce with the deployed command; fix the specifier/boundary | Resolution matches in the deployed mode |
| `ERR_PACKAGE_PATH_NOT_EXPORTED` | Package `exports` and requested subpath | Private subpath or wrong condition | Use a public entry or change the package boundary | Import succeeds from a real consumer |
| One request sees another's data | Shared object identity; request IDs | Module-level mutable state | Scope state per request or key it with eviction | Concurrent requests remain isolated |
| Duplicate side effect after retry | Request/operation IDs | Non-idempotent retry | Add idempotency or remove retry | Retry produces one effect |
| Token/cookie in logs | Serialized error/upstream body | Unredacted error path | Redact at the boundary; test serialization | No sensitive value appears in output |
| Relative path fails in service | cwd and resolved path | cwd assumption | Resolve from module URL/configured root | Same path from any working directory |
| Async calls pile up | Thread-pool/queue depth; latency | Unbounded concurrency or blocking thread pool | Bound concurrency; move work off the hot path | Queue depth and latency stay bounded |

## Dangling work and double responses

**Diagnose:** log the response lifecycle and the task lifecycle. If the handler returns before a write completes, or a detached task writes after `res.end()`, the task has no owner.

**Recover:** await the work when the response depends on it. If it must be asynchronous, enqueue it durably and acknowledge the enqueue, not the completion. Tie every request-scoped task to the request signal.

**Do not:** add `.catch(console.error)` and call it handled. That hides the failure from the caller and still writes after cancellation.

## Unbounded buffering

**Diagnose:** measure bytes retained versus bytes received. `readFile()`, `Buffer.concat()`, `JSON.parse()` of a whole upload and "collect then process" all scale with input size.

**Recover:** stream from the source, apply a size limit, and process incrementally. If the format requires a whole document, enforce a hard maximum before parsing and reject with a clear error.

**Verify:** send a payload larger than the limit and assert rejection before full buffering; stream a large valid payload and assert memory is bounded by the configured buffers, not the input size.

## Broken pipe, premature close and partial writes

**Diagnose:** inspect stream `error`, `close` and `finished` events. A missing error listener can crash the process or leave the other side open. A client disconnect often appears as a premature close or aborted request.

**Recover:** use the runtime's `pipeline` primitive. Handle premature close as a cancellation path. Destroy both sides on failure. Decide explicitly whether a partial destination is deleted, truncated or marked incomplete; do not report success for a partial write.

**Verify:** make the source error after one chunk; assert the pipeline rejects, the destination is destroyed, and the handler returns a controlled error. Abort the client; assert no further writes.

## Cancellation that does not cancel

**Diagnose:** check whether the signal reaches the actual I/O. A timeout on the outer promise does not stop an upstream request or a database query that never received the signal.

**Recover:** pass the signal through every layer that supports one. At checkpoints, call `signal.throwIfAborted()` or check `signal.aborted`. Compose caller cancellation and timeout with `AbortSignal.any()` where available; otherwise implement the composition explicitly and clear the timer.

**Verify:** abort during the operation and assert the upstream work stops, the pipeline/destination is destroyed, and the cleanup ran once. Distinguish client cancellation from an internal timeout in logs and metrics.

## Resolution mismatch

**Diagnose:** reproduce with the deployed command and working directory. Print the resolved URL. Compare `package.json` `type`, `exports`, conditions, file extensions and test-runner aliases.

**Recover:** fix the specifier or the package boundary. Use `node:` for built-ins, explicit extensions for file paths, and public package entries. For a CJS-only dependency, use dynamic `import()` or a `createRequire` bridge at the boundary. If the package's `exports` is wrong, route to `nodejs-packaging` rather than patching the loader.

**Do not:** add a loader hack or copy files into `node_modules` to make one import work. That creates a deployment-only failure.

## Shared mutable state

**Diagnose:** run two concurrent requests with distinct identities and inspect whether one sees the other's data. Module-level caches, mutable singletons and reused request objects are common causes.

**Recover:** scope state to the request, or use an explicit keyed store with a bound and eviction. Make the key include tenant/user/request identity where required. Do not use a module-level `Map` without a size limit.

**Verify:** concurrent requests remain isolated; the cache does not grow without bound; eviction has a defined policy.

## Retries and idempotency

**Diagnose:** identify whether the failed operation is safe to repeat. A read is usually safe; a charge, insert or non-idempotent external call is not.

**Recover:** remove automatic retries for non-idempotent operations, or require an idempotency key owned above the runtime. Bound retries and total time; propagate cancellation through the retry loop.

**Verify:** simulate a response lost after the side effect and assert a retry does not duplicate it.

## Sensitive data in errors and logs

**Diagnose:** inspect error serialization, upstream response logging and stack traces. Cookies, authorization headers, tokens, query strings and full bodies are common leaks.

**Recover:** redact at the boundary; log identifiers and status codes rather than payloads; keep secrets out of error messages. Test the serializer with a synthetic secret.

**Verify:** the test fails if the secret string appears in captured logs or the response.

## Working-directory and environment assumptions

**Diagnose:** run from a different cwd and with a minimal environment. Compare resolved paths, config loading and environment-variable reads.

**Recover:** resolve from `import.meta.url`/`import.meta.dirname` or a configured root. Validate required environment variables at startup and fail with a message that does not print the value.

**Verify:** the service starts correctly from the deployed working directory and from a test temporary directory.

## Reporting blocked work

State the runtime/version that was not exercised, the resource that could not be inspected, and the missing evidence. A Node-only test does not prove Deno or Bun behavior, and a unit test with a fake stream does not prove a real socket closes. Report `unverified`, not `passed`.

## Sources

- Node.js v26.14.0, *Stream* (checked 2026-12-07): https://nodejs.org/api/stream.html
- Node.js v26.14.0, *Modules: ECMAScript modules* (checked 2026-12-07): https://nodejs.org/api/esm.html
- Node.js v26.14.0, *Events* (checked 2026-12-07): https://nodejs.org/api/events.html
- WHATWG, *Streams Standard* (Living Standard, accessed 2026-12-07): https://streams.spec.whatwg.org/
- MDN, *AbortSignal* (last modified 2026-09-01): https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal
