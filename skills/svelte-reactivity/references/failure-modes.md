# Svelte reactivity failure modes

## When to load this reference

Load when a reactive value is stale, loops, fires too often, fires at the wrong time, or survives after the component is gone.

## Diagnosis sequence

1. Identify the **source** (state, prop, store, context, server data).
2. Identify the **consumer** (template, derived, effect, store subscriber).
3. Ask whether the consumer actually **subscribes** to the source or holds a copy.
4. Check the **generation** (runes or legacy) and whether the file is treated as runes mode.
5. Check **lifetime** (component, module, request) and **cleanup**.
6. Reproduce with a failing test before changing code.

## Catalog

### Deep-state surprise

**Symptom:** Mutating a nested property does not update the view.
**Cause:** The value is `$state.raw`, a plain object, or a copy taken from a proxy.
**Recovery:** Use deep `$state`, reassign a new object, or make the mutation go through the reactive owner. Add a test that mutates and asserts the DOM.

### Non-reactive copy

**Symptom:** A prop or store value is stale inside a function or closure.
**Cause:** The value was destructured or copied once.
**Recovery:** Read at use time, pass a getter, or derive from the live source.

### Effect for derivation

**Symptom:** Extra renders, a second source of truth, or values that settle one tick late.
**Cause:** `$effect` assigns a value that could be computed.
**Recovery:** Replace with `$derived`/`$derived.by`. Keep effects for external synchronization only.

### Effect loop

**Symptom:** An effect re-runs endlessly or the browser warns about updates in effects.
**Cause:** The effect writes state it reads, directly or through a store.
**Recovery:** Stop writing read state; move the write to an event handler; split the effect; use `untrack()` for the read.

### Legacy ordering

**Symptom:** `$:` runs before a dependency is initialized or in an unexpected order.
**Cause:** Implicit dependencies and topological ordering the author did not model.
**Recovery:** Draw the dependency graph, extract pure functions, assign in dependency order, or migrate to `$derived`.

### Store leak

**Symptom:** Updates after destroy, test pollution, growing listener count.
**Cause:** Manual `subscribe` without unsubscribe, or a module-level subscription.
**Recovery:** Use `$store` in components or unsubscribe in `onDestroy`. Add a teardown test with a spy.

### SSR singleton

**Symptom:** One user sees another's data, or tests fail only when run together.
**Cause:** A writable store at module scope holds request or user data.
**Recovery:** Request-scoped store, `load` data, or context. Add a two-request isolation test.

### Context loss

**Symptom:** Context values never update.
**Cause:** Destructured once, or a string key collides.
**Recovery:** Read at use time or expose a store/getter; use a symbol key.

### Browser global

**Symptom:** SSR/prerender throws on `window`, `document` or `localStorage`.
**Cause:** Access at module or instance initialization.
**Recovery:** Move into `onMount`, guard with a browser check, or provide a server-safe fallback.

### Over-reactivity

**Symptom:** Large structures become slow, effects fire constantly.
**Cause:** Deep proxies over big immutable data, broad effect dependencies, redundant store subscriptions.
**Recovery:** Use `$state.raw`, narrow the dependency, split derived chains, and measure before optimizing further.

### Migration regression

**Symptom:** Behavior changes after converting `$:` to `$effect`.
**Cause:** Mechanical conversion that changed timing or created loops.
**Recovery:** Convert derivations to `$derived`, keep effects only for side effects, and assert parity with tests.

## Reporting blocked work

Report `blocked` when the Svelte major or syntax mode is unknown, the timing issue is not reproducible, or the leak appears only under real SSR traffic. State what you tried, the evidence you have, and the smallest thing needed to proceed.
