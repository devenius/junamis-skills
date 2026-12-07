# Runtime boundaries

## When to load this reference

Load when one repository serves a browser bundle and a server process, when shared code must run in both, or when a defect appears only in one host. Load before deciding where environment-specific code lives.

## Split the core from the binding

The most reliable cross-runtime structure is a pure core plus thin host bindings:

```text
src/core/        pure functions; no DOM, no node:* imports, no process/window globals
src/browser/     DOM, storage, fetch policy, worker entry
src/server/      filesystem, sockets, streams, process lifecycle
src/shared/      protocol types and serializers used by both bindings
```

The names are illustrative, not a required layout. The rule is: the core must be executable in a plain JavaScript test environment with no host shims, and each binding must own the host API it imports.

A binding may be selected by:

- separate package entry points or bundler entries;
- a conditional `exports` map;
- a build-time constant that dead-code-eliminates the other branch;
- a runtime capability probe when the same code truly supports both.

Do not hide a large host-specific branch inside a shared function. It ships code that cannot run, confuses tree shaking, and makes tests pass in the wrong host.

## Capability detection

Use `globalThis` checks for optional APIs and keep the fallback explicit:

```js
async function getCrypto() {
  if (globalThis.crypto?.subtle) return globalThis.crypto;
  try {
    return await import("./crypto-fallback.js");
  } catch (error) {
    throw new Error("no crypto implementation", { cause: error });
  }
}
```

Rules:

- Check the specific API, not a broad host name. `typeof window` does not prove `indexedDB`, `fetch` or `document` exists.
- Put `await import()` inside a `try/catch`; a missing optional module is a normal branch, not a crash.
- Do not probe a server-only API in a browser bundle just to branch. The import itself may fail before the branch runs.
- Cache the probe result only when the capability cannot change during the process/document lifetime.

## Crossing the boundary

| Concern | Safe pattern | Failure to avoid |
|---|---|---|
| Data | Plain objects, arrays, primitives, `Date`, `Map`, `Set`, typed arrays; use `structuredClone` where supported | Assuming a class instance, function or `Error` survives serialization. |
| Errors | Serialize a stable code, message, retryable flag and correlation ID | Sending a full stack or `cause` chain to a client or log sink without redaction. |
| Cancellation | Pass an `AbortSignal` to the host operation; abort on timeout or caller disconnect | Returning early while the underlying request continues to mutate state. |
| Streaming | Consume incrementally with backpressure; close the reader/writer in `finally` | Buffering an unbounded stream in memory at the boundary. |
| Auth | Keep credentials on the trusted side; send a short-lived token or server-side session | Putting a secret in client code or a URL query string. |
| Configuration | Build-time constants or server-injected config; validate before use | Reading `process.env` in browser code or assuming `import.meta.env` exists at runtime. |

`JSON.parse(JSON.stringify(value))` is not a general clone. It drops `undefined`, functions and symbols, throws on `BigInt` and cycles, turns `Date` into a string, and loses `Map`/`Set` identity. Use `structuredClone` only when the target supports it and the value is structured-cloneable; otherwise write an explicit serializer.

## Errors at the boundary

Keep the internal error rich and the external error stable:

```js
// UpstreamError is a project-defined Error subclass.
try {
  await callUpstream();
} catch (error) {
  throw new UpstreamError("fetch failed", { cause: error });
}
```

At the outermost boundary, map to a response or log record that names the operation, a stable code and a correlation ID. Do not leak request bodies, headers, tokens or customer data. Do not catch and return `undefined`; a missing value is indistinguishable from success.

## Testing the boundary

Build a small matrix and record what ran:

| Scenario | Browser entry | Server entry |
|---|---|---|
| Success path | Browser runner or manual check | Server test or real process |
| Rejection/timeout | Assert the visible failure and no unhandled rejection | Assert the response/log and process health |
| Cancellation | Abort and assert no later state mutation | Abort and assert the upstream call stopped |
| Missing capability | Force the fallback branch | Force the fallback branch |
| Serialization | Assert the wire shape and redaction | Assert the same wire shape |

If one host is unavailable, say so. A passing server test does not verify browser code, and a jsdom test does not verify a real browser's storage, layout or origin behaviour.

## Checklist

- Shared core has no host globals and no `node:*` imports.
- Every host-specific import sits behind an entry point or a documented probe.
- The wire format is explicit and tested on both sides.
- Cancellation and timeout reach the underlying operation.
- Errors preserve a cause internally and redact externally.
- Both entry points were built; at least the affected one was executed.
- Any unverified host is named in the report.

## Sources

- MDN, *Modules across platforms*, last modified 2026-11-09, for core/binding and "isomorphic" module guidance.
- MDN, *JavaScript execution model*, last modified 2026-11-02, for host, realm and job-queue context.
- MDN, *JavaScript modules*, last modified 2026-11-09.
