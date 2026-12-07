# Cross-runtime failure modes

## When to load this reference

Load when a JavaScript defect appears in one host, when a build works in development but not in production, or when a change spans browser and server entry points. Use it to move from symptom to a diagnostic and a safe recovery.

## Diagnosis table

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| `window is not defined`, `document is not defined`, `process is not defined` | Shared module imports or touches a host global | Search the imported graph for the global and for `node:*` imports; run the module in a plain Node or browser context | Move the code into a host binding, use a capability probe, or split the entry point. Add a test in the failing host. |
| `require()` fails on an ESM-only package | CJS graph requiring ESM | Read the package `type`/`exports` and the exact error code | Use dynamic `import()` and await it, or migrate the consumer to ESM. Do not disable resolution checks. |
| `ERR_REQUIRE_ASYNC_MODULE` | `require()` of an ESM graph containing top-level `await` | Inspect the imported module for top-level `await` | Use `import()`; if the caller must stay synchronous, remove top-level `await` from the dependency or isolate it. |
| Two copies of a module hold different state | Dual-package hazard or duplicate install | Log a module-level identity or compare `import.meta.url`; inspect the lockfile and bundler output | Collapse to one format, externalise correctly, or move shared state to an explicit store. |
| Request hangs while logs look clean | Floating promise or rejection swallowed | Search for calls without `await`/`return`/`.catch`; add a temporary rejection probe; check global handlers | Return or await the promise, attach an owner with timeout/cancellation, rethrow with `cause`, and test the rejection path. |
| Process exits unexpectedly | Unhandled rejection or uncaught exception | Read the terminal error and the last operation; run with the project's normal handler policy | Fix the owner of the failing task. A global handler may log and exit, but it is not recovery. |
| Memory grows under load | Listener, observer, timer or closure retention | Take a heap snapshot or retained-size measurement; compare before/after a workload; count listeners | Remove listeners/observers, clear timers, bound caches, and stop capturing large request objects. |
| Main thread or event loop blocks | Synchronous I/O, CPU-heavy loop or large parse | Measure long tasks (browser) or event-loop lag (server); locate the synchronous span | Move work to a worker or async API, chunk it, or reduce the input. Re-measure. |
| Build works in dev, fails in production | Different resolution conditions, minification, or a missing emitted chunk | Compare the production build's resolved entries and network requests with dev | Fix the build configuration or entry; test the production artifact in the target host. |
| Feature works locally, fails for users | Unverified target support; transpiler lowered syntax but did not polyfill the API | Check the declared browser/runtime matrix and the polyfill loading order | Raise the target, add a tested polyfill, feature-detect, or remove the feature. Record the source and date. |
| Credentials or personal data appear in logs | Error/request serialization without redaction | Inspect the logger, error wrapper and boundary serializer | Redact at the source, whitelist fields, rotate exposed credentials, and add a test that asserts the secret is absent. |

## Safe recovery order

1. **Stop the unsafe action.** Do not retry a destructive or non-idempotent operation to "see if it works".
2. **Preserve evidence.** Capture the exact error, command, runtime version, artifact hash and smallest input. Do not paste secrets or customer data.
3. **Reduce the case.** Remove framework and host noise until one module, promise chain, loop or boundary remains.
4. **Name the mechanism.** Wrong host, module linkage, microtask order, missing capability, resource retention, or error loss. If you cannot name it, you are not ready to fix it.
5. **Apply the smallest fix at the right layer.** Do not migrate the module system to fix one import, and do not add a global handler to hide an unowned promise.
6. **Add the regression test in the failing host.** It must fail before the fix and pass after.
7. **Re-run the broader checks.** Report any host that could not be exercised.

## Blocked work

Report `blocked` when the required browser, runtime, dependency or production-like data is unavailable. State:

- what was attempted;
- the exact command and error;
- which host or version is missing;
- the smallest decision or access needed to continue;
- what remains unverified.

Never replace a missing runtime result with a claim based on a different host.

## Sources

- MDN, *Modules across platforms*, last modified 2026-11-09.
- MDN, *JavaScript execution model*, last modified 2026-11-02.
- MDN, *Promise*, last modified 2026-10-26.
- MDN, *Modules across platforms*, last modified 2026-11-09, including the `ERR_REQUIRE_ASYNC_MODULE` example.
