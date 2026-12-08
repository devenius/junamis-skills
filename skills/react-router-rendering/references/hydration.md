# Hydration

Hydration attaches React to server HTML. In React Router it has two shapes: framework-mode document hydration and data-router hydration with `RouterProvider`.

## Framework entries

```tsx
// entry.client.tsx
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";

hydrateRoot(document, <HydratedRouter />);
```

```tsx
// entry.server.tsx (shape)
import { ServerRouter } from "react-router";

export default function handleRequest(request, responseStatusCode, responseHeaders, context) {
  return <ServerRouter context={context} url={request.url} />;
}
```

- `hydrateRoot(document, ...)` hydrates the whole document, not a single `#root` div, because `root.tsx` renders `<html>`.
- `HydratedRouter` is the framework client router; it reads the hydration data embedded by the server.
- `entry.client.tsx` should stay minimal: providers and global styles belong in `root.tsx`.
- `root.tsx` exports `Layout` (document shell), `default` (Root), and optionally `ErrorBoundary` and `HydrateFallback`.

## Data-mode hydration

```tsx
import { createBrowserRouter, RouterProvider } from "react-router/dom";

const router = createBrowserRouter(routes);
hydrateRoot(document.getElementById("root")!, <RouterProvider router={router} />);
```

A data router built on the client without server hydration should use `createRoot` instead. Mixing `hydrateRoot` with markup that was not produced by the same route tree causes mismatches.

## HydrateFallback

`HydrateFallback` is rendered while a client loader runs during initial hydration.

```tsx
export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  const [server, local] = await Promise.all([serverLoader(), readIndexedDb()]);
  return { ...server, ...local };
}
clientLoader.hydrate = true as const;

export function HydrateFallback() {
  return <p>Loading your data...</p>;
}
```

- Without `clientLoader.hydrate`, the route component renders with server data and the client loader runs afterward.
- With it, React Router waits for the client loader and shows the fallback.
- A fallback that changes the layout causes visible shift; match the final structure.
- In SPA mode the root `HydrateFallback` is written into `index.html`.

## Why mismatches happen

| Cause | Example | Fix |
|---|---|---|
| Browser-only value in render | `localStorage.getItem("theme")` | Read after hydration; render a stable default. |
| Time or randomness | `new Date()`, `Math.random()` | Compute in an effect or loader; pass stable values. |
| Environment difference | Locale, timezone, `window.innerWidth` | Use a server-provided value or defer the branch. |
| Invalid HTML nesting | `<div>` inside `<p>`, `<a>` inside `<a>` | Fix the markup; the browser reparses it. |
| Extension mutation | Injected attributes on `<body>` | Test in a clean profile before blaming the app. |
| Different data | Client loader overwrites on first render | Use `hydrate: true` with a fallback, or keep the same data. |

`suppressHydrationWarning` is for unavoidable, known text differences (for example a timestamp) and only suppresses one level. It is not a fix for a structural mismatch.

## Debug routine

1. Reproduce with a direct URL load and a production build.
2. Read the warning: React names the element and often the differing text.
3. Diff the HTML for that subtree (`view-source` vs DOM after hydration).
4. Search the route and root for `window`, `localStorage`, `Date`, `Math.random`, `navigator`, `matchMedia`.
5. Move the value to a loader, a client loader with a fallback, or an effect.
6. Add a smoke test that loads the route and asserts no console error.

## Partial hydration history

v6 data routers hydrated the whole tree. v7 introduced `v7_partialHydration` so routes with client loaders can hydrate independently and render `HydrateFallback`; v7 also deprecated `fallbackElement` in favor of it. v8 adopts the v7 behavior. On v6, the flag is opt-in.
