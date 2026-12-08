# SolidJS reactivity implementation guide

Load this when tracing a reactive graph, choosing a primitive, fixing a store update, designing async state or auditing ownership.

## 1. Primitive decision table

| Need | Primitive | Rule |
|---|---|---|
| Local value replaced as a unit | `createSignal` | Read via getter in a tracking scope; updater form for previous-value updates |
| Derived scalar, one cheap reader | Plain function | Recomputes per call; no cache |
| Derived scalar, shared or expensive | `createMemo` | Pure, cached, equality-checked |
| Nested object/array with independent readers | `createStore` | Per-property tracking; write through setter |
| Cross-subtree sharing | Context + provider factory | Created inside provider; per-request on server |
| Async value (1.x) | `createResource` | Handle loading/error/latest/refetch |
| Async value (2.x) | Async memo | Read as a plain value under `Loading`/`Errored`; `isPending` for held updates |
| External system sync | `createEffect` | Tracked compute, untracked effect, cleanup |
| One-time snapshot | `untrack` | Only when the value must never update and is not downstream of async |
| Explicit owner in tests/integration | `createRoot` | Capture the dispose function and call it |

## 2. Tracking diagnostic tree

Start from the symptom and follow the branches.

### "It never updates"

1. **Is the reader inside a tracking scope?** JSX expression, memo compute, effect compute/callback. If it is in the component body or an event handler, that is the cause.
2. **Was the getter called?** `count` is a function; `count()` is the read. `on={id}` instead of `on={id()}` reads nothing.
3. **Was the value destructured or assigned?** `const { x } = props` and `const x = props.x` freeze it.
4. **Is the read after an `await`?** Reads after the first `await` are not tracked. Move them before it.
5. **Is it inside `untrack`?** Remove it unless the snapshot is deliberate.
6. **Was the source mutated directly?** Store proxy writes outside the setter are ignored.
7. **Is the computation running at all?** Add a temporary log inside the compute function. If it never runs, it may have no owner or may be disposed.
8. **Was it created under the wrong owner?** An effect created in an event handler is never disposed but also may not be part of the expected tree; create it in setup and gate it.

### "It updates too often"

1. **Is a giant store or signal read in one broad scope?** Split sources by reader.
2. **Is an effect writing a value that another effect reads?** Replace with derivation.
3. **Is a memo missing?** A plain function called by several readers recomputes each time.
4. **Is an item object recreated on every read?** `For` rebuilds rows; use a store/projection or stable identity.
5. **Is an effect reading more than it needs?** In 2.x, keep only the reads that should re-run the effect in the compute function.

### "It updates at the wrong time"

1. **Read immediately after a write?** 2.x stages writes until the microtask; call `flush()` at the imperative boundary (not inside an action).
2. **Expecting intermediate states?** Writes in one synchronous turn land together.
3. **Async ordering?** Older responses may resolve later; guard with latest-only or abort.
4. **Render phase versus effect phase?** 1.x `createComputed`/`createRenderEffect` run before paint; `createEffect` after render.

### "It leaks"

1. Find the owner at creation: component, context provider, or none.
2. Event handler or module scope → no owner. Move creation into setup or an explicit root.
3. Missing cleanup for listeners, timers, sockets, observers, third-party instances.
4. Resource or subscription created at module scope on the server → shared across requests.

## 3. Ownership and cleanup checklist

- [ ] Every memo/effect/root has a named owner.
- [ ] Cleanup is returned from the effect (2.x) or registered with `onCleanup` (both lines).
- [ ] Listeners, timers, intervals, sockets, observers, aborts and chart instances are released.
- [ ] Async work is aborted when superseded.
- [ ] No reactive primitive is created in a ref callback or event handler.
- [ ] Module-level state is absent, or explicitly process-wide and server-safe.
- [ ] A disposal test unmounts and asserts cleanup ran.

## 4. Store update rules

| Line | Correct write | Wrong write |
|---|---|---|
| 1.x | `setStore("user", "name", "Ada")` or `setStore(produce(s => { s.user.name = "Ada" }))` | `store.user.name = "Ada"` |
| 2.x | `setStore(draft => { draft.user.name = "Ada" })` | `store.user.name = "Ada"` |

- Read properties as values inside tracking scopes.
- Change only what changed; do not rebuild arrays of objects.
- When a server response replaces a collection, reconcile by key (projection in 2.x, `reconcile` in the lines that provide it) so rows keep identity.
- Platform objects (`Map`, `Set`, `Date`) are stored as-is; reassign the property to notify.

## 5. Async recipe

```text
Source:     <signal/route param/props accessor>
Fetch:      <function(signal) -> Promise>
Latest:     abort superseded request, or ignore results whose token is not current
States:     loading (first), pending (refetch), empty, error, success
Retry:      explicit refresh/reset
Cleanup:    abort on dispose and on source change
SSR:        per-request source; serialized server result where supported
Test:       out-of-order responses, rejection, refetch, unmount
```

1.x sketch:

```ts
const [data] = createResource(source, fetcher);
// read data.loading, data.error, data(), data.latest
```

2.x sketch:

```ts
const data = createMemo(() => fetcher(source()));
// <Loading fallback> ... <Errored fallback> ... {data()} ... </Errored></Loading>
```

Read every reactive input before the first `await`, and register abort cleanup there.

## 6. SSR isolation

- Create signals/stores inside components, context providers or a request-owned root.
- Never put the authenticated user or a token in a module-level signal.
- Guard browser APIs (`window`, `document`, storage, media queries) inside effects or client-only paths.
- Render the same markup on server and first client pass; no random ids or times.
- Test by rendering two requests with different data and asserting no bleed.

## 7. Version register (reactivity)

| Concern | 1.x | 2.x |
|---|---|---|
| Effect | `createEffect(fn)`, `on`, `onMount` | `createEffect(compute, effect)`, `onSettled` |
| Writes | synchronous; `batch` groups writes | staged to microtask; `flush`; `batch` removed |
| Store setter | path setters, `produce` | draft setter |
| Resource | `createResource` + `loading`/`error`/`latest` | async memo + `Loading`/`Errored`/`isPending`/`refresh` |
| Lifecycle | `onMount`, `onCleanup` | `onSettled`, cleanup return, `onCleanup` |
| Selector/derived collection | `createSelector`, `indexArray` | `createProjection`, `mapArray` with options |

Always confirm against the installed version and the migration guide before switching a project from one column to the other.
