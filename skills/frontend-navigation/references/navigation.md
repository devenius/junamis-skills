# Navigation model

## When to load this reference

Load when designing a route tree, deciding what belongs in the URL, choosing between push and replace, implementing links or active state, restoring scroll, or specifying breadcrumbs. Load before adding routes to an existing application.

## Route model

Describe the application as a tree of URLs, not a tree of components.

| Element | Decision |
|---|---|
| Path | Stable, lowercase, hyphenated; nouns for resources |
| Dynamic segment | What identifies the resource, how it is validated, what a missing value does |
| Nested layout | Which chrome persists across children and which data it owns |
| Route group | Whether the group affects the URL or only layout |
| Catch-all | What unknown subpaths do: 404, redirect or search |
| Index route | What the parent URL renders |
| Trailing slash | One canonical form; redirect the other |
| Base path | Whether the app is mounted under a subdirectory |
| Locale prefix | Whether the language is part of the path |
| Hash | Only for in-page anchors or a legacy client-only router; not for server routes |

Every route needs: a canonical URL, a title, a data dependency, an access rule, a loading state, a not-found behavior and an error behavior.

## What belongs in the URL

Put state in the URL when it must survive refresh, be shareable, be bookmarkable, work with Back/Forward or be crawled.

| Candidate | URL? | Reason |
|---|---|---|
| Resource identifier | Yes | The URL is the identity |
| Page, offset or cursor | Yes | Shareable and Back-compatible |
| Sort and filter | Yes, usually | Users expect to share a filtered view |
| Selected tab | Yes if it changes content materially | Otherwise local state |
| Search query | Yes when submitted | Do not push on every keystroke |
| Open modal or drawer | Yes if shareable | Otherwise local state and Back closes it |
| Draft form text | No | Large, sensitive, and changes too often |
| Hover, focus, toast | No | Ephemeral UI state |
| Auth token or personal data | No | Observable, logged and cached |

A URL with twenty query parameters is still better than an unrecoverable view, but it needs defaults, a canonical form and a documented limit.

Use the platform `URL` and `URLSearchParams` APIs to build and parse. Do not concatenate strings and hope the encoding is correct. Encode path segments with `encodeURIComponent`; do not encode separators that are part of the route.

## Links

A navigation link is an anchor with an `href` that works without JavaScript.

- Let the router intercept only an unmodified primary click. Ctrl/Cmd-click, Shift-click, middle-click and the context menu must still open a new tab or window.
- Keep `target`, `rel`, `download` and `hreflang` on the element. A custom `Link` that drops them breaks real user behavior.
- External links that open a new tab need `rel="noopener"` (and usually `noreferrer`) for the opener isolation the platform does not guarantee.
- Do not use a button for navigation or an anchor without `href` for an action.
- Do not attach `preventDefault()` to every anchor on the page; scope interception to the router's own links.
- A link's accessible name should describe its destination out of context. "Read more" repeated ten times is ambiguous.
- A link to the current page is usually a link; mark it with `aria-current="page"` rather than disabling it.
- For a destructive action or form submission, use a button, not a link.

## History semantics

| Operation | Use | Avoid |
|---|---|---|
| Push | New destination the user chose | Every filter keystroke, redirects, canonicalization |
| Replace | Redirect, normalization, default expansion, transient state | Replacing a page the user may want to return to |
| Back/Forward | User traversal | Programmatic `history.back()` as a substitute for a cancel action |
| `history.go()` | Rare, deliberate navigation | Guessing an index |
| Hash update | In-page anchor | Pretending a hash route is a server route |

Rules:

- A redirect after login should replace the login URL, not push it, or Back returns to the login page.
- A canonicalization (trailing slash, case, locale default) should replace.
- A filter change usually pushes once per user action, not once per render.
- Do not store sensitive data in `history.state`; it is observable and may be persisted.
- A `popstate` handler must not push another entry in response, or Back becomes a loop.
- If the router has a data API, use its navigation primitives rather than calling `pushState` directly; direct calls bypass pending, error and revalidation behavior.

## Scroll restoration

- New navigation: scroll to the top of the new page, or to the main heading if the design uses a sticky header.
- Back/Forward: restore the previous position, or at least the previous document's scroll offset.
- Hash navigation: scroll the target into view after layout, accounting for a sticky header with `scroll-padding-top`.
- A route with async content needs a stable placeholder; restoring scroll before content exists lands in the wrong place.
- `history.scrollRestoration = 'manual'` gives control but requires implementing both restore and reset. Verify the installed router's behavior before overriding it.
- Do not restore scroll across a completely different layout (for example a list to a detail page) just because the index matches.

## Active state

- `aria-current="page"` identifies the link to the current page. Use `aria-current="step"` for a step in a process and `aria-current="location"` for a location within a page where appropriate.
- At most one item in a navigation set should be current; nested navigation may mark the section and the page separately with distinct scopes.
- Active styling must not rely on color alone; add weight, an indicator or a programmatic state.
- Do not mark a parent section link as current when the user is on a child route unless the design defines it as a section link and labels it accordingly.
- A disabled-looking link that still navigates is misleading; either keep it active or remove it.

## Breadcrumbs

The WAI-ARIA Authoring Practices breadcrumb pattern:

- wrap the trail in a `nav` landmark with an accessible name (`aria-label="Breadcrumb"`);
- use an ordered list (`ol`) with one `li` per level;
- link every ancestor that has a page;
- mark the current page with `aria-current="page"`; if the current item is not a link, `aria-current` is optional but still useful;
- separate items visually with CSS, not by inserting separators into the accessible text;
- do not use breadcrumbs as the primary navigation or as a replacement for a back button;
- derive the trail from the route hierarchy so it cannot drift from the URL;
- on mobile, collapse middle levels with a disclosed menu rather than removing the landmark.

Breadcrumb structured data is a separate SEO artifact; coordinate with `frontend-seo`.

## Route transitions

- Persist shared layout chrome across child routes unless a full remount is intentional.
- Key a route boundary by location when stale content can survive a transition.
- A pending state should keep the old view visible with a progress indicator, or show a skeleton with the new layout's geometry. A blank page loses context.
- Cancel or ignore in-flight data from the previous route; a late response must not overwrite the new route.
- A route that fails to load its code chunk needs a recovery path: retry, reload or a clear error, not a blank screen.
- Focus and title updates belong to the transition, not to an arbitrary child effect.

## Verification

- Open every route directly in a new tab; confirm the host returns the app and the correct view.
- Navigate by keyboard, then use Back and Forward; record URL, view, filters and scroll.
- Ctrl/Cmd-click and middle-click a link; confirm a new tab opens at the right URL.
- Change a filter, then Back; confirm it undoes one user action, not ten.
- Refresh a deep route and a filtered route; confirm reconstruction from the URL.
- Inspect active state, breadcrumb landmark and `aria-current` in the accessibility tree.
- Deploy under the real base path and repeat one deep link.

## Sources

- WHATWG, *HTML Living Standard*: links and navigation, https://html.spec.whatwg.org/multipage/ — accessed 2026-12-08.
- MDN, *History API* and *History.pushState()*, https://developer.mozilla.org/en-US/docs/Web/API/History_API — accessed 2026-12-08.
- MDN, *History.scrollRestoration*, https://developer.mozilla.org/en-US/docs/Web/API/History/scrollRestoration — accessed 2026-12-08.
- W3C WAI, *ARIA Authoring Practices Guide: Breadcrumb Pattern*, https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/ — accessed 2026-12-08.
- W3C, *WAI-ARIA 1.2*: `aria-current`, https://www.w3.org/TR/wai-aria-1.2/ — accessed 2026-12-08.
- MDN, *URL* and *URLSearchParams*, https://developer.mozilla.org/en-US/docs/Web/API/URL — accessed 2026-12-08.
