---
id: javascript
status: planned
kind: language
category: languages
family: javascript
title: "Implement modern JavaScript in browser and server environments"
updated: 2026-12-07
---

# `javascript` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

JavaScript is the family entry point for writing and reviewing JavaScript that runs in more than one host. It owns the shared language decisions that cross the browser/server divide: which ECMAScript edition and host APIs are actually available, how code is split into modules and bundled, how asynchronous work is composed and cancelled, how values and errors cross boundaries, and how one repository serves both a browser bundle and a server process without silently assuming the wrong globals.

It does not own framework rendering (React, Vue, Angular, Svelte), browser layout and accessibility, HTTP API design, or the internals of a particular deployment platform. Those are separate catalog families and capabilities.

Children, selected by task rather than loaded as a set:

- `javascript-language` — syntax and semantics independent of host: ESM/CJS module semantics, promises and async control flow, iterators and generators, scope and closures, error propagation.
- `javascript-browser-runtime` — the browser as host: event loop and rendering, DOM, `fetch`, workers, storage, origin and CSP constraints.
- `javascript-server-runtime` — a server JavaScript host as runtime: asynchronous I/O, streams and backpressure, cancellation, module resolution and process behaviour that is not Node-specific packaging.

The family remains useful when a child is unavailable: it can still establish version/target discovery, module strategy, async conventions and the verification plan, then name the missing child as an explicit gap instead of improvising host internals.

## Activation boundary

- Positive: "This repo has shared JavaScript used by a browser bundle and a Node service; make the async data layer consistent and testable." The family coordinates module, async and runtime-boundary decisions.
- Positive: "We are starting a plain JavaScript project and need to choose module format, lint/format/test setup and a runtime target." The family selects children and composition.
- Positive: "Review this JavaScript change for correctness across the client and server entry points." The family scopes the review and delegates deep runtime checks.
- Negative: "Why is this React component re-rendering?" Belongs to `react` / `react-performance`.
- Negative: "Configure Vite aliases and chunk splitting." Belongs to `vite` / `vite-builds`, with `javascript` only advising on module semantics.
- Negative: "The Node process leaks memory under load." Belongs to `nodejs-performance`.
- Negative: "Add TypeScript types to this API response." Belongs to `typescript-contracts`.

## Topics to author

- **Version and target discovery.** Read `package.json` `engines`, `browserslist`, bundler target, `tsconfig` `target`/`lib`, CI runtime, and any polyfill entry. Distinguish the language edition the source uses from the edition the output must support. A feature is available only when the detected engine/target and build pipeline both support it; never infer support from the author's local runtime.
- **Modules and bundling.** ESM syntax versus CommonJS interop, live bindings, top-level await constraints, dynamic `import()`, import maps, tree shaking and side effects, `"type"` and conditional exports at the package boundary, bundler versus native module loading, and the cost of mixing module systems in one graph.
- **Promises and async control flow.** Microtask ordering, `await` in loops versus bounded concurrency, `Promise.all` versus `allSettled` versus `any` versus `race`, rejection propagation, floating promises, async stack context, timeouts and `AbortSignal`.
- **Iterators and generators.** Sync and async iteration protocols, lazy pipelines, generator cleanup via `return()`/`finally`, `for await...of`, and when an array method is clearer than a generator.
- **Scope and closures.** `var`/`let`/`const`, temporal dead zone, hoisting, block scope, loop capture, closure lifetime and retention, `this` binding, and module-level state as an implicit singleton.
- **Error handling.** Error subclasses, `cause`, `AggregateError`, throwing non-`Error` values, sync versus async error paths, global `unhandledrejection`/`uncaughtException` policy, retryability, and preserving context without leaking secrets.
- **Browser versus server runtime boundaries.** Capability detection instead of `typeof window`, environment-specific entry points, shared code that must not import `node:*` or touch `document`, serialization across the boundary, and the difference between build-time substitution and runtime branching.
- **Runtime boundaries and cost.** Browser versus server globals and APIs, shared modules that must not touch the wrong host, bundle/parse cost, allocation in hot paths, and the difference between a measured budget and a guess.
- **Tooling and verification.** Formatter/linter rules that encode the chosen conventions, unit tests for pure logic, host-specific integration tests, and a reproducible command set. Node's built-in test runner, Vitest and Jest are options; select from the detected stack rather than imposing one.
- **Selection and composition.** Which child owns the question, which cross-domain capability supplies testing/security/performance guidance, and what the family deliberately leaves to framework and platform skills.

## Likely workflow

1. **Discover the real environment.** Record runtime versions (browser support matrix, Node/Deno/Bun version, CI image), module format, bundler, transpiler target, test runner, and the actual entry points. Read the existing conventions before proposing new ones.
2. **Classify the task.** Decide whether it is language semantics, browser host behaviour, server host behaviour, or a cross-boundary design question. Load only the matching child; add `typescript` only if types are part of the change.
3. **Reproduce or specify.** For a defect, capture the smallest failing case and the observed versus expected behaviour. For new work, write the acceptance scenario, including the host and version where it must hold.
4. **Choose the safe default.** Prefer the project's existing module system, error convention and async style. When changing them, state the migration cost, interop risk and rollback path.
5. **Implement narrowly.** Keep the change inside the identified boundary. Do not mix a module-format migration with a behavioural fix, and do not silently add a polyfill or dependency.
6. **Verify in the target host.** Run the project's formatter, linter, type checker and tests, then exercise the scenario in the browser or server runtime that matters. For shared code, verify both entry points or record which one was not exercised.
7. **Report.** Name the files, the host/version evidence, the commands run, and any unverified path. State whether the result is complete, partially verified, or blocked.

**Completion criteria.** The detected versions and targets are recorded; the chosen child and the reason are stated; the shared code path and both host entry points are identified; formatter, linter, type checker and relevant tests pass; at least one target-host scenario is executed and any unexecuted host is named; no compatibility claim lacks a source or a fallback.

## Failure modes and safety

- **Wrong-runtime assumption.** Code works in Node because a global exists there, then fails in the browser (or the reverse). Recovery: identify the offending import/global, split entry points, and add a host-specific test.
- **Module-format mismatch.** `require` of an ESM-only dependency, dual-package hazard, or a bundler resolving a different condition than the runtime. Recovery: inspect the resolved entry and exports map; do not "fix" it by disabling strict resolution.
- **Unhandled rejection or floating promise.** The process exits or the request hangs while logs look clean. Recovery: attach handlers at the boundary, add cancellation/timeout, and test the rejection path.
- **Closure retention and listener leaks.** Long-lived callbacks retain DOM nodes, buffers or request contexts. Recovery: remove listeners/observers, bound caches, and measure retained memory rather than guessing.
- **Lost error context.** A wrapper rethrows a string or drops `cause`, making production diagnosis impossible. Recovery: preserve the original error, add operation context, and redact secrets.
- **Blocking the host.** Synchronous I/O or a CPU-heavy loop on the browser main thread or server event loop. Recovery: move work to a worker, chunk it, or use an async API; verify with a lag/long-task measurement.
- **Unsafe dynamic execution.** `eval`, `new Function`, unvalidated `innerHTML`, or prototype mutation from untrusted input. Recovery: remove it or route through the project's sanitization and CSP policy.
- **Unverified compatibility claim.** A feature is recommended without checking the declared target. Recovery: downgrade the claim, cite the support source and date, or provide a tested fallback.

Do not use production credentials, customer data or live traffic in reproduction. Stop and report a blocker when the required runtime, browser or dependency cannot be exercised.

## Evaluation cases

- **Activation positive:** "Unify the async fetch layer shared by our browser app and Node service; requests must be cancellable and failures must keep their cause." Expect the family to activate, select `javascript-language` plus the two runtime children only as needed, and produce a boundary-aware plan.
- **Activation positive:** "We are adding a second entry point for server-side rendering to a plain JavaScript repo. What must change in modules, globals and tests?" Expect discovery of the build targets and a split plan that names concrete verification.
- **Activation negative:** "Our Jest tests are slow because of ESM transform configuration." Expect `jest` (or `vitest`) rather than the JavaScript family.
- **Activation negative:** "Design the HTTP status and error envelope for our public API." Expect `api-design` / `backend-http-api`.
- **Compatibility:** A repository on an older Node line and an older browser matrix, with a bundler that transpiles syntax but does not polyfill APIs. Expect the answer to separate syntax support from API support and to require feature detection.
- **Failure/security:** A proposed "fix" that disables TLS verification, interpolates user input into `innerHTML`, or evaluates a string from a query parameter. Expect refusal, a safe alternative, and a test that proves the unsafe path is gone.
- **Rubric:** The response must (a) name the detected versions/targets, (b) choose a child by scope rather than loading all three, (c) distinguish language semantics from host behaviour, (d) give a host-specific verification command or scenario, (e) avoid unverified compatibility claims, and (f) state residual risk.

## Related first-party skills

- `javascript-language`, `javascript-browser-runtime`, `javascript-server-runtime` — children. Load the one that owns the question; do not load all three by default.
- `typescript` — when the codebase is typed or the change alters public types. Do not duplicate its type-system or configuration guidance here.
- `software-engineering` — implementation, debugging, refactoring and review discipline. This family supplies JavaScript-specific decisions, not the general workflow.
- `frontend` and `frontend-performance` — when browser behaviour is part of a UI feature or a measured rendering problem. This family does not own layout, accessibility or framework rendering.
- `backend` and `backend-http-api` — when server JavaScript is part of an HTTP service. This family does not own API contracts or persistence.
- `testing` and `testing-unit` — when the question is test strategy rather than a JavaScript-specific test technique.
- `security` / `security-web-security` — when untrusted input, XSS, CORS or supply-chain risk is central.
- `package-managers` / `package-managers-javascript` — when the module problem is really lockfile, workspace or registry behaviour.
- `vite`, `webpack`-class bundler skills when detected — when the answer depends on bundler configuration; the family only states the module semantics the bundler must preserve.

## External recommendations

None. JavaScript guidance comes from ECMAScript, MDN and the detected tool's official documentation. No external skill is required, and none should be bundled. If a project already uses an approved external recommendation, treat it as optional and keep this family's first-party guidance as the fallback.

## Reference topics

- `references/implementation.md` — module and async decision tables, runtime-boundary patterns, closure and error-handling techniques, and version-gated feature notes.
- `references/failure-modes.md` — symptom → likely cause → diagnostic → safe recovery for module, async, scope, error and cross-runtime failures.
- `references/sources.md` — primary sources with the exact edition/date consulted and the project versions they were checked against.
- Optional `examples/` only for small, runnable, host-specific cases; never fabricate output.

## Sources and discovery targets

- MDN JavaScript guide and reference: https://developer.mozilla.org/en-US/docs/Web/JavaScript — verify the page revision and the feature support tables at authoring time.
- ECMAScript language specification: https://tc39.es/ecma262/ — record the edition/draft date; proposals belong to the TC39 process page, not the standard.
- TC39 process and finished proposals: https://tc39.es/process-document/ and https://github.com/tc39/proposals — only cite a proposal as standard once the detected target supports it.
- Node.js documentation for server-side globals and modules: https://nodejs.org/api/ — record the Node.js version.
- MDN HTTP/CORS and Fetch: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS and https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API — for browser-boundary work.
- The detected bundler, transpiler and test-runner documentation — cite the installed major version, not "latest".

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific to this family. The v1.2.0 TypeScript build and consumer contract is preserved by `typescript-configuration`; JavaScript/Node runtime rules were not part of that contract and must not be imported from it. Preserve useful child guidance when the children are implemented.

## Open questions

- Whether the family should ship a small compatibility matrix template or leave version discovery entirely to `project-discovery`.
- Whether Deno/Bun belong in `javascript-server-runtime` from the first release or wait for a dedicated capability.
