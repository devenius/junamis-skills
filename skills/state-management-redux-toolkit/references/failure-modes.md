# Redux Toolkit failure modes

## When to load this reference

Load when the store warning, selector, cache, listener, mutation or SSR behaviour is already wrong and a cause and recovery path are needed.

## Triage sequence

1. Reproduce with a fresh store and record the exact action or request sequence.
2. Read the first console warning; Redux and RTK warnings usually name the offending action, path or middleware.
3. Inspect the action in DevTools and confirm the payload is serializable and minimal.
4. Check whether the component subscribed to the whole result or only to the field it renders.
5. For server data, determine whether the entry exists, is active, is stale, and which tag should invalidate it.
6. For SSR, repeat with two different users; a leak is a store-lifetime problem, not a rendering problem.
7. Add a regression test at the lowest level that reproduces the failure, then the integration test for the user path.

## Store and reducer failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| “A non-serializable value was detected” | `Date`, `Map`, `Set`, class instance, function or promise in state/action | Convert at the boundary; if unavoidable, add a narrow ignored path and document it |
| “A state mutation was detected between dispatches” | Mutation outside a case reducer | Move the update into a reducer or use an entity adapter; do not disable the check |
| Reducer returns `undefined` | A branch forgot to return the draft/state | Return the state or mutate the draft consistently; add a reducer test |
| Reducer mutates and returns | Mixing Immer styles | Choose one style; returning a new value while mutating the draft is an error |
| Store has two middleware instances | API/listener middleware added twice | Add each once; keep the duplicate check enabled |
| Thunk dispatch is a type error | Untyped `useDispatch`/`Dispatch` | Export `AppDispatch` and use `useAppDispatch` |
| Preloaded state ignored | Shape does not match the root reducer, or a slice replaces it | Validate the shape against `RootState`; hydrate before render |
| Tests interfere | Store or listener instance shared between tests | Create a store and middleware per test; reset RTK Query state |

## Selector and rendering failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Component rerenders on every action | Selector returns a new array/object | Select a primitive or existing reference; use `createSelector` for derivation |
| Infinite render loop | Selector allocates and the result feeds an effect | Stabilize the result; remove synchronization effects |
| Derived list is stale | Inputs changed but memoization key is wrong | Verify every input selector; do not close over mutable outer values |
| Memory grows with a parameterized selector | New selector per component instance | Cache by parameter or use a weak-map memoizer with bounded keys |
| Whole list rerenders after one entity edit | Selecting `state.entities` or mapping in the component | Select IDs then subscribe per row, or pass the entity ID down |
| DevTools is slow | Trace capture or huge action payloads | Disable tracing for profiling; truncate payloads at the action boundary |

## RTK Query failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Duplicate requests | Unstable argument identity or multiple API middleware | Serialize arguments deterministically; add middleware once |
| Cache never reused | Different argument shapes or `refetchOnMountOrArgChange` | Normalize arguments; inspect the cache key in DevTools |
| List stale after edit | Mutation does not invalidate list tags | Add ID and list tags to `invalidatesTags`; test both views |
| Refetch storm | Broad tags plus focus/reconnect plus polling | Narrow tags; coalesce triggers; confirm `setupListeners` is called once |
| Stale response overwrites newer data | Overlapping mutations and unconditional undo | Use `undo({ ifUnchanged: true })` and invalidate on error |
| Optimistic item remains after failure | No rollback in `onQueryStarted` | Keep the patch result and undo on rejection |
| Cache grows for the session | `keepUnusedDataFor: Infinity` or entries never unsubscribed | Set a finite lifetime by data class; remove user data on sign-out |
| SSR HTML contains another user's data | Module-level store or API singleton | Create store/API per request; serialize only safe state |
| Hydration refetches everything | Server data is immediately stale | Set an appropriate `staleTime` or `refetchOnMountOrArgChange`; do not hide the cause with `keepUnusedDataFor` |
| Error shape differs by endpoint | Raw `fetchBaseQuery` error exposed to UI | Normalize at the API boundary; keep transport details out of components |

`keepUnusedDataFor` controls memory, not freshness. Increasing it will not fix a stale list; tag invalidation or a refetch trigger will.

## Listener failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Effect runs twice per action | Listener registered twice or React StrictMode added it twice | Register statically; unsubscribe dynamic listeners in cleanup |
| Old search result wins | No cancellation of the previous effect | `cancelActiveListeners()` or a request-identity check |
| Listener runs after logout | No cleanup and no identity guard | Cancel on sign-out; check current user/tenant before dispatching |
| Unhandled `TaskAbortError` | Catching cancellation as a failure | Ignore cancellation or perform explicit cleanup; do not report it to users |
| Listener dispatches into itself | Action matches its own effect | Match a narrower action or guard with state |
| Work continues after unmount | Listener not tied to component lifetime | Use `dispatch(addListener())` in an effect and return the unsubscribe function |
| Silent effect failure | No `onError` handler | Provide `onError`, log safely and surface a user-visible failure |

## SSR and persistence failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Cross-request data leak | Store created at module scope | Create the store inside the request handler |
| Hydration mismatch | Server and client preloaded state differ | Serialize deterministic state; defer client-only values |
| Persisted schema crash after deploy | No version or validation | Version, validate, migrate or discard; never trust stored JSON |
| Signed-out user sees old data | Store/cache not cleared on identity change | Reset RTK Query and user slices; scope keys by user/tenant |
| Token visible in DevTools | Sensitive value stored in an action/state | Remove it, rotate if exposed, add a sanitizer |
| Rollback after deploy leaves old shape | Persisted cache and code versions disagree | Version the payload and invalidate on release |

## Blocked-work reporting

Report work as blocked when the installed major cannot support the required API, the server contract cannot distinguish retryable from terminal failures, the product owner has not decided retention or persistence, or the failing path cannot be reproduced. State the exact command attempted, the evidence collected and the smallest decision or dependency needed. Never claim a reducer or cache test passed when it was not run.

## Sources

- Redux Toolkit 2.16.0, `configureStore`, `createSlice`, `createEntityAdapter` and `createListenerMiddleware` references, accessed 2026-12-07: https://redux-toolkit.js.org/api/configureStore, https://redux-toolkit.js.org/api/createSlice, https://redux-toolkit.js.org/api/createEntityAdapter, https://redux-toolkit.js.org/api/createListenerMiddleware
- Redux Toolkit 2.16.0, RTK Query Cache Behavior, Request Behavior and Manual Cache Updates, accessed 2026-12-07: https://redux-toolkit.js.org/rtk-query/usage/cache-behavior, https://redux-toolkit.js.org/rtk-query/usage/request-behavior, https://redux-toolkit.js.org/rtk-query/usage/manual-cache-updates
- Redux documentation, Troubleshooting and Writing Tests (last updated 2026-11-14), accessed 2026-12-07: https://redux.js.org/usage/troubleshooting, https://redux.js.org/usage/writing-tests
- Redux documentation, Usage with TypeScript (last updated 2026-09-23), accessed 2026-12-07: https://redux.js.org/usage/usage-with-typescript
