# SolidJS failure modes

Load this when a Solid feature has a symptom whose cause is unclear, or when a change could leak, duplicate or break SSR.

## React assumptions

**Symptom:** a child shows the first value forever; an effect added "to fix it" creates a second copy of state.

**Cause:** treating a component as a function that re-runs on every update. Solid runs the component once. Props are getters on a props object, and destructuring or assigning them in the body reads them once.

**Recovery:** keep `props` whole and read `props.x` where it is used (JSX or a computation). If a derived value needs identity, wrap it in a memo. Delete effects that only copy one value into another.

## Broken tracking

**Symptom:** a value never updates, or updates only after an unrelated change.

**Cause:** the read happened outside a tracking scope (component body, event handler, after an `await`), a signal getter was passed instead of called, or an intentional `untrack` hid the dependency.

**Recovery:** find the computation that should own the read and move the read into it. Read every reactive input before the first `await`. Remove `untrack` unless the snapshot is deliberate and never downstream of async data. In development, diagnostics such as `STRICT_READ_UNTRACKED` name the component.

## Effect used for derivation

**Symptom:** duplicated truth, a flash of stale UI, or an update loop.

**Cause:** `createEffect` writing a value that could be computed.

**Recovery:** replace with a plain function or `createMemo`; delete the second signal and the effect. Keep effects only for external systems (storage, title, sockets, charts) with symmetric cleanup.

## Ownership leaks

**Symptom:** subscriptions, timers or sockets accumulate after navigation; effects keep running after the component is gone.

**Cause:** a primitive created in an event handler or module scope has no owner; a resource or listener is never disposed.

**Recovery:** create computations in component setup (or an explicit `createRoot` in tests/integrations), return cleanup from the effect, and register `onCleanup` for listeners, timers and aborts. Add a test that mounts, unmounts and asserts the cleanup ran.

## Store mutation confusion

**Symptom:** a store write "does nothing" or every row rebuilds on one change.

**Cause (1.x):** mutating the store object directly instead of using the setter, or using `produce` incorrectly. **Cause (2.x):** writing the proxy instead of the setter's draft, or replacing item objects with `map` + spread.

**Recovery:** write through the setter. In 1.x use the path setter or `produce`; in 2.x mutate the draft and assign only the changed property. Keep item identity stable, or reconcile a server array by key.

## Control-flow misuse

**Symptom:** inputs lose focus, rows lose local state, or the whole list rebuilds on reorder.

**Cause:** `.map()` instead of `For`, keyed versus positional choice mismatched to the data, or new item objects on every read.

**Recovery:** use `For` for identity-keyed rows and the positional form (`Index` in 1.x, `For keyed={false}` in 2.x) only when position is the identity. Stabilize item identity. Check `Show` truthiness (`0` and `""` are falsy).

## Async state ignored

**Symptom:** blank screen, stale result winning a race, no retry, or a spinner that never clears.

**Cause:** no loading/error/empty model, no latest-only handling, or reading a pending value before it resolves.

**Recovery:** define all states first. In 1.x handle `resource.loading`, `resource.error` and `resource.latest`, and guard races. In 2.x put reads under `Loading` and `Errored`, use `isPending` for held updates, `latest` for the control the user touched, and `onCleanup` with an abort controller before the first `await`.

## SSR leakage

**Symptom:** one user's data appears for another; hydration mismatch; a browser API throws on the server.

**Cause:** module-level signals/stores, browser globals during render, random ids or client-only branches rendered on the server.

**Recovery:** move state into a component/context provider or request-owned root; guard browser code in effects or client-only paths; make ids and first-render markup deterministic. Never store an auth token in a module-level signal.

## Over-composition

**Symptom:** contradictory advice, a plan that touches everything, no clear owner.

**Cause:** loading both children and whole catalogs "just in case".

**Recovery:** return to the selection table; justify every loaded skill by a concrete concern and list the deliberate non-selections.

## Reporting blocked work

Report `blocked` when the Solid line, rendering mode, SolidStart ownership, authorization context or a production-only data shape is unknown. State the missing evidence, the smallest decision needed, and what would be verified next. Do not present a conditional guess as verified.
