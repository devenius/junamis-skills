# Routing failure modes

## When to load this reference

Load when a navigation symptom needs a cause and a recovery path: loops, stale params, duplicate data, chunk errors, SSR mismatches, hosting 404s or accessibility regressions.

## Symptom → cause → recovery

### Redirect loop or blank screen

- **Cause:** A guard redirects to a route that re-runs the same guard, or returns both `true` and a navigation.
- **Evidence:** `router.events` showing repeated `NavigationCancel` with the same URL, or `NavigationStart` cycling between two URLs.
- **Recovery:** Return a single `UrlTree`; exempt login/error routes from the guard; add a terminating condition; log the cancel reason.

### Component shows the previous record after a param change

- **Cause:** The router reuses the component for the same route config; the code read `snapshot.paramMap` once.
- **Evidence:** Navigating `/invoices/1` → `/invoices/2` keeps the old view; a reload shows the right one.
- **Recovery:** Subscribe to `paramMap`/`queryParamMap` with `distinctUntilChanged` + `switchMap`, or enable `withComponentInputBinding` and react to the input. Cancel the stale request.

### Resolver and component both fetch

- **Cause:** Ownership was never decided; the component fetches in `ngOnInit` while a resolver also loads it.
- **Recovery:** One owner. If the data is required to activate, keep the resolver and pass it via input binding or `data`; otherwise drop the resolver and fetch in the component with a loading state.

### Navigation blocks on a slow optional request

- **Cause:** A resolver waits for non-essential data or a request without timeout.
- **Recovery:** Resolve only first-paint data; move optional data to the component; add `timeout` and error handling.

### Guard never runs / lazy chunk always loads

- **Cause:** Using `CanActivate` to gate a lazy route, or the route path never matches.
- **Recovery:** Use `CanMatch` to prevent loading; verify route order and the path; log events.

### Deep link 404 on refresh (production only)

- **Cause:** Host has no SPA fallback or SSR route handling; or `baseHref` is wrong.
- **Evidence:** In-app navigation works; a direct URL or refresh returns server 404.
- **Recovery:** Configure fallback or server rendering; fix `baseHref`; verify assets and lazy chunks load from the deployed path.

### Hydration mismatch / flicker

- **Cause:** Server and client render different content: browser-only branch, time/random, locale, or client-only data.
- **Recovery:** Deterministic first render; move browser-only code to `afterNextRender`; transfer data instead of refetching; fix invalid HTML nesting.

### Guard reads `localStorage` under SSR

- **Cause:** Browser API used during server rendering.
- **Recovery:** Use a cookie the server can read, or guard with `isPlatformBrowser` and accept a defined server behavior. Avoid a redirect that differs between server and client.

### Chunk load error after deploy

- **Cause:** The client references a hashed chunk removed by a new deployment.
- **Recovery:** Catch `NavigationError`; detect a chunk-load failure; reload once to fetch the new shell; keep a deployment fallback and avoid infinite reload loops.

### Unsaved changes lost

- **Cause:** No `CanDeactivate` guard, or it always returns `true`.
- **Recovery:** Functional `CanDeactivateFn` returning a confirm dialog or observable; cover back/forward and programmatic navigation.

### Accessibility regression

- **Cause:** No title/focus/announcement update after navigation; scroll restored to the wrong place.
- **Recovery:** Update title, focus the main heading, announce in a live region, and choose scroll restoration per navigation type.

### Route-scoped state leaks or resets unexpectedly

- **Cause:** Service provided at the wrong level: root singleton shared across routes, or route provider recreated on every navigation.
- **Recovery:** Inventory providers; choose root, route or component scope deliberately; test that leaving the route resets state.

## Stop conditions

- The Angular major, SSR setup or hosting model cannot be established.
- The authorization contract is unknown.
- A production-only failure (edge redirect, CDN cache, old chunk) cannot be reproduced safely.
- Fixing it would require deleting user routing work you do not own.

Report `blocked` with the missing evidence and the smallest safe next step. Do not guess and do not claim a fix is verified without a test or observed navigation.
