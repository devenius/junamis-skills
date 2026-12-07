# Failure modes

## When to load this reference

Load when a Zustand store loops, rerenders too much, loses updates, behaves differently after a deploy or under SSR, or cannot be tested in isolation. Diagnose the store contract before changing library.

## 1. Fast triage

1. **Version check.** Zustand major, React major and TypeScript version. v5 removed default exports, requires React 18 and stable selector outputs, and changed `persist` write timing.
2. **Find the writer.** Which component/action writes the value? Is there a second writer?
3. **Inspect the selector.** Does it return a new object/array/function on each call?
4. **Inspect the update.** Is the nested object copied, or is the same reference returned?
5. **Inspect middleware.** Order, options and whether middleware was applied inside a slice.
6. **Reproduce in a store unit test.** If it passes there, the defect is in the component, React integration or SSR path.

```bash
rg -n "create<|create\(|createStore|persist\(|devtools\(|useShallow" src
rg -n "use[A-Za-z]+Store\(" src
rg -n "\.subscribe\(" src
```

## 2. Failure table

| Failure | Likely cause | Recovery | Proof |
|---|---|---|---|
| Infinite update loop | Selector returns a new object/array in v5 | Select primitives or wrap with `useShallow`; hoist fallback functions | Component renders once per actual change |
| Everything rerenders | Component selects the whole store or a wide object | Narrow selectors; split state; profile | Profiler shows only affected components |
| State change ignored | Mutation in place, same reference returned | Copy changed branches; use functional `set` | Unit test asserts new reference and value |
| Stale value in async action | Closed-over render snapshot | Read with `get()` inside the action | Rapid successive actions produce the expected total |
| Middleware type/runtime mismatch | Wrong order or applied inside slices | Apply once on the combined store; align `StateCreator` mutators | Type-check and a middleware behavior test |
| Persisted value ignored | Version bumped without `migrate`, or shape mismatch | Add migration for every old version; bump only with a migration | Seeded old payload hydrates |
| Default value overwritten by storage | Stored value wins in merge | Bump version and return the new default from `migrate` | New default appears for existing users |
| Hydration mismatch | Storage read during first render | `skipHydration`, rehydrate after mount, create per request | Server HTML equals first client render |
| Cross-request leak | Module-level store imported on the server | Factory + context per request | Two concurrent fixtures differ |
| Test bleed | Store not reset between tests | `getInitialState()` + `setState(initial, true)` | Tests pass in any order |
| Async storage flashes defaults | Hydration finishes after first render | Gate on `hasHydrated()` or a store flag | No logged-out flash |
| Devtools shows anonymous actions | No action label | Third argument to `set` | Trace names the intent |
| Sensitive data in devtools | Payload in state/action label | Remove/redact; disable in production | Trace contains no personal data |

## 3. Selector loops and render storms

The v5 change is intentional: a selector that returns a new reference can cause an infinite update loop. The error often looks like "Maximum update depth exceeded".

```tsx
// wrong: new array every call
const [a, b] = useStore((s) => [s.a, s.b]);

// right: stable comparison
const [a, b] = useStore(useShallow((s) => [s.a, s.b]));

// also right: separate primitive subscriptions
const a = useStore((s) => s.a);
const b = useStore((s) => s.b);
```

`useShallow` is a shallow comparison, not deep equality. If the selected object contains a newly created nested object, it still changes every call. Select the stable nested reference and derive during render, or memoize the derivation outside the selector.

For legacy custom equality, `createWithEqualityFn` from `zustand/traditional` is available but adds the `use-sync-external-store` peer dependency. Prefer `useShallow` for new code and migrate legacy usage deliberately.

## 4. Lost updates and mutation

- `set` shallow-merges. A nested object is replaced by reference, so mutating it does not notify subscribers.
- `set` in a loop or event handler should use the functional form: `set((s) => ({ count: s.count + 1 }))`.
- A selector that reads `get()` inside render is reading current state, not subscribing; do not use it to make a component reactive.
- `set(state, true)` replaces the whole state. In v5 the replacement must be complete; an incomplete replacement is a type error and a runtime hole.
- An action that throws after a partial `set` leaves the store half-updated. Set pending state first, then commit the result, and roll back on failure.

## 5. Persistence failures

| Check | Question |
|---|---|
| Key | Did the key change without a migration? Is it scoped to the user/tenant? |
| Version | Was `version` bumped for the breaking change? Is there a `migrate` for every older version? |
| Shape | Does the migration return the current shape, or only rename one field? |
| Merge | Does a nested default disappear because of the shallow merge? |
| Partialize | Are transient fields (`isSaving`, `error`) excluded? |
| Validation | Is stored JSON trusted without a schema? |
| SSR | Is hydration deferred until after mount? |
| Purge | Does sign-out clear storage and reset the store? |

A missing `migrate` means the stored value is ignored, the initial state is used and the old value may be overwritten on the next update. Treat that as data loss and ship a migration, not a support note.

## 6. SSR and hydration

Symptoms: "Text content does not match server-rendered HTML", a flash of the wrong theme, or a logged-out UI for a signed-in user.

- The store must be created per request, not at module scope.
- The client must start from the serialized server state, not defaults or storage.
- The first client render must not read `localStorage`, `window`, time or randomness.
- Persisted stores use `skipHydration` and rehydrate in an effect.
- Serialize only data; actions are recreated on both sides.
- Escape embedded JSON before putting it in HTML.

A client-only wrapper can hide a mismatch, but if the server and client disagree about the same value, the state contract is still wrong. Document the client-only region and why.

## 7. Middleware failures

- Middleware inside a slice can create multiple persist/devtools instances with conflicting options. Apply it to the combined store.
- The `StateCreator` mutator tuple must match the outer middleware; otherwise types lie and runtime behavior differs.
- `subscribeWithSelector` must wrap the creator before the two-argument `subscribe` exists.
- `persist` and `devtools` both add properties; check their presence at runtime in a test.
- `redux` middleware changes the update model; do not combine it with action-style stores without a migration plan.

## 8. Test and devtools failures

- Tests that pass alone but fail together are usually missing resets.
- A component test that imports a singleton cannot isolate state; use a provider-scoped factory.
- Devtools unnamed actions are a naming defect, not a tooling defect.
- `actionsDenylist` hides actions from the display but does not prevent them from being sent; do not use it as a secrecy control.
- A production build that still connects to devtools violates policy; pass `enabled: false` or verify the default.

## 9. Blocked work

Stop and report when:

- the installed Zustand major cannot support the required selector/middleware API and an upgrade is out of scope;
- the storage engine cannot be made SSR-safe and the framework boundary is unknown;
- the persisted schema has no owner or migration decision;
- the SSR or two-user check cannot be run in the environment.

State the missing decision, the exact command attempted and the smallest next step. Do not claim a check passed when it was not run.

## Sources

- Zustand, *Migrating to v5* and *Prevent re-renders with useShallow* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/migrations/migrating-to-v5.html
- Zustand, `persist` reference and troubleshooting (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/middlewares/persist.html
- Zustand, *SSR and hydration* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/learn/guides/ssr-and-hydration.html
- Zustand, `devtools` reference (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/middlewares/devtools.html
- Zustand, *Testing stores and components* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/learn/guides/testing.html
- React, `useSyncExternalStore` and `hydrateRoot`, accessed 2026-12-07: https://react.dev/reference/react/useSyncExternalStore
