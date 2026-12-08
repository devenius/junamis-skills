# Navigation failure modes

## When to load this reference

Load when Back/Forward, refresh or a deep link behaves unexpectedly; when focus or announcements are lost after a route change; when guards redirect, loop or discard work; when breadcrumbs or active state are wrong; or when a route-level loading or error state never resolves.

## Triage order

| Order | Check | Evidence |
|---|---|---|
| 1 | What URL is current, and how did it get there? | Address bar, history length, router state |
| 2 | Did the navigation push, replace or restore? | Router devtools, `popstate` logging |
| 3 | Does the route render from the URL alone on refresh? | Direct request in a new tab |
| 4 | Is the host rewriting the path to the app shell? | Network response, status, content type |
| 5 | Did focus and title move with the new view? | Active element, `document.title` |
| 6 | Did a guard redirect, and is the target safe? | Redirect chain, `returnTo` value |
| 7 | Is the route boundary stale or stuck in an error? | Component state, router pending state |

## Back, Forward and refresh

| Symptom | Likely cause | Recovery |
|---|---|---|
| Back exits the app | Navigation used replace, or the previous entry was external | Use push for user destinations; test history length |
| Back returns to login | Login redirect pushed | Replace the login entry after success |
| Back does not undo a filter | Filter state is local, not in the URL | Put shareable filter state in the URL and push once per action |
| Back requires many presses | A push per keystroke or per render | Debounce and replace; push once per user action |
| Forward shows stale data | Cached route state is not revalidated | Revalidate on navigation or on focus |
| Refresh loses the view | State exists only in memory | Reconstruct from URL; add defaults and validation |
| Refresh 404s | Host has no history fallback | Rewrite app routes to the shell; keep API/asset 404s |
| Refresh breaks after deploy | Hashed chunk removed | Retain old assets during rollout; recover from a failed dynamic import |
| Back changes the locale | Locale only in a cookie or memory | Put locale in the URL or persist and reconcile it |
| Back reopens a closed modal unexpectedly | Modal state pushed into history | Push only when shareable; replace or omit otherwise |

## Links

| Symptom | Cause | Recovery |
|---|---|---|
| Ctrl/Cmd-click does nothing | Click handler calls `preventDefault()` on every click | Intercept only unmodified primary clicks; keep the `href` |
| Middle-click opens a blank page | Missing or `#` href | Use the real URL |
| New tab loses the locale or base path | Hand-built href | Centralize href generation; test the deployed base path |
| Link is not keyboard operable | `div`/`span` with a click handler | Replace with an anchor |
| Screen reader says "link" but it submits | Anchor used for an action | Use a button for actions |
| External link keeps the opener | `target="_blank"` without `rel="noopener"` | Add the relationship |
| Active link only colored | No programmatic current state | Add `aria-current="page"` and a non-color indicator |
| Two links marked current | Parent and child both marked | Scope the current state to one navigation set |

## Focus and announcements

| Symptom | Cause | Recovery |
|---|---|---|
| Focus stays on the old page | No route-change focus policy | Focus the new `h1` or `main` after commit |
| Focus lands on nothing | Target has no accessible name or is not focusable | Add `tabindex="-1"` and a name |
| Focus is stolen on load | Global effect runs on first render | Skip the initial render; act only on navigation |
| Focus jumps on a filter change | Heading focus on every location change | Keep focus in the control; announce the result |
| Screen reader is silent | No focus move and no live region | Add one or both; test with a real screen reader |
| Focus outline disappears | CSS removes it after navigation | Restore a visible `:focus-visible` style |
| Focus hidden under a sticky header | No scroll offset | Add `scroll-padding-top`; verify by keyboard |
| Announcement repeats | Live region updated on every render | Update only when the route or result changes |
| Back restores focus to a removed element | Restoration runs after unmount | Fall back to the main heading |

## Guards and redirects

| Symptom | Cause | Recovery |
|---|---|---|
| Redirect loop | Login route is itself guarded, or the guard rejects the destination | Exempt the login route; add a terminal error state |
| Protected content flashes | Guard runs after render | Gate the route before mounting protected content |
| User loses the intended page | `returnTo` not preserved | Carry a validated destination through login |
| Open redirect | `returnTo` accepts an external URL | Allow only same-origin paths after decoding |
| Back returns to login | Redirect pushed | Replace after successful authentication |
| Forbidden shown as 404 | Product hides existence | Keep the server enforcement; choose the UX deliberately |
| Guard bypass exposes data | Client-only authorization | Enforce on the server for every request |
| Unsaved prompt never clears | Dirty flag not reset after save/discard | Reset on success and on explicit leave |
| Prompt traps the user | No leave path or repeated interception | Provide Leave/Stay, and do not re-block after the choice |
| Session expiry loses work | Redirect without draft preservation | Preserve or warn; explain the expiry |

## Deep links and hosting

- A rewrite that catches every path also catches `/api/*`, turning JSON 404s into HTML. Scope the rewrite or order it after API routes.
- A rewrite that catches missing assets returns `index.html` with a 200, hiding broken deploys. Serve a real 404 for asset paths.
- A service worker can serve a cached shell for a route that no longer exists. Version the cache and handle navigation fallback explicitly.
- A base path mismatch shows up as asset 404s and links to the domain root. Configure the router `basename` and the build `base` together.
- Hash routing hides the path from the server; direct links work, but server rendering, caching and search indexing do not.
- A deep link to a resource that belongs to another tenant must fail on the server, even if the client route exists.

## Loading and error boundaries

| Symptom | Cause | Recovery |
|---|---|---|
| Blank screen during navigation | No pending UI, or the old view unmounted early | Keep the shell and show a pending state with stable geometry |
| Error boundary never resets | Boundary state persists across routes | Reset on location change; key the boundary |
| 404 shown for a server error | Error types conflated | Distinguish not-found from failure; preserve the status |
| Retry loops forever | Retry without a limit or backoff | Bound retries; offer manual retry |
| Old data overwrites new route | In-flight request not cancelled | Abort on route change; ignore late responses |
| Chunk load fails after deploy | Old hashed file removed | Detect the failure and reload or show a recoverable error |
| Full-page spinner on every transition | Pending state replaces the layout | Use a progress indicator or skeleton that preserves context |

## Stop conditions

Stop and report a blocker when:

- the router, rendering model or host rewrite configuration cannot be established;
- the authorization model is unknown and a guard change could expose data;
- the only fix is a client-side redirect for a server-enforced permission;
- history behavior cannot be tested because the deployed base path or host is unavailable;
- focus or screen-reader behavior cannot be verified in the available environment.

State the routes, browsers, viewports and assistive technology actually exercised. A successful build is not evidence that Back, focus or deep links work.

## Sources

- WHATWG, *HTML Living Standard*: navigation and session history, https://html.spec.whatwg.org/multipage/browsing-the-web.html — accessed 2026-12-08.
- MDN, *History API* and *History.scrollRestoration*, https://developer.mozilla.org/en-US/docs/Web/API/History_API — accessed 2026-12-08.
- W3C WAI, *ARIA Authoring Practices Guide: Breadcrumb Pattern*, https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/ — accessed 2026-12-08.
- W3C, *WCAG 2.2*: focus, page titles and consistent navigation, https://www.w3.org/TR/WCAG22/ — accessed 2026-12-08.
- OWASP, *Unvalidated Redirects and Forwards Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html — accessed 2026-12-08.
