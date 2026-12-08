---
name: svelte-reactivity
description: "Use when a Svelte value updates at the wrong time, does not update, updates too often, or leaks: debugging runes ($state, $derived, $effect) versus legacy $: statements, choosing between stores, context and component state, migrating $: to $derived/$effect, cleaning up subscriptions and effects, or keeping reactivity SSR-safe. Covers Svelte 5 runes and Svelte 3/4 legacy syntax as version-specific alternatives rather than one blended model."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: svelte
  category: web-frontend
  kind: capability
---

# Svelte reactivity

## Purpose and activation

Own Svelte's reactivity: runes (`$state`, `$derived`, `$effect`, `$props`, `$bindable`) and legacy syntax (`let`, `$:`, stores) as version-specific alternatives, plus stores, context, lifecycle, cleanup, SSR safety and the rules that make updates predictable. It answers "why did this update, why not, and which reactivity generation should this code use".

Activate when:

- a `$state` array or object mutates but a `$derived` value does not update;
- a legacy `$:` statement runs in the wrong order or before a dependency is initialized;
- a store subscription leaks or updates after the component is destroyed;
- you must choose between `$state`, `$derived`, a store and a context value;
- you are migrating `$:` statements to `$derived`/`$effect` without changing behavior.

## When not to use

- Props, snippets, events, bindings or component composition are the subject: use `svelte-components`.
- SvelteKit `load`, form actions or route data are stale after navigation: use `sveltekit*` (planned) or `state-management`.
- Choosing a global state library is the question: use `state-management`.
- Hydration mismatch is the symptom and the rendering strategy is the fix: use the SSR guidance in `svelte` or SvelteKit.
- Generic JavaScript event-loop or promise mechanics are the question: use `javascript`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Svelte version | From `package.json` and the lockfile. Runes exist only in Svelte 5; legacy `$:` works in 3, 4 and 5. |
| Syntax mode | Per component: runes, legacy or mixed. Mixed mode has rules (for example `$props` cannot coexist with `export let`). |
| Framework | SvelteKit present? SSR/prerender exports? This decides whether module-level state is per-request or per-app. |
| State inventory | Stores (`*.svelte.js`, `stores.ts`), context providers, component state and server-loaded data. Note which are module-level. |
| Symptom | Not updating, updating too often, wrong timing, leaking after destroy, or a model-selection/migration question. |
| Consumers | Every component or module that reads the value, and whether it copies or derives. |
| Tests | Existing store/component tests, fake timers, and whether SSR is exercised. |

## Workflow

1. **Discover.** Record the Svelte major and syntax mode, SvelteKit presence, store usage, SSR mode and the exact symptom. Read the component or store and its consumers.
2. **Classify.** Not updating, updating too often, updating at the wrong time, leaking after destroy, or a model-selection/migration question.
3. **Trace the dependency.** Identify the reactive source, the consumer and the broken link: a non-reactive copy, a missed mutation, the wrong rune, an implicit `$:` dependency or an unscoped store.
4. **Choose the generation-appropriate model.** Runes: `$derived` for derivation, `$state` for local mutable state, `$effect` for external synchronization. Legacy: `$:` for derivation, stores for shared state.
5. **Make lifecycle explicit.** Clean up subscriptions, timers and listeners; tie effects to component lifetime; guard browser-only work for SSR.
6. **Handle async states.** Define loading, error, empty, cancellation and retry before coding.
7. **Verify.** Test updates after source changes, teardown with fake timers, SSR render isolation and migration parity. Run `svelte-check`, tests and build.
8. **Report.** State the broken dependency, chosen model, cleanup guarantees, version constraints and remaining risks.

### Runes

- `$state(value)` is deeply reactive through a proxy for objects and arrays. `$state.raw(value)` is shallow: reassign to update. `$state.snapshot(value)` returns a plain copy for serialization or APIs that dislike proxies.
- `$derived(expression)` computes from dependencies. `$derived.by(() => { ... })` is for multi-statement derivations. Never assign state inside a derived.
- `$effect(fn)` runs after the DOM updates and re-runs when its dependencies change. Return a cleanup function. `$effect.pre` runs before the DOM update. Use `untrack()` to read a value without subscribing, and `$effect.root()` to create an effect scope outside a component.
- Runes compile only in `.svelte`, `.svelte.js` and `.svelte.ts` files, and each rune has placement rules (`$derived`/`$effect` need an initialization or effect context); do not use them from plain `.js`/`.ts`.
- `$inspect` is a development aid; it is not a state mechanism.

### Derived versus effect

| Need | Use |
|---|---|
| A value computed from other state | `$derived` / `$derived.by` (or `$:` in legacy) |
| Synchronizing with the DOM, a subscription, analytics or a third-party library | `$effect` with cleanup |
| Reading state without creating a dependency | `untrack()` |
| Running before DOM update | `$effect.pre` |
| A scope that outlives a component | `$effect.root()` |

If an effect writes state that another effect or derived reads, you probably have a derivation in disguise or a loop.

### Legacy reactivity

- `$:` statements are top-level only, run after other script code, and depend on the variables they reference. The compiler detects dependencies syntactically; a mutation it cannot see does not trigger it.
- Ordering follows dependencies, not source order. A `$:` that depends on a not-yet-initialized declaration is a bug, not a race to patch.
- Prefer explicit functions and `$:` assignments over side-effectful reactive blocks.

### Stores

- `writable(initial)`, `readable(initial, start)` and `derived(stores, fn)`; `get(store)` reads once.
- Auto-subscription `$store` works only at component top level and unsubscribes on destroy. Outside a component, subscribe manually and unsubscribe.
- A custom store is any object with a `subscribe` method that returns an unsubscribe function.
- Stores remain the right tool for module-level shared state and for interop with legacy code. Do not use a store for local component state that `$state` expresses.

### Context and lifecycle

- `setContext`/`getContext` scope sharing to a component subtree and to each SSR request. Use symbol keys and read reactively.
- `onMount` runs in the browser only; `onDestroy` cleans up; `tick` awaits pending updates; `beforeUpdate`/`afterUpdate` are legacy.
- Prefer an effect or an action for DOM work; prefer an event handler for user actions.

### Async reactivity

- `{#await promise}` renders pending, error and success branches.
- Guard races: ignore stale responses or cancel them; tie cancellation to component lifetime.
- Route data belongs to SvelteKit `load`; this skill handles in-component async state.

### SSR and performance

- Module-level mutable stores are shared across requests in SSR. Use request-scoped data, `load` or context.
- Guard `window`, `localStorage` and media queries.
- Hydration-safe initial values must match the server render.
- Deep `$state` on large immutable structures is costly: use `$state.raw` when you replace rather than mutate.
- Over-broad effects and unnecessary store subscriptions cause excessive renders; narrow the dependency.

## Correctness, security and operations

- **One source of truth.** Do not copy a prop or store value into local state and then keep both in sync.
- **Derive, do not store.** A value computable from state should be `$derived`, not another `$state` updated by an effect.
- **Cleanup is mandatory.** Every subscription, timer, listener and async request needs an unsubscribe or cancellation path.
- **SSR isolation.** Never put user or request data in module scope. Confirm with a two-request test.
- **No write-in-derived.** Mutating state inside `$derived` or `$:` creates loops and unpredictable ordering.
- **Version-dependent:** `$state.raw`, `$derived.by`, `$effect.pre`, `untrack`, `$effect.root` and `$inspect` are Svelte 5. `$:`, `beforeUpdate`/`afterUpdate` and `$store` auto-subscription in components are shared with legacy. Check the installed major.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Rune/legacy mixing | Decide the generation for the component; convert fully or revert |
| Deep-state surprise | Check whether the object is a `$state` proxy, raw or plain; assign a new value or make it deep state |
| Effect for derivation | Move the computation to `$derived`; keep the effect only for external sync |
| Effect loop | Stop writing state the effect reads; split or untrack; move to a handler |
| Legacy ordering | Draw the dependency graph; extract functions; prefer `$:` assignments over side effects |
| Store leak | Use `$store` in components or unsubscribe on destroy; add a teardown test |
| SSR singleton | Move request data to `load`/context/per-request factory; add a two-request test |
| Context loss | Read at use time; use a symbol key |
| Browser globals | Guard with `onMount` or `browser`; add an SSR smoke test |
| Over-reactivity | Narrow state, use `$state.raw`, split effects |
| Migration regression | Pin behavior with tests; convert `$:` to `$derived` first, effects only when needed |
| Blocked by unknown major/syntax mode, unreproducible timing or SSR-only leakage | Report `blocked` with the missing evidence and the smallest decision needed |

## Verification and completion criteria

```bash
pnpm exec svelte-check --tsconfig ./tsconfig.json
pnpm test            # update, teardown, migration-parity and SSR-isolation tests
pnpm build           # production build, including SSR if used
```

Add a test that changes the source and asserts the rendered output, a teardown test with fake timers, and an SSR test that renders two requests with different data. Complete when the dependency is traced, the chosen primitive fits the generation, cleanup and SSR isolation are proven, no effect computes derived state, and migration parity is tested.

## Related first-party skills

- `svelte` — parent entry point.
- `svelte-components` — props/snippets/events and the component boundary around context.
- `svelte-testing` — reactivity, store and SSR tests.
- `state-management` and `state-management-*` — vendor-neutral store and server-state ownership.
- `typescript` — rune/store typing and `svelte-check`.
- `performance` — when reactivity cost becomes a measured problem.
- `sveltekit-rendering` (planned) — SSR, prerender and invalidation at the route level.

## External recommendations

None. `catalog/external-skills.yaml` lists no Svelte-specific external skill. Use official Svelte runes, legacy-reactivity and store documentation. First-party fallback: this capability, `svelte` and svelte.dev.

## Sources

- Svelte documentation: runes, legacy reactivity, stores, context and lifecycle hooks. https://svelte.dev/docs/svelte/what-are-runes (accessed 2026-12-08).
- Svelte releases: https://github.com/sveltejs/svelte/releases (accessed 2026-12-08).
- Exact versions and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Runes and legacy](references/runes-and-legacy.md) | Choosing or migrating between the two reactivity generations |
| [Stores and lifecycle](references/stores-and-lifecycle.md) | Designing store ownership, cleanup, context and SSR isolation |
| [Failure modes](references/failure-modes.md) | A stale, looping, leaking or timing-dependent value needs diagnosis |
| [Sources](references/sources.md) | Verifying which Svelte page or version supports a claim |
