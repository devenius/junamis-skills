---
name: javascript
description: "Use when a JavaScript task spans browser and server hosts or the host is not yet identified: choosing module format and build targets, sharing code across entry points, composing asynchronous work with cancellation, propagating errors across boundaries, or reviewing a change for cross-runtime correctness. Routes to the language, browser-runtime and server-runtime capabilities and states the shared rules."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: javascript
  category: languages
  kind: language
---

# JavaScript

## Purpose and activation

Produce a coherent, evidence-backed JavaScript decision when the same code, conventions or build serve more than one host. The family frames the problem, selects the narrowest child capability, and keeps module, async, error and compatibility rules consistent across the browser/server divide.

Activate when:

- shared JavaScript is used by a browser bundle and a server process and the async data layer, module strategy or error model must become consistent;
- a new plain JavaScript project needs a module format, runtime target, lint/format/test setup and a build strategy;
- a review spans client and server entry points and must decide where each defect belongs;
- a task names JavaScript but not the host, the capability or the failing mechanism;
- a compatibility claim ("this works in our targets") has no recorded version evidence.

Deactivate when the task resolves to one host or one mechanism; load that capability directly.

## When not to use

- Component rendering and reactivity: use the detected framework skill (`react`, `vue`, `angular`, `svelte`), not this family.
- Layout, accessibility, focus or visual design: use `frontend` and its children.
- Node.js streams, worker threads, process signals, memory or profiling: use `javascript-server-runtime` or the detected `nodejs-*` capability.
- DOM, `fetch` policy, storage, service workers, CSP or browser scheduling: use `javascript-browser-runtime`.
- Type-system design, compiler options or declaration output: use `typescript`.
- HTTP status codes, API envelopes or service architecture: use `api-design` or `backend-http-api` (planned).
- Bundler aliases, chunk splitting or transform configuration: use the detected `vite`/`webpack`-class skill; this family states only the module semantics the bundler must preserve.
- Package `exports`, lockfiles, workspaces or registry behaviour: use `nodejs-packaging` (ready) or `package-managers-javascript` (planned).
- One host-independent semantic defect: use `javascript-language` directly.

## Project discovery

Establish and record these before recommending a change. Mark unknowns instead of assuming them.

| Area | Evidence to collect |
|---|---|
| Runtime and target | `package.json` `engines`, CI image, `node --version`, browser support matrix or `browserslist`, bundler target, `tsconfig` `target`/`lib`. |
| Module strategy | `package.json` `type`, `.mjs`/`.cjs` files, bundler entry points, `tsconfig` `module`/`moduleResolution`, package `exports` conditions. |
| Source versus output | Syntax the source uses, transpiler and version, polyfill entry, import attributes, whether the build emits ESM or CJS. |
| Entry points | Browser bundle, SSR/server entry, worker entry, test environment. Name every global or `node:*` import each one touches. |
| Async and error conventions | Existing `AbortSignal` use, timeout/retry policy, error wrapper and `cause`, global rejection/exception handlers, logging fields. |
| Verification | Test runner, browser runner, lint/format/type-check commands, CI jobs, and which host each scenario must pass in. |
| Constraints | CSP or Trusted Types, SSR, bundle-size budget, supported browser matrix, deployment topology and rollback path. |
| Acceptance | Observable behaviour that proves completion, including the host and version where it must hold. |

Useful read-only checks, when the project has the corresponding file:

```bash
node --version
node -e "const p=require('./package.json'); console.log(p.engines, p.browserslist, p.type)"
git grep -n '"target"\|"lib"\|"module"' -- 'tsconfig*.json'
git grep -n 'polyfill\|core-js\|@babel/preset-env' -- package.json src
```

Do not infer the target from the machine you are on. The author's runtime is not the deployment target.

## Workflow

1. **Frame the outcome.** State the cross-runtime decision or change and the acceptance scenario, including the host and version where it must hold.
2. **Discover the environment.** Complete the table above. Separate observed facts from assumptions.
3. **Classify the request.** Decide whether it is language semantics, browser host behaviour, server host behaviour, or a cross-boundary design question. Then select a child.
4. **Reproduce or specify.** For a defect, capture the smallest failing case and observed versus expected behaviour. For new work, write the scenario before choosing an implementation.
5. **Choose the safe default.** Prefer the project's existing module system, async style and error convention. If they must change, state migration cost, interop risk and rollback.
6. **Design the boundary.** Separate pure shared code from host bindings; define entry points, serialization, cancellation and error mapping before editing.
7. **Implement narrowly.** Keep the change inside the identified boundary. Do not combine a module-format migration with a behavioural fix or silently add a polyfill or dependency.
8. **Verify in the target host.** Run the project's formatter, linter, type checker and tests, then exercise the scenario in the browser or server runtime that matters. For shared code, exercise both entry points or record which one was not exercised.
9. **Report.** Name files, runtime/target evidence, commands run, residual risk, and whether the result is complete, partially verified or blocked.

### Child selection

| Child | Select when | Status and fallback |
|---|---|---|
| `javascript-language` | Scope, closures, module semantics, promises/microtasks, iterators, error propagation or value coercion is the question, independent of host. | Ready. Use it for language-level fixes. |
| `javascript-browser-runtime` | Event loop and rendering, DOM, `fetch`, workers, storage, origin or CSP is the question. | Ready. If it is absent from the installed set, apply this family's discovery and boundary rules, consult MDN/browser compatibility data, and mark browser internals as a gap. |
| `javascript-server-runtime` | Async I/O, streams and backpressure, cancellation, resource lifetime or runtime module resolution is the question. | Ready. If it is absent from the installed set, use the detected Node/Deno/Bun documentation and record its version; mark runtime internals as a gap. |

A child may be absent from an installed set even when this repository implements it. Check `skills/<id>/SKILL.md` before declaring it unavailable, and never simulate a missing child's host-specific guidance from memory. Loading all three is not a default; select by the failing behaviour and the host that reproduces it.

### Decision points

- **Language versus host.** If the defect reproduces in a plain module with no DOM or server API, it is a language question. If it needs a specific global, scheduler or I/O primitive, it belongs to a runtime child.
- **Shared core versus separate binding.** If both hosts can use the same behaviour and imports, extract a pure core. If behaviour or imports differ materially, ship separate entry points instead of branching deep inside shared code.
- **Build-time substitution versus runtime detection.** Prefer build-time entry selection when unused host code must not ship. Use capability detection when the same module genuinely runs in both hosts and the branch is small.
- **One module system versus interop.** Prefer one module system per graph. Accept ESM/CJS interop only at a package boundary, and test it from a real consumer.
- **Containment versus root cause.** Containment is acceptable during an incident, but record the unresolved cause and schedule it.

## Correctness, security, performance and operations

**Correctness**

- A feature is available only when both the detected engine/target and the build pipeline support it. Distinguish syntax transformation from missing runtime APIs.
- Verify the imported module instance is the one you expect. Two copies of a package (ESM and CJS, or duplicate workspace versions) do not share state.
- Keep shared modules free of host globals. `typeof window` or `typeof process` checks hide a boundary that should be an entry point or a documented capability probe.
- Every started promise needs an owner: an awaited call, a returned promise, or a tracked task with cancellation. Unhandled rejections are defects, not noise.
- Preserve the original error as `cause`; map it to a host-appropriate response at the boundary without discarding context.
- Test the failure path, not only the success path: rejection, timeout, cancellation, empty input and wrong-host execution.

**Security**

- Validate and normalise untrusted input at the boundary. Never let coercion decide authorization or privilege.
- Do not use `eval`, `new Function`, string timers or unvalidated `innerHTML`. Route rich content through the project's sanitizer and CSP/Trusted Types policy.
- Do not disable TLS verification, weaken CORS or skip authorization to make shared code "work". A cross-runtime shortcut that weakens a trust boundary is a regression.
- Treat environment variables, tokens, cookies, request bodies and error causes as sensitive. Redact before logging or serialising.
- Treat a new dependency or polyfill as a supply-chain decision: check provenance, install scripts and the actual resolved version.

**Performance**

- Name the measured budget: bundle bytes, parse/evaluate time, long tasks, latency or memory. Do not claim a performance property without a baseline.
- Keep blocking work off the browser main thread and the server event loop. Use the host's async API or move work to a worker.
- Bound concurrency and buffers. Unbounded `Promise.all`, retries or queues turn a latency problem into an outage.
- Use dynamic `import()` and code splitting when the initial bundle is the constraint; verify the emitted chunks actually load in the target host.
- Measure retained memory before blaming closures; a closure is a leak only when it keeps an unwanted object reachable.

**Maintainability**

- Follow the surrounding module layout, naming, async style and error taxonomy. One convention per repository beats a mixture of local preferences.
- Keep imports at the top, cycles out of the graph, and side effects explicit. Do not add a barrel file that accidentally re-exports the world.
- Remove dead code created by the change. Leave a comment only where the boundary or workaround is not self-evident.
- Separate a module migration, a behavioural fix and a dependency upgrade into distinct changes.

**Operations**

- Record how each entry point is built and deployed, and which artifact was verified.
- Keep source maps and build metadata available for the deployed artifact; do not publish secrets in them.
- Define rollback or a feature flag before changing a shared module that both hosts load.
- Observe unhandled rejections, uncaught exceptions, long tasks and error rates per host. A global handler is a reporter of last resort, not a recovery strategy.

Version-dependent advice: module resolution, top-level `await`, import attributes, `using`, `structuredClone`, `Promise.try` and newer combinators vary by engine and build target. Confirm support in the detected version and record the check date.

## Failure modes and recovery

- **Wrong-runtime assumption.** Code works on the server because a global exists there, then fails in the browser (or the reverse). Identify the offending import/global, split entry points, and add a host-specific test.
- **Module-format mismatch.** `require` of an ESM-only dependency, a dual-package hazard, or a bundler resolving a different condition than the runtime. Inspect the resolved entry and `exports`; do not disable strict resolution as a fix.
- **Floating promise or unhandled rejection.** The process exits or the request hangs while logs look clean. Attach an owner at the boundary, add cancellation/timeout, and test the rejection path.
- **Closure or listener retention.** Long-lived callbacks retain DOM nodes, buffers or request contexts. Remove listeners/observers, bound caches, and measure retained memory.
- **Lost error context.** A wrapper rethrows a string or drops `cause`, making production diagnosis impossible. Preserve the original error, add operation context, and redact secrets.
- **Blocking the host.** Synchronous I/O or a CPU-heavy loop on the main thread or event loop. Move work to a worker, chunk it, or use an async API; verify with a lag/long-task measurement.
- **Unsafe dynamic execution.** `eval`, `new Function`, unvalidated `innerHTML`, or prototype mutation from untrusted input. Remove it or route through the project's sanitization and CSP policy.
- **Unverified compatibility claim.** A feature is recommended without checking the declared target. Downgrade the claim, cite the support source and date, or provide a tested fallback.
- **Diff mixes concerns.** A module migration hides a behavioural regression. Revert to one concern, land it with its own verification, then continue.

Recovery: stop at the failed boundary, preserve the smallest reproduction, and state what could not be exercised. Do not use production credentials, customer data or live traffic in reproduction. Report `blocked` when the required runtime, browser or dependency is unavailable.

## Verification and completion criteria

The family task is complete when:

- the detected runtimes, browser targets, module strategy and build pipeline are recorded with evidence;
- the selected child, and the rejected ones, are justified;
- the shared code path and every distinct entry point are identified;
- formatter, linter, type checker and relevant tests pass, or a pre-existing failure is shown with its baseline output;
- at least one target-host scenario is executed; any unexecuted host is named as unverified;
- every compatibility claim cites the target version or a support source with a date;
- no irreversible or shared action was taken without the required approval;
- the report lists files, commands, observations, residual risk and status (`complete`, `partially verified`, `blocked`).

Use the project's own commands rather than substitutes. Typical evidence: `node --test`, the detected test runner, a browser runner, a production bundle build, and a manual or automated scenario in the target browser/server. Never report a check as passed unless it ran.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

Load only what the task needs. None is mandatory.

- `javascript-language` — host-independent semantics. Load for module, promise, iterator, scope or error-mechanism questions.
- `javascript-browser-runtime` — DOM, `fetch`, workers, storage, origin and CSP. Load when the browser host is the cause.
- `javascript-server-runtime` — async I/O, streams, cancellation, resource lifetime and runtime resolution. Load when the server host is the cause.
- `typescript` — when the code is typed or public types change; do not duplicate its compiler guidance here.
- `software-engineering` — implementation, debugging, refactoring and review discipline around the JavaScript decision.
- `project-discovery` — when the stack, versions or environment are unknown and the table above is insufficient.
- `frontend` — when browser behaviour is part of a UI feature; `frontend-performance` (planned) — when the constraint is a measured rendering budget.
- `backend` / `backend-http-api` (planned) — when server JavaScript is part of an HTTP service; this family does not own API contracts.
- `testing` / `testing-unit` (planned) — when test strategy, not a JavaScript test shape, is the missing input.
- `security` / `security-web-security` (planned) — when untrusted input, XSS, CORS, secrets or supply-chain risk is central.
- `package-managers` / `package-managers-javascript` (planned) — when the module problem is really lockfile, workspace or registry behaviour.
- The detected `vite` (planned), `webpack` or other bundler skill — when the answer depends on bundler configuration.

## External recommendations

None. JavaScript guidance comes from ECMAScript, MDN and the detected tool's official documentation. No external skill is required, and none should be bundled. If a project already uses an approved external recommendation, treat it as optional and keep this family's first-party guidance as the fallback.

## Sources

- MDN, *JavaScript* landing page, last modified 2026-10-28: https://developer.mozilla.org/en-US/docs/Web/JavaScript
- MDN, *JavaScript modules*, last modified 2026-11-09: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules
- MDN, *Modules across platforms*, last modified 2026-11-09: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules/Modules_across_platforms
- MDN, *Promise*, last modified 2026-10-26; its specification links resolve to the ECMAScript 2027 Language Specification: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise
- MDN, *JavaScript execution model*, last modified 2026-11-02: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model
- TC39, `tc39/ecma262` repository README, accessed 2026-12-07, describing the current draft of ECMA-262: https://github.com/tc39/ecma262
- Node.js v26.14.0, observed with `node --version` on 2026-12-07; semantic probes are recorded in the `javascript-language` sources. No browser was available in the authoring environment; browser claims must be verified in the project's matrix.

## Reference map

- [Targets and modules](references/targets-and-modules.md) — load when choosing a module format, reading target configuration, or deciding what the build must preserve.
- [Runtime boundaries](references/runtime-boundaries.md) — load when shared code crosses browser/server entry points or a boundary defect is suspected.
- [Failure modes](references/failure-modes.md) — load when diagnosing a cross-runtime failure and you need symptom, cause, diagnostic and recovery.
