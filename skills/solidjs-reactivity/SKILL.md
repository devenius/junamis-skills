---
name: solidjs-reactivity
description: "Use when SolidJS values do or do not update: signals, memos, effects and their compute phases, stores and draft updates, batching and staged writes, async sources and resources, ownership and disposal, or the choice between a signal, memo, store and resource. Traces the reactive graph to the broken dependency or wrong owner and prescribes a fix with a test; component control flow and boundaries belong to solidjs-components."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: solidjs
  category: web-frontend
  kind: capability
---

# SolidJS reactivity

## Purpose and activation

Diagnose and design Solid's fine-grained reactive graph: what a computation tracks, when updates land, how stores notify per property, and which owner disposes each computation. The goal is one source of truth per value, an explicit owner for every computation, and a test that proves the update, cache, cleanup or async state.

Activate when:

- a memo does not recompute after a store change, or updates when it should not;
- an effect creates a subscription on every navigation and never disposes;
- you must choose between a signal, a memo, a store, a resource or an async memo;
- a prop getter is read once and the child never updates (the component contract side is `solidjs-components`);
- several writes should land as one update, or a read right after a write returns the old value;
- an async search races and older results win;
- you suspect over-subscription, stale closures or an SSR cross-request leak.

Deactivate when the question is JSX structure, control flow, context, boundaries or accessibility: use `solidjs-components`.

## When not to use

- Control-flow components, children, context, loading/error boundaries or component composition: `solidjs-components`.
- Route data loading or SSR entry points owned by SolidStart: a SolidStart skill when available.
- Vendor-neutral store or server-state selection: `state-management`.
- Test harness, runner or fixture setup: `testing` and the project's tooling.
- Signal/store/resource type gymnastics: `typescript`.
- A measured performance regression: `performance` after a profile exists.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Core line | `solid-js` version. 1.x and 2.x differ in effect shape, write timing, store setters, resources and lifecycle helpers. |
| Renderer | `solid-js/web` (1.x) or `@solidjs/web` (2.x); SSR, streaming or CSR. |
| Symptom | The exact value, where it should update, where it does not, and the smallest reproduction. |
| Graph | The source signal/store, the computation that should track it, and the owner that created it. |
| State shape | Signals versus stores; local versus context versus module scope; resources or async memos. |
| Async | Fetch layer, abort support, latest-only needs, error and empty states. |
| Test runner | Vitest/Jest, testing-library, and how the project flushes effects. |
| Acceptance | A failing test or recorded interaction that becomes passing. |

If the Solid line is unknown, state the version-agnostic diagnosis and stop before naming version-specific primitives.

## Workflow

1. **Discover.** Record the Solid line, rendering mode, store usage, router/SolidStart presence and the exact symptom.
2. **Classify.** Not updating, updating too often, updating at the wrong time, leaking after disposal, or choosing a primitive.
3. **Trace the graph.** Identify source, reader and the broken link: getter not called, read outside a scope, read after `await`, accidental `untrack`, direct store mutation, wrong owner, or a stale closure.
4. **Choose the primitive.** Derive with a function or memo, hold local state in a signal, structured state in a store, async state in the line's async primitive, and synchronize external systems with an effect.
5. **Make ownership explicit.** Create computations under a component or root, return cleanup, and test disposal.
6. **Handle async states.** Loading, error, empty, latest/race and refetch before coding.
7. **Verify.** Update after source change, memo caching, effect cleanup, resource error/refetch, SSR isolation; then type, lint and build.
8. **Report.** Broken dependency, chosen primitive, ownership guarantee, version constraint and residual risk.

## Correctness, security and operations

### Signals and tracking

- `createSignal` returns `[get, set]`. The getter must be called inside a tracking scope: JSX expression, memo compute, or effect compute/callback. A read in the component body is a snapshot.
- Use the updater form `set(n => n + 1)` when the next value depends on the previous one.
- Equality is checked by default; the setter and signal options differ by line. Confirm before relying on custom equality.
- Writes do not update readers immediately. In 2.x writes are staged and committed on the next microtask; use `flush()` to observe them synchronously (tests, imperative boundaries). In 1.x writes are synchronous; `batch` groups several writes into one update.

### Memos and effects

- A plain derived function has no cache and recomputes per reader. Use `createMemo` when several readers share it, it is expensive, or its equality check should stop a chain.
- A memo must be pure. Never write signals/stores from it.
- 1.x: `createEffect(() => {...})` tracks every read; `on(deps, fn)` makes dependencies explicit; `onMount` is a mount-time effect; `createComputed`/`createRenderEffect` run in render phase.
- 2.x: `createEffect(compute, effect)` separates tracked reads from the untracked side effect; the effect returns cleanup; `on` and `onMount` are replaced by the compute phase and `onSettled`.
- Effects synchronize with external systems (storage, title, sockets, charts). If it derives a value, it is a memo.

### Ownership and disposal

- Every memo, effect and cleanup belongs to the owner running when it was created. Components and context providers are owners; `createRoot` makes one by hand for tests and integrations.
- A primitive created in an event handler or module scope has no owner and is never disposed.
- `onCleanup` (or effect-returned cleanup) releases listeners, timers, aborts and third-party instances.
- On the server, module-level state is shared across requests. Keep state in component/context/request scope.

### Stores

- Use a store for nested objects/arrays whose parts are read separately; a signal for a value replaced as a unit.
- Read properties as values (`store.x`, not `store.x()`), inside tracking scopes.
- Write through the setter. 1.x: path setters or `produce`. 2.x: mutate the draft (`setStore(draft => { draft.x = 1 })`); `produce`'s body is passed directly.
- Direct mutation of the proxy is ignored. Replacing item objects with `map` + spread makes `For` rebuild rows.

### Async sources

- 1.x: `createResource(source, fetcher)` exposes `loading`, `error`, `latest`, `refetch`, `mutate`. Handle all states and races.
- 2.x: an async memo returns a promise that readers see as a plain value; `Loading`/`Errored` handle readiness and failure; `isPending` reports a held update; `refresh` re-asks; `latest` reads an in-flight value.
- Read every reactive input before the first `await`; reads after it are not tracked.
- Register `onCleanup` with an `AbortController` before the first `await` to cancel superseded work.

### `untrack`

Use it for an intentional one-time snapshot that must never follow its source and is never downstream of async data. It silences the symptom, not the cause: if the value should update, move the read into a tracking scope instead.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| React-style thinking (body re-runs, dependency arrays, destructured props) | Read the run-once model; keep props whole; move reads into JSX/computations |
| Untracked read (outside a scope, after `await`, inside `untrack`) | Move the read before the first `await` or into the owning computation; remove the `untrack` |
| Effect for derivation | Replace with a function or memo; delete the duplicate signal |
| Ownership leak (effect/root in a handler or module, no cleanup) | Create under a component/root, return cleanup, test unmount |
| Store mutation (proxy write, row rebuild) | Write through the setter/draft; assign the changed property; keep identity |
| Memo misuse (side effects, cheap value memoized) | Make it pure; drop the memo when it adds no boundary |
| Resource race (older response wins, no error state, refetch loop) | Latest-only guard or abort, explicit states, stable source |
| Batch misuse (assuming async batching, batching writes that must be seen separately) | Know the line's timing; `flush()` at the imperative boundary |
| Stale closure (handler captures an old value) | Read the accessor at call time, or use the updater form |
| Over-subscription (one giant store/effect watching everything) | Split sources by reader; narrower effects and memos |
| SSR leakage (module-level signal/store, browser-only effect) | Per-request/context state; guard browser code |
| Blocked (unknown line, unreproducible timing, SSR-only leak) | Report `blocked` with the evidence needed |

## Verification and completion criteria

Run the project's own checks and record **passed**, **failed** or **not run**:

```bash
pnpm exec tsc --noEmit
pnpm exec eslint .
pnpm test
pnpm build
```

Reactivity-specific evidence:

- a test that changes the source and asserts the reader updated (and a negative case that asserts no over-update where relevant);
- a memo caching/equality test;
- a disposal test: mount, change, unmount, assert cleanup ran and no further work happens;
- an async test with out-of-order responses and an error/refetch path;
- an SSR smoke test that renders twice and asserts no state leaks between renders.

Complete when the broken link is named, the primitive and owner are justified, cleanup is proven, async states are covered, the version constraint is stated, and every check above is reported honestly.

## Related first-party skills

- `solidjs` — family entry and stack discovery.
- `solidjs-components` — props/children access, control flow, context, boundaries.
- `state-management` — vendor-neutral state ownership and server-state policy.
- `typescript` — signal/store/resource typing.
- `testing` — test strategy and harnesses; this skill defines the reactive behavior to assert.
- `performance` — when reactive cost is the measured problem.

## External recommendations

None. `catalog/external-skills.yaml` contains no SolidJS recommendation; use the official Solid documentation and project conventions. Never install, copy or bundle external skill content.

## Sources

- Solid documentation, "Reactivity", https://docs.solidjs.com/concepts/reactivity (Solid 2.0: tracking scopes, memos, effects, ownership, staged writes) — accessed 2026-12-08.
- Solid documentation, "Stores", https://docs.solidjs.com/concepts/stores (draft setters, projections, store reads) — accessed 2026-12-08.
- Solid documentation, "Async reactivity", https://docs.solidjs.com/concepts/async-reactivity (async memos, `isPending`, `latest`, aborting superseded work) — accessed 2026-12-08.
- Solid documentation, "From Solid 1.x", https://docs.solidjs.com/migration/from-solid-1 (effect split, staged writes, store draft setters, resource replacements, removed `batch`/`on`/`onMount`/`produce`) — accessed 2026-12-08.
- Solid 1.x documentation, https://v1.solidjs.com/ (1.x `createEffect`, `on`, `batch`, `produce`, `createResource`, `createRoot`) — accessed 2026-12-08.
- `solid-js` 2.0.5 release (2026-12-06), https://github.com/solidjs/solid/releases; npm registry https://registry.npmjs.org/solid-js/latest.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Tracing a graph, choosing a primitive, fixing a store update, designing async state or ownership |
| [Failure modes](references/failure-modes.md) | A no-update, over-update, race, leak or SSR symptom needs a cause and recovery |
| [Sources](references/sources.md) | Verifying a primitive against a specific Solid line, or recording dated evidence |
