# Navigation sources

## When to load this reference

Load when checking the exact HTML navigation, history, focus or breadcrumb behavior behind a recommendation, recording evidence for a review, or separating a platform requirement from a router convention.

## Source register

| Source | Supports in this skill | Version or date | Checked |
|---|---|---|---|
| [WHATWG HTML: Navigation and session history](https://html.spec.whatwg.org/multipage/browsing-the-web.html) | Session history entries, push/replace, traversal, scroll and fragment behavior | Living Standard, updated 7 December 2026 | 2026-12-08 |
| [WHATWG HTML: Links](https://html.spec.whatwg.org/multipage/text-level-semantics.html) | `a`, `href`, `target`, `rel`, link semantics | Living Standard | 2026-12-08 |
| [WHATWG URL Standard](https://url.spec.whatwg.org/) | URL parsing, encoding, serialization and origin comparison | Living Standard | 2026-12-08 |
| [MDN: History API](https://developer.mozilla.org/en-US/docs/Web/API/History_API) | `back`, `forward`, `go`, `pushState`, `replaceState`, `state` | Current docs | 2026-12-08 |
| [MDN: History.scrollRestoration](https://developer.mozilla.org/en-US/docs/Web/API/History/scrollRestoration) | `auto` versus `manual` scroll restoration | Current docs | 2026-12-08 |
| [MDN: Window.beforeunload](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event) | Unsaved-change prompt behavior and limitations | Current docs | 2026-12-08 |
| [W3C APG: Breadcrumb Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/) | Navigation landmark, ordered list, `aria-current="page"` | Current APG | 2026-12-08 |
| [W3C WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/) | `aria-current`, landmarks, live regions | Recommendation 6 June 2023 | 2026-12-08 |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Bypass blocks, focus order, focus visible, focus not obscured, page titles, consistent navigation | Recommendation 12 December 2024 | 2026-12-08 |
| [WAI: How to Meet WCAG](https://www.w3.org/WAI/WCAG22/quickref/) | Criterion wording and techniques | Updated 22 September 2025 | 2026-12-08 |
| [MDN: Document.title](https://developer.mozilla.org/en-US/docs/Web/API/Document/title) | Title updates and assistive-technology exposure | Current docs | 2026-12-08 |
| [MDN: URL](https://developer.mozilla.org/en-US/docs/Web/API/URL) | Parsing, encoding and building URLs | Current docs | 2026-12-08 |
| [OWASP: Unvalidated Redirects and Forwards](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html) | Open-redirect prevention | Current cheat sheet | 2026-12-08 |

## Router-specific documentation

Router APIs differ by framework and major. Record the installed package and read its documentation for the exact version. Typical pages to check in a detected project:

| Detected stack | What to verify |
|---|---|
| Next.js App Router | `<Link>` behavior, `useRouter`, `redirect`, `notFound`, loading and error files, prefetch defaults |
| React Router (planned skill) | `Link`, `useNavigate`, `createBrowserRouter`, loaders, blockers, scroll restoration |
| Vue Router (ready skill) | `RouterLink`, navigation guards, scroll behavior, history mode |
| Angular Router (ready skill) | `RouterLink`, guards, resolvers, `withComponentInputBinding`, scroll restoration |
| SvelteKit (planned skill) | `goto`, `beforeNavigate`, `+layout`, `+error`, prerender |
| SolidJS Router (`solidjs` family, ready) | `A`, `useNavigate`, route data and actions |

Do not apply one router's API or defaults to another. The platform behavior above is the invariant; the integration is version-specific.

## Version and behavior statements used in this skill

- **Session history belongs to the browser, not the router.** A router is a wrapper over `pushState`, `replaceState` and traversal; direct calls bypass its pending, error and revalidation behavior.
- **`pushState` does not reload the document and does not fire `popstate`.** A `popstate` handler runs on traversal; pushing inside it creates a loop.
- **`history.scrollRestoration` defaults to `auto` in browsers.** Setting it to `manual` means the application must implement both restore and reset.
- **A full page load resets focus; a client-side navigation does not.** Route-change focus is an application responsibility.
- **`aria-current="page"` is the programmatic current-page state.** Color, underline or a CSS class alone does not expose it.
- **The APG breadcrumb pattern uses a labeled `nav`, an ordered list and `aria-current`.** Breadcrumbs are supplementary navigation, not a replacement for the main navigation.
- **A client guard is not authorization.** The server must enforce every protected read and write.
- **A host history fallback is required for client-side paths.** Without it, direct requests and refreshes return the host's 404.

## Evidence to record

| Claim | Evidence |
|---|---|
| Links behave natively | Keyboard, Ctrl/Cmd-click, middle-click, new tab, context menu |
| History works | Push, replace, Back, Forward, refresh, history length |
| Focus contract works | Active element after push, replace, Back and query-only update |
| Screen reader announces | Exact browser and screen-reader versions, route, announcement |
| Guards are safe | Unauthenticated, unauthorized, external `returnTo`, expiry |
| Deep links work | Direct request, refresh, new tab, deployed base path |
| Boundaries recover | Pending, 404, error, retry and reset after navigation |

## What this reference does not source

- Responsive layout and visual navigation design: `frontend-layout`.
- State ownership beyond URL state: `frontend-state`.
- Data caching, cancellation and retries: `frontend-data-fetching`.
- Toast, skeleton and empty-state design: `frontend-feedback`.
- Crawlability, canonicalization and structured data: `frontend-seo`.
- Locale negotiation and translated routes: `frontend-internationalization`.
- Authentication protocol and authorization policy: `authentication` / `authentication-authorization`.
- Framework router internals: the detected framework or router skill.

## Maintenance note

Re-check when the installed router changes major, when the browser support matrix changes, or when the host rewrite or base path changes. Update the route matrix and the check date; do not update a history or focus claim from memory.

## Sources

- WHATWG, *HTML Living Standard*: navigation, session history and links, https://html.spec.whatwg.org/multipage/ — accessed 2026-12-08.
- WHATWG, *URL Standard*, https://url.spec.whatwg.org/ — accessed 2026-12-08.
- MDN, *History API*, *History.scrollRestoration*, *Window.beforeunload*, *Document.title*, *URL*, https://developer.mozilla.org/en-US/docs/Web/API — accessed 2026-12-08.
- W3C WAI, *ARIA Authoring Practices Guide: Breadcrumb Pattern*, https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/ — accessed 2026-12-08.
- W3C, *WAI-ARIA 1.2*, https://www.w3.org/TR/wai-aria-1.2/ — accessed 2026-12-08.
- W3C, *WCAG 2.2*, https://www.w3.org/TR/WCAG22/ — Recommendation 12 December 2024; accessed 2026-12-08.
- OWASP, *Unvalidated Redirects and Forwards Cheat Sheet*, https://cheatsheetseries.owasp.org/ — accessed 2026-12-08.
