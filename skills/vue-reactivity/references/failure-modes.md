# Vue reactivity failure modes

## When to load this reference

Load when a value does not update, updates too often, updates at the wrong time, leaks after unmount, or shows another request's data. Each entry gives the symptom, cause, recovery and evidence.

## Destructuring loss

**Symptom:** a consumer receives `{ user, isLoading }` and never sees changes; a computed stops updating after `const { count } = state`.

**Cause:** destructuring a `reactive` object copies primitive snapshots (and object references lose the proxy link for reassignment).

**Recovery:** return refs from composables, use `toRefs(state)`, or expose getters. Preserve the reactive object when passing it. Add a test that changes the source and observes the consumer.

**Evidence:** failing-then-passing test for both update and non-update.

## Reassignment loss

**Symptom:** `state = reactive({...})` in a function has no effect for other holders; a nested object replaced wholesale stops updating in a child.

**Cause:** rebinding a local variable instead of mutating the proxy that consumers hold.

**Recovery:** mutate properties, or make replacement the explicit ownership model (return the new object and have consumers use it). Never keep two proxies for the same logical state.

## Computed side effects

**Symptom:** duplicate requests, logs on every read, unpredictable mutations.

**Cause:** performing I/O or writes inside `computed`.

**Recovery:** move the effect to a watcher or event handler; keep computed pure. If the value is async, model an explicit async state instead.

## Watcher storms

**Symptom:** a request per keystroke, a save loop, high CPU on a large list.

**Cause:** deep watch over a large graph, `flush: 'sync'`, multiple overlapping sources, or a watcher that writes the value it watches.

**Recovery:** narrow the source, derive instead, debounce or queue at the effect boundary, remove the feedback loop, and use `shallowRef` with immutable replacement for big data.

## Missing cleanup and leaks

**Symptom:** timers continue after unmount, state updates on a dead component, listeners accumulate, requests finish for a previous user.

**Cause:** no cleanup for intervals, listeners, observers, requests or subscriptions; module-level effects.

**Recovery:** register cleanup in the watcher or `onUnmounted`/`onScopeDispose`, abort requests, and scope the effect. Test with fake timers after unmount.

## Stale async results

**Symptom:** an older search response overwrites a newer one.

**Cause:** concurrent requests without cancellation or generation checks.

**Recovery:** abort the previous request with `AbortController`, or ignore results whose generation is not current. Keep loading/error state explicit.

## Wrong flush timing

**Symptom:** the watcher reads an old DOM node, or a cascade runs before render.

**Cause:** default `pre` flush used for DOM reads, or `sync` used casually.

**Recovery:** use `flush: 'post'` for DOM reads, `nextTick` where appropriate, and avoid `sync` unless a specific synchronous guarantee is required.

## Module-level singleton state

**Symptom:** in SSR, one user sees another's data; in tests, state leaks between cases.

**Cause:** `reactive`/`ref` created at module scope holding request or user data.

**Recovery:** create state per request or per test; if a global cache is intentional, key it by identity, bound it, and document invalidation. Test two requests in one process.

## Over-reactive graphs

**Symptom:** high memory, slow updates on a large dataset.

**Cause:** deep proxies over thousands of objects when only replacement is needed.

**Recovery:** `shallowRef` plus immutable replacement, `markRaw` for foreign instances, or split state by consumer. Measure before and after.

## Vue 2 assumptions

**Symptom:** new properties or array index changes do not update; `watchEffect` is undefined; behavior differs from Vue 3 tutorials.

**Cause:** `Object.defineProperty` reactivity, no proxy, and a partial composition API.

**Recovery:** use `Vue.set`/`$set` and `$delete`, check the composition plugin's version, and prefer the project's model. Note the migration cost rather than mixing models.

## Unreproducible timing bug

**Symptom:** it only happens in production, or "sometimes".

**Cause:** races, hydration, network ordering, or a production-only data shape.

**Recovery:** request a failing test, exact versions, SSR mode, steps and a trace. Report `blocked` rather than guessing; propose instrumentation that is safe to ship.

## Reporting a block

Report `blocked` when the Vue major is unknown, the issue cannot be reproduced, or the leak is observable only in a production request environment. State the missing evidence and the smallest decision needed.
