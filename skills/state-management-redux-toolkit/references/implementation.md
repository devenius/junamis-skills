# Redux Toolkit implementation

## When to load this reference

Load when wiring or refactoring the store, choosing slice and selector shapes, normalizing collections, adding typed React-Redux hooks, or configuring DevTools and production behaviour.

## Store module

Keep one store factory so tests and SSR requests can create isolated stores. Infer types from the real store rather than declaring them by hand.

```ts
// app/store.ts
import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { api } from '../features/api/api'
import todosReducer from '../features/todos/todosSlice'
import { listenerMiddleware } from './listenerMiddleware'

const rootReducer = combineReducers({
  todos: todosReducer,
  [api.reducerPath]: api.reducer,
})

export type RootState = ReturnType<typeof rootReducer>
export type PreloadedState = Parameters<typeof rootReducer>[0]

export function setupStore(preloadedState?: PreloadedState) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware()
        .prepend(listenerMiddleware.middleware)
        .concat(api.middleware),
    devTools: process.env.NODE_ENV !== 'production',
  })
  setupListeners(store.dispatch)
  return store
}

export type AppStore = ReturnType<typeof setupStore>
export type AppDispatch = AppStore['dispatch']
```

`setupListeners` is only needed for focus/reconnect refetching. Call it once; duplicates cause duplicate refetches.

### Middleware order

| Middleware | Position | Reason |
|---|---|---|
| Listener middleware | First (`.prepend`) | Its add/remove actions carry functions and must run before serializability checks |
| Default middleware | Middle | Thunk, immutability, serializability and action-creator checks |
| RTK Query middleware | Last (`.concat`) | Cache subscriptions, invalidation, polling and request lifecycle |

Add RTK Query middleware exactly once; an injected API must share the same middleware reference.

## Slice design

```ts
// features/todos/todosSlice.ts
import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store'

export interface Todo {
  id: string
  text: string
  completed: boolean
}

interface TodosState {
  items: Todo[]
  filter: 'all' | 'open' | 'done'
}

const initialState: TodosState = { items: [], filter: 'all' }

const todosSlice = createSlice({
  name: 'todos',
  initialState,
  reducers: {
    todoAdded: {
      reducer(state, action: PayloadAction<Todo>) {
        state.items.push(action.payload)
      },
      prepare(text: string) {
        return { payload: { id: crypto.randomUUID(), text, completed: false } }
      },
    },
    todoToggled(state, action: PayloadAction<string>) {
      const todo = state.items.find((item) => item.id === action.payload)
      if (todo) todo.completed = !todo.completed
    },
    filterChanged(state, action: PayloadAction<TodosState['filter']>) {
      state.filter = action.payload
    },
  },
})

export const { todoAdded, todoToggled, filterChanged } = todosSlice.actions
export const selectTodos = (state: RootState) => state.todos.items
export const selectFilter = (state: RootState) => state.todos.filter
export default todosSlice.reducer
```

Rules that prevent most slice defects:

- A case reducer mutates the draft or returns a new value, never both.
- Generate IDs and timestamps in `prepare` or the thunk, not the reducer.
- Use `extraReducers` for thunk lifecycle actions, RTK Query matchers and cross-slice events.
- Do not store a derived list or count next to its inputs.
- Name actions after domain events, not component setters.

## Entity normalization

Use `createEntityAdapter` for records that are read by ID, updated individually or referenced from several views.

```ts
import { createEntityAdapter, createSlice } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store'

interface Book { id: string; title: string; authorId: string }

const booksAdapter = createEntityAdapter<Book>({
  sortComparer: (a, b) => a.title.localeCompare(b.title),
})

const booksSlice = createSlice({
  name: 'books',
  initialState: booksAdapter.getInitialState({ status: 'idle' as 'idle' | 'loading' }),
  reducers: {
    bookReceived: booksAdapter.upsertOne,
    booksReceived(state, action) {
      booksAdapter.setAll(state, action.payload)
    },
    bookRemoved: booksAdapter.removeOne,
  },
})

export const { bookReceived, booksReceived, bookRemoved } = booksSlice.actions
export const bookSelectors = booksAdapter.getSelectors<RootState>(
  (state) => state.books,
)
```

| Situation | Method | Note |
|---|---|---|
| New record, duplicate IDs possible | `upsertOne` / `upsertMany` | Shallow merge; nested objects are replaced |
| Full list from the server | `setAll` | Removes records absent from the response |
| Add only if missing | `addOne` / `addMany` | Existing IDs are ignored |
| Replace completely | `setOne` / `setMany` | Drops fields absent from the new object |
| Partial field edit | `updateOne` / `updateMany` | Shallow update only |

Do not hand-normalize RTK Query cache entries; use `transformResponse` or select from the result.

## Selectors

```ts
import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store'
import { selectFilter, selectTodos } from '../features/todos/todosSlice'

export const selectVisibleTodos = createSelector(
  [selectTodos, selectFilter],
  (todos, filter) =>
    filter === 'all' ? todos : todos.filter((todo) => todo.completed === (filter === 'done')),
)
```

| Symptom | Cause | Fix |
|---|---|---|
| Component rerenders on unrelated actions | Selector returns a new object/array each call | Select a primitive, use `createSelector`, or select an existing entity |
| Memoization never hits | Input selector returns a new reference | Select stable slices or normalize state first |
| Parameterized selector leaks memory | A new selector is created per component | Cache selectors by parameter or use a weak-map memoizer |
| `useSelector` sees stale props | Selector closes over props | Pass the parameter as a selector argument |

Export selectors from the slice file, but import `RootState` as a type. `createSelector` is for derivation, not a fix for bad shape.

## Typed React-Redux hooks

React-Redux 9.1+ provides `.withTypes()`. Define hooks in a separate file to avoid circular imports.

```ts
// app/hooks.ts
import { useDispatch, useSelector, useStore } from 'react-redux'
import type { AppDispatch, AppStore, RootState } from './store'

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()
export const useAppStore = useStore.withTypes<AppStore>()
```

Use an ESLint restricted-import rule to prevent raw `useSelector`/`useDispatch` imports. `AppDispatch` includes thunk and listener middleware types; the untyped `Dispatch` rejects thunks.

## DevTools and serializability

- `configureStore` enables DevTools by default. Set `devTools: false` in production builds or pass an options object, and verify the production bundle does not connect to the extension.
- Add an `actionSanitizer` or `stateSanitizer` for fields that must not appear in history. Do not use this as a substitute for keeping secrets out of the store.
- Serializability and immutability checks are development feedback. For a legitimate boundary value, add a narrow `ignoredActions`/`ignoredPaths` exception; never disable the middleware globally.
- DevTools trace capture defaults to development and adds overhead; keep it off for measurements.

## Checklist

- Store factory exists for tests and SSR; root reducer is explicit and types are inferred.
- Middleware appears once in order; `setupListeners` runs once.
- Slices hold events and inputs, not derived copies or fetched duplicates.
- Collections use an entity adapter; selectors return stable values.
- Typed hooks are the only React-Redux entry points except a documented migration.
- DevTools is production-off and sanitizes sensitive actions.

## Sources

- Redux Toolkit 2.16.0, `configureStore` and `createSlice` API references, accessed 2026-12-07: https://redux-toolkit.js.org/api/configureStore, https://redux-toolkit.js.org/api/createSlice
- Redux Toolkit 2.16.0, `createEntityAdapter` API reference and entity update semantics, accessed 2026-12-07: https://redux-toolkit.js.org/api/createEntityAdapter
- Redux documentation, Usage with TypeScript (`setupStore`, `PreloadedState`, `.withTypes()` hooks; last updated 2026-09-23), accessed 2026-12-07: https://redux.js.org/usage/usage-with-typescript
- Redux documentation, Deriving Data with Selectors, accessed 2026-12-07: https://redux.js.org/usage/deriving-data-selectors
- React-Redux 9.x, Hooks API and `Provider`, accessed 2026-12-07: https://react-redux.js.org/api/hooks, https://react-redux.js.org/api/provider
