# Vue reactivity implementation guide

## When to load this reference

Load when choosing between reactivity primitives, diagnosing why an effect does or does not run, designing cleanup for an async composable, or checking SSR isolation.

## Decision table

| Situation | Choose | Avoid |
|---|---|---|
| Primitive or single replaceable value | `ref` | `reactive` (cannot hold a primitive) |
| Stable object, property-level updates, many consumers | `reactive` | Reassigning the variable |
| Large immutable array or object replaced on update | `shallowRef` plus immutable replacement | Deep `reactive` over thousands of rows |
| Third-party instance, map, chart, class | `markRaw` or `shallowRef` | Deep proxying foreign objects |
| Subset passed to a function or composable | `toRef`/`toRefs` | Destructuring |
| Derived value | `computed` | A watcher that writes another state |
| External effect caused by state | `watch`/`watchEffect` | `computed` with side effects |
| Read-only exposure | `readonly` | Handing out the mutable store |
| Force update after in-place shallow mutation | `triggerRef` | Pretending nothing changed |
| Wait for DOM update | `await nextTick()` | A timer |

## Dependency-tracking rules

1. An effect tracks only reactive reads performed while it is active.
2. `reactive` tracks property reads; `ref` tracks `.value`.
3. A branch not taken is not tracked. Changing the branch condition re-runs and may change the dependency set.
4. Reading outside an effect does not subscribe.
5. Copying a value out of a reactive object creates a snapshot, not a link.
6. Reassigning a reactive binding does not change what other holders of the old proxy see.
7. `markRaw`/`shallowRef` stop deep tracking by design; replace the whole value to notify.
8. Effects created in a component scope stop on unmount; effects at module scope do not.

## Watcher diagnostic tree

Ask in order:

1. **Should this be derived?** If the value is a function of existing state, use `computed` and stop.
2. **What is the source shape?** A getter returning a primitive tracks that read. A reactive object is deep by default. An array of sources tracks each. A getter returning an object tracks only the reference unless `deep` is set.
3. **Is the callback running at all?** Log or test the source change. If not, the source is not tracked (conditional read, copied primitive, raw object).
4. **Is it running too often?** Deep watch on a large graph, multiple sources, or a watcher writing something it reads.
5. **Is it running at the wrong time?** Default flush is `pre` (before DOM update). Use `post` for DOM reads. `sync` runs immediately and can cascade.
6. **Does it survive unmount?** Check scope and cleanup. A request, interval or listener without cleanup leaks.
7. **Is the result stale?** Async callbacks race. Abort the previous request or tag results with a sequence number.

## Cleanup checklist

- Timers: `clearInterval`/`clearTimeout` in cleanup.
- Listeners: remove exactly the handler added.
- Observers: `IntersectionObserver`, `ResizeObserver`, `MutationObserver` disconnect.
- Requests: `AbortController`, or ignore results after teardown by generation token.
- Subscriptions: unsubscribe from stores, sockets, media queries.
- DOM: restore focus, attributes or body scroll locks.
- Third-party widgets: call their destroy method.
- Order: stop producing new work first, then release resources, then clear state.

In a component, cleanup belongs in the watcher (`onCleanup`/`onWatcherCleanup`), `onUnmounted`, or `onScopeDispose`. Prefer the narrowest owner.

## effectScope patterns

```js
// Component-scoped: stops on unmount automatically.
// Detached, intentionally global: you own the stop.
const scope = effectScope(true);
scope.run(() => {
  watch(source, handler);
});
// later
scope.stop();
```

Rules:

- Never create a module-level watcher for per-request state; in SSR it is shared across requests.
- A composable that creates effects should run in the caller's scope or create and return a scope it can stop.
- `onScopeDispose` is for cleanup inside a scope that is not a component.
- Test that `stop()` actually stops the effect.

## Async reactivity

A `computed` cannot await. Model async work explicitly:

```js
const state = ref({ status: 'idle', data: null, error: null });

watch(query, async (q, _old, onCleanup) => {
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  state.value = { status: 'loading', data: state.value.data, error: null };
  try {
    const data = await fetchResults(q, { signal: controller.signal });
    state.value = { status: 'success', data, error: null };
  } catch (error) {
    if (!controller.signal.aborted) {
      state.value = { status: 'error', data: null, error };
    }
  }
});
```

Keep the last good data if the UI should not flash empty. Decide whether stale responses may win: usually they must not.

## SSR isolation rules

- Create app, router, store and any request-scoped reactive state per request.
- Do not export a mutable `reactive`/`ref` singleton that holds user data.
- A module-level cache is acceptable only if it is keyed by identity and cannot cross tenants; document the key and invalidation.
- Serialize only what the client needs, and hydrate before the first render.
- Test by rendering two requests with different users in the same process and asserting no leakage.

## Vue 2 notes

- Reactivity is `Object.defineProperty`-based in Vue 2: adding a property or setting an array index needs `Vue.set`/`$set` (or `$delete`).
- `Vue.observable(obj)` creates reactive state for simple stores.
- Vue 2.7 includes a composition API subset; `@vue/composition-api` provides a different subset. Check which one and its exact version.
- `watchEffect`, `effectScope`, `toRefs`, `shallowRef` and `onWatcherCleanup` may not exist. Use version-valid alternatives.
- Consider whether the correct decision is to stay, to adopt the plugin, or to plan a Vue 3 migration. Do not mix the models silently.

## Verification recipes

- **Update test:** change the source, `await nextTick()`, assert the consumer sees the new value.
- **Non-update test:** change an unrelated value, assert no re-run (spy on the effect).
- **Teardown test:** unmount, advance fake timers, assert no callback, no pending request and no listener.
- **SSR test:** render with user A, then user B, assert the second render never contains A's data.
- **Performance check:** profile before switching models; compare render/effect counts, not intuition.
