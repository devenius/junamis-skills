# Failure modes

## Fetching

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| Request twice on first load | `$fetch` in setup, or two auto-keys | Network tab, `rg "\\$fetch"` | Use `useFetch`/`useAsyncData` with a shared key |
| Data undefined right after `await` | Lazy call, or `server: false` | `status`, options | Remove `lazy`, or handle `status` |
| Refetch on every render | Key includes a changing value | Log the key | Stabilize the key or use a computed key intentionally |
| Watch refetches same URL | URL string captured before watch | Compare request URLs | Use reactive `query` or a computed URL |
| Client data differs | Cookie/header not forwarded, client-only branch | Compare server HTML and client | One source; use `useRequestFetch` or `useRequestHeaders` |
| No dedupe across components | Auto-keys differ per call site | Inspect payload keys | Pass the same explicit `key` |

## Payload and hydration

| Symptom | Likely cause | Fix |
|---|---|---|
| Hydration mismatch on data | Different server/client values or keys | Same key and source, deterministic default |
| Dates become strings | Nitro JSON serialization | Transform or `toJSON`; type accordingly |
| Payload huge | Whole API objects stored | `pick`/`transform`; stop copying into `useState` |
| Secret in HTML | Public config or payload | Remove, rotate if shipped |
| Static page shows old data | `_payload.json` from build time | Rebuild, or use ISR/SWR, or client refresh |

## Caching and rendering

| Symptom | Likely cause | Fix |
|---|---|---|
| Cached page shows another user's data | Shared cache without user dimension | Add a key/`Vary`, or disable cache for the route |
| `isr` has no effect locally | ISR is CDN-level on supported hosts | Test on the platform or use `swr` |
| Prerendered route missing | Not linked and not listed | Add `prerender.routes` or a link |
| API 404 in a static deploy | `nuxt generate` has no server | Use `nuxt build` or a serverless host |
| `ssr: false` route still in server bundle | A more specific rule re-enables SSR, alias, or parent shell | Inspect the resolved route rules |
| Redirect not applied | Platform handled it, or a rule overrides | Test the deployed route; check rule order |
| CORS missing on cached assets | Route rule does not expand to headers on that preset | Set explicit `headers` |
| Streaming response loses a cookie/status | Mutation after the shell flushed | `streaming: false` or move the mutation earlier |
| Streaming not active | Bot UA, cache/isr/swr, redirect, prerender, `ssr: false`, dev mode | Check the fallback list and the user agent |

## Debugging sequence

1. Reproduce with a production build and `curl`, not only the dev server.
2. Record URL, cookies, identity, status, headers, and body size.
3. Inspect the HTML payload or `_payload.json`.
4. Compare a first request with a second and a client navigation.
5. Remove one layer (browser cache, CDN, route rule, key, `server` option) at a time.
6. Confirm the fix in the same conditions.

## Reporting blocked work

Say `blocked`, name what is missing (Nuxt version, upstream API access, reproduction, cache configuration, deployment logs), and the smallest decision needed. Do not claim a cache or rendering behavior was verified without a request that shows it.
