# Store design

## When to load this reference

Load when shaping a Zustand store, typing actions or slices, fixing selector instability, deciding middleware order, or adding subscriptions for non-React consumers. This reference covers Zustand 5.1.0; confirm the installed version before applying v4 examples.

## 1. Choose the store boundary

A store is justified when at least one is true:

- distant components need the same client-owned value;
- non-React code reads or writes it;
- it must survive navigation or a reload;
- updates are frequent enough that prop threading or context is a bottleneck.

It is not justified by "the app is large", testability alone, or a single screen. One cohesive store per concern is easier to test and reset than one store per component or one global store for everything.

Keep out of the store: fetched records that a query cache owns, derived arrays that can be computed, field-level form state, route state that belongs in the URL, and values only one component reads.

## 2. Shape the state

```ts
type State = {
  items: Record<string, Item>;
  selectedId: string | null;
  status: "idle" | "saving" | "error";
};

type Actions = {
  select: (id: string | null) => void;
  upsert: (item: Item) => void;
};

export const useItems = create<State & Actions>()((set) => ({
  items: {},
  selectedId: null,
  status: "idle",
  select: (selectedId) => set({ selectedId }),
  upsert: (item) => set((s) => ({ items: { ...s.items, [item.id]: item } })),
}));
```

Guidelines:

- Keep actions in the same object as data; they are part of the store contract and survive hot reload predictably.
- Module-level actions suit code splitting or non-React calls, but expose two APIs; choose one style per codebase.
- Do not call `set`, `get` or `store` synchronously during store initialization; use them inside actions.
- Store IDs and normalized maps when records are shared; keep transient status (`isSubmitting`, `error`) separate from durable data.

## 3. Updates and identity

`set` shallow-merges at the top level. Nested objects and arrays must be copied:

```ts
set((s) => ({ filters: { ...s.filters, status: "open" } })); // correct
set((s) => { s.filters.status = "open"; return s; }); // wrong: same reference
```

Use the functional updater when the next value depends on the previous one, especially in async callbacks and batched events. `set(initialState, true)` replaces the whole state; with v5 types the replacement must be a complete state.

For `Map` and `Set`, create a new collection on change (`new Map(state.map)`, `new Set(state.set)`) or use the `immer` middleware if the project already uses it and its Map/Set support is enabled. Mutable `push`, `splice` and `sort` on stored arrays are defects.

## 4. Reset and teardown

Keep an `initial` data constant and expose `reset: () => set(initial)`; the shallow merge preserves actions. Full replacement (`set(fullState, true)`) needs a complete state including actions, such as `getInitialState()`. Reset every store in `afterEach` so tests do not bleed.

## 5. Selectors and useShallow

Zustand compares the selector result with `Object.is`. A selector that builds a new object or array returns a new reference every time, causing extra renders; in v5 it can cause an infinite loop.

```tsx
// stable primitive
const selectedId = useItems((s) => s.selectedId);

// new object: compare shallowly
const { selectedId, count } = useItems(
  useShallow((s) => ({ selectedId: s.selectedId, count: Object.keys(s.items).length })),
);

// stable derived array: memoize outside the selector or select the source
const ids = useItems(useShallow((s) => Object.keys(s.items)));
```

Rules:

- One selector per primitive is the clearest contract.
- `useShallow` compares the top-level keys of the returned object/array; nested objects must already be stable.
- Do not create a fallback function inside a selector; hoist it to a module constant.
- A custom hook may combine selectors, but document that it adds subscriptions and rerenders.
- `createWithEqualityFn` from `zustand/traditional` supports a custom equality function for legacy code; it requires the `use-sync-external-store` peer dependency in v5. Prefer `useShallow` for new code.

## 6. Actions and async work

```ts
save: async () => {
  set({ status: "saving" });
  try {
    const saved = await api.save(get().draft);
    set((s) => ({ items: { ...s.items, [saved.id]: saved }, status: "idle" }));
  } catch (error) {
    set({ status: "error" });
    throw error;
  }
},
```

- Read the latest state with `get()` inside actions; do not close over a render-time snapshot.
- Keep I/O at the action edge; `set` updaters should stay synchronous and predictable.
- Return or rethrow errors so the caller can present them; do not swallow and leave a permanent spinner.
- For optimistic updates, capture the previous value, reconcile with the response and roll back on failure. Test the rejection path.

## 7. Slices

A slice is a function that returns part of the state and its actions. Type it with the full store and the outer middleware mutators, combine the slices in one creator, and apply `devtools`/`persist` to the combined store only.

- Middleware inside a slice creates conflicting options and type friction.
- The `StateCreator` mutator tuple must match the outer middleware. Without devtools, use `StateCreator<Store, [], [], Slice>`.
- Slices are for code organization and ownership, not for avoiding a store split. If two slices never interact, consider two stores.
- Name actions per slice (`bear/add`, `fish/add`) so devtools and tests can identify them.

## 8. Middleware order

A typical order is `devtools(persist(subscribeWithSelector(creator), persistOptions), devtoolsOptions)`: the innermost creator produces state, and each wrapper adds behavior. `persist` sees the state produced inside it; `devtools` sees the wrapped store.

- `subscribeWithSelector` must wrap the creator before `subscribe(selector, listener)` is available.
- `devtools` and `persist` both add properties (`store.devtools`, `store.persist`). Verify the resulting type and runtime in a test rather than assuming.
- `combine` is a convenience for separating state and actions; it does not add behavior. Do not wrap it in another `combine`.
- The `redux` middleware is for Redux-style reducers; do not add it to a store that already uses actions and `set`.

## 9. Transient updates

React should not rerender for every pointer move, socket message or audio tick. Subscribe outside React with `store.subscribe((s) => s.point, (point) => { element.style.transform = ... }, { equalityFn: shallow })`, and call the returned unsubscribe in cleanup.

- `subscribe(listener)` without a selector fires on every state change.
- `subscribeWithSelector` enables the selector form, `equalityFn` and `fireImmediately`.
- Always retain and call the unsubscribe in cleanup.
- Do not write the transient value back into React state on every event; that recreates the render cost.
- If the consumer is another framework, expose the vanilla store and its `getState`/`subscribe` rather than importing the React hook.

## 10. Devtools-friendly naming

Use the third argument of `set` for an action label when the automatic label is unhelpful:

```ts
set((s) => ({ bears: s.bears + 1 }), undefined, "bear/add");
```

Do not pass `true` or `false` as the second argument unless you intend to replace state; it overrides the merge behavior. Name stores and actions, and exclude sensitive actions from devtools where the installed version supports a deny-list.

## 11. Review checklist

- [ ] Store has one cohesive purpose and a named owner.
- [ ] State and actions are typed; no `any` at the store boundary.
- [ ] Nested updates copy; arrays are not mutated.
- [ ] Every selector returns a stable primitive or is wrapped in `useShallow`.
- [ ] Actions read latest state with `get()`; async errors are surfaced.
- [ ] Middleware is applied once, in a deliberate order.
- [ ] Persistence excludes transient and sensitive fields.
- [ ] Reset path exists for sign-out and tests.
- [ ] Non-React subscriptions unsubscribe.
- [ ] Devtools names are readable.

## Sources

- Zustand, `create` and *Updating state*, accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/apis/create.html
- Zustand, *Prevent re-renders with useShallow* and `useShallow`, accessed 2026-12-07: https://zustand.docs.pmnd.rs/learn/guides/prevent-rerenders-with-use-shallow.html
- Zustand, *Slices pattern* and *Immutable state and merging*, accessed 2026-12-07: https://zustand.docs.pmnd.rs/learn/guides/slices-pattern.html
- Zustand, `subscribeWithSelector`, accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/middlewares/subscribe-with-selector.html
- Zustand, `devtools`, accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/middlewares/devtools.html
- React, *Queueing a Series of State Updates*, accessed 2026-12-07: https://react.dev/learn/queueing-a-series-of-state-updates
