---
name: javascript-language
description: "Use when a JavaScript defect or design question is host-independent: scope and closure capture, module linking and ESM/CommonJS semantics, promise scheduling and async composition, iterator and generator cleanup, value coercion, or error propagation. Covers microtask ordering, cancellation, bounded concurrency, live bindings, cycles, `this` and regression tests. Not for DOM, Node streams, bundlers or TypeScript questions."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: javascript
  category: languages
  kind: capability
---

# JavaScript language

## Purpose and activation

Diagnose and fix the host-independent semantics of JavaScript: how modules link, how asynchronous work is scheduled and composed, how iteration and generator cleanup work, what closures capture and retain, and how errors and values cross a boundary. The outcome is a named mechanism, a minimal failing shape, a small fix and a regression test that proves the failure path.

Activate when:

- a callback logs the wrong loop value, or a closure reads state that changed after it was captured;
- a rejection disappears, a request hangs, or an async handler returns before its write completes;
- a module conversion, circular dependency or live-binding surprise must be explained at the language level;
- a generator opens a resource that is not closed when the consumer breaks early;
- microtask versus task ordering, `Promise.all` versus `allSettled`/`any`/`race`, or cancellation semantics are the question;
- an error wrapper drops `cause`, throws a non-`Error`, or loses the stack across an `await`;
- loose equality, `NaN`, `-0`, shallow copies, shared mutation or JSON round-tripping causes a defect.

## When not to use

- `fetch` policy, CORS, DOM, storage, workers or browser scheduling: use `javascript-browser-runtime`.
- Node streams, backpressure, signals, worker threads or runtime module resolution: use `javascript-server-runtime` or the detected `nodejs-*` capability.
- Package `exports`, dual-package publishing or lockfile resolution: use `nodejs-packaging` or `package-managers-javascript` (planned).
- Type modelling, `unknown` boundaries, generics or compiler configuration: use `typescript`.
- Bundler aliases, chunking or transform configuration: use the detected bundler skill.
- Framework rendering, reactivity or component lifecycle: use the detected framework skill.
- Test strategy, coverage policy or test-level selection: use `testing` or `testing-unit` (planned); this skill supplies the regression shape only.
- General error taxonomy, user-facing failure policy or incident response: use `software-engineering-error-handling` (planned) or the reliability skill.
- An active security exploit or authorization bypass: contain it first with `security` or `security-web-security` (planned), then return here for the language mechanism.

## Project discovery

Establish before editing:

| Area | Evidence to collect |
|---|---|
| Target | `tsconfig` `target`/`lib`, bundler target, `browserslist`, runtime versions, CI image. Distinguish source syntax from output requirements. |
| Module format | `package.json` `type`, file extensions, `tsconfig` `module`/`moduleResolution`, bundler entries, `exports` conditions. |
| Transform and polyfill layer | Transpiler and version, polyfill entry and load order, whether syntax is lowered but APIs are not provided. |
| Test runner | Runner and version, commands for a focused test, watch mode, assertion style, how to run one file. |
| Conventions | Existing async style, error wrapper and `cause` policy, lint rules for promises, `const`/`let` usage, module layout. |
| Hosts | Where the code runs (browser, server, worker, test), whether it is shared, and which host reproduces the defect. |
| Acceptance | The exact observable behaviour, the failure path to assert, and the host/version where it must hold. |

Check version-gated features against the declared target, not the author's machine. For example, do not introduce `using`, `Promise.try`, `structuredClone` or `Array.prototype.at` merely because a local runtime has them.

## Workflow

1. **Discover the target and runner.** Record the module format, target, transpiler/polyfill layer and the command that runs one focused test.
2. **Reduce the case.** Build the smallest reproduction: one module graph, one promise chain, one loop, one generator or one coercion. Remove framework and host noise.
3. **Name the mechanism.** State whether the cause is scope, microtask order, module linkage, iterator cleanup, coercion or error propagation. If the explanation is "the framework", the case belongs elsewhere.
4. **Choose the convention.** Prefer explicit `await` with bounded concurrency, explicit error wrapping with `cause`, `const`/`let` with per-iteration bindings, strict equality, and generators only where laziness or cleanup is genuinely useful.
5. **Implement the minimal semantic fix.** Do not rewrite the module system or async style to fix one bug. If a convention change is justified, scope it and describe the migration.
6. **Add the regression test.** It must fail before the fix and pass after: rejection, cancellation, early generator return, loop capture, module cycle or coercion.
7. **Verify in the real host.** Run the focused test, then the project's lint/type-check/test commands. If the code is shared, exercise each target host or mark the unexecuted one.
8. **Report.** Name the mechanism, the minimal shape, the test command, the host/version exercised, and any remaining risk.

### Decision points

- **Language or host?** If the case reproduces in a plain module with no DOM or server API, keep it here. If it needs a host primitive, hand it to the runtime child.
- **Fix the capture or change the API?** Prefer copying the value or using a per-iteration binding. Changing a public callback contract is a larger, separate decision.
- **Serialize or parallelize?** Serialize when order or rate matters; use bounded concurrency when calls are independent. Never use unbounded `Promise.all` over untrusted input.
- **Cancel or ignore?** Ignoring a result does not stop the work. If the operation can mutate state or consume resources, pass an `AbortSignal`.
- **Throw or return a failure value?** Follow the project's convention. Whatever you choose, preserve the original error and make the failure path testable.
- **Generator or array pipeline?** Use a generator for large or infinite sequences and for guaranteed cleanup. Use an array method when the data is small and the intent is clearer.

## Correctness, security, performance and operations

**Correctness**

- ESM imports are hoisted and linked before evaluation. A cycle can expose a binding before initialization; remove the cycle, move shared values to a third module, or cross the boundary through a function.
- Imported bindings are live and read-only. Reassigning an export is visible to importers; mutating an exported object is visible too. Do not treat an import as a snapshot.
- Top-level `await` makes a module graph asynchronous. `require()` of such a graph fails; use `import()` where the caller can await.
- A `Promise` executor runs synchronously; `then`/`catch`/`finally` handlers run as microtasks. `async` functions return a promise, and `await` yields even for a non-promise.
- `Promise.all` rejects on the first rejection, `allSettled` waits for every outcome, `any` rejects with an `AggregateError` only when all reject, and `race` settles with the first result. None of them cancels the losers.
- `for await...of` and `yield*` forward completion. A `break`, `throw` or early consumer return can call the iterator's `return()`; put cleanup in `finally` inside the generator.
- `var` is function-scoped and hoisted; `let`/`const` are block-scoped and sit in the temporal dead zone until initialized. A `for` loop with `let` creates a per-iteration binding; `var` does not.
- `this` depends on the call site for ordinary functions, is lexical for arrow functions, and can be fixed with `bind`. Passing a method as a callback without binding is a common cause of `undefined`.
- `cause` preserves the original failure; `AggregateError` represents several independent failures; `SuppressedError` represents a cleanup failure suppressing an earlier one. Do not throw strings or plain objects.
- `===` avoids coercion; `Object.is` distinguishes `NaN` and `-0`. `instanceof` fails across realms; prefer brand checks or validated structural checks.
- `structuredClone` copies many built-ins but not functions, symbols or class identity. JSON round-tripping drops `undefined`, functions and symbols, throws on `BigInt` and cycles, and stringifies `Date`.

**Security**

- Validate and normalise untrusted input at the boundary. Do not let `==` coercion decide a privileged comparison; `0 == ""`, `false == "0"` and similar cases are not authorization.
- Avoid prototype mutation when merging untrusted objects. Use own-property checks, a null-prototype object, or a schema validator. Do not trust `__proto__`, `constructor` or `prototype` keys.
- Never use `eval`, `new Function` or string timers on untrusted input. Remove dynamic execution rather than escaping it.
- Error messages, stack traces and `cause` chains can contain tokens, cookies, SQL or personal data. Redact at the boundary and test that the secret is absent.
- Bound retries, recursion and concurrency. An attacker-controlled loop or retry policy is a denial-of-service vector.
- Treat a new dependency used to patch a language feature as a supply-chain decision; check provenance and the resolved version.

**Performance**

- An `await` inside a loop serialises independent work. Use a bounded worker pool when calls are independent and the rate is safe.
- Array pipelines allocate intermediate arrays; generators are lazy but have per-step overhead. Measure the hot path before changing either.
- Recursive promise chains can starve the task queue. Chunk long work or yield deliberately; do not assume `await` makes CPU work concurrent.
- Closures keep captured objects alive. Long-lived handlers that capture request bodies, DOM nodes or large buffers are a retention risk; measure retained memory rather than guessing.
- Retries need a cap, backoff and jitter. Unbounded immediate retries amplify an outage.

**Maintainability**

- One async style and one error convention per module. Mixed callback/promise/`async` styles make failure paths hard to reason about.
- No empty `catch`, no catch that returns `undefined`, and no floating promise. If a task is intentionally fire-and-forget, give it an owner, a name and a cancellation path.
- Keep module cycles out of the graph. Prefer a small pure module over a barrel that re-exports everything.
- Name the mechanism in the commit or review so the next reader does not re-learn it.
- Add a regression test for the semantic failure, not only for the happy path.

**Operations**

- A global `unhandledrejection`/`uncaughtException`/`window.onerror` handler is a last-resort reporter. It must not pretend the operation succeeded.
- Give external calls a timeout and an `AbortSignal`; propagate cancellation to the underlying operation.
- Log a stable operation name, error code and correlation ID; do not log the full request or error object by default.
- In a server process, follow the project's policy for unhandled rejections and shutdown. Host-specific process behaviour belongs to the runtime child.
- Record which host and version ran the regression test. A Node-only pass does not prove browser semantics.

Version-dependent note: `using`/`await using`, `DisposableStack`, `Promise.try`, `Promise.withResolvers`, `Promise.allKeyed`, `Object.groupBy`, `Array.prototype.at` and `structuredClone` are gated by engine and build target. On 2026-12-07, Node.js 26.14.0 exposed `Promise.try`, `Promise.withResolvers`, `DisposableStack` and `using`, but not `Promise.allKeyed`/`Promise.allSettledKeyed`; do not assume MDN documentation implies every runtime has the API.

## Failure modes and recovery

- **Floating promise.** A call is started without `await`, `return` or an owning task; failure is invisible until later. Return the promise, attach a boundary handler, or track it with cancellation; test the rejection.
- **Serialised `await` loop.** Independent calls take N times longer. Replace with bounded concurrency and preserve per-item error reporting.
- **`Promise.race` used as cancellation.** The loser keeps running and may mutate state. Pass an `AbortSignal` and make the losing operation observe it.
- **Swallowed error.** `catch {}` or a fallback returning `undefined` erases the failure. Rethrow with `cause`, return a documented failure result, or log with operation context and redact.
- **Stale or shared closure state.** A callback reads a mutated object or the last loop value. Copy the needed value, use a per-iteration binding, or pass state explicitly.
- **Generator resource leak.** Early `break`/`throw` does not run cleanup when the generator is not closed. Put cleanup in `finally` and test that `return()` runs it.
- **Module cycle surprise.** A binding is uninitialized or `undefined` at import time. Remove the cycle, extract a third module, or defer access behind a function.
- **Cross-realm identity.** `instanceof` fails for values from an iframe, worker or VM context. Use `Array.isArray`, `Error.isError` where available, or a validated brand check.
- **Unsafe coercion.** Untrusted input is compared with `==` or coerced into a privileged value. Validate and normalise at the boundary; never rely on coercion for authorization.
- **Diffusion into a rewrite.** A semantic fix becomes a module or async-style migration. Revert to the minimal change and schedule the migration separately.

Recovery: stop, preserve the smallest failing shape and the exact command, name the mechanism, fix at the right layer, and add the regression test. Report `blocked` with the missing runtime or evidence rather than guessing.

## Verification and completion criteria

Complete when:

- a minimal failing shape exists and the mechanism is named;
- the regression test fails before the fix and passes after;
- rejection, cancellation, timeout or generator-cleanup paths are asserted, not assumed;
- the project's focused test, lint and type-check commands pass (or a pre-existing failure is shown with its baseline);
- the real target host was exercised, and any unexecuted host is named;
- no unexplained `catch`, floating promise or iterator leak remains in the changed path;
- the report states commands, observed results, host/version and residual risk.

Useful commands, when they match the project:

```bash
node --test path/to/file.test.js
node --input-type=module -e "await import('./path/to/module.js')"
```

Do not claim a check passed unless it ran. A test that only exercises the happy path does not verify a rejection or cleanup fix.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `javascript` — parent family; load for cross-boundary design or when the host is unresolved.
- `javascript-browser-runtime` — DOM, `fetch`, storage, workers and browser scheduling.
- `javascript-server-runtime` — server I/O, streams, cancellation and runtime resolution.
- `typescript` — when types, `unknown` boundaries or declaration output are part of the change.
- `software-engineering` — implementation, debugging and review discipline around the fix.
- `software-engineering-error-handling` (planned) — error taxonomy and user-facing failure policy beyond JavaScript mechanics.
- `software-engineering-concurrency` (planned) — general concurrency reasoning; this skill supplies the JavaScript event-loop and promise specifics.
- `testing` / `testing-unit` (planned) — test design; this skill supplies the regression shape.
- `security` / `security-web-security` (planned) — when coercion, prototype pollution or XSS is a security issue rather than a correctness bug.
- `package-managers-javascript` (planned) — when the module question is dependency resolution rather than language semantics.

## External recommendations

None. ECMAScript and MDN are the authorities. External JavaScript style guides are optional and must not be bundled; the project's existing lint rules take precedence when they are stricter.

## Sources

- MDN, *JavaScript* landing page, last modified 2026-10-28: https://developer.mozilla.org/en-US/docs/Web/JavaScript
- MDN, *JavaScript modules*, last modified 2026-11-09: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules
- MDN, *Promise*, last modified 2026-10-26; its specification links resolve to the ECMAScript 2027 Language Specification: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise
- MDN, *Iteration protocols*, last modified 2026-11-02: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols
- MDN, *JavaScript execution model*, last modified 2026-11-02: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model
- MDN, *Error: cause*, last modified 2026-10-26: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause
- MDN, *JavaScript resource management*, last modified 2026-09-11: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Resource_management
- TC39, `tc39/ecma262` repository README, accessed 2026-12-07, describing the current draft of ECMA-262: https://github.com/tc39/ecma262
- Local probes on Node.js 26.14.0, 2026-12-07: microtask ordering, generator `finally` on `return()`, `Promise.allSettled` statuses, `using`/`DisposableStack`, and absence of `Promise.allKeyed`/`Promise.allSettledKeyed`.

## Reference map

- [Async control flow](references/async-control-flow.md) — load for microtask ordering, combinators, bounded concurrency, cancellation, timeouts, retries and floating promises.
- [Modules, iteration and resources](references/modules-iteration-and-resources.md) — load for ESM/CJS semantics, live bindings, cycles, top-level `await`, iterator protocols, generator cleanup and `using`.
- [Scope, errors and values](references/scope-errors-and-values.md) — load for closures, `this`, error wrapping, coercion, copies, mutation and cross-realm identity.
- [Failure modes](references/failure-modes.md) — load when diagnosing a symptom and you need mechanism, minimal reproduction and recovery.
