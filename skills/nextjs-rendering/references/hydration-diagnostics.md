# Hydration diagnostics in Next.js

## When to load this reference

Load when the console reports a hydration mismatch, when text or attributes change immediately after load, when an interaction handler is attached to the wrong element, or when a production-only flash appears. Load it after confirming that the route's output model and streaming boundaries are intentional; hydration is a separate failure class from a stale or dynamic render.

## What hydration requires

Next.js sends three things for a direct request: HTML for an immediate non-interactive view, the RSC payload for the Server/Client tree, and client JavaScript. Hydration attaches handlers and reconciles the tree. The first client render must produce the same output as the server HTML for the same inputs. React can recover from some mismatches, but event handlers may end up on the wrong nodes, so "it recovered" is not a pass.

## Mismatch taxonomy

| Cause | Typical evidence | Correct fix |
|---|---|---|
| Current time or `Date` | Text differs by seconds/minutes; production clock differs from build | Generate once on the server and pass it, or render after hydration in a browser-only boundary |
| Locale, timezone or `Intl` | Currency, date, number or relative-time text differs | Pass an explicit locale/timezone and one formatted string; do not rely on the runtime default |
| Random value or UUID | Different value each render; StrictMode doubles it | Generate on the server, cache one shared value, or render per request behind `connection()` + Suspense |
| `typeof window` or browser API in render | One branch on the server, another on the client | Move the read to an effect or a genuinely browser-only boundary with a server fallback |
| Auth, feature flag or environment | Signed-in HTML differs from anonymous HTML | Make the server the source of truth for the first render; pass the resolved value |
| Invalid HTML nesting | `<div>` in `<p>`, `<a>` in `<a>`, `<button>` in `<button>` | Fix the DOM; the browser reparses invalid HTML before React sees it |
| Browser extension | Mismatch only on some machines or profiles | Reproduce in a clean profile; do not patch app code for an extension |
| Third-party script or CDN | Attributes/classes injected before hydration; Cloudflare Auto Minify suspected | Disable the transform for HTML; verify with the transform off |
| CSS-in-JS misconfiguration | Style tags differ on first render | Follow the library's Next.js integration; avoid runtime style injection at the root |
| iOS data detectors | Phone/email/address text becomes links | Add `format-detection` meta or restructure the value |
| Cached/personalized mix | One user sees another user's text | This is a cache isolation bug, not hydration; use `nextjs-caching` |

## Diagnostic procedure

1. **Reproduce in the production build.** `next dev` can hide timing, caching and extension effects. Record URL, build ID, data, locale, timezone, auth state, browser and profile.
2. **Capture the exact divergence.** Save the server HTML around the warning, the first client render, the component stack and the full console message. Identify the element and attribute/text, not just the component name.
3. **Compare inputs.** Walk the table above: time, locale, randomness, browser APIs, auth, flags, environment, cached data version and third-party DOM mutation.
4. **Check structure.** Validate nesting, conditional wrappers, whitespace in the root node and whether a portal or `dangerouslySetInnerHTML` changed the tree.
5. **Check the client graph.** Confirm `"use client"` is at the intended leaf, no server-only module leaked into it, and every prop is serializable and identical on both sides.
6. **Fix the source.** Make the first render deterministic or move the browser-only value into an explicit boundary. Do not add suppression first.
7. **Add a regression test.** Render on the server, hydrate, and fail on a console error with fixed clock, timezone and locale.

## Browser-only rendering options

| Need | Option | Tradeoff |
|---|---|---|
| Value can be computed on the server | Pass it as a prop | Best: no client-only gap |
| Value genuinely needs the browser (viewport, storage, device) | Client Component inside `<Suspense>`, render after mount | A fallback and a second render; avoid layout shift |
| Component cannot render on the server (chart library, editor) | `dynamic(..., { ssr: false })` inside a Client Component | No server HTML; blank/no-JS region |
| React 19.3 browser-only boundary | `use(browser())` in a Client Component inside Suspense | Suspends on the server; requires 19.3 and a real fallback |

React 19.3's `use(browser())` is not a general excuse. It must sit inside Suspense and in a Client Component; wrapping a component in Suspense alone does not make it browser-only. The `useEffect` workaround renders the server value first, then swaps after mount; it avoids a mismatch but can flash, shift layout and lose the benefit of server HTML. Prefer passing a server-generated value unless the value truly cannot exist on the server.

## Suppression and escape hatches

`suppressHydrationWarning` applies one level deep and does not patch mismatched text. It is acceptable only for a value that is intentionally environment-specific and cannot be made deterministic, such as a browser-formatted timestamp whose markup is otherwise stable. Record why, keep it as narrow as possible, and never suppress a mismatch that indicates wrong data or wrong authorization.

## Test recipe

```tsx
// Fixed inputs make the first client render comparable to the server render.
process.env.TZ = 'UTC'
const rendered = await renderToStaticMarkup(<Page locale="en-US" now={fixedNow} />)
// Hydrate the same HTML in a browser-like environment and fail on console.error.
```

- Assert no hydration error, not merely "renders".
- Exercise the interactive path after hydration: click, type, open the dialog and confirm the handler targets the right node.
- Test a slow streamed boundary and confirm the final content does not reorder focus or scroll.
- Test with JavaScript disabled where the product promises server-rendered content.
- Run once in a clean browser profile to exclude extensions.

For the harness itself, use `nextjs-testing`; this reference defines what must be asserted.

## Reporting a finding

State the divergent value, the server input, the client input, the element, the build mode and the browser. Name the fix and the regression test. If the mismatch cannot be reproduced in production or in a clean profile, label it unverified and list the missing evidence rather than proposing a suppression.

## Version notes

- Next.js 16 removes synchronous `params`, `searchParams`, `cookies()`, `headers()` and `draftMode()`. A migration that unwraps these unsafely can change the first render.
- Next.js 15 introduced async request APIs with a temporary synchronous compatibility path. A warning there is a migration signal, not a hydration cause by itself.
- Cache Components changes what is prerendered and when a boundary resolves, so a mismatch may be a streaming-order bug rather than a value bug. Check the boundary map first.
- React 19.3 adds `use(browser())`; do not prescribe it to an older React or a non-RSC setup.

## Sources

- Next.js, "Text content does not match server-rendered HTML", https://nextjs.org/docs/messages/react-hydration-error — accessed 2026-12-07.
- Next.js, "Server and Client Components", last updated 2026-11-25, https://nextjs.org/docs/app/getting-started/server-and-client-components — accessed 2026-12-07.
- Next.js, "Preventing flash before hydration", https://nextjs.org/docs/app/guides/preventing-flash-before-hydration — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16", last updated 2026-12-04, https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- React, "hydrateRoot", https://react.dev/reference/react-dom/client/hydrateRoot — accessed 2026-12-07.
- React, "use", https://react.dev/reference/react/use — accessed 2026-12-07.
