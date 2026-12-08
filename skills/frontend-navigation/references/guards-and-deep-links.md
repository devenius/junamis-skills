# Guards and deep links

## When to load this reference

Load when adding authentication or role guards, redirecting after login, blocking navigation with unsaved changes, preserving a return path, configuring a host for client-side routes, or debugging a deep link that 404s, loops or loses the user's destination.

## The division of responsibility

| Layer | Owns | Does not own |
|---|---|---|
| Client guard | UX: hide a route, prompt login, preserve the intended destination, prevent an accidental discard | Authorization enforcement or data protection |
| Server | Authentication, authorization, tenant isolation, validation of every request | Rendering the client's redirect UX |
| Host | Serving the app shell for client routes, real 404 for unknown assets/APIs | Route-level permission decisions |
| Session | Identity, expiry, refresh, cookie or token handling | Which page the user wanted |

A client guard that hides a button or redirects a route is not access control. A user can call the API directly, replay a request or edit the client bundle. The server must reject unauthorized reads and writes even when the UI never offers them.

## Auth guard behavior

A sound auth flow:

1. The user requests a protected deep link.
2. The app determines session state without flashing protected content.
3. If unauthenticated, redirect to login with a `returnTo` value that identifies the intended destination.
4. After successful authentication, validate `returnTo` and navigate there; otherwise go to a safe default.
5. If authenticated but unauthorized (wrong role or tenant), show a distinct forbidden state, not a login redirect and not a 404 masquerading as "missing".
6. If the session expires mid-task, preserve the draft where possible and explain what happened.

Rules:

- Do not render protected data while the session check is pending and then hide it. Use a pending boundary that does not mount the protected view.
- Do not use a 404 for "forbidden" unless the product deliberately hides the existence of the resource; even then, the server must enforce it.
- Do not redirect in a loop. If login itself is protected or the session check fails, show an error with a support path.
- Do not put the session token in the `returnTo` URL.
- Do not trust a `returnTo` from an untrusted source.

## Safe redirects

Validate every redirect target after decoding:

- allow only same-origin absolute paths beginning with a single `/`;
- reject `//host`, `https://host`, `http://host`, `javascript:`, `data:` and backslash variants;
- reject encoded forms such as `%2F%2Fhost` after decoding;
- reject paths containing control characters or newlines;
- prefer resolving against a known origin and comparing origins, rather than pattern-matching strings;
- fall back to a fixed safe route when validation fails.

Open redirects are used in phishing. A login page that forwards to an attacker's site is a credible attack even when authentication itself is sound.

## Unsaved changes

- Track whether the form is dirty, not whether it has been submitted.
- Intercept in-app navigation with the router's blocker where one exists; show a clear prompt with "Leave", "Stay" and, where possible, "Save draft".
- Add a `beforeunload` handler for tab close, reload and external navigation. Browsers show a generic message; do not rely on custom text.
- Remove the handler after a successful save or an explicit discard.
- Do not block navigation for a pristine form, a read-only view or a search box.
- Do not trap the user: there must be a way to leave, and the prompt must not reappear after the decision.
- Autosave changes the decision. If a draft is continuously saved, a prompt may be unnecessary; say so.

## Deep links and hosting

A client-side route such as `/orders/1042` is not a file. The host must serve the application shell for it while preserving real 404s for unknown API and asset paths.

| Host behavior | Result |
|---|---|
| Rewrite all non-file paths to `index.html` | Deep links work; unknown routes render the app's 404 |
| Rewrite only known prefixes | Safer for mixed apps; requires maintenance |
| No rewrite | Direct requests and refreshes return the host's 404 |
| Rewrite API paths too | API 404s become HTML, breaking clients |

Also check:

- the base path when deployed under `/app` or a subdirectory;
- trailing slash and case canonicalization;
- static asset paths and cache headers after a rewrite;
- service worker navigation fallback, which can mask or duplicate host rewrites;
- hash routing, which keeps the fragment on the client and never reaches the server; deep links work but SEO, caching and server rendering do not;
- redirects from an old URL structure to the new one, with a single hop.

## Shareable state

- Resource identifiers, filters, pagination and shareable modal state belong in the URL.
- Encode values with `URL`/`URLSearchParams`; do not hand-build query strings.
- Validate every parameter after parsing. A malformed ID should produce a 404 or a validation message, not a crash or an unbounded query.
- Put defaults in the canonical URL only when they are meaningful; otherwise normalize them away.
- Do not put access tokens, emails, phone numbers or free-text personal data in the URL.
- A shared link must not inherit another user's tenant, role or draft state.
- A link preview (Open Graph) is a separate metadata concern; use `frontend-seo`.

## Navigation state and history

- A redirect after login replaces the login entry, so Back does not return to it.
- A guard that sends an unauthenticated user to login should preserve the intended path in a way that survives the login round trip and the Back button.
- If the user cancels login, return to a public page rather than a blank protected shell.
- A forbidden page should be a real destination with its own URL and title, not a silent rewrite of the requested URL.
- A session-expiry redirect should explain the expiry and preserve the draft where possible.

## Testing

- Request a protected deep link unauthenticated; confirm login, return to the exact page, and no protected content flash.
- Request a protected deep link with an insufficient role; confirm a forbidden state and server rejection of the underlying API call.
- Try `?next=https://evil.example`, `//evil.example`, `%2F%2Fevil.example` and `javascript:`; confirm all are refused.
- Edit a form, navigate away, cancel and confirm; repeat with browser Back, reload and tab close.
- Request a nested route directly from the host, refresh it, and open it in a new tab.
- Deploy under the real base path and repeat one deep link.
- Expire the session mid-task and confirm the behavior is explained and recoverable.

Record the host configuration, routes, roles and browsers used. A local dev server with a catch-all fallback is not proof that production rewrites are correct.

## Sources

- WHATWG, *HTML Living Standard*: navigation and session history, https://html.spec.whatwg.org/multipage/browsing-the-web.html — accessed 2026-12-08.
- MDN, *History API*, https://developer.mozilla.org/en-US/docs/Web/API/History_API — accessed 2026-12-08.
- MDN, *Window.beforeunload event*, https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event — accessed 2026-12-08.
- OWASP, *Unvalidated Redirects and Forwards Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Authorization Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — accessed 2026-12-08.
- W3C, *WCAG 2.2*: SC 3.2.3 Consistent Navigation and 3.2.4 Consistent Identification, https://www.w3.org/TR/WCAG22/ — accessed 2026-12-08.
