# React state failure modes

## When to load this reference

Load when state drifts, duplicates or resets unexpectedly, context churns, a provider silently works without being installed, an optimistic update never rolls back, or one user's data appears in another user's SSR response.

## Diagnosis table

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| A later prop change is ignored | Prop copied into `useState` | Change the prop and watch the rendered value | Derive during render, or make the component uncontrolled; use `key` to reset |
| A filtered list is correct then stale | Derived value stored separately | Delete the derived state and see whether anything breaks | Compute during render from the source |
| Back/forward loses the filter | Same filter in URL and store | Navigate, reload and compare both sources | Choose the URL as owner; delete the store copy |
| Every consumer re-renders on one change | Context value is a new object each render, or one giant provider | Instrument renders or use the profiler | Split read/write and fast/slow providers; stabilise only where required |
| A component silently works without its provider | Default context value is a usable object | Render the consumer outside the provider | Default to `null`; throw from the hook; add a test |
| Reducer test is flaky | Reducer reads time, randomness or performs I/O | Run the reducer twice with the same action | Move effects to the action creator or effect edge; keep the reducer pure |
| UI misses an update after an edit | In-place mutation of shared state | Compare object identity before and after | Copy changed branches; mutate only values created in the same render |
| Server data disagrees with the UI | Response copied into a second client store | Trace the value's writer and invalidator | Keep the data cache as owner; delete the projection |
| Optimistic value survives a failure | No rollback path | Force the mutation to reject | Snapshot, roll back, reconcile with the response |
| One request's store leaks into another | Module-level mutable store under SSR | Run two concurrent requests with different users | Create the store per request; serialise only safe state |
| Refresh restores the wrong screen | URL values unvalidated, or every keystroke pushed | Reload and back/forward through the flow | Parse with defaults; `replace` for transient state, `push` for navigation |

## Duplicated truth

- A prop copied into state diverges as soon as the parent updates. Derive it, or make the component explicitly uncontrolled and document that it ignores later props.
- A derived list or total stored in state needs an effect to stay current. That effect is a second source of truth; delete the state and compute.
- A filter in both the URL and a store disagrees after back/forward. Pick one owner. Shareable navigation state belongs in the URL.
- A server response copied into Redux, Zustand or component state gives two invalidation owners. Keep one and name the freshness policy.
- Parent and child both own a selected row. Lift to the closest common owner, not to a global store.
- Two copies that "must stay in sync" is the failure. An effect that copies one into the other hides the defect and adds a render.

## Context churn and provider traps

- A provider value built inline (`value={{ user, setUser }}`) changes identity every render and re-renders every consumer. Split read and write values; memoize only when the contract requires stable identity.
- One context for everything couples unrelated consumers. Split by read/write and by change frequency.
- A default value that looks usable makes a missing provider silently succeed in development and fail later. Default to `null` and throw from the hook.
- A dispatch-only consumer subscribed to the value re-renders on every value change. Keep a separate dispatch context.
- React 19 accepts `<Context value>`; React 18 and earlier need `<Context.Provider>`. Do not copy the newer syntax into an older project.

## Reducer purity and mutation

- I/O, `Date.now()`, `Math.random()` or a counter inside a reducer makes replay and tests non-deterministic. Put them at the action creator or effect edge.
- Mutating `state.items.push(...)` can skip updates and defeat memoized children. Return a new array or object for changed branches.
- Mutating a value created during the same render is safe; mutating one received through props, state or a closure is not.
- A reducer that accepts impossible transitions needs explicit guards and a test for each rejected action.
- Functional updates (`setCount(c => c + 1)`) are required when a handler may close over a stale render.

## Server-state confusion and optimistic updates

- Fetched data is server state even when a component displays it. Do not copy it into a client store without a stated reason.
- An optimistic update without a snapshot cannot roll back. Capture the previous value, apply, and restore on rejection.
- An optimistic update that never reconciles with the server response can drift permanently. Replace it with the confirmed value or invalidate.
- An optimistic value must never grant a permission or unlock a destructive action. Use pessimistic updates for authorization-sensitive operations.
- A mutation that does not invalidate related lists, counts and details leaves the screen internally inconsistent.

## URL drift and persistence

- Pushing every keystroke floods history. Use `replace` for transient input and `push` for meaningful navigation.
- Unvalidated URL values produce crashes or empty screens on a shared or edited link. Parse with defaults and reject invalid values.
- Persisting a whole object captures fields that were never meant to be stored. Persist a minimal, versioned, non-sensitive subset and validate on read.
- Storing tokens, payment data or full checkout objects in `localStorage` is a security defect, not a convenience. Purge existing keys with a migration.
- Multi-tab writes can overwrite each other. Define last-write-wins, a storage event or a server conflict rule.

## SSR and module state

- A module-level mutable store is shared by every request. Create stores per request and pass serializable initial state.
- Non-serializable values (functions other than Server Functions, non-plain class instances, null-prototype objects, non-global symbols) cannot cross the server/client boundary as props. `Date`, `Map`, `Set`, typed arrays and Promises are serializable under RSC where the framework enables it; verify the version. Pass plain data or ids.
- Hydration must start from the same state on both sides. A store that reads `localStorage` or `window` during render produces a mismatch.
- Test two concurrent requests with different users; a single-user test cannot reveal cross-request leakage.

## Version assumptions

- Automatic batching, `useSyncExternalStore`, `useId` and StrictMode effect double-invocation are React 18 behaviours. Do not apply them to React 17.
- `useEffectEvent`, `<Activity>` and `cacheSignal` are React 19.2 or later. React 19.3 adds `browser()` and Fragment refs.
- The React Compiler automates memoisation but does not repair impure state logic or choose ownership. Confirm it is enabled before assuming its effects.

## Recovery order

1. Stop adding mechanisms. Remove the duplicate copy or the effect that synchronises two owners.
2. Reproduce the transition with the smallest component tree and record the value's writer.
3. Name the mechanism: duplication, unstable identity, missing provider, impure reducer, mutation, cross-request state or wrong cache owner.
4. Apply the smallest fix at the owner, not at the symptom.
5. Add a test that fails before the fix: drift, rollback, back/forward, provider absence, two-request isolation or snapshot stability.
6. Re-run type check, component tests and the build, then report what remains unverified.

## Stop conditions

Report `blocked` when the React major, rendering mode or existing state owner cannot be established; when persistence or multi-tab requirements conflict; when authorization context is missing; or when an authorization decision is being made from client state. State the missing evidence and the smallest decision needed; never present a conditional recommendation as verified.

## Sources

- React, *Managing State* and *Choosing the State Structure* (React 19.3, accessed 2026-12-07): https://react.dev/learn/managing-state and https://react.dev/learn/choosing-the-state-structure
- React, *Extracting State Logic into a Reducer* and *Passing Data Deeply with Context* (React 19.3, accessed 2026-12-07): https://react.dev/learn/extracting-state-logic-into-a-reducer and https://react.dev/learn/passing-data-deeply-with-context
- React, `useSyncExternalStore` reference (React 19.3, accessed 2026-12-07): https://react.dev/reference/react/useSyncExternalStore
- React, *Synchronizing with Effects* and *You Might Not Need an Effect* (React 19.3, accessed 2026-12-07): https://react.dev/learn/synchronizing-with-effects
- React, *React Versions* (latest 19.3, released 2026-09-09), accessed 2026-12-07: https://react.dev/versions
