# Failure modes

## When to load this reference

Load when a component does not update, updates too often, state disappears, SSR leaks between users, a proxy/observable loses reactivity, or an interop bridge has become permanent. Diagnose the model's identity and subscription rules before changing libraries.

## 1. Triage sequence

1. **Confirm the library and major.** Jotai 3, MobX 7, Valtio 2, Preact Signals and Pinia 4 differ from earlier majors and from each other.
2. **Find the read.** Which component reads which atom/observable/proxy/signal/store? Is the read inside the subscribing component?
3. **Find the write.** Which action/mutation writes it? Is there a second writer?
4. **Check identity.** Was the atom config, observable instance, proxy child or signal recreated?
5. **Check the boundary.** Is a provider/store per request? Is a module singleton shared?
6. **Reproduce in isolation.** A unit test with a fresh instance separates model defects from component/SSR defects.

```bash
rg -n "atom\(|createStore|useAtom|useSnapshot|proxy\(|makeAutoObservable|observer\(|signal\(|computed\(|defineStore" src
rg -n "Provider|enableStaticRendering|atomWithStorage|runInAction|storeToRefs" src
```

## 2. Failure table

| Failure | Likely cause | Recovery | Proof |
|---|---|---|---|
| Jotai value resets or loops | Atom created in render without stable identity | `useMemo`/`useRef` or module scope | Value survives rerender; no loop |
| Jotai component rerenders broadly | Reads a large composed atom or whole store | Split atoms; read the narrowest atom | Profiler shows only dependent component |
| Async atom never resolves | Suspense/error boundary missing, or signal aborted | Add boundaries; check the abort path | Success and rejection both render |
| MobX UI does not update | Component not wrapped in `observer` | Wrap every reader; read observables inside it | Component rerenders on change |
| MobX warning on mutation | Update outside an action | Move to action/`runInAction`/`flow` | No warning; transaction is atomic |
| MobX computed not caching | Read outside a reaction or not observed | Read inside `observer`/reaction or wrap in `runInAction` | Compute count drops in a test |
| Valtio component stops updating | Child proxy replaced | Mutate fields or subscribe to root | Change to child updates UI |
| Valtio snapshot mutated | Writing to `snap` in render | Mutate the proxy in callbacks/actions | No read-only error; state updates |
| Signal not reactive in React | Missing adapter/build config, or read outside component | Use the documented React adapter and read in render | Component rerenders on set |
| Signal effect leaks | Disposer not called | Return/call the disposer on unmount | Effect count stops after unmount |
| Pinia view stale after destructure | State/getter destructured without `storeToRefs` | Use `storeToRefs`; actions can destructure | Value updates in the view |
| SSR user data leaks | Module-level store/proxy/signal | Per-request instance via provider/factory | Two concurrent fixtures differ |
| Persisted model corrupt | Class instance/proxy serialized directly | Serialize a plain DTO; validate and rebuild | Old/corrupt payload recovers |
| Two models diverge | Both write the same value | One canonical owner; one-way bridge | A write cannot change the other silently |
| Bridge never removed | No owner or deletion date | Assign owner, date and rollback plan | Old dependency deleted |

## 3. Jotai

- Atom configs are immutable definitions; values live in a store. Recreating the config in render resets identity and can loop.
- A derived atom must be a pure function of the atoms it reads; side effects belong in `onMount`, an effect atom or the event handler.
- `useAtomValue` subscribes; `useSetAtom` does not. A component that only writes should not subscribe to the whole atom.
- Provider-less mode uses a default store. That is fine for one client root, not for SSR, tests or multiple roots.
- `atomWithStorage` reads storage during initialization; under SSR, guard the storage getter and defer client-only markup. Validate the parsed value.
- In Jotai 3, `setSelf` and the `delay` option are removed; `atomFamily` moved to `jotai-family`. Check the migration guide before copying v2 code.

## 4. MobX

- `observer` subscribes to observables read during that component's render. Reading a value in a parent and passing a primitive down does not subscribe the child.
- Do not pass observables to non-`observer` components; convert with `toJS` or pass plain data.
- Actions are transactions; async continuations need `runInAction`, action-wrapped callbacks or `flow`.
- `makeAutoObservable` cannot be used on classes with a superclass or subclass; use `makeObservable` with an explicit map.
- MobX 7 requires Proxy support and Stage 3 decorators. It removed `Provider`/`inject`, namespaced APIs (`observable.ref`) and `trace`; use context, named exports (`observableRef`) and dependency-tree tooling.
- For SSR, `enableStaticRendering(true)` on the server prevents subscriptions; create stores per request.
- A strict config (`observableRequiresReaction`) can flood warnings with React 19.2+ dev performance tracks; treat that as a tooling trade-off, not a reason to skip `observer`.

## 5. Valtio

- Snapshots are read-only in render; mutations go through the proxy in callbacks/actions.
- Replacing a child proxy breaks components subscribed to the old reference. Mutate fields or subscribe at the root.
- Not everything can be proxied: DOM nodes, React elements, some class instances and `Map`/`Set` need `ref`, `proxyMap` or `proxySet`.
- Reassigning the root proxy variable to a new object also breaks subscriptions; mutate the existing proxy.
- `useSnapshot` tracks accessed fields; reading a whole nested object can widen the subscription.
- Persistence must serialize `snapshot(state)` and validate on read; the proxy itself is not a storage format.

## 6. Signals

- Framework signals are not one portable API. The TC39 proposal is Stage 1 and is not a shipped browser standard.
- In Preact, passing a signal into JSX can update the DOM without a component render; reading `.value` during render subscribes the component. Do not assume React behaves the same.
- In React, use the documented `@preact/signals-react` adapter and build configuration; a signal created at module scope is shared across requests.
- Effects need disposal; `peek`/`untracked` suppress dependencies and can hide a missing subscription.
- Writes are synchronous; use `batch` for related updates. Do not write signals during render.
- In Angular, Vue and Svelte, use the framework's primitive (signals, refs, runes) rather than adding a generic signal package.

## 7. Pinia

- Destructuring state/getters without `storeToRefs` breaks reactivity; actions are bound and can be destructured.
- Setup stores must return all state properties for SSR, DevTools and plugins.
- Under SSR, create a fresh Pinia instance per request; a module-level store is shared.
- One store per file preserves code splitting and TypeScript inference; do not hide private state that SSR needs.
- Pinia 4 migration changes should be read from the installed major's guide, not from v2 tutorials.

## 8. Migration and interop stalls

- A two-way bridge is a race, not an integration. Make one side read-only.
- A bridge that imports both models in every component has no deletion path. Put the adapter behind one hook.
- Migrating the whole app in one branch is unreviewable. Move a vertical slice with tests.
- Reusing a storage key for a new shape corrupts returning users. Use a new key or a versioned envelope.
- A bridge without an owner and deletion date becomes permanent architecture.

## 9. Blocked work

Stop and report when:

- the installed major cannot support the required API and an upgrade is out of scope;
- the framework adapter or SSR mechanism is undocumented for the installed version;
- the domain model cannot be serialized without a product decision;
- the bridge would require two writers with no canonical owner;
- SSR, browser or concurrency checks cannot be run.

State the missing decision, the exact command attempted and the smallest next step. Do not claim a check passed when it was not run.

## Sources

- Jotai, *Migrating to v3* and `atom` notes (Jotai 3.1.0), accessed 2026-12-07: https://jotai.org/docs/guides/migrating-to-v3
- MobX, *React integration*, *Configuration* and *Migrating to MobX 7* (MobX 7.1.8), accessed 2026-12-07: https://mobx.js.org/
- Valtio, *useSnapshot*, *ref* and *Some gotchas* (Valtio 2.3.2), accessed 2026-12-07: https://valtio.dev/docs
- Preact, *Signals* guide, accessed 2026-12-07: https://preactjs.com/guide/v10/signals/
- TC39, *Signals proposal* (Stage 1), accessed 2026-12-07: https://github.com/tc39/proposal-signals
- Pinia, *Defining a Store* and SSR (Pinia 4.1.0), accessed 2026-12-07: https://pinia.vuejs.org/core-concepts/
