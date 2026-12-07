# Persistence and hydration

## When to load this reference

Load when a Zustand store must survive reloads, a persisted payload must be versioned or migrated, multiple tabs share a value, or an SSR framework produces a hydration mismatch because `localStorage` was read too early. Confirm Zustand 5.1.0 behavior against the installed version.

## 1. `persist` options

| Option | Default | Use |
|---|---|---|
| `name` | required | Unique storage key; treat it as a deployed contract |
| `storage` | `createJSONStorage(() => localStorage)` | Custom engine or serializer |
| `partialize` | whole state | Persist only durable, non-sensitive fields |
| `version` | `0` | Bump on any breaking shape change |
| `migrate` | undefined | Convert every older version; a missing migration discards the stored value |
| `merge` | shallow merge | Deep-merge nested defaults or preserve class instances |
| `skipHydration` | `false` | Defer storage read until after mount |
| `onRehydrateStorage` | undefined | Observe start/finish and errors |

The store gains a `persist` property: `rehydrate()`, `hasHydrated()`, `clearStorage()`, `setOptions()`, `getOptions()`, `onHydrate()` and `onFinishHydration()`. `clearStorage()` removes the stored item but does not reset the in-memory state; call the store's reset action too when signing out.

## 2. A production-shaped configuration

```ts
import { create } from "zustand";
import { persist } from "zustand/middleware";

type State = { draft: { title: string; body: string }; isSaving: boolean };

export const useDraft = create<State & { setDraft: (d: State["draft"]) => void }>()(
  persist(
    (set) => ({
      draft: { title: "", body: "" },
      isSaving: false,
      setDraft: (draft) => set({ draft }),
    }),
    {
      name: "editor-draft-v2",
      partialize: (s) => ({ draft: s.draft }), // isSaving never persists
      version: 2,
      migrate: (persisted, version) => {
        if (version < 2) {
          const old = persisted as { text?: string };
          return { draft: { title: "", body: old.text ?? "" } };
        }
        return persisted as Pick<State, "draft">;
      },
    },
  ),
);
```

Notes:

- `partialize` removes `isSaving`; a reload must not restore a stuck pending state.
- `merge` is needed for nested defaults. The default shallow merge would replace `draft` wholesale and lose fields added in a later release.
- `version` and `migrate` must agree. A migration that returns the wrong shape fails validation downstream even if TypeScript is satisfied by a cast.
- Do not persist functions; `JSON.stringify` omits them and the default merge keeps the initial actions.

## 3. Storage engines

| Engine | Behavior | Trade-off |
|---|---|---|
| `localStorage` | Synchronous, string values | Small quota; blocks the main thread; no SSR |
| `sessionStorage` | Synchronous, per tab | Not shared across tabs |
| IndexedDB | Asynchronous, larger | Hydration finishes after creation; gate the UI |
| React Native `AsyncStorage` | Asynchronous | Same hydration timing issue |
| Custom `PersistStorage` | Full control | You own serialization, validation and errors |

`createJSONStorage` wraps any engine with `getItem`, `setItem` and `removeItem`. It calls the getter inside `try`/`catch`; if the getter throws (for example during SSR), persistence is unavailable and updates log a warning. It does **not** validate parsed data: corrupt, stale or tampered values are cast to the state type. Use a schema-validating `PersistStorage` when the data is long-lived or security-relevant.

Non-JSON values need a codec:

- `Map` and `Set` become `{}`; `Date` becomes a string.
- Use `createJSONStorage` `replacer`/`reviver`, or a custom `PersistStorage` such as `superjson`.
- Store timestamps as numbers when a codec is not worth the complexity.

## 4. Async hydration

With an asynchronous engine the store exists before storage resolves. The first render sees defaults. If the UI depends on persisted identity or permissions:

```tsx
const hydrated = useDraft.persist.hasHydrated(); // a snapshot, not a subscription
```

`hasHydrated()` is a non-reactive getter; combine it with `onFinishHydration` in an effect, or keep an `_hasHydrated` flag in the store and set it from `onRehydrateStorage`. Exclude the flag from `partialize`.

Do not infer "logged out" from a default `null` token before hydration finishes. That is a security and UX bug.

## 5. SSR and hydration

Under SSR, a synchronous `localStorage` read happens when the client store is created. The server rendered defaults, so the first client render uses stored values and React reports a mismatch.

Sequence:

1. Create the store per request on the server and serialize only the initial data.
2. Create the client store from that data, not from `localStorage`.
3. Set `skipHydration: true` for persisted stores.
4. Call `store.persist.rehydrate()` after mount.
5. Render a stable placeholder until hydration if the persisted value changes layout or identity.

```tsx
"use client";
export function createCounterStore(init: { count: number }) {
  return createStore<{ count: number; inc: () => void }>()((set) => ({
    ...init,
    inc: () => set((s) => ({ count: s.count + 1 })),
  }));
}

export function CounterProvider({ init, children }: { init: { count: number }; children: ReactNode }) {
  const [store] = useState(() => createCounterStore(init)); // one per tree
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
// useCounter reads with useStore(store, selector); throw if context is null.
```

The provider must be a client component in Next.js App Router. Never import a module-level store into a server module; it is shared by concurrent requests.

For persisted stores, rehydrate in a small client effect:

```tsx
useEffect(() => {
  void useDraft.persist.rehydrate();
}, []);
```

Do not call `rehydrate()` during render or serialize the whole store; actions and `persist` internals are not data.

## 6. Cross-tab behavior

`persist` does not merge tabs by default. Decide the policy:

- **Last write wins:** listen for `storage` or `BroadcastChannel` and replace or re-read.
- **Merge:** compare revisions or timestamps; do not blindly deep-merge concurrent edits.
- **Reject:** keep a revision and refuse an older write, surfacing a conflict.

Test two tabs with the chosen policy; a `storage` event fires in the other tabs, not the writer.

## 7. Security and privacy

- Never persist access tokens, refresh tokens, passwords, payment data or full personal records.
- Scope keys by user or tenant, and purge on sign-out, account switch and permission downgrade.
- Treat stored JSON as untrusted: validate before use; an attacker with local access can edit it.
- Do not put sensitive data in the storage key or devtools action name.
- Provide a clear-data path for support and privacy requests.

## 8. Common persistence failures

| Symptom | Cause | Fix |
|---|---|---|
| Defaults after deploy | Shape changed without a version bump, or `migrate` missing | Bump `version`, add migration for each old version |
| New nested default missing | Shallow `merge` replaced the object | Provide a deep `merge` for that branch |
| Stuck spinner after reload | `isSaving` persisted | Exclude transient fields in `partialize` |
| Hydration mismatch | Storage read during first render | `skipHydration` + rehydrate after mount |
| UI flashes logged-out | Async storage not finished | Gate on `hasHydrated()` or a store flag |
| `Map`/`Set` empty after reload | JSON serialization | Add a replacer/reviver or custom storage |
| Old value wins over new default | Stored data takes precedence | Bump version and return the new value from `migrate` |
| Persisted key survives sign-out | No purge path | Clear storage and reset the store together |

## 9. Verification

- Seed version 0, current and future payloads; each resolves as documented.
- Seed malformed JSON, `null`, an array where an object is expected, and a value for another user.
- Disable storage (private mode or test stub); the store still works in memory and does not crash.
- Reload during a pending mutation; no stuck pending state returns.
- Run two tabs; the documented conflict policy is observable.
- Render under SSR; server HTML and first client render match, and persisted values appear after mount.
- Sign out and in as another user; the previous draft is gone.

## Sources

- Zustand, `persist` reference and *Persisting store data* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/middlewares/persist.html
- Zustand, *SSR and hydration* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/learn/guides/ssr-and-hydration.html
- Zustand, *Migrating to v5* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/migrations/migrating-to-v5.html
- MDN, `Window.localStorage`, `Storage` and `storage` event, accessed 2026-12-07: https://developer.mozilla.org/
