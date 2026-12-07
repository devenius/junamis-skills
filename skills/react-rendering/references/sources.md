# React rendering sources

## When to load this reference

Load when a rendering recommendation depends on a React version, when a release date or API gate needs a citation, or when recording dated evidence for a hydration, Suspense, transition, RSC or error-boundary claim.

## Verified facts

| Fact | Value checked | Source |
|---|---|---|
| Current React documentation version | 19.3 | https://react.dev/versions |
| React 19.3 release date | 2026-09-09 | https://react.dev/blog/2026/09/09/react-19-3 |
| React 19.2 release date | 2025-10-01 | https://react.dev/blog/2025/10/01/react-19-2 |
| Hydration expectation | Server output and first client render must be identical; mismatches are bugs | https://react.dev/reference/react-dom/client/hydrateRoot |
| Hydration recovery | React recovers from some mismatches, but handlers may attach to the wrong elements | https://react.dev/reference/react-dom/client/hydrateRoot |
| `suppressHydrationWarning` scope | One level deep; does not patch mismatched text | https://react.dev/reference/react-dom/client/hydrateRoot |
| Suspense activation | `lazy`, `use` on a cached Promise, streamed HTML, blocking stylesheet, large streamed boundary | https://react.dev/reference/react/Suspense |
| Suspense and effects | Suspense does not detect data fetched in an effect or event handler | https://react.dev/reference/react/Suspense |
| Suspense reveal timing | At most once every 300ms from the last reveal; ready boundaries reveal together | https://react.dev/reference/react/Suspense |
| Transition and input | A transition cannot control a text input; the input's own state update must stay urgent | https://react.dev/reference/react/useTransition |
| Transition after `await` | State updates after an `await` need another `startTransition` | https://react.dev/reference/react/useTransition |
| Transition reveal scope | Waits only to avoid hiding already revealed content; not every nested boundary | https://react.dev/reference/react/Suspense |
| Deferred value behavior | Renders old value first, then an interruptible background render with the new value | https://react.dev/reference/react/useDeferredValue |
| Deferred value limits | Does not prevent network requests or reduce render cost | https://react.dev/reference/react/useDeferredValue |
| Promise caching | Promises passed to `use` must be cached across re-renders | https://react.dev/reference/react/use |
| Error boundary scope | Catches render/lifecycle errors; not event handlers, async callbacks, SSR or itself | https://react.dev/reference/react/Component |
| External store consistency | Transition updates that observe a store mutation can restart as blocking to avoid tearing | https://react.dev/reference/react/useSyncExternalStore |
| Server snapshot | `getServerSnapshot` supplies the server and hydration snapshot; omit it only to force client rendering | https://react.dev/reference/react/useSyncExternalStore |
| RSC serializable values | Primitives, arrays, plain objects, `Date`, `Map`, `Set`, typed arrays, Promises, JSX, Server Functions | https://react.dev/reference/rsc/use-client |
| RSC non-serializable values | Ordinary functions, class instances, null-prototype objects, non-global symbols | https://react.dev/reference/rsc/use-client |
| Browser-only rendering | `use(browser())` suspends on the server and renders in the browser; requires Suspense and, in RSC, a Client Component | https://react.dev/reference/react/use |
| Trusted Types | React 19.3 passes Trusted Types objects through supported sinks | https://react.dev/blog/2026/09/09/react-19-3 |

The check date is when the page was read, not when the behavior was introduced. Cite the release date separately when the distinction matters.

## Version gates

| Version | Rendering-relevant behavior | Guard |
|---|---|---|
| React 17 and earlier | Legacy `ReactDOM.render` / `ReactDOM.hydrate`, `renderToString`; no `hydrateRoot`, no transitions, no `useDeferredValue`, no built-in `useSyncExternalStore` | Do not prescribe React 18+ APIs without an explicit upgrade decision |
| React 18 | `createRoot` / `hydrateRoot`, streaming SSR, `startTransition` / `useTransition`, `useDeferredValue`, `useSyncExternalStore`, `useId`, automatic batching | Suspense for data still needs a Suspense-enabled data source |
| React 19 | `use`, Actions, stable RSC support, ref as a prop, `<Context value>` | Framework and bundler must support the RSC integration; React alone is not enough |
| React 19.2 | Suspense boundary reveal batching for SSR, `<Activity>`, `useEffectEvent` | Do not apply reveal timing to earlier majors |
| React 19.3 | `use(browser())`, Trusted Types pass-through, stable `<ViewTransition>` and Fragment refs | Requires 19.3; `browser()` must be inside Suspense |

A canary or vendor-pinned build must be recorded as such. The installed `react`, `react-dom` and framework versions win over any documentation example.

## Interpreting a rendering claim

1. Name the rendering mode and the React major.
2. Name the boundary involved: server/client, Suspense, error or route.
3. State the observed evidence: server HTML, first client render, console warning, network timing or DOM measurement.
4. Distinguish a correctness bug from a latency or responsiveness bug.
5. State what was fixed and what remains framework-owned.
6. Mark any unrun check as **not run**.

A documentation citation supports an API contract or a default behavior. It does not prove that the project's framework, compiler, `Intl` data or browser behaves the same way. Hydration and streaming behavior must be verified in the project's production build.

## Citation format

```text
React, "<page title>" (checked YYYY-MM-DD; version if stated): <url>
```

For release posts:

```text
React blog, "<post title>" (published YYYY-MM-DD; checked YYYY-MM-DD): <url>
```

For a project-specific claim:

```text
<project> <command or environment> (run YYYY-MM-DD, commit <sha>): <result>
```

## Sources

All sources checked 2026-12-07.

- React, "Versioning Policy" and "React Versions": https://react.dev/versions
- React, "`hydrateRoot`": https://react.dev/reference/react-dom/client/hydrateRoot
- React, "`renderToPipeableStream`": https://react.dev/reference/react-dom/server/renderToPipeableStream
- React, "`<Suspense>`": https://react.dev/reference/react/Suspense
- React, "`use`": https://react.dev/reference/react/use
- React, "`useTransition`": https://react.dev/reference/react/useTransition and "`useDeferredValue`": https://react.dev/reference/react/useDeferredValue
- React, "`Component`": https://react.dev/reference/react/Component and "`useSyncExternalStore`": https://react.dev/reference/react/useSyncExternalStore
- React, "Server Components": https://react.dev/reference/rsc/server-components and "`'use client'`": https://react.dev/reference/rsc/use-client
- React blog, "React 19.2" (published 2025-10-01): https://react.dev/blog/2025/10/01/react-19-2
- React blog, "React 19.3" (published 2026-09-09): https://react.dev/blog/2026/09/09/react-19-3
