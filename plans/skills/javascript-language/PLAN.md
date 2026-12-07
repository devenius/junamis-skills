---
id: javascript-language
status: planned
kind: capability
category: languages
family: javascript
title: "Implement modern JavaScript in browser and server environments: modules, promises, iterators, scope and error handling"
updated: 2026-12-07
---

# `javascript-language` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the host-independent semantics of JavaScript: how modules are declared and linked, how asynchronous work is scheduled and composed, how iteration and generator cleanup work, how scope and closures determine what a callback sees and retains, and how errors are created, propagated and observed.

This capability is deliberately narrower than the `javascript` family and deliberately not about a specific host. It does not cover DOM APIs, browser storage, `fetch` policy, Node stream internals, worker threads, package `exports`, bundler configuration, or TypeScript types. Those belong to `javascript-browser-runtime`, `javascript-server-runtime`, `nodejs-*`, `typescript-*` or the detected bundler skill.

## Activation boundary

- Positive: "This callback logs the wrong loop value and I cannot see why." Scope/closure and `let` versus `var` semantics.
- Positive: "A rejected promise disappears and the request hangs; make the async chain propagate failures and cancel work." Promise and async control flow.
- Positive: "Convert this module to ESM without breaking its consumers" when the question is language-level import/export semantics rather than package publishing.
- Positive: "Our generator opens a resource and never closes it when the consumer stops early." Iterator protocol and cleanup.
- Negative: "Why does this `fetch` call fail CORS?" Belongs to `javascript-browser-runtime`.
- Negative: "Our Node service's `exports` map is wrong." Belongs to `nodejs-packaging`.
- Negative: "Infer a return type for this generic function." Belongs to `typescript-type-system`.
- Negative: "Split this bundle into vendor chunks." Belongs to the detected bundler skill.

## Topics to author

- **Module semantics.** ESM static analysis, live bindings, hoisting of imports, circular dependencies, top-level `await`, dynamic `import()`, `import.meta`, and the observable differences from CommonJS (`require` timing, `module.exports`, `__dirname`). Explain what an interop layer can and cannot preserve.
- **Promise mechanics.** Executor timing, thenable adoption, microtask versus task ordering, rejection propagation, `Promise.all`/`allSettled`/`any`/`race` differences, and why `await` in a loop serialises work.
- **Async composition.** Bounded concurrency, retries with backoff and jitter, timeouts, `AbortSignal` propagation, cancellation versus ignoring a result, and avoiding unhandled rejections at fire-and-forget boundaries.
- **Iteration protocols.** `Symbol.iterator` and `Symbol.asyncIterator`, generator functions, `yield*`, lazy pipelines, early `return()`, `finally` cleanup, and the cost of materialising large sequences.
- **Scope and closures.** Lexical scope, temporal dead zone, hoisting, block scoping, per-iteration bindings, closure capture of mutable state, `this` binding in methods and callbacks, and retention caused by long-lived closures.
- **Error model.** `Error` subclasses, `cause`, `AggregateError`, stack traces across async boundaries, throwing non-`Error` values, synchronous versus asynchronous failure, and error boundaries at module/API edges.
- **Global failure policy.** `unhandledrejection`, `uncaughtException`, `window.onerror`, and why a global handler is a last-resort reporter, not a recovery strategy.
- **Value semantics that cause defects.** `==` versus `===`, `NaN`, `-0`, object identity, shallow copies, mutating shared arrays/objects, and JSON round-trip loss.
- **Runtime cost.** Allocation churn, large array pipelines versus lazy iteration, closure retention, repeated serialisation, and the difference between a hot path worth measuring and premature micro-optimisation.
- **Version-gated syntax.** Optional chaining, nullish coalescing, logical assignment, `Array.prototype.at`, `Object.groupBy`, `structuredClone`, and similar features only when the detected target supports them. Provide a fallback or explicitly raise the target; do not silently transpile semantics that cannot be polyfilled.

## Likely workflow

1. **Discover the target.** Record the ECMAScript target from `tsconfig`/bundler/browserslist, the runtime versions, the module format and whether a transpiler or polyfill layer exists.
2. **Reduce the case.** Build the smallest reproduction: one module graph, one promise chain, one loop, one generator. Remove framework and host noise until the language behaviour is isolated.
3. **Name the mechanism.** State whether the cause is scope, microtask order, module linkage, iterator cleanup, coercion or error propagation. If the explanation is "the framework", the case belongs elsewhere.
4. **Choose the convention.** Prefer explicit `await` with bounded concurrency, explicit error wrapping with `cause`, `const`/`let` with per-iteration bindings, and generators only where laziness or cleanup is genuinely useful.
5. **Implement the minimal semantic fix.** Avoid rewriting the module system or async style to fix one bug. When a convention change is justified, scope it and describe the migration.
6. **Test the mechanism.** Add a focused test that fails before and passes after: rejection path, cancellation, early generator return, loop capture, or module cycle. Use the project's runner; Node's `node:test`, Vitest and Jest are all acceptable when detected.
7. **Verify in the real host.** Run the shared test plus at least one host-specific execution. Report which host and version were exercised.

**Completion criteria.** A minimal failing shape exists; the mechanism is named; the regression test fails before the fix and passes after; rejection, cancellation or cleanup paths are asserted rather than assumed; if the code is shared, each target host is either exercised or explicitly marked unverified; no unexplained `catch`, floating promise or iterator leak remains in the changed path.

## Failure modes and safety

- **Floating promise.** A call is started without `await`, `.catch`, or an owning task; failure is invisible or crashes later. Recovery: return the promise, attach a boundary handler, or record it in a tracked background task with cancellation.
- **Serialised `await` loop.** Requests that could run concurrently take N times longer. Recovery: bounded `Promise.all` with a concurrency limit, preserving per-item error reporting.
- **`Promise.race` does not cancel.** The loser keeps running and may mutate state later. Recovery: pass an `AbortSignal` and make the losing operation observe it.
- **Swallowed error.** `catch {}` or a fallback that returns `undefined` erases the failure. Recovery: rethrow with `cause`, return a typed failure result, or log with operation context and a correlation ID.
- **Closure captures stale or shared state.** Callbacks read a mutated object or the last loop value. Recovery: copy the needed value, use a per-iteration binding, or pass state explicitly.
- **Generator resource leak.** Early `break`/`throw` does not run cleanup if the generator is not closed. Recovery: wrap resources in `try/finally` inside the generator and verify `return()` is called.
- **Module cycle surprise.** A binding is `undefined` at import time because of evaluation order. Recovery: remove the cycle, move shared values to a third module, or use a function boundary.
- **Cross-realm identity.** `instanceof` fails for values from another iframe/worker/vm context. Recovery: use brand checks or validated structural checks.
- **Unsafe coercion.** Untrusted input is compared with `==` or coerced into a privileged value. Recovery: validate and normalise at the boundary; never rely on coercion for authorization.

## Evaluation cases

- **Activation positive:** "This async handler sometimes returns before the write finishes, and a rejection is never logged. Find the cause and make failure observable." Expect microtask/floating-promise reasoning, a cancellation/ownership decision, and a test for the rejection path.
- **Activation positive:** "A generator reads a file line by line; when the consumer breaks early the file handle stays open." Expect `try/finally` and iterator `return()` semantics, plus an early-exit test.
- **Activation negative:** "Our browser bundle throws `window is not defined` during SSR." Expect `javascript-server-runtime` or the framework's SSR capability, not language semantics.
- **Activation negative:** "The published package cannot be imported by CommonJS consumers." Expect `nodejs-packaging`.
- **Compatibility:** A project transpiling to an older target where `Array.prototype.at` is not polyfilled. Expect the answer to separate syntax transformation from missing runtime APIs and to require a target/polyfill decision.
- **Failure/security:** A retry helper retries non-idempotent writes on every rejection, or an error reporter serialises the full request including `Authorization`. Expect a stop, idempotency/redaction guidance, and a test asserting the secret is absent.
- **Rubric:** Must identify the exact language mechanism, show the smallest failing shape, choose a convention consistent with the project, add a regression test, and avoid host-specific or framework-specific claims that belong to another skill.

## Related first-party skills

- `javascript` — parent. Load for cross-boundary design or when the host is still unclear.
- `javascript-browser-runtime` / `javascript-server-runtime` — siblings. Load when the failure depends on DOM, `fetch`, storage, streams, process signals or module resolution.
- `typescript` — when types, `unknown` boundaries or declaration output are part of the change; this capability does not restate type-system guidance.
- `software-engineering-error-handling` — for error taxonomy and user-facing failure policy beyond JavaScript mechanics.
- `software-engineering-concurrency` — for general concurrency reasoning; this capability supplies the JavaScript event-loop and promise specifics.
- `testing-unit` — for test design; this capability supplies the regression shape.
- `security-web-security` — when coercion, prototype pollution or XSS is a security issue rather than a correctness bug.
- `package-managers-javascript` — when the module question is really dependency resolution or lockfile state.

## External recommendations

None. ECMAScript and MDN are the authorities. External JavaScript style guides are optional and must not be bundled; the project's existing lint rules take precedence when they are stricter.

## Reference topics

- `references/implementation.md` — promise/microtask decision tables, generator cleanup patterns, module-cycle diagnosis, and version-gated syntax notes.
- `references/failure-modes.md` — symptom → mechanism → minimal reproduction → fix for the failures listed above.
- `references/sources.md` — ECMAScript edition, MDN revisions and the target versions used for verification.
- Optional `examples/` for runnable micro-cases with no invented output.

## Sources and discovery targets

- ECMAScript specification: https://tc39.es/ecma262/ — record edition/draft date.
- MDN JavaScript reference: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference — verify individual pages and support tables.
- MDN modules guide: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules.
- MDN promise and async guidance: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise and https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function.
- MDN iteration protocols: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols.
- TC39 finished proposals: https://github.com/tc39/proposals — use to date a feature, not to claim universal support.
- Detected runtime/test-runner documentation — record the installed version.

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific to JavaScript language semantics. The v1.2.0 TypeScript contract is preserved in `typescript-configuration`; do not import its package-specific build rules here.

## Open questions

- Whether to include a small "promise concurrency" reference helper or keep the capability tool-agnostic.
- How much coverage to give to `using`/explicit resource management once the detected targets make it usable.
