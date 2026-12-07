# React rendering implementation guide

## When to load this reference

Load when choosing or verifying a rendering mode, diagnosing hydration, mapping Suspense and error boundaries, or deciding between a transition and a deferred value.

## Discover the rendering mode

Read the entry points: `createRoot` versus `hydrateRoot`; `renderToPipeableStream` or `renderToReadableStream` versus `renderToString`; `"use client"`; a `react-server` condition. The framework may own hydration and streaming; bypassing it creates two models.

| Mode | Typical entry | Main risk |
|---|---|---|
| Client SPA | `createRoot` | Empty first paint; no-JS blank page |
| Server string | `renderToString` + `hydrateRoot` | Mismatch; slow shell blocks everything |
| Streaming SSR | `renderToPipeableStream` (Node) or `renderToReadableStream` + `hydrateRoot` | Wrong shell; layout shift; error recovery |
| Static | Build-time render or prerender | Data freshness; hydration drift |
| Server Components | Framework server entry + `"use client"` leaves | Serialization leaks; oversized client graph |

## Render purity and identity

- Props, state and context are read-only. Never mutate an object you did not create during this render.
- Do not read `window`, `document`, `localStorage`, `Date.now()`, `Math.random()` or the ambient timezone during render unless the server injects the same value.
- Do not subscribe, fetch, write the DOM or start a timer during render. Use an event or effect.
- Do not create component types inside render; a new function identity remounts the subtree.

Use a stable domain id for lists that reorder, insert, remove or hold row-local state; index keys suit static lists. A changed key deliberately remounts and resets state. A key derived from render output remounts every time and loses focus.

## Hydration diagnostic

1. Reproduce in the production build; record URL, data, locale, timezone and auth state.
2. Capture server HTML and first client render around the warning; read the component stack.
3. Compare inputs: locale, timezone, `Intl` data, current time, randomness, feature flags, session state, cached data version and third-party DOM mutations.
4. Check structure: invalid nesting, whitespace in the root node, conditional wrappers, extensions.
5. Fix the source; remove any `suppressHydrationWarning` used to hide it.
6. Add a fixed clock/timezone/locale test that renders on the server, hydrates and fails on a warning.

| Cause | Safe strategy |
|---|---|
| Currency, number or date formatting | Format with explicit locale (and timezone for dates); pass the string; share one formatter |
| Current time or random value | Generate on the server and pass it, or render only after hydration in a client-only boundary |
| `window`, `document`, `localStorage` | Read after mount, or use a documented browser-only boundary with an accessible fallback |
| Auth or feature flag differs | Make the server the source of truth for the first render; pass the resolved value |
| Invalid HTML nesting | Fix the DOM; do not suppress |

`hydrateRoot` expects identical content; React recovers from some mismatches but may attach handlers to the wrong elements. `suppressHydrationWarning` works one level deep and does not patch text. React 19.3's `use(browser())` suspends on the server and renders normally in the browser; it must sit inside Suspense and in a Client Component. Use it for genuinely browser-only UI, not as a general escape hatch.

## Suspense boundary map

| Region | Wait | Fallback contract | Error partner |
|---|---|---|---|
| Shell, nav, primary action | Critical boot data at most | No page-wide spinner | Route boundary |
| Product details | Product request | Text/image dimensions match final | Widget boundary |
| Recommendations | Secondary request | Card grid dimensions; decorative skeleton `aria-hidden` | Widget boundary with retry |

- Shell = everything outside Suspense. Keep it minimal but complete.
- Do not bound every row (flicker) or the whole app (no streaming, spinner-only shell).
- Size fallbacks from final content to avoid layout shift and scroll loss.
- Pair every Suspense region with an error boundary; a rejected `use` Promise goes to the error boundary, not the fallback.
- Cache Promises passed to `use`, or the fallback reappears on every render.

## Transition and deferred-value decisions

| Need | Tool | Keep urgent | Watch |
|---|---|---|---|
| Filter input drives expensive results | `useDeferredValue(query)` | Input `value` and `onChange` | Deferred list still renders |
| Tab or route navigation that suspends | `startTransition` / `useTransition` | Click and current page | Waits only for already revealed content |
| Controlled text input | Nothing | Input state update | Transition makes the cursor lag |

```jsx
function Search() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const isStale = query !== deferredQuery;
  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <div aria-busy={isStale}>
        <Results query={deferredQuery} />
      </div>
    </>
  );
}
```

`isPending` means a transition is in progress, not that a request exists. A transition that never clears usually has the wrong pending scope or an uncached Promise.

## Concurrent rendering rules

- A render can start, pause, restart or be discarded; render work must be safe to repeat.
- Commit effects may run after an interrupted render is abandoned; do not use them to repair state that render mutated.
- `startTransition` keeps the previous UI while the next tree renders. It does not order async actions; add request identity, abort or a queue.
- `useSyncExternalStore` is the bridge to mutable external data: cached immutable snapshot, plus a `getServerSnapshot` matching the first client render.
- `useDeferredValue` adds an interruptible background render; it does not debounce requests, reduce cost or delay effects until data arrives.

## Server Component boundary rules

- Server Components are the default in an RSC app. Put `"use client"` at the smallest interactive leaf, not the route root.
- `"use client"` marks a module graph, not a render tree. A Client Component can still receive Server Component output as `children`.
- Server Components cannot use state, effects or event handlers. Client Components can receive server-rendered JSX as props.
- Never import a server-only module (database, filesystem, secrets, private SDK) into client code.
- Pass a narrow DTO, not a database row. A broad object leaks fields even when the UI hides them.
- Authorize reads and mutations on the server. Hiding a button is presentation, not access control.
- Server Functions are the mutation boundary: validate, authenticate, authorize, then mutate. Never trust a client-supplied role, price or owner id.

Serializable in current RSC docs: primitives, arrays, plain objects, `Date`, `Map`, `Set`, typed arrays, Promises, JSX and Server Functions. Not supported: ordinary functions, class instances, null-prototype objects and non-global symbols.

## Error boundary placement

| Boundary | Catches | Does not catch | Fallback |
|---|---|---|---|
| Route shell | Render/lifecycle errors in the route | Event handlers, async callbacks, SSR shell failure | Error page with retry or safe navigation |
| Widget | Render error in one region | Errors in the boundary itself | Local message and retry; rest of page intact |

Use a shared class boundary with `static getDerivedStateFromError` and `componentDidCatch`; function components have no equivalent. Event-handler errors need explicit handling; server errors need `onShellError` or a fallback shell. A boundary that swallows errors without telemetry is an observability gap.

## Sources

Sources checked 2026-12-07.

- React, "Keeping Components Pure": https://react.dev/learn/keeping-components-pure
- React, "Preserving and Resetting State": https://react.dev/learn/preserving-and-resetting-state
- React, "`hydrateRoot`": https://react.dev/reference/react-dom/client/hydrateRoot
- React, "`renderToPipeableStream`": https://react.dev/reference/react-dom/server/renderToPipeableStream
- React, "`<Suspense>`": https://react.dev/reference/react/Suspense
- React, "`use`": https://react.dev/reference/react/use
- React, "`useTransition`": https://react.dev/reference/react/useTransition and "`useDeferredValue`": https://react.dev/reference/react/useDeferredValue
- React, "Server Components": https://react.dev/reference/rsc/server-components and "`'use client'`": https://react.dev/reference/rsc/use-client
- React, "`Component`": https://react.dev/reference/react/Component and "`useSyncExternalStore`": https://react.dev/reference/react/useSyncExternalStore
- React blog, "React 19.2" (2025-10-01; Suspense reveal batching): https://react.dev/blog/2025/10/01/react-19-2
- React blog, "React 19.3" (2026-09-09; `browser()` and Trusted Types): https://react.dev/blog/2026/09/09/react-19-3
