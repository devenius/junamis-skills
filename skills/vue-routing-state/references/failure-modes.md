# Vue routing and state failure modes

## When to load this reference

Load when navigation misbehaves, state has two owners, SSR leaks data, a cache shows stale or foreign data, or a guard is being treated as security.

## Guard as security

**Symptom:** an admin UI is hidden but the API still returns data; a user edits the URL or calls the endpoint directly.

**Cause:** treating a client navigation guard or hidden route as authorization.

**Recovery:** keep the guard for UX (redirect, 403 page), and enforce authorization on the server for every request. Add a denied-path test at the API boundary and a UX test for the route.

**Evidence:** a test that calls the API without permission and gets a denial, plus a route test for the redirect.

## Redirect loops

**Symptom:** the browser spins between `/login` and `/app`.

**Cause:** a guard redirects to a route that runs the same guard without a terminating condition, or the session check disagrees between routes.

**Recovery:** add a terminating condition, use a route that does not re-run the check, and make the session predicate consistent. Log the `to`/`from` pair during debugging.

## Async guard hangs

**Symptom:** clicking a link does nothing; navigation stays pending.

**Cause:** a guard path never calls `next()` and never returns, a promise rejects without handling, or an awaited request has no timeout.

**Recovery:** ensure every path resolves or rejects, wrap awaits with errors and a timeout, and add telemetry for failed navigations. Test the rejection path.

## URL/store duplication

**Symptom:** filters flicker or oscillate; refresh loses state; back/forward fights the store.

**Cause:** both the URL and the store own the same value and watchers sync both directions.

**Recovery:** pick one owner. If the URL owns it, derive the store value. If the store owns it, mirror to the URL one way only when needed. Delete the bidirectional watchers and test back/forward.

## Store monolith

**Symptom:** one store owns session, server data, modals and form drafts; reset is unreliable; tests are order-dependent.

**Cause:** the store as a default home for everything.

**Recovery:** split by domain, move shareable state to the URL, local UI to components, derived values to getters. Define reset per store.

## SSR singleton

**Symptom:** user A's name appears for user B; random hydration warnings.

**Cause:** router/store created at module scope and shared across requests.

**Recovery:** create app, router and store per request; hydrate from the request URL; serialize only non-secret state. Test two requests in one process.

## Hydration mismatch

**Symptom:** content changes after load, warnings about mismatched nodes.

**Cause:** the client recomputes state on the first render from `window`, time or a different store snapshot.

**Recovery:** serialize exactly the state used for the first render and restore it before mount. Move browser-only differences after hydration.

## Cache leakage

**Symptom:** after switching accounts, the old user's list or detail appears.

**Cause:** a keep-alive or client cache keyed only by route, not by user/tenant; caches not cleared on logout.

**Recovery:** key caches by identity, clear on logout, bound their size, and test account switching.

## Stale data after mutation

**Symptom:** an edited item still shows old values in the list or detail.

**Cause:** no invalidation or two copies of the entity.

**Recovery:** normalize or invalidate by key after the mutation, or update both copies atomically. Prefer one cached copy.

## Chunk load failure

**Symptom:** after a deploy, a route shows a blank screen or an unhandled import error.

**Cause:** hashed chunks from the previous release no longer exist.

**Recovery:** catch the dynamic import error, retry once, then offer reload or navigate to a safe route. Monitor the event.

## Route accessibility regression

**Symptom:** the screen reader stays on the old page; focus is lost; the title never changes.

**Cause:** SPA navigation does not reload the document.

**Recovery:** update the document title and move focus to the main heading/container after navigation. Test keyboard and a screen reader's basic flow; an automated scan alone is not proof.

## Unknown router/store major

**Symptom:** guard signatures or store APIs do not match the documentation you remember.

**Cause:** Vue Router 3 versus 4/5, Vuex versus Pinia, and multiple Pinia majors.

**Recovery:** read the lockfile and the installed major's guide. Report `blocked` rather than presenting a guessed signature as correct.

## Reporting a block

Report `blocked` when the router or store major is unknown, the authorization model is ambiguous, or the routing concern is owned by Nuxt and belongs to that skill. State the missing evidence and the smallest decision needed.
