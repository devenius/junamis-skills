# Next.js rendering sources

## When to load this reference

Load when a rendering recommendation depends on a Next.js version, when a release date or configuration flag needs a citation, or when recording dated evidence for a static/dynamic/streaming/hydration claim. Also load it before answering any question where the installed version is newer or older than the examples.

## Verified facts

| Fact | Value checked | Source |
|---|---|---|
| Async request APIs became Promises | Next.js 15.0, with temporary synchronous compatibility | https://nextjs.org/docs/app/guides/upgrading/version-15 |
| Synchronous request API access removed | Next.js 16.0 | https://nextjs.org/docs/app/guides/upgrading/version-16 |
| `PageProps`, `LayoutProps`, `RouteContext` helpers | Introduced in 15.5 by `next typegen` | https://nextjs.org/docs/app/guides/upgrading/version-16 |
| Cache Components stable | Next.js 16.0, top-level `cacheComponents` | https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents |
| Experimental PPR flags removed | Next.js 16.0; 15 canary PPR has different semantics | https://nextjs.org/docs/app/guides/upgrading/version-16 |
| Cache Components runtime | Node.js only; `runtime` segment config rejected | https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents |
| `connection()` stable | Next.js 15.0 | https://nextjs.org/docs/app/api-reference/functions/connection |
| Streaming HTML and RSC payload | App Router streams HTML chunks aligned with Suspense boundaries | https://nextjs.org/docs/app/guides/streaming |
| Static shell definition | Everything that renders before async work resolves | https://nextjs.org/docs/app/guides/streaming |
| Status after streaming starts | Cannot change status or headers; `notFound()` adds `noindex` | https://nextjs.org/docs/app/guides/streaming |
| Bot metadata behaviour | HTML-limited bots skip the shell for blocking metadata | https://nextjs.org/docs/app/guides/streaming |
| Hydration expectation | First client render must match server output | https://nextjs.org/docs/messages/react-hydration-error |
| `suppressHydrationWarning` scope | One level deep; does not patch text | https://nextjs.org/docs/messages/react-hydration-error |
| `use(browser())` | React 19.3; Client Component inside Suspense; suspends on server | https://react.dev/reference/react/use |
| `generateStaticParams` under Cache Components | Must return at least one param | https://nextjs.org/docs/app/api-reference/functions/generate-static-params |
| Short-lived cache threshold | `seconds`, `revalidate: 0`, or `expire` under 5 minutes excluded from prerender | https://nextjs.org/docs/app/api-reference/functions/cacheLife |
| Post-prerender cache access | Reading cookies/headers does not make the whole route dynamic under Cache Components | https://nextjs.org/docs/app/getting-started/caching |

The check date is when the page was read, not when the behaviour shipped. Cite the release date separately when the distinction matters.

## Version gates

| Version | Rendering-relevant behaviour | Guard |
|---|---|---|
| 13–14 App Router | Sync `params`, `searchParams`, `cookies()`, `headers()`, `draftMode()`; route-level static/dynamic model | Do not prescribe async unwrapping or `use cache` without an upgrade |
| 15.0 | Async request APIs with sync compatibility; `fetch` no longer cached by default; Route Handler `GET` not cached by default; client router page-segment caching changed | Confirm the installed minor; sync calls warn but may still work |
| 15.5 | `next typegen` and route prop helpers | Do not assume the helpers exist in earlier 15 minors |
| 15 canary PPR | Experimental `ppr` flag and route segment config | Do not describe as Cache Components |
| 16.0 | Sync request access removed; `cacheComponents` and stable PPR; `revalidateTag` requires a profile; `updateTag` and `refresh` exist; `proxy` replaces `middleware` | Confirm the major before naming any of these |
| 16.x later minors | Optional `partialPrefetching` behaviour, added after the first Cache Components release | Check the installed minor and bundled docs; do not assume 16.0 has it |

A canary or vendor-pinned build must be recorded as such. The installed `next`, React and config win over any documentation example.

## Discovery commands

```bash
node -p "require('next/package.json').version"
node -p "require('react/package.json').version"
rg -n "cacheComponents|partialPrefetching|experimental.*ppr|dynamicIO|useCache" next.config.*
rg -n "cookies\(\)|headers\(\)|draftMode\(\)|searchParams|params" app --glob '*.{ts,tsx,js,jsx}'
rg -n "use cache|unstable_cacheLife|unstable_cacheTag|connection\(" app
rg -n "export const (dynamic|revalidate|dynamicParams|fetchCache|runtime)" app
```

`next typegen` (15.5+) generates route-aware types; if the command does not exist, the project is on an earlier version or does not expose it.

## Interpreting a rendering claim

1. Name the Next.js major and minor, the router and the `cacheComponents` state.
2. Name the region and its runtime inputs.
3. Distinguish static output, cached output, a runtime hole and client-only output.
4. State the observed evidence: build manifest, response header, first HTML, streamed chunks, console warning or bot response.
5. Separate a correctness bug (wrong output, wrong user) from a latency bug (slow shell) and a hydration bug (mismatch).
6. Mark every unrun check as **not run**.

A documentation citation supports an API contract or a default. It does not prove that the project's proxy streams, that its CDN preserves chunks, that its bot list matches the provider's or that its data is available at request time. Those require project evidence.

## Claims to avoid

- "Reading a cookie always makes the route dynamic." False under Cache Components when the access is contained.
- "PPR is a caching feature." It is a rendering model; lifetime and invalidation are separate.
- "Suspense makes data static." It only contains a runtime hole.
- "Streaming improves total performance." It changes delivery timing; total server work can be unchanged.
- "The page is static" without accounting for cached, dynamic and client regions.
- "Add `suppressHydrationWarning`" before identifying the divergent value.

## Sources

- Next.js, "Caching" (2026-12-03) — https://nextjs.org/docs/app/getting-started/caching.
- Next.js, "Server and Client Components" (2026-11-25) — https://nextjs.org/docs/app/getting-started/server-and-client-components.
- Next.js, "Streaming" (2026-12-01) — https://nextjs.org/docs/app/guides/streaming.
- Next.js, "How to upgrade to version 16" (2026-12-04) — https://nextjs.org/docs/app/guides/upgrading/version-16.
- Next.js, "How to upgrade to version 15" (2026-10-15) — https://nextjs.org/docs/app/guides/upgrading/version-15.
- Next.js, "cacheComponents" (2026-10-12) — https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents.
- Next.js, "connection" (2026-12-01) — https://nextjs.org/docs/app/api-reference/functions/connection.
- Next.js, "generateStaticParams" (2026-11-12) — https://nextjs.org/docs/app/api-reference/functions/generate-static-params.
- Next.js, "Text content does not match server-rendered HTML" — https://nextjs.org/docs/messages/react-hydration-error.
- React, "hydrateRoot" — https://react.dev/reference/react-dom/client/hydrateRoot.
- React, "<Suspense>" — https://react.dev/reference/react/Suspense.
- React, "use" — https://react.dev/reference/react/use.

All pages accessed 2026-12-07. Re-check the bundled `node_modules/next/dist/docs/` pages when the installed version differs from the public docs.
