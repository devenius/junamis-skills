---
name: state-management-zustand
description: "Design, review and repair Zustand stores: store shape, typed actions, selectors and useShallow, middleware composition, persist with versioned migrations, transient updates, SSR and hydration, devtools and tests. Use when a Zustand store rerenders too broadly, grows into a dumping ground, breaks after a deploy, differs between server and client, or needs a safe migration to Zustand 5."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: state-management
  category: web-frontend
  kind: capability
---

# Zustand

## Purpose and activation

Produce a Zustand store that is small, typed, inspectable and safe under React concurrency, SSR and persistence. The deliverable is the store module, its selector contract, middleware configuration, hydration/persistence behavior, tests and a note on what deliberately stays outside the store.

Activate when:

- a store holds too much, has unclear ownership, or is written from many components;
- a component rerenders on every store change, or a selector returns a new object and loops;
- persistence must survive deploys, multiple tabs or a user switch;
- server rendering produces hydration mismatches from the store or persisted state;
- non-React code needs transient updates without rerendering React;
- the project is on Zustand 4 and must move to 5, or the store needs devtools and tests.

Version anchor: **Zustand 5.1.0**. Zustand 5 requires React 18 or later and TypeScript 4.5 or later; confirm the installed React major before using React 19-only patterns.

## When not to use

- **Server data, cache keys, retries, invalidation or query hydration.** Use `state-management-tanstack-query`; a Zustand store is not a query cache.
- **Normalized entities, event-heavy flows, time travel or RTK Query.** Use `state-management-redux-toolkit`.
- **Jotai, MobX, Valtio or signals already own the state.** Use `state-management-alternative-stores`; do not add Zustand beside a working alternative.
- **React local/lifted/context/reducer ownership.** Use `react-state`; this skill starts once a store is chosen.
- **Framework-neutral classification or library selection.** Use `state-management`.
- **Form UX, validation and field-level errors.** Use `frontend-forms`.
- **A single component's open/closed state, or an authorization decision.** Keep it local; authorize on the server.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `node -p "require('zustand/package.json').version"`, the same for `react` and `react-dom`; TypeScript version. |
| Store inventory | Every store module, state fields, actions, readers, writers and why each is global. |
| Middleware | `persist`, `devtools`, `immer`, `subscribeWithSelector`, `combine`, `redux`; their order and options. |
| Persistence | Keys, storage engine, `partialize`, `version`, `migrate`, `merge`, `skipHydration`, `onRehydrateStorage`, purge path. |
| Rendering mode | CSR, SSR, streaming, RSC or static; where the store is created; whether a module singleton reaches the server. |
| Selectors | Whole-store reads, new objects/arrays, multiple fields, inline derivations. |
| Non-React use | Canvas, WebSocket, keyboard handlers, analytics, tests or another framework reading the store. |
| Devtools and tests | Redux DevTools availability, action names, test runner, reset strategy, existing component tests. |
| Acceptance | User-visible transitions, refresh/Back expectations, browser matrix and exact check commands. |

Read one store and one consumer end to end. An exported action does not prove components use it.

## Workflow

1. **State the behavior and boundary.** List the transitions the store supports and the values that will **not** live in it. A one-screen store usually means `react-state` was the right owner.
2. **Choose one cohesive boundary.** One store per client concern; never one per component, and never one global store for unrelated concerns.
3. **Shape the state.** Keep serializable data and actions in one object; colocate actions unless code splitting or non-React calls justify module-level actions. Keep server payloads out.
4. **Type it once.** Use `create<Store>()(...)` with `State & Actions`, or `StateCreator` for slices. Stable action names become devtools labels and test vocabulary.
5. **Update immutably.** `set` shallow-merges at the top; copy nested objects and arrays. Use the functional updater when the next value depends on the previous one.
6. **Design selectors.** Select primitives or stable references; use `useShallow` for a new object/array of existing fields. Never return a fresh object from a bare selector in v5.
7. **Compose middleware once.** Apply middleware to the combined store, not inside slices. Confirm order, types and behavior in a test.
8. **Persist as a schema.** Set `name`, `partialize` the durable subset, bump `version`, write `migrate`, validate on read. Exclude tokens, personal data and transient status.
9. **Handle SSR.** Create the store per request with `createStore` from `zustand/vanilla`, pass it through context, read with `useStore(store, selector)`. Persisted stores use `skipHydration` and rehydrate after mount.
10. **Add transient updates.** Use `subscribe` or `subscribeWithSelector` for imperative work, always return the unsubscribe, and keep React out of pointer/socket streams.
11. **Test and instrument.** Reset stores between tests, test actions/selectors directly, test one component flow, name devtools actions, and verify refresh, SSR and migration.
12. **Report.** State the store surface, what stayed local, the persistence version, middleware order, evidence and unverified areas.

### Store shape

```ts
import { create } from "zustand";

type CartState = { items: Record<string, { id: string; quantity: number }>; coupon: string | null };
type CartActions = {
  add: (id: string, quantity?: number) => void;
  setCoupon: (coupon: string | null) => void;
  reset: () => void;
};
const initial: CartState = { items: {}, coupon: null };

export const useCartStore = create<CartState & CartActions>()((set) => ({
  ...initial,
  add: (id, quantity = 1) =>
    set((s) => ({
      items: { ...s.items, [id]: { id, quantity: (s.items[id]?.quantity ?? 0) + quantity } },
    })),
  setCoupon: (coupon) => set({ coupon }),
  reset: () => set(initial),
}));
```

`set(initial)` shallow-merges the data fields and keeps the actions. `set(fullState, true)` replaces the entire state: only use it with a complete state that includes actions, such as `getInitialState()`. Partial updates omit the flag; v5 types require a complete state for `replace: true`.

### Selectors and slices

```tsx
import { useShallow } from "zustand/react/shallow";

const count = useCartStore((s) => Object.keys(s.items).length); // stable primitive
const { coupon, itemCount } = useCartStore(
  useShallow((s) => ({ coupon: s.coupon, itemCount: Object.keys(s.items).length })),
);
```

`useShallow` compares top-level keys only; nested objects must already be stable. `createWithEqualityFn` from `zustand/traditional` supports legacy custom equality but adds the `use-sync-external-store` peer dependency; prefer `useShallow`.

Use slices for cohesion, not to hide an oversized store. Type each slice with the outer store and its middleware mutators, combine them in one creator, and apply `persist`/`devtools` to the combined store only. `StateCreator<Store, [["zustand/devtools", never]], [], Slice>` must match the actual outer middleware; without devtools use `StateCreator<Store, [], [], Slice>`.

### Persistence

```ts
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export const useSettings = create<{ theme: "light" | "dark"; setTheme: (t: "light" | "dark") => void }>()(
  persist(
    (set) => ({ theme: "light", setTheme: (theme) => set({ theme }) }),
    {
      name: "settings-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ theme: s.theme }),
      version: 1,
      migrate: (persisted, version) =>
        version === 0
          ? { theme: (persisted as { dark?: boolean }).dark ? "dark" : "light" }
          : (persisted as { theme: "light" | "dark" }),
    },
  ),
);
```

`name` is required; default storage is `localStorage`; `createJSONStorage` does **not** validate what it reads. Bump `version` for every breaking shape change, and provide `migrate` for every older version — without one, the stored value is ignored. Exclude transient fields such as `isSaving` from `partialize`.

### SSR, hydration and transient updates

Create a store factory with `createStore` from `zustand/vanilla`; provide it once per tree with a lazy `useState` initializer and read it with `useStore(store, selector)`. The server creates one per request and serializes data only, never actions. For `persist`, set `skipHydration: true` and call `store.persist.rehydrate()` after mount; otherwise the first client render can use storage while the server used defaults.

For non-React consumers, `store.subscribe(selector, listener, { equalityFn, fireImmediately })` is available with `subscribeWithSelector`; plain `subscribe(listener)` fires on every change. Always keep and call the unsubscribe. Do not mirror a pointer/socket value back into React state on every event.

## Correctness, security and performance

- **Correctness.** One writer per value. Keep `set` updaters synchronous and predictable; I/O, time and randomness belong in actions. Test reset, replacement and every migration branch.
- **Selectors.** A selector must return the same reference for unchanged state. A bare selector returning `{}`, `[]` or a new function causes extra renders and can loop in v5.
- **Security.** Do not persist tokens, payment data or full personal records. Validate stored JSON, scope keys by user and purge on sign-out. Client state never grants authorization.
- **Privacy.** Devtools actions, logs and analytics must not capture drafts or personal data. A deny-list filters display; it does not stop actions being sent.
- **Performance.** Narrow subscriptions; a whole-store selector rerenders on any field. Measure with the React profiler before memoizing; hydration cost is separate from interaction cost.
- **Accessibility.** Preserve focus and announce status when a store change replaces content; a stale optimistic state must not hide an error.
- **Version note.** Zustand 5 removed default exports, requires React 18, requires stable selector outputs and no longer writes persisted state at store creation. Confirm the installed major before applying v4 tutorials.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Selector returns a new object | Infinite loop or render on every change | Select primitives or wrap with `useShallow`; test reference stability |
| Whole-store subscription | Typing in one field rerenders the page | Narrow the selector; split state; profile |
| Mutation in place | UI does not update or updates inconsistently | Copy changed branches; use functional `set`; add a test |
| Middleware inside slices | Persist/devtools conflicts or type errors | Move middleware to the combined store; align mutator tuples |
| Persisted state ignored | No migration; defaults return | Bump `version`, add `migrate` for every older version |
| Hydration mismatch | Server and first client render differ | Per-request store; `skipHydration` then rehydrate after mount |
| Cross-request leak | One user sees another's store | Remove module singleton; test two users |
| Test bleed | Tests pass alone, fail together | Reset with `getInitialState()` + `setState(initial, true)` |
| Devtools leak | Anonymous actions or sensitive payloads | Name actions; redact; disable in production |

Ship the reader and migration before the writer when the persisted shape changes. Do not delete the old key in the same release.

## Verification and completion criteria

Use the project's commands and record each as passed, failed or not run: `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`.

- **Store units:** every action, invalid input, reset, replacement and selector reference stability.
- **Persistence:** seed v0/current/future payloads, corrupt JSON, quota failure and another user's key; recover as documented.
- **SSR:** two concurrent users get different stores; server HTML matches the first client render; persisted state rehydrates after mount.
- **Transient updates:** unsubscribe stops updates; no React render per pointer/socket event.
- **Component flow:** one representative interaction through the public UI, including the error/rejection path.
- **Devtools:** named actions, no sensitive payload, disabled or redacted in production as policy requires.

Complete when the store has one cohesive purpose, every selector is stable, persistence is versioned and validated, SSR/hydration is specified, tests cover actions and one user flow, and remaining risk is named.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `state-management` | The store boundary or library choice is open | Architecture and selection |
| `state-management-tanstack-query` | Data is server-owned and a cache is the real need | Query cache |
| `state-management-redux-toolkit` | Normalized domain, event log or time travel is required | Redux Toolkit |
| `state-management-alternative-stores` | Jotai, MobX, Valtio or signals fits better | Alternative implementation |
| `react-state` | Local, lifted, context or reducer ownership is the question | React mechanics |
| `react-rendering`, `nextjs-frontend` | Suspense, transitions, hydration or RSC placement is the defect | Rendering/framework adapter |
| `react-testing` | The harness or provider setup is missing | Test infrastructure |
| `performance`, `security` | A measured budget or a persistence trust boundary is at stake | Measurement/controls |

## External recommendations

None. No external skill is required or bundled. Zustand is a project dependency; use its official documentation and the installed version. First-party fallback: this skill, `state-management` and `react-state`.

## Sources

- Zustand, *Introduction*, *Practice with no store actions*, *Slices pattern* and *Testing* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/
- Zustand, *Prevent re-renders with useShallow*, `useShallow` and `create` references (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/learn/guides/prevent-rerenders-with-use-shallow.html
- Zustand, `persist` and *Persisting store data* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/middlewares/persist.html
- Zustand, *SSR and hydration* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/learn/guides/ssr-and-hydration.html
- Zustand, `subscribeWithSelector`, `devtools` and *Migrating to v5* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/middlewares/subscribe-with-selector.html
- React, `useSyncExternalStore` and *Managing State* (React 19.3.1), accessed 2026-12-07: https://react.dev/reference/react/useSyncExternalStore
- npm registry, `zustand` latest 5.1.0 and `react` latest 19.3.1, checked 2026-12-07: https://registry.npmjs.org/zustand/latest

Version notes are documentation facts. Confirm the project's installed Zustand and React majors before applying an API.

## Reference map

| File | Load when |
|---|---|
| [Store design](references/store-design.md) | Shaping state, typing slices, writing actions, fixing selectors or adding transient subscriptions |
| [Persistence and hydration](references/persistence-and-hydration.md) | Configuring `persist`, migrations, storage engines, SSR or cross-tab behavior |
| [Testing and devtools](references/testing-and-devtools.md) | Reset hooks, component tests, devtools names or production instrumentation |
| [Failure modes](references/failure-modes.md) | Loops, rerender storms, lost updates, hydration mismatch, test bleed or a broken migration |
