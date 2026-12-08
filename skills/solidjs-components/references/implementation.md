# SolidJS component implementation guide

Load this when defining a component contract, choosing control flow, placing boundaries, or checking SSR safety.

## 1. Component contract checklist

Write the contract before the implementation.

```text
Component: <Name>
Purpose:   <one sentence>
Props:     <name: type (required/optional, default)>
Children:  <element | render callback (value) | none>
Callbacks: <name: (args) => void>
Refs:      <exposed element or handle>
Owns:      <state this component creates and disposes>
Inherits:  <state from parent/context>
States:    loading / empty / error / disabled / success
A11y:      <role, name, keyboard, focus>
SSR:       <server-rendered, client-only, hydration-sensitive>
```

Rules:

- Props are read-only. Changes go up through callbacks.
- Every optional prop needs a defined default or an explicit "undefined means ..." rule.
- If the component is public, list the compatibility impact of every prop or children change.

## 2. Prop access rules

| Intent | Do | Avoid |
|---|---|---|
| Read a value | `props.value` at the use site (JSX or computation) | `const { value } = props` |
| Default a value | `mergeProps({ size: "md" }, props)` (1.x) / `merge(defaults, props)` (2.x) | Assigning defaults in the body |
| Forward a subset | `splitProps(props, ["a"])` (1.x) / `omit(props, "a")` (2.x) | Spreading and losing reactivity |
| Derive a value | `createMemo(() => props.price * props.qty)` | `const total = props.price * props.qty` |
| Editable local copy | Writable derived signal, or a signal seeded from the prop with an explicit reset rule | Copying the prop once and drifting |

`children` is lazy. Use `props.children` directly for wrappers; use `children(() => props.children)` only when you need to resolve, inspect or iterate, and keep it inside the component so context reaches the children.

## 3. Control-flow decision table

| Data | Use | Why |
|---|---|---|
| Array of items with stable ids | `For` | Reuses rows by identity; index is reactive |
| Array where position is the identity (fixed-size, same shape) | `Index` (1.x) / `For keyed={false}` (2.x) | Rows stay, item content updates |
| Large store-backed list with a window | `Repeat` (2.x) | Positional rows read store positions directly |
| One optional value | `Show` with `fallback` | Preserves the child while truthy; function child narrows the value |
| Several mutually exclusive cases | `Switch` / `Match` | First truthy match wins |
| Reactive tag or component | `Dynamic` (1.x) / `dynamic()` (2.x) | One stable component forwards props |
| A simple ternary with no identity concerns | Plain expression | No extra abstraction |

Watch:

- `Show` uses truthiness, so `when={count()}` hides `0`. Use `when={count() !== undefined}` or `Switch`/`Match`.
- Function children of `Show`/`Match` are keyed or non-keyed depending on the `keyed` prop. Re-read the installed line's reference before relying on remount behavior.
- `For` rebuilds rows when item objects are recreated. Keep identity stable or use a store/projection.

## 4. Boundary placement

```text
             shell / navigation / controls       <- outside boundaries
  Loading/Suspense (small region)
    Errored/ErrorBoundary
      content that reads the async value
```

- Put the loading boundary around the smallest region whose fallback should replace it.
- Put the error boundary around the smallest region that fails and recovers as a unit.
- Nest boundaries per region so one slow query does not hide the page.
- Keep the control the user interacted with outside the boundary, or use `latest` (2.x) so it moves immediately.
- 2.x: `Loading on={key()}` re-arms the fallback when the subject changes; `isPending` dims held content.
- 1.x: check `resource.loading`, `resource.error`, `resource.latest` and `refetch`.
- Fallbacks need dimensions so the layout does not jump.
- An error in a fallback is not caught by its own boundary; a parent boundary must handle it.

## 5. Context

- Create the context in its own module, next to the provider and a `useX` helper.
- 1.x: `<Context.Provider value={...}>`. 2.x: `<Context value={...}>`.
- Prefer no default value so a missing provider throws instead of silently rendering `undefined`.
- Create the value inside the provider component (or a `createX` factory called there) so it is owned and per-request on the server.
- Nested providers replace the value for their subtree; document that if it is intentional.

## 6. Refs, events and lifecycle

- `ref` callback: store the element; do not create effects, memos, roots or `onCleanup` inside it. Create them in a directive factory during component setup and return the callback.
- `onMount` (1.x) / `onSettled` (2.x): measure layout, initialize third-party widgets, focus a newly opened dialog.
- `onCleanup` or effect-returned cleanup: remove listeners, cancel timers, abort requests, destroy widgets.
- Events: camelCase `onClick`/`onInput`; Solid delegates supported events per render root. Use `addEventListener` via a ref for capture/passive.
- Portals: content renders outside the parent DOM but keeps the owner for context and delegation. Confirm the export and behavior in the installed renderer; verify focus order and outside-click handling.

## 7. SSR/hydration checklist

- [ ] No `window`, `document`, `localStorage` or `matchMedia` read during render.
- [ ] Ids are stable (derived from data or `createUniqueId` in a hydration-safe way), not random.
- [ ] No `Date.now()` or locale-dependent markup in the first render.
- [ ] Client-only branches render after hydration, not as a different server tree.
- [ ] Async data has a server path and a `Loading`/`Suspense` fallback.
- [ ] Event handlers do not run on the server.
- [ ] Portal/overlay markup hydrates without mismatch.

## 8. Accessibility checklist

- [ ] Native element or complete role/name/state/keyboard.
- [ ] Label associated with every input; icon-only buttons have an accessible name.
- [ ] Focus moves into an overlay, is trapped, and returns to the trigger on close.
- [ ] Escape closes; outside click behaves as documented.
- [ ] `aria-expanded`/`aria-controls` track state.
- [ ] Async status announced in a live region.
- [ ] Reduced motion respected.
- [ ] Reordering or conditional rendering does not silently drop focus.
