# Data and navigation

## Loader lifecycle

For each URL change the router:

1. matches routes top-down and runs `params.parse` and `validateSearch`;
2. runs `beforeLoad` serially, with error handling;
3. runs component preload and `loader` in parallel, with pending components and error boundaries.

`beforeLoad` is for context, redirects and gating navigation. `loader` is for route data.

## Loader parameters

The loader receives `abortController`, `cause` (`enter`, `preload`, `stay`), `context`, `deps`, `location`, `params`, `parentMatchPromise`, `preload`, `route`.

```tsx
export const Route = createFileRoute('/posts')({
  loaderDeps: ({ search: { page } }) => ({ page }),
  loader: ({ deps, abortController }) =>
    fetchPosts(deps.page, { signal: abortController.signal }),
})
```

## Caching defaults

The router loader cache is keyed by the parsed pathname plus `loaderDeps`. Verified defaults from the Router docs:

- `staleTime` 0 ms, so accepted navigation data is immediately stale and revalidates in the background;
- `preloadStaleTime` 30 seconds;
- `gcTime` 5 minutes for accepted data, with a separate preload retention;
- `staleReloadMode` `'background'`;
- pending component after 1 second, kept visible at least 500 ms.

Use `staleTime` for expensive, slowly changing data; use `shouldReload` and `gcTime` to opt out; set `defaultPreloadStaleTime: 0` when an external cache such as TanStack Query owns freshness.

## Choosing a data owner

| Need | Owner |
|---|---|
| Page data keyed by URL | Router loader cache |
| Shared server state, mutations, optimistic updates | TanStack Query |
| Unsaved form input | Form state |
| Filters, pagination, tabs | URL search params |

Using both router cache and Query for the same data creates two sources of truth. Pick one and document invalidation.

## Typed navigation

```tsx
<Link from={Route.fullPath} search={(prev) => ({ ...prev, page: prev.page + 1 })}>
  Next
</Link>
```

- `from` plus `to` gives the strongest checking.
- `to="."` keeps loose typing in generic components.
- `useNavigate({ from })` applies the same types to imperative navigation.
- `retainSearchParams([...])` keeps a value across links; `stripSearchParams({...})` removes defaults.

## Errors and pending states

- `pendingComponent`, `errorComponent`, `notFoundComponent` can be set per route or inherited.
- In an error component, `reset()` retries rendering; `router.invalidate()` reloads the route and resets the boundary.
- Handle thrown `redirect()` and `notFound()` at the route level rather than rendering them as generic errors.

## Verification

- A test that sets a URL with search and asserts the rendered result.
- A type test that an invalid `Link` target fails compilation.
- A check that a malformed param falls back or shows the error component.
- A check that a mutation invalidates the right cache entry.
