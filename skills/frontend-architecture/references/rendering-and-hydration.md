# Rendering and hydration

## When to load this reference

Load when deciding where a route renders (client, server, static, streaming, islands), placing a server/client boundary, passing data across it, or diagnosing a hydration mismatch. Verify the installed framework and major version before applying any directive or API named here.

## Record rendering per route

Rendering is a per-route property, not an application-wide label. Fill one row per route before proposing changes.

| Fact | Record | Consequence if unknown |
|---|---|---|
| HTML source | Server, build time, or client only | You cannot reason about first paint or SEO |
| Data timing | Per request, at build, or after hydration | Data may be fetched twice or from the wrong trust zone |
| Hydration | None, full, partial, or island | Mismatch debugging has no target |
| Cache | Per user, shared, revalidated, or none | Private data may be cached publicly |
| Secrets | Which module reads them | A secret can reach the client bundle |
| Fallback | Loading, error, and empty states | A slow or failed render has no defined output |

Write the table for the routes in scope. A shared shell may be static while one nested route streams; both rows must exist.

## Choose a rendering mode

| Mode | Choose when | Cost |
|---|---|---|
| Client-only SPA | Strong client interaction, no SEO need, simple hosting | Blank first paint, route code in the entry bundle |
| Static generation | Content is the same for all users and changes on a known cadence | Rebuild or revalidation needed for updates |
| Server rendering per request | Personalized or authorized HTML is needed | Server capacity, data latency, careful caching |
| Streaming SSR | Slow data can arrive after the shell | More complex error and loading states |
| Islands / partial hydration | Mostly static page with isolated interactive widgets | Framework-specific wiring and boundaries |

Decision rules:

- Put authorization and per-user data on the server. Client rendering is not a security boundary.
- Prefer static output when the page does not depend on the requester.
- Stream when one slow dependency should not block the whole page, and define what the user sees meanwhile.
- Do not move a route to the server to fix a component bug. Name the rendering property that is actually wrong.

## Place the server/client boundary

A client boundary is a trust boundary. Data crossing it must be serializable, minimal, and safe to expose.

| Pass across the boundary | Allowed | Instead |
|---|---|---|
| Plain objects, arrays, strings, numbers, booleans, null | Yes | — |
| `Date`, `Map`, `Set`, typed arrays, Promises | Yes under RSC where the framework enables it; verify the version | Re-serialize only if the target framework rejects them |
| Non-plain class instances, null-prototype objects | No | Pass a plain DTO |
| Ordinary functions, non-global symbols, DOM nodes | No; Server Functions and global symbols are the exceptions | Pass an id or a Server Function reference; keep DOM nodes on one side |
| Full database row | No | Select a DTO with only the fields the UI renders |
| Secret, token, internal URL | Never | Keep in a server module; expose a scoped result |
| Environment variable | Only the framework's public prefix | Server-side read plus a derived value |

Rules:

1. Mark server-only modules and enforce the mark with the build. Naming alone is not enforcement.
2. Do not pass an entire entity "so the UI can decide". Select the public shape at the server.
3. Hidden UI is not authorization. Enforce the permission where the mutation or read happens.
4. Keep the client boundary as low in the tree as the interaction allows, so static content stays static.

## Make the first render deterministic

Hydration requires the server HTML and the first client render to agree. These values must not differ between them:

- current time, relative timestamps, "x minutes ago";
- `Math.random()`, generated ids, keys derived from randomness;
- locale, timezone, currency, number and date formatting;
- viewport, media query, `navigator`, `window`, storage;
- feature flags read from a browser-only source;
- invalid HTML nesting that the parser repairs differently;
- different data between the server request and the client cache.

Checklist:

- Pass server-computed time and formatted values as props, or render them after hydration.
- Use the framework's stable id utility for `label`/`aria-describedby` ids.
- Guard browser-only reads behind an effect or a client-only boundary, not a render-time branch.
- Render the same tree shape on both sides; do not conditionally insert wrappers.
- Verify in a production build with hydration warnings enabled, not only in development.

## Diagnose a hydration mismatch

| Symptom | Likely cause | Recovery |
|---|---|---|
| Text content differs | Time, locale, random value, or stored state used during render | Move the value to the server, a prop, or a post-hydration update |
| Attribute differs (`class`, `style`, `aria-*`) | Browser or environment branch in render | Make the first render environment-independent |
| Tree structure differs | Conditional wrapper or invalid nesting | Fix the structure; keep the tree identical |
| Only one component mismatches | That component reads a browser-only source | Isolate it behind a client boundary with a stable fallback |
| Warning suppressed to ship | Mismatch treated as noise | Remove the suppression, find the divergent input, add a smoke test |

Do not "fix" a mismatch by hiding the warning. The divergence remains and will surface as lost state or duplicate effects.

## Streaming, suspense and errors

- A streaming boundary changes when HTML arrives. Define the fallback and the error state for each boundary.
- An error thrown after the shell has flushed cannot be replaced by a full error page; provide a local error boundary.
- Suspense boundaries should wrap a meaningful region, not every small element.
- Test slow, failed, and empty responses as real states. A successful build does not prove the fallback renders.
- Do not put a secret-bearing component above a boundary that streams it to the client.

## Performance and bundle

- The entry bundle should contain the route's critical interaction, not every feature reachable from the shell.
- Measure the production build before and after. A cleaner graph that grows the entry bundle is a regression.
- Watch barrel files and dynamic imports: they can move code into the wrong chunk or create unintended edges.
- Lazy-load by route or heavy interaction, not by arbitrary component size.
- Report a bundle or Web Vitals number only when it comes from a reproducible measurement.

## Security at the boundary

- Treat serialized client state as public. Anything in HTML, props, or a public environment variable can be read.
- Authorization belongs on the server even when a route is hidden or a component is not rendered.
- Validate and encode data at the boundary. Architecture does not replace output escaping or a sanitizer.
- Rotate any secret that reached a client artifact, then add a build-time guard so the path cannot return.

## Verification

- The per-route rendering table is complete for the routes in scope.
- The production build was inspected for server-only code and the entry bundle.
- Hydration warnings are absent in a production-mode smoke test, or the remaining mismatch is documented.
- Loading, empty, error, and unauthorized states were exercised where applicable.
- The exact commands and results are recorded; unavailable environments are marked unverified.

## Sources

- web.dev, *Rendering on the web*, last updated 2026-01-05. <https://web.dev/articles/rendering-on-the-web>
- React documentation, *hydrateRoot*, accessed 2026-12-07. <https://react.dev/reference/react-dom/client/hydrateRoot>
- MDN, *JavaScript frameworks and libraries*, last modified 2026-08-13. <https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Frameworks_libraries>
- WHATWG, *HTML Living Standard*, accessed 2026-12-07. <https://html.spec.whatwg.org/>
- W3C, *WCAG 2.2*, W3C Recommendation 12 December 2024. <https://www.w3.org/TR/WCAG22/>
