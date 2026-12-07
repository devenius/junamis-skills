# Migration and interop

## When to load this reference

Load when moving from Zustand, Redux, Context or a custom store to Jotai/MobX/Valtio/signals/Pinia, or when two models must coexist during a transition. The goal is one canonical owner per value at every step, with a reversible path.

## 1. Rules that prevent a stalled migration

1. **Pick one canonical owner per value.** The bridge may read both, but only one side writes.
2. **Move one feature, not the app.** A pricing panel or a settings page is a slice; the whole store is a rewrite.
3. **Keep the consumer API stable.** Components call one hook/selector before and after the move; they do not import both models.
4. **Freeze new writes on the old path.** New code goes to the new owner; old code remains readable until deletion.
5. **Verify before deleting.** Run the feature's transitions, refresh/Back, SSR and persistence checks.
6. **Set a deletion date.** A bridge without an owner becomes permanent architecture.

## 2. Bridge patterns

### Old store → Jotai atom

```ts
import { atom } from "jotai";
import { useOldStore } from "@/stores/old";

// read-through atom: the old store remains the writer during the transition
export const filterAtom = atom(
  (get) => get(oldFilterAtom),
  (_get, set, next: Filter) => {
    set(oldFilterAtom, next);
    useOldStore.getState().setFilter(next);
  },
);
```

This is a two-writer bridge and must be temporary. A safer version reads from the old store and writes only to it until the atom becomes canonical; then flip the direction and delete the old write.

### Redux/MobX → Jotai

Wrap the old selector in a derived atom that subscribes to the old store, or expose a single adapter hook. Move one slice at a time. Do not duplicate the Redux store into atoms; that creates two caches and two devtools timelines.

### Context → any store

Keep the provider component and its hook signature. Replace the provider's internal `useState`/`useReducer` with the new store, then update consumers to the new selector only when the whole provider is removed. Tests that render the provider keep working.

### Zustand → MobX or Valtio

- **MobX:** create an observable model from the Zustand snapshot; make the Zustand action call the MobX action during the transition, or the reverse, never both.
- **Valtio:** seed a proxy from the Zustand state; subscribe the proxy to the store only while the old path is read-only, then remove the subscription.
- Do not keep a Zustand selector and a MobX computed for the same derived value; choose one and derive the other if needed.

### Signals ↔ React store

Bridge at the component boundary: a component reads the signal and calls the store action, or a store action writes the signal. Do not mirror every signal into React state on every change; that recreates the render cost and two sources of truth.

### Pinia and Vuex

Move one store module at a time; keep the `useXStore` call shape stable or adapt with a wrapper. Use `storeToRefs` for state/getters. Under SSR, create a fresh Pinia instance per request before any store is used.

## 3. Persisted state migration

| Change | Safe sequence |
|---|---|
| Same model, new field | Add a default; keep the version if old payloads remain valid |
| Same model, renamed field | Bump version; migrate old → new; validate; write back once |
| Model swap (Zustand → Jotai/MobX/Valtio) | Read the old key, convert to a plain DTO, seed the new model, keep the old key for rollback |
| Storage engine change | Write both for one release, read new with old fallback, then remove the old write |
| Key rename | Read old key if new is absent; write new; delete old after the window |

Never store a MobX class instance or a Valtio proxy directly. Serialize a plain DTO and reconstruct the model through an action/constructor. Jotai `atomWithStorage` and Pinia persistence plugins still need validation; they do not make untrusted JSON safe.

## 4. SSR during migration

- Create the new model per request before rendering.
- Serialize only data; reconstruct actions, computeds and methods on both sides.
- Do not initialize a server module with a module-level atom store, observable tree, proxy or signal.
- Keep the old and new serialization formats separate; do not merge them into one opaque blob.
- Test two concurrent users during the transition. A bridge that reads a module singleton will leak even if the new model is per-request.

## 5. Testing the transition

| Test | Purpose |
|---|---|
| Feature transition | Same visible result before and after the slice moves |
| Dual-write guard | A write to one owner cannot silently diverge from the other |
| Persistence | Old payload seeds the new model; new payload rolls back to the old build |
| SSR | Two users get distinct state; first client render matches |
| Teardown | The new model resets between tests; no global instance remains |
| Performance | Measure the hot path before and after; do not assume fine-grained is faster for this feature |

Keep the old test suite running until the old path is deleted. Add a characterization test for the behavior that must not change.

## 6. Rollback

- Keep the old dependency and old key for one release after the new path ships.
- Make the new path fail soft: if the new model cannot initialize, fall back to defaults or the old read-only path.
- Record the exact storage key, version, feature flag and deletion date.
- Test the old build against a new-format payload if rollback is a requirement.
- Remove the bridge only when the new path passes the full matrix and the old path has no writers.

## 7. Anti-patterns

| Anti-pattern | Consequence | Fix |
|---|---|---|
| Importing both models in every component | No stable boundary; impossible to delete | One adapter hook per concept |
| Two-way synchronization effect | Loops and last-writer-wins races | One canonical owner; one-way bridge |
| Migrating the whole app in one branch | Unreviewable, high rollback cost | Vertical slices with tests |
| Reusing the old storage key for a new shape | Silent corruption | New key or versioned envelope |
| Keeping the bridge "for safety" forever | Permanent dual architecture | Owner and deletion date |
| New model created at module scope | SSR leakage | Per-request factory/provider |
| Copying a proxy/observable into another model | Identity and tracking break | Snapshot to a plain DTO |

## 8. Completion criteria

- The moved slice has one writer and one read path.
- Consumers import one API, not two models.
- Persistence and SSR have been exercised with old and new payloads.
- The old path is read-only, then deleted, with a rollback note.
- The report names what was not checked and the remaining bridge.

## Sources

- Jotai, *Migrating to v3*, *Using store outside React* and extensions (Jotai 3.1.0), accessed 2026-12-07: https://jotai.org/docs
- MobX, *Migrating to MobX 7*, *React integration* and *Defining data stores* (MobX 7.1.8), accessed 2026-12-07: https://mobx.js.org/
- Valtio, *How to migrate to v2*, *How to split and compose states* and *Some gotchas* (Valtio 2.3.2), accessed 2026-12-07: https://valtio.dev/docs
- Pinia, *Migration from v2 to v3* and *Composing Stores* (Pinia 4.1.0), accessed 2026-12-07: https://pinia.vuejs.org/cookbook/
- Redux Toolkit, *Usage Guide* and *Migrating to Modern Redux*, accessed 2026-12-07: https://redux-toolkit.js.org/
- Zustand, *Migrating to v5* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/migrations/migrating-to-v5.html
