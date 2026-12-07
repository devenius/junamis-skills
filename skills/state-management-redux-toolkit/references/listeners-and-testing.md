# Listeners and testing

## When to load this reference

Load when a side effect must react to dispatched Redux actions, when a listener duplicates work or leaks, or when reducers, selectors, listeners, RTK Query endpoints or connected components need deterministic tests.

## Listener middleware setup

Create the middleware in its own module, add it before the serializability check, and export pre-typed helpers so `getState` is not `unknown`.

```ts
// app/listenerMiddleware.ts
import { addListener, createListenerMiddleware } from '@reduxjs/toolkit'
import type { AppDispatch, RootState } from './store'

export const listenerMiddleware = createListenerMiddleware()

export const startAppListening = listenerMiddleware.startListening.withTypes<
  RootState,
  AppDispatch
>()

export const addAppListener = addListener.withTypes<RootState, AppDispatch>()
```

```ts
// app/store.ts (excerpt)
middleware: (getDefaultMiddleware) =>
  getDefaultMiddleware().prepend(listenerMiddleware.middleware).concat(api.middleware),
```

## Listener patterns

| Pattern | Implementation | Use when |
|---|---|---|
| Run after one event | `actionCreator` plus `effect` | Analytics, toast, follow-up dispatch |
| Match several actions | Assign `isAnyOf(...)` to a variable, then use `matcher` | Shared handling for related events |
| React to a state condition | `predicate(action, current, previous)` | State comparison matters more than the action type |
| Latest call wins | `listenerApi.cancelActiveListeners()` before awaiting | Search, autocomplete, rapid filter changes |
| Wait for another event | `await listenerApi.condition(predicate, { timeout })` | Multi-step flows |
| One-shot listener | `listenerApi.unsubscribe()` at the start | First-run initialization |
| Child background work | `listenerApi.fork(fn)`, cancel or `autoJoin` | Polling or long-lived tasks |

```ts
startAppListening({
  actionCreator: searchChanged,
  effect: async (action, listenerApi) => {
    listenerApi.cancelActiveListeners()
    await listenerApi.delay(300)
    const state = listenerApi.getState()
    if (state.search.query !== action.payload) return
    listenerApi.dispatch(searchRequested(action.payload))
  },
})
```

Cancellation-aware APIs (`delay`, `pause`, `take`, `condition`) reject with `TaskAbortError` when the listener is cancelled. Catch it only if the listener must perform cleanup; otherwise let it propagate. `getOriginalState()` is synchronous-only and returns the state before the triggering reducer ran.

A listener effect should be idempotent and bounded. It must not start an unbounded loop without a cancellation path, and it must not dispatch an action that retriggers itself without a guard.

## Listener tests

Test the observable consequence through a real store. Use fake timers for delays and assert that cancellation prevents the stale effect.

```ts
import { configureStore } from '@reduxjs/toolkit'
import { listenerMiddleware } from './listenerMiddleware'
import searchReducer, { searchChanged, searchRequested } from './searchSlice'

test('latest search wins and the debounce is cancelled', async () => {
  vi.useFakeTimers()
  const store = configureStore({
    reducer: { search: searchReducer },
    middleware: (getDefault) => getDefault().prepend(listenerMiddleware.middleware),
  })

  store.dispatch(searchChanged('a'))
  store.dispatch(searchChanged('ab'))
  await vi.advanceTimersByTimeAsync(300)

  const requests = store.getState().search.requests
  expect(requests).toEqual(['ab'])
  vi.useRealTimers()
})
```

Reset listener state between tests: create a new middleware instance or call `clearListeners()` when a shared instance is unavoidable. Unsubscribing does not cancel active instances by default; pass `{ cancelActive: true }` where that matters.

## Testing strategy

| Level | Worth testing | Avoid |
|---|---|---|
| Reducer | Initial state, each action, immutability, replay | Mocking the reducer |
| Selector | Derived output, stable reference, memoization boundaries | Testing Reselect internals |
| Store/listener | Middleware order, preloaded state, cancellation, error path | Asserting private listener fields |
| Component | User-visible loading, success, error and optimistic states | Mocking `useSelector` or React-Redux hooks |
| RTK Query | Request deduplication, tags, invalidation, rollback, cache lifetime | Asserting raw action sequences |
| SSR | Two requests with different users | Sharing one store between cases |

Redux recommends integration tests over isolated implementation tests. Render a real store and `Provider`, mock the network at the fetch level, and assert what the user sees.

### Reusable render helper

```tsx
// test-utils.tsx
import type { PropsWithChildren } from 'react'
import { render, type RenderOptions } from '@testing-library/react'
import { Provider } from 'react-redux'
import { setupStore, type AppStore, type PreloadedState } from './app/store'

interface Options extends Omit<RenderOptions, 'wrapper'> {
  preloadedState?: PreloadedState
  store?: AppStore
}

export function renderWithProviders(
  ui: React.ReactElement,
  { preloadedState, store = setupStore(preloadedState), ...options }: Options = {},
) {
  const Wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>{children}</Provider>
  )
  return { store, ...render(ui, { wrapper: Wrapper, ...options }) }
}
```

Create a new store for each test. A shared store leaks state and makes failures order-dependent. For RTK Query, use a new API instance per test when endpoints hold module state; otherwise reset the cache with `api.util.resetApiState()`.

### Reducer and selector tests

```ts
import reducer, { todoAdded, todoToggled } from './todosSlice'

test('adds a todo without mutating the previous state', () => {
  const before = reducer(undefined, { type: 'unknown' })
  const after = reducer(before, todoAdded('Write tests'))
  expect(before.items).toHaveLength(0)
  expect(after.items).toHaveLength(1)
  expect(after).not.toBe(before)
})

test('selected visible todos keep a stable reference', () => {
  const state = { todos: { items: [], filter: 'all' } }
  expect(selectVisibleTodos(state)).toBe(selectVisibleTodos(state))
})
```

For `createSelector`, test that unrelated state changes do not recompute and that changed inputs do. If a selector is parameterized, assert that two different parameters do not share a memoized result.

### RTK Query tests

Mock HTTP with MSW rather than mocking the generated hook. Assert the user-visible result and the request count.

```ts
const server = setupServer(
  http.get('/api/posts/1', () => HttpResponse.json({ id: '1', title: 'Hello' })),
  http.patch('/api/posts/1', async ({ request }) =>
    HttpResponse.json({ id: '1', ...(await request.json()) }),
  ),
)

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

test('rolls back an optimistic edit when the server rejects it', async () => {
  server.use(http.patch('/api/posts/1', () => new HttpResponse(null, { status: 500 })))
  const { store, user } = renderWithProviders(<PostEditor id="1" />)
  // Assert the optimistic title, trigger the save, then assert the original title returns.
})
```

Cover success, failure, invalidation of the list and detail entries, and cache cleanup after the last subscriber unmounts when `keepUnusedDataFor` is short enough to test.

### SSR and isolation

Render the server entry twice with different users and assert that neither response contains the other user's data. Confirm the server store is created inside the request handler, not at module scope, and that the serialized state contains no tokens or unnecessary personal data.

## Checklist

- Listener middleware is registered once and before the serializability check.
- Effects are cancellable, bounded and safe to run twice.
- Each test creates a fresh store; no state leaks across cases.
- Reducers and selectors are tested as pure functions, components through the UI.
- RTK Query tests assert requests, invalidation and rollback rather than internal actions.
- SSR tests prove request isolation rather than only checking that rendering succeeds.

## Sources

- Redux Toolkit 2.16.0, `createListenerMiddleware` API reference (typed listeners, cancellation, conditions, forks), accessed 2026-12-07: https://redux-toolkit.js.org/api/createListenerMiddleware
- Redux documentation, Writing Tests (last updated 2026-11-14), accessed 2026-12-07: https://redux.js.org/usage/writing-tests
- Redux Toolkit 2.16.0, RTK Query Cache Behavior and Automated Re-fetching, accessed 2026-12-07: https://redux-toolkit.js.org/rtk-query/usage/cache-behavior, https://redux-toolkit.js.org/rtk-query/usage/automated-refetching
- Redux documentation, Usage with TypeScript (typed hooks and `setupStore`; last updated 2026-09-23), accessed 2026-12-07: https://redux.js.org/usage/usage-with-typescript
