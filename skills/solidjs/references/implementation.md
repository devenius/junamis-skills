# SolidJS implementation guide

Load this when running stack discovery, mapping reactivity and ownership, selecting children, or planning a vertical slice in a Solid project.

## 1. Stack discovery checklist

Record each answer with its evidence (file and version), not from memory.

### Core and renderer

```bash
node -p "require('solid-js/package.json').version"
node -p "require('@solidjs/web/package.json').version" 2>/dev/null || true
node -p "require('@solidjs/start/package.json').version" 2>/dev/null || true
node -p "require('@solidjs/router/package.json').version" 2>/dev/null || true
```

- **1.x line:** `solid-js/web` provides DOM rendering and `solid-js/store` provides stores. JSX import source is `solid-js`.
- **2.x line:** `@solidjs/web` owns DOM rendering and JSX types, and store APIs are exported from `solid-js`. JSX import source is `@solidjs/web`.
- A project can mix lines across packages during a migration. Check the lockfile for duplicates and peer warnings.

### Framework shape

| Question | Evidence |
|---|---|
| SolidStart or Vite SPA? | `@solidjs/start` in `package.json`, `app.config.*`/`vite.config.*`, `src/routes/`, `src/entry-server.*` |
| Which router? | `@solidjs/router`, TanStack Router, SolidStart file routes |
| Rendering mode? | server entry, `renderToStream`/`renderToString`, hydration calls, adapter config, `ssr` flags |
| Where does data load? | route `load`, server functions, query/mutation helpers, `createResource` or async memos |
| SolidStart version? | `@solidjs/start` version; SolidStart 2.x peers on `solid-js` 1.9.x at the time checked, so discover rather than assume both newest lines coexist |

### State and UI

- Signals versus stores: count `createSignal` and `createStore` call sites and note what each holds.
- Context providers and their owners; any module-level signal or store (an SSR risk).
- Component library, styling, tokens, icons and form primitives. Do not mix libraries without a decision.
- Test runner, testing-library package, accessibility tooling, and the exact CI commands.

### Conventions

Read two or three comparable features. Note file layout, naming, colocation of signals with components, prop-typing style, and how loading/error states are expressed.

## 2. Reactivity and ownership decision table

For every value in the feature, choose one row and write the owner.

| Need | Use | Notes |
|---|---|---|
| Local value replaced as a unit | `createSignal` | Read the getter inside a tracking scope. Use the updater form when the new value depends on the old one. |
| Derived scalar, shared or expensive | `createMemo` | Pure; never write from it. A plain function is enough when it has one cheap reader. |
| Nested object or array read in separate places | `createStore` | Property-level tracking. Write through the setter. |
| Cross-subtree sharing | Context (`createContext`/`useContext`) | Create the value inside the provider so it is owned and per-request on the server. |
| Async data | 1.x `createResource`; 2.x async memo + `Loading`/`Errored` | Define loading, error, empty, latest and refetch behavior. |
| URL or navigation state | Router primitives | Do not duplicate it in a store. |
| Server data | Router load/server functions/query cache | Keep per-request data out of module scope. |
| External system synchronization | Effect | Return or register cleanup. If it only derives a value, it is a memo. |

Ownership questions:

1. Which component or root owns each computation?
2. What disposes it when the subtree leaves?
3. Could it be created in an event handler or module scope (no owner)?
4. Does SSR create it per request?

## 3. Child selection matrix

| Concern in the task | Load | Do not load | Instead |
|---|---|---|---|
| Why a value does or does not update; primitive choice; store update; disposal | `solidjs-reactivity` | `solidjs-components` | — |
| Props/children contract; control flow; context; boundary placement | `solidjs-components` | `solidjs-reactivity` | — |
| Both graphs and JSX are involved | Both, if each has a concrete concern | Both "just in case" | Split the task into two decisions |
| Layout, navigation, form UX, feedback, a11y standard | `frontend` / `frontend-*` | The whole frontend catalog | The smallest relevant capability |
| Complex JSX/store/resource types | `typescript` | Framework children | — |
| Vendor-neutral state or server-state policy | `state-management` | Solid children | Solid children only for integration |
| Test strategy, fixtures, CI | `testing` | A Solid child | Project tooling for the Solid harness |
| Route data, SSR, adapters in SolidStart | A SolidStart skill if available | This family | Record the gap at the discovery boundary |

Write down each deliberate non-selection with one sentence of reasoning.

## 4. Version register

Discover the line first, then apply the matching guidance. The 2.x rows come from the official "From Solid 1.x" migration guide; the 1.x rows from the 1.x documentation.

| Concern | Solid 1.x | Solid 2.x |
|---|---|---|
| DOM renderer import | `solid-js/web` | `@solidjs/web` |
| Store import | `solid-js/store` | `solid-js` |
| `createEffect` | one callback; dependencies tracked from reads; `on(...)` for explicit deps | `(compute, effect)` pair; compute tracks, effect acts and returns cleanup |
| Writes | synchronous; `batch` groups writes | staged and committed on the next microtask; `flush()` to observe synchronously; `batch` removed |
| Store setter | path setters and `produce` | draft setter; `produce` body passed directly |
| Resource | `createResource`, `loading`/`error`/`latest`, `mutate`, `refetch` | async memo; `Loading`/`Errored`; `isPending`; `refresh`; optimistic primitives |
| Loading/error boundaries | `Suspense`, `ErrorBoundary`, `SuspenseList` | `Loading`, `Errored`, `Reveal` |
| List control flow | `For`, `Index` | `For` (keyed by default), `For keyed={false}` replaces `Index`, `Repeat` |
| Context provider | `<Context.Provider value>` | `<Context value>` component form |
| Props helpers | `mergeProps`, `splitProps` | `merge`, `omit` |
| Lifecycle | `onMount`, `onCleanup`, `on` | `onSettled` with cleanup; effect cleanup; `on` replaced by compute phase |
| Dynamic component | `<Dynamic component={source}>` | `dynamic(source)` from `@solidjs/web`; `dynamicComponent` for component-only sources |

Do not present one line's API as universal. When a newer primitive would help, state the minimum version, the migration cost and the fallback.

## 5. Vertical-slice template

Write the slice as a short spec before coding.

```text
Outcome: <user-visible result>
Entry:   <route/component/event that starts it>
Data:    <source -> signal/store/memo/resource -> reader>
Owner:   <component/root that disposes each computation>
States:  loading / empty / error / unauthorized / success
Boundaries: <where loading and error are handled>
SSR:     <what renders on the server; what is browser-only>
A11y:    <semantics, labels, focus, keyboard>
Verify:  <type, lint, unit, integration, SSR smoke, build>
```

Then implement only that slice. Do not rewrite the router, convert the store engine, or migrate the whole app as a side effect.
