# Sources and runtime evidence

## When to load this reference

Load when you need to check a server-runtime API claim, record version/date evidence for a review, or distinguish portable behavior from a Node.js, Deno or Bun specific.

## Evidence standard

A server-runtime claim needs:

1. the runtime and exact version;
2. the API or behavior being relied on;
3. the source and the date checked;
4. whether the project actually exercised it.

The installed runtime's documentation is authoritative. A newer Node.js manual does not prove that an older production image supports the same option.

## Node.js documentation checked

Checked against the Node.js v26.14.0 manual on 2026-12-07:

- *Stream* — readable/writable buffering, `highWaterMark`, backpressure, `pipeline`, `finished`, premature close. https://nodejs.org/api/stream.html
- *Stream promises API* — promise-based `pipeline` and `finished`; `pipeline` accepts `{ signal }` in this version. https://nodejs.org/api/stream.html
- *Modules: ECMAScript modules* — resolution algorithm, mandatory file extensions, `node:` imports, package `exports`, `import.meta.resolve`, `import.meta.dirname`. https://nodejs.org/api/esm.html
- *Global objects* — `AbortController`, `AbortSignal`, `AbortSignal.timeout`, `AbortSignal.any`, `fetch`, timers. https://nodejs.org/api/globals.html
- *Events* — `events.once(emitter, name, { signal })` and abortable waiting. https://nodejs.org/api/events.html
- *File system promises* — `open`, `FileHandle.close`, `readFile` buffering. https://nodejs.org/api/fs.html
- *HTTP* — request/response streams, server close, headers and aborted requests. https://nodejs.org/api/http.html
- *Web Streams API* — `ReadableStream`, `WritableStream`, conversions with Node streams. https://nodejs.org/api/webstreams.html

Version-specific notes:

- `import.meta.resolve()` became synchronous without a flag in Node.js 20.6/18.19; older versions differ. Confirm the production version.
- `import.meta.dirname`/`import.meta.filename` are newer ESM helpers; older code uses `fileURLToPath(import.meta.url)`.
- `AbortSignal.any()` is recorded by MDN BCD for Node.js 20.3 (and 18.17 with a removal window); `AbortSignal.timeout()` for 17.3. Feature-detect rather than assuming.
- `pipeline(..., { signal })` is documented in the checked version. If an older runtime lacks it, destroy the streams on abort and await the pipeline/finished promise.

## Standards

- **Streams Standard** — portable stream, queueing and backpressure semantics; the basis for Web Streams. https://streams.spec.whatwg.org/ (accessed 2026-12-07)
- **Fetch Standard** — request/response and abort integration for `fetch`. https://fetch.spec.whatwg.org/ (accessed 2026-12-07)
- **DOM Standard** — `AbortController`/`AbortSignal` semantics shared by runtimes. https://dom.spec.whatwg.org/ (accessed 2026-12-07)

## Deno and Bun

Use these only when the project actually runs the runtime; do not generalize Node behavior to them.

- **Deno documentation** — runtime APIs, permissions, module/URL resolution and built-in tooling. https://docs.deno.com/runtime/ (accessed 2026-12-07)
- **Bun documentation** v1.4.5 — runtime, module resolution, HTTP server, streams and test runner. https://bun.sh/docs (accessed 2026-12-07)

Portable guidance in this skill is limited to standard shapes: Promises, `AbortSignal`, Web Streams and explicit resource cleanup. Node-specific details (thread pool, `stream/promises`, `import.meta.resolve`) are labelled as such.

## MDN and compatibility data

- *AbortSignal*, last modified 2026-09-01: https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal
- MDN browser-compat-data, `main` at commit `8bb6ddcf654afac432e983fd77b8d13154efb023` (2026-12-07): https://github.com/mdn/browser-compat-data

Relevant snapshot values:

| API | Node.js support recorded |
|---|---|
| `AbortSignal.any()` | 20.3.0 (and 18.17.0 with removal at 19.0.0) |
| `AbortSignal.timeout()` | 17.3.0 |
| `AbortSignal.reason` | 17.2.0 |
| `AbortSignal.throwIfAborted()` | 17.3.0 |

These values describe API availability, not whether a particular integration propagates the signal or releases its resource. Test the actual operation.

## What this authoring revision verified

- The Node.js v26.14.0 pages above were opened and checked on 2026-12-07.
- The Deno and Bun documentation landing pages were opened on 2026-12-07; Bun's page identified v1.4.5.
- MDN browser-compat-data was read at the commit above.
- No Node, Deno or Bun process was executed for this revision; no benchmark, memory number or pass record is claimed.
- The project's runtime version, module mode and deployment adapter remain authoritative. Record the commands actually run and the runtimes not exercised.

## Sources

- Node.js v26.14.0 manual pages linked above (checked 2026-12-07).
- WHATWG standards linked above (Living Standards, accessed 2026-12-07).
- Deno and Bun documentation linked above (accessed 2026-12-07).
- MDN browser-compat-data, commit `8bb6ddcf654afac432e983fd77b8d13154efb023` (2026-12-07).
