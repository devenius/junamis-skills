---
name: frontend-navigation
description: "Use when building or reviewing web navigation: route models, links, back/forward behavior, active state, route-change focus and announcements, breadcrumbs, auth and unsaved-change guards, deep links, scroll restoration, or route-level loading and error boundaries. Framework-neutral, with the installed router and rendering model discovered first."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend navigation

## Purpose and activation

Make moving through a web application predictable: URLs identify state, links behave like links, back and forward restore what the user expects, focus and announcements follow a route change, guards redirect safely, and a deep link or refresh lands on a working page.

The deliverable is a route model, link and history rules, a focus and announcement policy, guard behavior, breadcrumb semantics, deep-link and hosting requirements, and loading/error boundary behavior.

Activate when:

- adding routes, nested layouts or a new navigation surface;
- links are implemented with click handlers, lose modifier-key behavior or break refresh;
- back and forward restore the wrong scroll, filter or modal state;
- a single-page route change leaves focus on the old content or announces nothing;
- authentication or unsaved-change guards redirect, loop or lose the user's work;
- breadcrumbs, active navigation state or page titles are wrong;
- deep links 404 on refresh or after deployment;
- route-level loading, not-found and error states are missing or never reset.

Inspection is read-only: the user edits routes, guards and host configuration, runs the browser checks, and deploys. This skill defines the contract and the verification matrix, and never claims a browser or deployment run it did not observe.

## When not to use

- **Layout, overflow, breakpoints or responsive navigation styling.** Use `frontend-layout`; this skill owns behavior and semantics.
- **Global state ownership, stores or derived state.** Use `frontend-state`; navigation owns URL state and route-local behavior.
- **Caching, retries, cancellation and request waterfalls.** Use `frontend-data-fetching`; here the concern is route-level pending and error UI.
- **Spinner, skeleton, toast and empty-state design.** Use `frontend-feedback`; navigation decides where a boundary lives, not its visual design.
- **Crawlability, metadata and canonical URLs.** Use `frontend-seo`; route structure is shared but the search strategy is not.
- **Localized routing, language negotiation and `hreflang`.** Use `frontend-internationalization`; this skill preserves the locale in links.
- **Authentication protocol, session security or authorization policy.** Use `authentication` / `authentication-authorization`; a client guard is UX, not access control.
- **A specific framework router API.** Use `nextjs`, `react` or the detected framework skill; `vue`, `angular`, `svelte` and `solidjs` are ready, while `react-router` is planned.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Stack | Framework and major, router and version, rendering model (SSR/SSG/client), bundler. |
| Route model | Route tree, nested layouts, dynamic segments, optional and catch-all routes, route groups, redirects. |
| URL strategy | Path, query, hash, base path, trailing slash, case sensitivity, locale prefix. |
| Link primitive | Framework `Link`, plain `<a>`, custom component, `navigate()` calls, external links. |
| History behavior | Push versus replace, scroll restoration, history state, modal and filter state in the URL. |
| Focus policy | Existing route-change focus, heading structure, live region, skip link, title updates. |
| Guards | Auth checks, role checks, onboarding redirects, unsaved-change prompts, server enforcement. |
| Deep links | Hosting rewrites or fallback, 404 behavior, base path, hash routing, sharing. |
| Boundaries | Loading, not-found, error, offline and permission states; retry and reset behavior. |
| Quality gates | Type-check, lint, unit, component, E2E and accessibility commands that actually exist. |
| Acceptance | Routes, entry points, browsers, viewports and keyboard/assistive-technology scope. |

Read the router configuration and the rendered output. Do not infer link behavior from a component name; confirm which element reaches the DOM and what happens with Ctrl/Cmd-click, middle-click and `target="_blank"`.

## Workflow

1. **Map the route model.** List every route, its URL pattern, parent layout, data dependency and access rule. Separate public, authenticated, error and not-found routes. Name the canonical URL for each state.
2. **Decide what belongs in the URL.** Filters, sort, pagination, selected tab, search query and shareable modal state are URL candidates. Ephemeral hover, draft text and transient toasts usually are not.
3. **Use real links for navigation.** Render an `<a href>` with the correct URL; let the router intercept only plain primary clicks. Preserve Ctrl/Cmd-click, Shift-click, middle-click, `target`, `download` and `rel`.
4. **Choose history semantics.** A new destination is a push; correcting a URL, canonicalizing a filter or replacing a redirect is a replace. Do not push every keystroke or filter change into history.
5. **Manage focus and announcement.** After a client-side route change, move focus to the main heading or main region, update the document title, and announce the new page in a polite live region. Do not steal focus on the initial load.
6. **Define guards as UX.** A guard may redirect, show a login prompt or block an unsaved navigation, but the server must enforce authorization. Preserve a safe return path and avoid redirect loops.
7. **Make breadcrumbs structural.** Use a labeled navigation landmark, an ordered list, links to ancestors and `aria-current="page"` on the current item. Derive them from the route, not from ad hoc page props.
8. **Handle deep links and failures.** Configure the host to serve the app shell for client routes, return a real 404 for unknown resources, and make the not-found and error boundaries distinguishable and recoverable.
9. **Add route-level loading and error boundaries.** A pending state should preserve layout; an error boundary should reset when the location changes and offer retry where safe.
10. **Verify the navigation matrix.** Exercise keyboard, back/forward, refresh, deep link, new tab, guard redirect, 404 and error recovery in the real build.

### History decisions

| Action | Push | Replace |
|---|---|---|
| Open a detail page | Yes | No |
| Change a filter that should be shareable | Yes, if the user expects Back to undo it | Yes, if it is a correction or default normalization |
| Redirect after login | No | Yes, to avoid a back-to-login loop |
| Canonicalize a trailing slash or locale | No | Yes |
| Open a modal that is shareable | Yes, if closing should use Back | Yes, if it is a transient overlay |
| Type in a search box | No per keystroke | Debounced replace, or update on submit |

Every push creates a history entry the user must traverse. A filter panel that pushes on every change makes Back unusable.

### Focus after route change

- Move focus to the `<h1>` or `<main>` with `tabindex="-1"` after the new view renders. Do not focus a container that has no accessible name.
- Update `document.title` to a unique, descriptive title before or at the same time as the focus move.
- Announce the page name in a polite live region if focus movement alone may not be noticed. Do not use an assertive alert for routine navigation.
- On the initial page load, do not move focus; the browser's normal document focus is correct.
- On a query-only update (filter, tab), keep focus where the user is and announce the result count or state instead of moving to the heading.
- When a guard redirects, explain why on the destination and return focus to a sensible control.

## Correctness, accessibility, security and performance

**Correctness**

- The URL is the source of truth for shareable state. Reconstructing the view from the URL after refresh is the test.
- A route change must not leave stale content from the previous route visible under the new URL. Use the router's pending state or a keyed boundary.
- A 404 and a render error are different: 404 means the resource does not exist; an error boundary means the route failed. Do not show "not found" for a server error.
- Scroll restoration is a decision. Restore on Back/Forward, scroll to top on a new push, and honor an explicit hash target.
- Nested layouts should not unmount and remount shared chrome on every child navigation unless that is intentional.
- Route params are strings. Decode, validate and handle a missing or malformed value with a 404 or a validation message, not a crash.

**Accessibility**

- Use a link for navigation and a button for an action. A clickable `div` loses keyboard, context-menu and open-in-new-tab behavior.
- The current page is exposed with `aria-current="page"` on the active link, not only with a color.
- Multiple navigation landmarks need distinct accessible names; a breadcrumb is one labeled navigation region.
- A skip link is the first focusable element and moves focus to the main content.
- Focus is visible and not obscured by a sticky header after navigation; use scroll padding.
- A mobile menu that opens on route change must close, return focus appropriately and not trap focus.
- Route-change announcements are polite, concise and not repeated on every render.

**Security**

- A client guard is not authorization. The server must reject unauthorized data and actions even if the UI hides them.
- Validate redirect targets. Accept only same-origin relative paths or an allowlisted destination; reject `//evil.example`, `https://evil.example`, `javascript:` and encoded variants.
- Do not put tokens, personal data or sensitive identifiers in URLs or `history.state`; both are observable and may be logged.
- Treat route params as untrusted input before using them in fetches, file paths, redirects or HTML.
- Authenticated pages must not be cached in a shared cache; coordinate with the data-fetching and security skills.
- A deep link to a protected route should authenticate and return to the intended page without exposing another tenant's data.

**Performance**

- Split code at route boundaries; do not ship every route's bundle on first load.
- Prefetch on intent (hover, focus, viewport) where the router supports it, with a cap. Prefetching every link on a page creates a request storm.
- A route transition should not wait for non-critical data; render the shell and a pending state, then stream or fetch.
- Avoid a full-page spinner that replaces the layout; it causes shift and loses context.
- Client-side navigation does not re-download the document, but it also does not reset memory. Clean up subscriptions, timers and observers on unmount.
- Measure the production build with the real router; development-mode transitions are not representative.

**Operations**

- Hosting must rewrite unknown paths to the app shell for client-side routes, while still returning a real 404 for API and missing-asset paths.
- A base path or subdirectory deployment must be reflected in the router, asset URLs and links.
- Deploying a new build can invalidate lazy route chunks. Handle a failed dynamic import with a reload or a clear error, and keep old chunks available during rollout where possible.
- Analytics on route change should record the route pattern, not personal data in the URL.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Clickable `div` navigation | No keyboard access, no new tab, no context menu | Replace with an `<a href>` and let the router enhance it |
| Link drops a locale or base path | User switches language or deploys under a subpath and links 404 | Centralize href construction; test the deployed base path |
| Refresh 404s | Host has no history fallback | Add a rewrite to the app shell; keep API and asset 404s real |
| Back leaves the app or a login loop | Redirect pushed into history | Use replace for redirects and canonicalization |
| Focus stays on old content | No route-change focus management | Focus the new heading/main; update the title |
| Focus stolen on first load | A global focus effect runs on mount | Skip focus on the initial render; only act on navigation |
| Screen reader silent after navigation | No announcement and focus did not move | Move focus and/or use a polite live region |
| Active link only colored | No programmatic current state | Add `aria-current="page"` |
| Breadcrumb is a div of spans | No landmark, list or links | Use `nav`, `ol`, `li`, anchors and `aria-current` |
| Guard is the only authorization | Direct API call returns data | Enforce server-side authorization; keep the guard for UX |
| Open redirect | `?next=` accepts an external URL | Allow only same-origin paths; validate after decoding |
| Unsaved changes lost | Navigation proceeds without a prompt | Add a router blocker and a `beforeunload` fallback; test cancel and confirm |
| Stale route content | Previous view remains under the new URL | Key the route boundary or use the router's pending state |
| Error boundary never resets | A failed route stays failed after navigating away | Reset on location change; offer retry |
| Deep link to a modal fails | Modal state is only in memory | Put shareable modal state in the URL or accept that it is not shareable |
| New deploy breaks lazy chunks | Old chunk hash no longer exists | Reload on dynamic import failure; retain old assets during rollout |

If a browser, device or assistive technology is unavailable, state which routes and inputs were actually exercised and mark the rest unverified.

## Verification and completion criteria

- **Link behavior:** keyboard Enter, Ctrl/Cmd-click, middle-click, Shift-click, `target="_blank"`, `download` and the context menu all behave as expected.
- **History:** Back and Forward restore the expected URL, view, filters and scroll; a redirect does not create a loop; refresh reconstructs the page.
- **Focus:** after a client route change, focus lands on the heading or main region, is visible, and the title and announcement are correct; initial load does not steal focus.
- **Accessibility:** the current link exposes `aria-current="page"`, navigation landmarks are named, the skip link works, and a mobile menu closes and restores focus.
- **Guards:** an unauthenticated deep link redirects to login and returns to the intended page; an unauthorized action is rejected by the server; an external `next` URL is refused.
- **Deep links:** a direct request for a nested route returns the app, unknown routes return a real 404, and the deployed base path works.
- **Boundaries:** loading preserves layout, not-found and error states are distinct, retry works, and the error boundary resets after navigation.
- **Evidence:** record routes, browsers, viewports and commands. Do not claim an E2E, screen-reader or production run that did not happen.

Complete when the route model, link and history rules, focus policy, guard behavior, breadcrumb semantics, deep-link requirements and boundary behavior are documented, the matrix is exercised in a real build, and residual gaps are listed.

## Related first-party skills

- `frontend` — family context and cross-cutting interface rules.
- `frontend-accessibility` — focus, keyboard, landmarks, announcements and assistive-technology evidence.
- `frontend-layout` — responsive navigation, overflow, sticky headers and focus visibility.
- `frontend-state` — state ownership and the boundary between URL state and stores.
- `frontend-data-fetching` — cancellation, caching and request waterfalls behind a route.
- `frontend-feedback` — loading, empty, error and optimistic presentation.
- `frontend-internationalization` — localized routes, locale preservation and direction.
- `frontend-seo` — crawlable routes, metadata and canonical URLs.
- `frontend-testing` — route, history and deep-link test coverage.
- `nextjs` and `react` — framework adaptations once the stack is known.
- `vue`, `angular`, `svelte`, `solidjs`; `react-router` (planned) — router specifics; apply this skill's rules and record the gap when a named skill is unavailable.
- `html-css` — anchors, document structure and URL basics; `security` — redirect and URL trust boundaries.

Do not load every sibling; justify each by an artifact or check.

## External recommendations

None. Navigation follows the HTML session-history model, the URL and History APIs, WCAG focus requirements and the WAI-ARIA Authoring Practices breadcrumb pattern; the installed router documentation decides the integration. No router, state library or analytics vendor is assumed, bundled or required. First-party fallback: this skill, its references and `frontend-accessibility`.

## Sources

- WHATWG, *HTML Living Standard*: navigation and session history, last updated 7 December 2026, https://html.spec.whatwg.org/multipage/browsing-the-web.html — accessed 2026-12-08.
- WHATWG, *URL Standard*, https://url.spec.whatwg.org/ — accessed 2026-12-08.
- WHATWG, *HTML Living Standard*: links, `a` and `area`, https://html.spec.whatwg.org/multipage/text-level-semantics.html — accessed 2026-12-08.
- MDN, *History API*, https://developer.mozilla.org/en-US/docs/Web/API/History_API — accessed 2026-12-08.
- MDN, *History.pushState()* and *History.scrollRestoration*, https://developer.mozilla.org/en-US/docs/Web/API/History — accessed 2026-12-08.
- W3C WAI, *ARIA Authoring Practices Guide: Breadcrumb Pattern*, https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/ — accessed 2026-12-08.
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, Recommendation 12 December 2024, https://www.w3.org/TR/WCAG22/ — accessed 2026-12-08; focus order, page titles and consistent navigation.
- W3C, *WAI-ARIA 1.2*, Recommendation 6 June 2023, https://www.w3.org/TR/wai-aria-1.2/ — accessed 2026-12-08; `aria-current`.
- MDN, *Document.title*, https://developer.mozilla.org/en-US/docs/Web/API/Document/title — accessed 2026-12-08.

The dated register with per-claim scope is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Navigation model](references/navigation.md) | Designing route structure, links, history semantics, active state, scroll and breadcrumbs |
| [Focus and announcements](references/focus-and-announcements.md) | Implementing route-change focus, titles, live regions and skip links |
| [Guards and deep links](references/guards-and-deep-links.md) | Auth and unsaved-change guards, safe redirects, hosting fallback and shareable URLs |
| [Failure modes](references/failure-modes.md) | Diagnosing broken Back, lost focus, redirect loops, 404s or stale route content |
| [Sources](references/sources.md) | Checking the exact HTML, History API, WCAG or APG behavior behind a claim |
