# React state implementation

## When to load this reference

Load when you are building the ownership inventory, removing a duplicated source of truth, choosing between local, lifted, context, reducer or external-store state, wiring server or URL state, or staging a migration. Read the component and one real consumer before choosing a mechanism.

## 1. Discovery evidence

```bash
node -p "require('react/package.json').version"
node -p "require('react-dom/package.json').version"
rg -n "createContext|useReducer|useSyncExternalStore|useState" src
rg -n "configureStore|create\(|createStore|atom\(|useQuery|useSWR" src
rg -n "useSearchParams|searchParams|location\.search" src
```

Record the rendering mode, router, data layer, existing store, TypeScript strictness and test command. Check whether React Compiler is enabled. Do not add a second store or data library silently. State "not found" rather than assuming a modern default.

## 2. Ownership matrix

| Kind | Default owner | Update trigger | Do not |
|---|---|---|---|
| Server data | Data cache or loader | Fetch, mutation, invalidation | Copy into a second store by default |
| URL/search | Router search params | Navigation, filter submit | Push every keystroke |
| Form state | Form component or library | Field change, submit, response | Persist sensitive fields |
| Component UI | Nearest component | Local interaction | Lift it "just in case" |
| Shared client | Closest common owner, then context, then store | Explicit action | Use context as an untyped global store |
| Derived value | Computed during render | Inputs change | Store a second copy |
| Session/tenant | Server-provided, read-only view | Revalidation | Treat it as authorization |

Every value gets one owner and one lifetime. Two owners is a design defect, not a sync problem.

## 3. Remove duplication before adding a mechanism

- **Prop copied into `useState`.** Either derive from the prop during render, or make the component explicitly uncontrolled. If a new identity should reset local state, use `key`, not an effect.
- **Stored derivation.** Delete the state and compute the value. Add `useMemo` only when a measurement shows the computation is expensive.
- **Filter in URL and store.** Choose the URL for shareable navigation state, derive the request from it and delete the store copy.
- **Server response copied into a client store.** Keep the data cache as the source of truth.
- **Parent and child both own a selection.** Lift to the closest common owner.

After removing a copy, confirm that deleting it breaks nothing and that no effect exists only to synchronise the two.

## 4. Escalation ladder

| Mechanism | Choose when | Cost |
|---|---|---|
| Local state | One component reads and writes it | None |
| Lifted state | Siblings must agree | Prop threading; re-renders the common parent |
| Composition | A value only passes through intermediate components | Restructured component API |
| Context | Many distant consumers need a low-frequency dependency | Provider placement; value identity |
| Reducer | One event changes several fields or transitions are guarded | More ceremony; explicit actions |
| External store | State must live outside React, span roots, persist or serve non-React code | Subscription and SSR complexity |

Justify each step with distance, update complexity or persistence. Distance alone is not a reason for a global store.

## 5. Reducer design

Write the event list and invalid transitions before code. Use a discriminated union, keep the reducer pure and exhaustively check the action type.

```ts
type EditorState = { text: string; history: string[]; status: "editing" | "saving" };
type EditorAction =
  | { type: "edited"; text: string }
  | { type: "saved"; text: string }
  | { type: "undo" };

function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "edited":
      return { ...state, text: action.text };
    case "saved":
      return { ...state, status: "editing", history: [...state.history, action.text] };
    case "undo": {
      const previous = state.history.at(-1);
      return previous === undefined
        ? state
        : { ...state, text: previous, history: state.history.slice(0, -1) };
    }
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}
```

- No I/O, `Date.now()` or `Math.random()` inside the reducer. Put them in the action creator or effect edge.
- Use the third `useReducer` argument for expensive or persisted initial state.
- Test every action, an invalid transition and replay determinism.

## 6. Context as dependency injection

```tsx
const TasksContext = createContext<Task[] | null>(null);
const TasksDispatchContext = createContext<Dispatch<TaskAction> | null>(null);

export function useTasks() {
  const value = useContext(TasksContext);
  if (value === null) throw new Error("useTasks must be used within TasksProvider");
  return value;
}
```

- Default to `null` and throw from the hook so a missing provider fails loudly.
- Split read and write providers so dispatch-only consumers do not re-render on value changes.
- Use `<Context value={...}>` on React 19; use `<Context.Provider>` on React 18 and earlier.
- Memoize the provider value only when the contract requires stable identity. Do not use context as an untyped global store.

## 7. External store adapter

```tsx
const subscribe = (onChange: () => void) => store.subscribe(onChange);

function useStoreValue<T>(select: () => T): T {
  return useSyncExternalStore(subscribe, select, select);
}
```

- `getSnapshot` must return a cached, immutable value. Returning a new object every call causes a warning or an infinite loop.
- Declare `subscribe` outside the component or memoize it so React does not resubscribe every render.
- Supply `getServerSnapshot` for SSR and hydration; it must return the same data on both sides.
- Select primitives or cached objects. A selector that allocates is not stable.
- Test the adapter, not the vendor library: subscription, snapshot stability, server snapshot and cleanup.

## 8. Server-state boundary

| Concern | Rule |
|---|---|
| Cache key | Include resource, params, user/tenant, locale and cursor |
| Freshness | Document stale time and revalidation triggers |
| Invalidation | Name the owner and the keys a mutation affects |
| Copying | Do not copy a response into a second client store without a stated reason |
| Optimistic | Snapshot, apply, roll back on failure, reconcile with the response |
| Authorization | Never let an optimistic value grant a permission |

Test detail, list, count, related view and the failure path after a mutation.

## 9. URL, persistence and SSR

- Parse URL values with defaults, reject invalid values and keep one URL owner. Use `replace` for transient typing and `push` for meaningful navigation. Test refresh and back/forward.
- Persist only a minimal, versioned, non-sensitive subset. Validate on read, define expiry and multi-tab behaviour. Tokens, payment data and full checkout objects do not belong in `localStorage`.
- For SSR, create stores per request and serialize only safe initial state. A module-level mutable store is shared by every request; test two concurrent requests with different users.

## 10. Incremental migration

1. Add the new owner beside the old one.
2. Adapt consumers through a stable hook or selector.
3. Remove the old path only after its consumers are migrated and tests pass.
4. Keep class and store consumers working until their own change lands.

A compatibility hook lets a screen migrate without changing every call site.

## Checklist

- Every value has a named owner and lifetime.
- Duplicated props, derivations and URL/store filters are deleted or justified.
- The mechanism is the smallest that satisfies the constraint.
- Reducers and selectors are pure and tested.
- Context fails loudly and splits read from write.
- The external store has a stable snapshot and a server snapshot.
- URL, persistence, SSR and invalidation behaviour are covered where applicable.

## Sources

- React, *Managing State*, *Choosing the State Structure* and *Sharing State Between Components* (React 19.3, accessed 2026-12-07): https://react.dev/learn/managing-state
- React, *Extracting State Logic into a Reducer* and *Passing Data Deeply with Context* (React 19.3, accessed 2026-12-07): https://react.dev/learn/extracting-state-logic-into-a-reducer and https://react.dev/learn/passing-data-deeply-with-context
- React, `useSyncExternalStore` reference (React 19.3, accessed 2026-12-07): https://react.dev/reference/react/useSyncExternalStore
- React, *Synchronizing with Effects* and *You Might Not Need an Effect* (React 19.3, accessed 2026-12-07): https://react.dev/learn/synchronizing-with-effects
- React, *React Versions* (latest 19.3, released 2026-09-09), accessed 2026-12-07: https://react.dev/versions
