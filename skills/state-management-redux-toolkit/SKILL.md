---
name: state-management-redux-toolkit
description: "Implement and review Redux Toolkit state: store setup, slices, actions, selectors, normalized entities, RTK Query endpoints and caching, listener middleware, typed React-Redux hooks, devtools and tests. Use when an RTK app needs a new slice or selector, server data is duplicated in the store, a mutation leaves cached views stale, an optimistic update has no rollback, a listener fires twice, Redux DevTools hides a serializability error, or typed dispatch and selector hooks are missing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: state-management
  category: web-frontend
  kind: capability
---

# Redux Toolkit state

## Purpose and activation

Own the Redux Toolkit implementation once the project has chosen Redux: the store contract, slice and action design, selector and normalization strategy, RTK Query cache, listener effects, React-Redux integration, devtools and tests. The outcome is a store whose state is serializable, minimally duplicated, read through stable selectors, and verified at the reducer, component and request boundaries.

Activate this skill when:

- a new store, slice, entity collection or selector must be added to an existing RTK app;
- server responses are copied into slices and then synchronized with effects or listeners;
- RTK Query endpoints, tags, cache lifetime or mutation invalidation behave incorrectly;
- an optimistic update does not roll back, or a listener duplicates requests or side effects;
- `configureStore`, middleware order, DevTools, `preloadedState` or SSR store creation is being changed;
- typed `useAppDispatch`, `useAppSelector` or `useAppStore` hooks are missing or wrongly typed;
- reducers, selectors, listeners or connected components need deterministic tests.

This skill does not decide whether Redux should exist. If global state, a server cache or a smaller owner is still being chosen, use the family and React state skills first.

## When not to use

- **Store selection, state classification, persistence policy or SSR boundaries.** Use `state-management`, `frontend-state` or `react-state`; this skill implements the chosen Redux design.
- **Fetch keys, HTTP caching, retry policy, cancellation and invalidation theory independent of RTK Query.** Use `frontend-data-fetching`; this skill applies those rules inside RTK Query.
- **Zustand, Jotai, MobX, Valtio or signals.** Use the matching state-management sibling.
- **Form field state, validation and submission UX.** Use `frontend-forms` or `react-state`; a slice is rarely the right owner for a form draft.
- **Rendering performance, component APIs or hook lifecycle defects.** Use `react-performance`, `react-components` or `react-hooks`.
- **Authentication, authorization or secrets.** Use the `authentication*` and `security` skills; client store contents are not a trust boundary.
- **Legacy Redux without Toolkit as a full rewrite.** Establish the migration decision in `state-management`; this skill can modernize one slice at a time only after that decision.
- **Framework loaders or server actions as the primary data path.** Use the framework skill; do not add RTK Query merely to duplicate a loader cache.

## Project discovery

Record evidence before changing the store. Unknown versions change the APIs that are valid.

| Area | Evidence to collect |
|---|---|
| Versions | `@reduxjs/toolkit`, `react-redux`, `redux`, React and the package manager; run `node -p "require('@reduxjs/toolkit/package.json').version"` and the equivalent for `react-redux`. |
| Store setup | `configureStore` call, root reducer, middleware order, enhancers, `devTools`, `preloadedState`, duplicate middleware checks, `setupListeners`. |
| Slice layout | Feature folders, slice names, action naming, prepared reducers, `extraReducers`, selector location, `createEntityAdapter` usage. |
| Data layer | RTK Query vs `createAsyncThunk` vs manual fetches; `baseQuery`, `tagTypes`, `keepUnusedDataFor`, refetch options, auth header handling. |
| React integration | `<Provider>` placement, typed hook file, remaining `connect` usage, selector call sites, SSR store creation. |
| Server state | Which slices contain fetched records, whether the cache is normalized, what is persisted, and how sign-out clears it. |
| Devtools and serializability | Whether the extension is enabled outside development, configured action sanitizers, and any middleware exceptions. |
| Tests | Runner, `renderWithProviders`, network mock tool, fake-timer support, existing reducer/selector tests and the exact project commands. |
| Acceptance | The observable transition that must work, the compatibility window and the behaviour that must not change. |

## Workflow

1. **Restate the state transition.** Name the user-visible behaviour and the minimal state it needs. Classify each value with `state-management`/`frontend-state` before putting it in Redux; do not add a slice for state that one component owns.
2. **Stabilize the store contract.** Export a reusable `setupStore(preloadedState?)` built from an explicit root reducer. Keep `RootState`, `AppStore` and `AppDispatch` inferred from the store. Create a new store per test and per SSR request.
3. **Place middleware deliberately.** Use `getDefaultMiddleware().concat(...)` for additive middleware and `.prepend(listenerMiddleware.middleware)` when a listener must see non-serializable dispatch payloads before the serializability check. Add the RTK Query middleware exactly once and verify calls to `setupListeners`.
4. **Design slices around events, not setters.** Use one slice per domain, descriptive action names, `PayloadAction<T>` typing, prepare callbacks for generated IDs, and `extraReducers` for lifecycle or cross-slice reactions. Reducers stay pure: no I/O, time, randomness or dispatch.
5. **Model collections with `createEntityAdapter`.** Store `{ ids, entities }` when records are read by ID, updated individually or shared by several views. Use `selectAll`, `selectById`, `selectTotal` and `selectIds` instead of scanning arrays in components.
6. **Read through selectors.** Colocate simple selectors with the slice and memoize genuinely derived data with `createSelector`. Return primitives or stable references from `useAppSelector`; never build a new array or object inside the selector on every call.
7. **Choose the async mechanism.** Use RTK Query for server cache, deduplication, tags and lifecycle; use `createAsyncThunk` for one-shot commands or non-cache work; use listener middleware for reactions that span slices. Do not implement the same request twice in a thunk and a query endpoint.
8. **Treat the RTK Query cache as the server copy.** Define one API per base URL, type endpoints, add `providesTags`/`invalidatesTags`, and set `keepUnusedDataFor` by data class. Use `selectFromResult` for narrow subscriptions. Do not copy query data into a slice without a stated projection reason.
9. **Make mutations consistent.** Prefer tag invalidation after success. For optimistic updates, patch in `onQueryStarted` with `api.util.updateQueryData`, keep the patch result, and undo on failure with `undo({ ifUnchanged: true })` plus invalidation when requests overlap. Confirm the server operation is safe to retry.
10. **Contain side effects in listeners.** Match an action creator, matcher or predicate; use `cancelActiveListeners()` for latest-only work, `condition`/`take` for workflows, and always handle cancellation and `onError`. A listener that starts work must expose or perform cleanup.
11. **Handle persistence and SSR explicitly.** Hydrate only serializable, non-sensitive state through `preloadedState`; version persisted payloads and validate on read. On the server, create one store per request and never reuse a module-level store.
12. **Verify and report.** Test reducers, selectors, listeners, connected components, RTK Query success/error/invalidation and at least one SSR or cache-isolation scenario. Report commands run, results and anything not exercised.

### Store and cache decision table

| Need | Default mechanism | Avoid |
|---|---|---|
| Server records with loading/error and refetch | RTK Query endpoint | Hand-written thunk plus a slice cache |
| Command with no cached result | `createAsyncThunk` or a mutation | A listener that dispatches raw actions with no lifecycle |
| Reaction across slices | Listener middleware | Reducer performing I/O or dispatch |
| Collection read by ID | `createEntityAdapter` | Repeated `find`/`filter` over a large array |
| Derived list or count | Memoized selector | Storing a second computed array |
| URL, form or transient UI state | The owning React/URL mechanism | A global slice by default |
| Persisted preference | Versioned, validated storage slice | Persisting tokens, PII or the whole query cache |

### Correctness, security, performance and accessibility

- **Correctness.** Immer requires either mutating the draft or returning a new value, never both. Keep actions and state serializable: convert `Date`, `Map`, `Set`, class instances and functions at the boundary or use a narrowly scoped middleware exception. Treat RTK Query cache entries as immutable snapshots and patch only through its utilities.
- **Security.** Never place access tokens, passwords, full personal records or authorization decisions in the store, persisted state, DevTools history or analytics. Scope cached data to the user and tenant, clear it on sign-out, and redact sensitive action payloads with a DevTools action sanitizer. Server authorization remains authoritative.
- **Performance.** Subscribe narrowly; a selector that returns a fresh object rerenders every subscriber. Keep slices small, normalize large collections, prefer `selectFromResult` over selecting whole query results, and measure render cost before memoizing further. DevTools tracing adds overhead: keep it development-only.
- **Accessibility.** Loading, empty and error presentation belongs to `frontend-feedback`; expose enough state for a live region and do not unmount focused content merely because a query is fetching. Optimistic UI must remain operable if the mutation fails.
- **Operations.** Store shape and persisted schemas are deployed artifacts: version them and keep a rollback path. Disabling serializability checks globally hides defects; allow only documented, narrow exceptions. A tag change alters refetch behaviour across the app, so review it like an API contract.
- **Version-dependent advice.** React-Redux 9.x supports `useDispatch.withTypes`, `useSelector.withTypes` and `useStore.withTypes`. RTK 2.x includes Immer, Reselect and RTK Query; do not assume APIs from Redux Toolkit 1.x or React-Redux 8.x.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Module-level store on the server | One user's data appears in another user's HTML | Create a store per request; pass only safe preloaded state |
| Non-serializable value | Serializability middleware warning or broken DevTools | Convert at the boundary; narrow the exception instead of disabling the check |
| Selector returns a new object | Component rerenders on every store change or loops | Select primitives or memoize with stable inputs |
| Duplicate middleware | RTK Query warns or requests refetch repeatedly | Add the API middleware once; use the duplicate check |
| Listener effect duplicates | Requests fire twice per action or on remount | Unsubscribe, `cancelActiveListeners()` or guard with `condition` |
| Optimistic update never rolls back | Failed mutation leaves a phantom item | Keep the patch result, undo on rejection, then invalidate |
| Broad invalidation | Every list refetches after one edit | Use granular tags including entity IDs |
| Cache grows forever | Memory rises during a long session | Set `keepUnusedDataFor` by data class; remove entries on sign-out |
| Stale view after mutation | List and detail disagree | Invalidate the exact and related tags; test both |
| Giant slice or global dumping ground | Every action rerenders unrelated screens | Split by domain; move local, URL and form state out |
| DevTools leaks data | Tokens or PII visible in action history | Add an action sanitizer and stop storing the data |
| Untyped dispatch | Thunks rejected by TypeScript | Export `AppDispatch` and use `useAppDispatch` |
| Shared store in tests | State leaks between test files or cases | Call `setupStore()` per test |

For blocked work, state the missing version, server contract or product decision and the smallest change needed. Do not claim a test passed when it was not run.

## Verification and completion criteria

Use the project's commands; record each command and whether it passed, failed or was not run.

```bash
pnpm exec tsc --noEmit
pnpm test -- <slice-or-component-pattern>
pnpm build
```

Test scenarios:

- reducer: initial state, every action, invalid action, immutability and replay determinism;
- selector: derived output for boundary inputs, stable reference for unchanged input, no recomputation when unrelated state changes;
- store: middleware order, `preloadedState`, listener registration and cleanup;
- RTK Query: success, error, retry or abort behaviour through a mocked network, tag invalidation after a mutation, cache lifetime and optimistic rollback;
- component: render with a fresh store and `Provider`, assert loading, success, error and optimistic states through the UI;
- SSR/isolation: two concurrent requests with different users do not share a store or cache;
- security: sign-out clears user-scoped state, and no secret or unnecessary personal data appears in actions or persisted state.

Complete when the store is serializable, every fetched record has one cache owner, selectors are stable, mutations invalidate or roll back correctly, listeners are cancellable, typed hooks are used, and the report names remaining risks and unrun checks.

## Related first-party skills

Load only what the task needs. The family entry point decides whether Redux is appropriate; this skill implements it.

| Skill | Load when | Boundary |
|---|---|---|
| `state-management` | Store choice, SSR policy, persistence or migration boundaries are open | Family decision; this skill supplies the RTK implementation |
| `frontend-state` / `react-state` | State ownership or duplication is unresolved | Ownership; this skill owns Redux mechanics |
| `frontend-data-fetching` | Request keys, retries, cancellation or HTTP caching are the real question | Fetch policy; this skill maps it to RTK Query |
| `react-hooks` | A listener or subscription is implemented through an effect | Hook lifecycle |
| `react-performance` | Rerender cost is measured after selector changes | Profiling and render strategy |
| `react-testing` | Provider, MSW or component test harness is missing | Harness design; this skill names the Redux scenarios |
| `frontend-feedback` | Loading, empty, error and optimistic presentation is the visible problem | Presentation layer |
| `react` / `frontend` | The task spans rendering, routing or application structure | Parent scope |
| `typescript` | Action unions, selector generics or store types are the obstacle | Type-level help |
| `state-management-zustand` / `state-management-alternative-stores` | The project uses or is choosing another store | Do not mix stores without a migration decision |

## External recommendations

None. No external skill is required and none is bundled. Redux Toolkit, React-Redux and RTK Query are project dependencies, not recommendations. First-party fallback: this skill, its references and the official Redux documentation listed below.

## Sources

- Redux Toolkit 2.16.0 documentation, `configureStore`, `createSlice`, `createEntityAdapter` and `createListenerMiddleware` API references, accessed 2026-12-07: https://redux-toolkit.js.org/api/configureStore, https://redux-toolkit.js.org/api/createSlice, https://redux-toolkit.js.org/api/createEntityAdapter, https://redux-toolkit.js.org/api/createListenerMiddleware
- Redux Toolkit 2.16.0, RTK Query Overview, Cache Behavior and Manual Cache Updates (including `undo({ ifUnchanged: true })`), accessed 2026-12-07: https://redux-toolkit.js.org/rtk-query/overview, https://redux-toolkit.js.org/rtk-query/usage/cache-behavior, https://redux-toolkit.js.org/rtk-query/usage/manual-cache-updates
- Redux documentation, Usage with TypeScript (React-Redux 9.1+ `.withTypes()` hooks; last updated 2026-09-23) and Writing Tests (last updated 2026-11-14), accessed 2026-12-07: https://redux.js.org/usage/usage-with-typescript, https://redux.js.org/usage/writing-tests
- React-Redux 9.x documentation, Hooks API, accessed 2026-12-07: https://react-redux.js.org/api/hooks

Version note: the project's installed `@reduxjs/toolkit` and `react-redux` versions are authoritative. Confirm RTK 2.x and React-Redux 9.x before using the APIs above; older majors differ in typing, middleware and cache utilities.

## Reference map

| File | Load when |
|---|---|
| [Implementation](references/implementation.md) | Wiring the store, designing slices or selectors, normalizing entities, adding typed hooks or configuring DevTools |
| [RTK Query](references/rtk-query.md) | Defining endpoints, tags and cache lifetime, handling mutations, optimistic updates, `selectFromResult` or SSR |
| [Listeners and testing](references/listeners-and-testing.md) | Building cancellable listener workflows, or testing reducers, selectors, listeners, RTK Query and connected components |
| [Failure modes](references/failure-modes.md) | Diagnosing serializability, rerender, cache, invalidation, listener and SSR failures |
