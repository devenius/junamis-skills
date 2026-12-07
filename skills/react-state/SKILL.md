---
name: react-state
description: "Design, repair and migrate React state ownership: local versus lifted state, derived values, reducers, context, URL and form state, server-state boundaries and external-store adapters. Use when state is duplicated or drifting, a screen has too many sources of truth, a reducer or context model must be introduced, an external store needs correct React subscription and SSR behaviour, or an incremental migration must preserve existing consumers."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react
  category: web-frontend
  kind: capability
---

# React state

## Purpose and activation

Own **where each value lives and how updates flow** inside a React application. The outcome is an explicit ownership model: one source of truth per value, derived values computed rather than stored, the smallest mechanism that satisfies the constraint, and tests that prove the user-visible transitions.

Activate when:

- state is spread across context, stores and local state, nobody can name the owner, or a component copies props into state, stores a filtered list, or keeps the same filter in the URL and a store;
- a multi-step flow needs explicit actions, guarded transitions or undo/redo, or context is used as a global store, has an unstable value, or silently succeeds without a provider;
- a third-party or browser store must subscribe correctly, including during SSR and hydration, or server data is copied into a client store without a freshness or invalidation owner;
- filters, pagination, tabs or modals must survive refresh or back/forward, or an older class/Redux/legacy-context codebase needs incremental extraction.

Deactivate once the task is a single narrow concern; load that capability directly.

## When not to use

- Effect dependencies, subscriptions, cleanup or refs are the defect: use `react-hooks`; server/client markup differences or Suspense/hydration belong to `react-rendering`.
- The concern is measured re-render or selector cost: use `react-performance` after profiling.
- Prop APIs, composition, controlled-input contracts or field UX and validation copy are central: use `react-components` and `frontend-forms`; this skill owns only React state ownership for forms.
- Test harness setup, providers and rendering utilities: use `react-testing`.
- Generic persistence, multi-tab transport, cache policy or vendor selection: use `state-management` (planned); this skill owns the React integration and does not compare libraries.
- An authorization decision is being made from client state: stop. Client state is untrusted; use the project's server-side authorization control.

## Project discovery

Establish these before recommending a mechanism. Record unknowns rather than assuming a modern default.

| Area | Evidence to collect |
|---|---|
| React version | `node -p "require('react/package.json').version"` and the same for `react-dom`; whether React Compiler is enabled and at which version. |
| Existing state and data layer | `package.json`, lockfile and imports for Redux, Zustand, Jotai, MobX, TanStack Query, SWR, XState or a custom store. Record the router/search-param API, loader/action model, cache and invalidation hooks; do not add a second library silently. |
| Rendering mode | CSR, SSR, streaming, static or React Server Components; where initial state is serialized and hydrated. |
| Inventory | Every value: current owner, lifetime, update trigger, persistence, whether it is server-derived, and who reads it. |
| Duplication | Props copied into state, derived arrays/objects stored separately, the same filter in URL and store, cached server data copied into local state. |
| Conventions and acceptance | Folder/naming conventions, state-library patterns, TypeScript strictness, lint rules, exact test/type-check/build commands, the behaviour that must not change, refresh/back expectations and the compatibility window. |

For SSR/RSC, also record what is serializable across the boundary and whether any module-level mutable store could be shared between requests.

## Workflow

1. **Restate the behaviour and build the inventory.** Name the user-visible transitions and the data each needs; list each value, its owner, lifetime and update trigger, including URL, form, server cache and derived values. "Keep checkout totals correct while editing quantities" is a state problem; "make the page faster" is not.
2. **Remove duplication first.** Delete mirrored props/state, stored derivations and duplicate URL/store filters before adding a mechanism. One copy must win and the other must be computed or removed.
3. **Classify each value.** Use the ownership matrix below. A value fetched from the server is server state even if a component displays it; a value that must be shareable is URL state even if a store could hold it.
4. **Escalate only as far as needed.** Local state → lifted state → composition → context → reducer → external store, in that order. Justify each step with distance, update complexity, subscription needs or persistence.
5. **Model complex transitions.** Write the event/action list and invalid transitions before code. Keep reducers pure; put I/O, random values and time at the edges.
6. **Handle async and server state.** Define cache keys, loading/error/empty states, cancellation, invalidation ownership and optimistic rollback. Do not copy a server response into a second client store without a stated reason.
7. **Handle URL, persistence and SSR deliberately.** Validate and default URL values, choose push versus replace, version persisted payloads, exclude sensitive fields, and pass serializable initial state per request so module-level stores cannot leak between users.
8. **Migrate incrementally.** Add the new owner beside the old one, adapt consumers through a stable hook or selector, then remove the old path. Keep existing class and store consumers working until their own change lands.
9. **Verify and report.** Unit-test reducers and selectors, component-test the transitions, check back/forward and refresh, test SSR/hydration where initial state crosses the boundary, and state what was removed and what remains.

### State ownership matrix

| Kind | Default owner | Update trigger | Do not |
|---|---|---|---|
| Server data | Data-fetching cache or loader | Fetch, mutation, invalidation | Copy into a second store by default |
| URL/search | Router search params | Navigation, filter submit | Push every keystroke |
| Form state | Form component or form library | Field change, submit, server response | Persist sensitive fields |
| Component UI | Nearest component | Local interaction | Lift it "just in case" |
| Shared client | Closest common owner, then context, then store | Explicit action | Use context as an untyped global store |
| Derived value | Computed during render | Inputs change | Store a second copy |
| Session/tenant | Server-provided, read-only client view | Revalidation | Treat as authorization |

### Escalation ladder

- **Local state**: one component reads and writes it; no other component needs it.
- **Lifted state**: two or more siblings must agree; move it to the closest common parent.
- **Composition or context**: pass rendered children/slots to avoid threading a value, or use context when many distant consumers need the same low-frequency dependency. Split read and write values.
- **Reducer**: one event updates several related fields, transitions are guarded, or you need replayable tests.
- **External store**: state must live outside React, be shared across roots, persist, or integrate with non-React code. Use `useSyncExternalStore` for the adapter.

### Reducer shape in TypeScript

```ts
type EditorState = { text: string; history: string[]; status: "editing" | "saving" };
type EditorAction =
  | { type: "edited"; text: string } | { type: "saved"; text: string } | { type: "undo" };

function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "edited": return { ...state, text: action.text };
    case "saved": return { ...state, status: "editing", history: [...state.history, action.text] };
    case "undo": {
      const previous = state.history.at(-1);
      return previous === undefined ? state : { ...state, text: previous, history: state.history.slice(0, -1) };
    }
    default: { const exhaustive: never = action; return exhaustive; }
  }
}
```

Initialize expensive or persisted state lazily with the third `useReducer` argument: `useReducer(reducer, initialArg, init)`.

### Context as dependency injection

```tsx
const TasksContext = createContext<Task[] | null>(null);
const TasksDispatchContext = createContext<Dispatch<TaskAction> | null>(null);
export function TasksProvider({ children }: { children: ReactNode }) {
  const [tasks, dispatch] = useReducer(tasksReducer, initialTasks);
  return (
    <TasksContext value={tasks}>
      <TasksDispatchContext value={dispatch}>{children}</TasksDispatchContext>
    </TasksContext>
  );
}
export function useTasks() {
  const value = useContext(TasksContext);
  if (value === null) throw new Error("useTasks must be used within TasksProvider");
  return value;
}
```

Use the React 19 provider syntax `<Context value={...}>` when the installed major supports it; use `<Context.Provider>` on React 18 and earlier. Keep dispatch separate so write-only consumers do not re-render when the value changes.

## Correctness, security, accessibility and performance

- **State is a snapshot; immutability is part of correctness.** Compute from the previous value when a handler may close over a stale render: `setCount(c => c + 1)`. Create new arrays/objects for changed values; in-place mutation can skip updates and break memoized children, while local mutation of values created during the same render is safe. React 18+ batches updates in event handlers, promises, timeouts and native handlers; React 17 batches only in React event handlers.
- **Derived values belong in render.** If a value can be calculated from props/state, calculate it. Use `useMemo` only when measurement shows the calculation is expensive, not to make correctness work.
- **Reducers stay pure.** No I/O, `Date.now()`, `Math.random()` or mutation inside a reducer. Put those at the action creator or effect edge so replay and tests are deterministic.
- **Context must fail loudly and stay stable.** Use a `null` default plus a throwing hook so a missing provider cannot silently work; split providers by read/write and change frequency so a new object value does not re-render every consumer.
- **External stores need a stable snapshot.** `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)` requires `getSnapshot` to return a cached, immutable value; otherwise React warns or loops. `subscribe` should be declared outside the component or memoized. Supply `getServerSnapshot` for SSR and hydration, returning the same data on both sides. A store change during a transition can force React to restart that update as blocking.
- **Server and SSR state.** Name the cache key (resource, params, user/tenant, locale), the invalidation owner and the freshness policy. Optimistic updates need rollback and reconciliation; never let one grant a permission. Module-level mutable stores are shared by every request: create stores per request, serialize only safe initial state, and test two concurrent requests with different users.
- **URL state needs validation.** Parse with defaults, reject invalid values, choose `replace` for transient typing and `push` for meaningful navigation, and test back/forward. Keep one URL owner; do not mirror it in a store.
- **Persistence is a security boundary.** Do not persist tokens, payment data, full checkout objects or personal data in `localStorage`. Persist a minimal, versioned, non-sensitive subset; validate on read; define expiry and multi-tab behaviour.
- **Accessibility.** Announce async state changes with a live region or `aria-busy`; preserve focus when content is replaced; keep labels and error associations intact; do not disable controls without an explanation. A pending state must not trap focus or hide the current value from assistive technology.
- **Performance.** Measure before adding memoization. Selectors should return stable primitives or cached objects. React Compiler 1.0 (October 2025) automates memoization but does not repair impure state logic or choose ownership; keep existing `useMemo`/`useCallback` unless removal is tested.
- **Security.** Client state is not an authorization boundary. Do not store secrets in context or a store that is serialized to the client; sanitize URL-derived values before rendering or navigating; keep tenant data scoped to the request/user.

## Decision points

- **Compute or store?** If it is a pure function of existing state/props, compute. Store only when it must survive a remount, be shared, or be replayed.
- **Local, lifted, context or store?** Choose the nearest owner that all consumers can reach without a new global dependency. Context is for low-frequency shared values; an external store is for high-frequency updates, non-React producers or persistence. Distance alone is not a reason for a store.
- **`useState` or `useReducer`?** Use a reducer when one event changes several fields, transitions are guarded, or tests should exercise actions. Keep `useState` for independent, simple values.
- **URL or store?** If the state should be shareable, bookmarkable or restored by back/forward, it belongs in the URL. Keep one owner; do not mirror it in a store.
- **Server cache or client store?** Keep server data in the data layer. A client store may hold a UI projection, but the server response remains the source of truth and invalidation owner.
- **Optimistic or pessimistic?** Optimistic only with a rollback, reconciliation and an idempotent server operation. Use pessimistic for payment, destructive or authorization-sensitive actions.
- **Migrate now or stage?** Prefer a compatibility hook/selector and a staged removal. A big-bang rewrite risks behaviour and makes review impossible.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Props copied into state, or a derived list stored separately | Remove the copy and read the prop; compute the derivation during render; use `key` when a new identity should reset state |
| Same filter in URL and store | Choose URL as owner, derive the request, delete the store copy; test back/forward |
| One giant context with an unstable object | Split read/write and fast/slow providers; memoize only where the contract requires stable identity |
| Missing provider silently works | Default to `null`, throw from the consumer hook, and add a test that renders outside the provider |
| Reducer mutates or performs I/O | Copy changed branches, move effects out, add a pure reducer test and a replay test |
| `getSnapshot` returns a new object every call | Cache the snapshot and return it until the store actually changes; add a subscription test |
| Optimistic update never rolls back | Capture the previous value, reconcile with the response, roll back on error, and test the failure path |
| Sensitive data persisted, or one SSR store shared across requests | Remove the data, purge existing keys with a migration, create stores per request, and test two users concurrently |
| Global store adopted for one screen | Measure the cost; keep it local unless persistence, cross-root sharing or non-React producers justify the store |

For blocked work, state the missing owner, version, backend contract or acceptance criterion, the exact command attempted, and the smallest decision needed. Never claim a check passed when it was not run.

## Verification and completion criteria

Use the project's own commands; record the exact command and whether it passed, failed or was not run.

```bash
pnpm exec tsc --noEmit          # or the project's type-check command
pnpm test                       # or the project's unit/component test command
pnpm build                      # production build, including SSR/RSC if used
```

Test scenarios:

- reducer/selector: every action, invalid action, replay determinism, stable reference for unchanged input;
- duplication: the removed copy cannot drift because it no longer exists;
- URL/persistence: defaults, invalid values, refresh, back/forward, corrupt/expired payload and no sensitive fields;
- SSR/hydration: initial state matches, no cross-request leakage, external-store server snapshot is stable;
- optimistic update: success, server rejection and rollback;
- accessibility: status announced, focus preserved, errors still associated.

Complete when:

- every value has a named owner and lifetime, and duplicated sources are removed or justified;
- the chosen mechanism is the smallest that satisfies the constraint;
- reducers and selectors are pure and tested;
- SSR, persistence, URL and invalidation behaviour are covered where applicable;
- the migration keeps existing consumers working until removal is verified;
- no sensitive data, secret or authorization decision relies on client state, and unrun checks are reported.

## Related first-party skills

The React family is ready in this repository. Load a referenced skill directly when it exists; otherwise apply this skill's method and record the gap. None is mandatory.

- `react`: family entry point for broad or mixed React work.
- `react-hooks`: effects, subscriptions, cleanup and custom hooks used by store adapters.
- `react-rendering`: Suspense, transitions and hydration once state crosses the server/client boundary.
- `react-components` and `react-performance`: composition that avoids lifting, and measured re-render cost.
- `react-testing`: provider, reducer and user-flow test harness.
- `state-management` (planned) and `frontend-state`: vendor selection, persistence policy, server-state strategy and framework-neutral boundaries.
- `frontend-forms`: field UX, labels and validation presentation.
- `typescript`, `testing` (planned) and `software-engineering`: action unions, overall test strategy and staged-refactor discipline.
- `security` and `security-web-security` (planned): storage, XSS and authorization policy beyond this skill's React boundary.

## External recommendations

None for this capability. The React family records an optional `vercel-react` recommendation; do not load or bundle it for a state task unless the user explicitly opts in, its license is checked and its version matches the project. First-party fallback: this skill, the official React state documentation in the sources below, and `state-management` (planned) for vendor-neutral selection.

## Sources

- React, *Managing State*, *Choosing the State Structure* and *Sharing State Between Components* (React 19.3, accessed 2026-12-07): https://react.dev/learn/managing-state and https://react.dev/learn/choosing-the-state-structure and https://react.dev/learn/sharing-state-between-components
- React, *Extracting State Logic into a Reducer* with `useReducer`, and *Passing Data Deeply with Context* with `useContext` (React 19.3, accessed 2026-12-07): https://react.dev/learn/extracting-state-logic-into-a-reducer and https://react.dev/learn/passing-data-deeply-with-context
- React, `useSyncExternalStore` reference (React 19.3, accessed 2026-12-07; server snapshot and transition caveats): https://react.dev/reference/react/useSyncExternalStore
- React, *Synchronizing with Effects* and *You Might Not Need an Effect* (React 19.3, accessed 2026-12-07): https://react.dev/learn/synchronizing-with-effects
- React, *React Versions* (latest 19.3 released 2026-09-09), *React 19.3* (published 2026-09-09) and *React Compiler v1.0* (published 2025-10-07); all accessed 2026-12-07: https://react.dev/versions and https://react.dev/blog/2026/09/09/react-19-3 and https://react.dev/blog/2025/10/07/react-compiler-1

Version-dependent note: automatic batching, `useSyncExternalStore`, context provider syntax, Actions and compiler behaviour vary by React major. Verify the installed version before relying on a feature.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Building the ownership matrix, removing derived duplication, designing reducers/context, or integrating an external or server-state store |
| [Failure modes](references/failure-modes.md) | State drifts, context churns, mutation or SSR leakage appears, or an optimistic update needs a recovery path |
| [Sources](references/sources.md) | Checking which React page or version supports a claim, or recording discovery evidence |
