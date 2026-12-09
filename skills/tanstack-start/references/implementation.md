# Implementation guide

## Discovery checklist

Run these reads before advising. Substitute the package-manager equivalent where needed.

```bash
node -p "require('@tanstack/react-start/package.json').version"
node -p "require('@tanstack/react-router/package.json').version"
node -p "require('@tanstack/start-server-core/package.json').version"
node -p "require('vite/package.json').version"
node -p "require('react/package.json').version"
pnpm why @tanstack/react-start @tanstack/react-router
```

Then inspect:

- `vite.config.*` or `rsbuild.config.*` for the Start plugin and its options;
- `src/routes/__root.tsx` and the generated `routeTree.gen.ts`;
- `src/start.ts`, `src/server.ts`, `src/client.ts`, `src/router.tsx`;
- any route with `ssr`, `server`, `validateSearch`, `loader`, `beforeLoad` or `loaderDeps`;
- server function files (`*.functions.ts`, `*.server.ts`);
- the deployment adapter and redirect/rewrite configuration.

## Version register

Fill this table before making version-dependent claims.

| Package | Declared | Resolved | Evidence |
|---|---|---|---|
| `@tanstack/react-start` | | | `package.json`, lockfile |
| `@tanstack/react-router` | | | lockfile |
| `@tanstack/start-server-core` | | | lockfile |
| `vite` or `@rsbuild/core` | | | lockfile |
| `react`, `react-dom` | | | lockfile |
| Node runtime | | | `.nvmrc`, engines, CI |

Treat the resolved versions as authoritative. Start's packages release independently, so a declared range can hide a much newer or older resolved copy.

## Ownership map

For each datum in the feature, record one owner:

| Owner | Lifetime | Example |
|---|---|---|
| URL / search params | Navigation history | Filters, pagination, selected tab |
| Route loader cache | Router match | Page data keyed by `loaderDeps` |
| Server function result | Call | Mutation response, current session |
| TanStack Query | Query key | Shared server state with background refetch |
| Form state | Input session | Unsaved edits, validation errors |
| Component state | Mount | Open dialog, hover |

Two owners for one value produce stale UI. Choose one, derive the rest, and document invalidation.

## Planning a vertical slice

A slice is complete when it proves the design end to end:

1. One route with its path and search contract.
2. One loader or server function feeding it.
3. One component consuming the data.
4. Loading, empty, error, unauthorized and success states.
5. One navigation or mutation that changes the data.
6. One automated check that asserts the user-visible result.

## Review checklist

- Does the route file own the URL contract, or is state duplicated elsewhere?
- Does the loader depend only on values it actually uses?
- Is the rendering mode explicit, and does each `ssr: false` have a reason?
- Is every private server function authorized in the handler or middleware?
- Are responses serializable, and do they omit internal fields?
- Are cache headers correct for authenticated data?
- Is the deployment target compatible with the APIs used?
- Do type check, lint, tests and build pass, and which ones were not run?
