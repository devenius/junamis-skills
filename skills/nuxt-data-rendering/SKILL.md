---
name: nuxt-data-rendering
description: "Use for how a Nuxt app fetches and renders data: choosing between $fetch, useFetch and useAsyncData; designing stable cache keys; avoiding double fetches and stale payloads; deciding what runs on the server versus the client; understanding payload extraction and hydration; configuring route rules for hybrid rendering (SSR, SSG/prerender, ISR, SWR, SPA, edge); and enabling SSR streaming safely. It owns Nuxt data and rendering behavior, and defers component structure, Nitro handler design and deployment presets to the matching skill."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nuxt
  category: full-stack
  kind: capability
---

# Nuxt data and rendering

## Purpose and activation

Make data fetching and rendering deliberate in a Nuxt app: one fetch per resource, a key that identifies it, a payload that hydrates correctly, and a per-route rendering strategy that matches freshness and cost. The outcome is a documented fetch/render design with evidence from the running app.

Activate when:

- choosing between `$fetch`, `useFetch` and `useAsyncData`;
- data is fetched twice, is stale, or differs between server and client;
- cache keys, `getCachedData`, `refreshNuxtData` or `clearNuxtData` are involved;
- a fetch must run only on the client, or only on the server;
- the payload is large, leaks fields, or fails to hydrate;
- `routeRules` (prerender, ISR, SWR, SPA, redirect, proxy, headers, `streaming`) are being designed or debugged;
- SSR streaming, payload extraction or `nuxt generate` behavior is in question.

## When not to use

- Page, layout, component or middleware structure: use `nuxt-frontend`.
- Writing the Nitro handler, validation or session: use `nuxt-backend`.
- Nitro preset, output and host compatibility: use `nuxt-deployment`.
- Generic HTTP client design or server-state policy outside Nuxt: use `frontend-data-fetching`, `backend-http-api` or `state-management`.
- Pure Vue reactivity: use `vue-reactivity`.

## Project discovery

| Area | Evidence |
|---|---|
| Nuxt major | `nuxt` version; Nuxt 4 layout; `compatibilityVersion`/`future.compatibilityVersion`. |
| Rendering | `ssr`, `routeRules`, `prerender`, `experimental.ssrStreaming`, `experimental.payloadExtraction`, build command. |
| Fetch usage | `rg -n "\\$fetch|useFetch|useAsyncData|useLazyFetch|useLazyAsyncData|useNuxtData|refreshNuxtData" app server`. |
| Keys | Explicit keys, auto-generated keys, shared keys across components, computed keys. |
| Server routes | What `/api/*` returns, its serializer, and whether it reads cookies or headers. |
| Caching | Route rules, CDN config, `getCachedData`, `swr`/`isr` TTLs, `useStorage`/KV. |
| Payload | Size in the HTML, `_payload.json`, what is serialized. |
| Streaming | Whether it is enabled, bot regex, routes opted out, response mutations (status, headers, cookies). |
| Acceptance | The URL, data and header that prove the behavior, plus the command that shows it. |

If the rendering mode or Nuxt major is unknown, stop before recommending options.

## Workflow

1. **State the data contract.** What resource, how fresh, who may see it, and what the page must contain on first byte.
2. **Discover.** Fill the table and capture a baseline: the HTML payload, the network requests, and the response headers.
3. **Classify.** Initial page data, client interaction, shared cache, or server-only aggregation.
4. **Choose the primitive.** Use the decision table below.
5. **Choose the rendering strategy.** Per route, not per app, when freshness differs.
6. **Design the key and cache lifetime.** One key per resource identity; include parameters that change the result.
7. **Implement and verify.** Keep server and client paths explicit; request the route with SSR on, inspect payload and headers, repeat a client navigation, and test the cached path.

## Choosing a primitive

| Need | Use | Why |
|---|---|---|
| Data for the initial render, SSR-safe, deduplicated | `useFetch(url, options)` | Wraps `useAsyncData` + `$fetch`, forwards server data into the payload |
| Custom async logic, multiple requests, a non-HTTP source | `useAsyncData(key, handler, options)` | Full control, still payload-aware |
| Event handler, form submit, client-only action | `$fetch` | No payload/dedup machinery needed |
| Initial data plus a client-only enhancement | `useAsyncData` + `$fetch` in the handler | Keeps one owner for the payload data |
| Non-blocking navigation | `useLazyFetch` / `useLazyAsyncData` or `lazy: true` | You own the loading state |
| Reuse data fetched elsewhere | `useNuxtData(key)` | Reads the same cache entry |
| Invalidate after a mutation | `refreshNuxtData(key)` / `clearNuxtData(key)` | Explicit cache control |

Do not call `useFetch`/`useAsyncData` in event handlers or after an `await` where the Nuxt context may be gone. Use `$fetch` there.

## Keys and caching

- `useFetch` derives a key from URL, options and call site. Two components with the same URL get **different** keys unless they pass the same explicit `key`.
- `useAsyncData` uses its string first argument as the key; with no key it generates one from the call site. Always pass a key for reusable composables.
- Include every parameter that changes the result: `user:${id}`, not `user`.
- The same key shares `data`, `error` and `status`. The handler, `deep`, `transform`, `pick`, `getCachedData` and `default` must be identical across calls; `server`, `lazy`, `immediate`, `dedupe` and `watch` may differ.
- Computed/ref/getter keys refetch when they change.
- `getCachedData` decides whether to reuse a payload or cached entry. Changing it changes freshness; document why.
- `refresh()`/`execute()` refetch; `clear()` resets to the default.

## Server vs client

- Default: the handler runs on both server and client. On the server, `useFetch` with a relative URL proxies request headers/cookies through `useRequestFetch`.
- `server: false`: runs on the client only. On first load, data is not available during setup after hydration; handle `status`.
- `lazy: true`: navigation is not blocked. Awaiting a lazy call does not make client navigation wait; use `status`.
- `immediate: false`: wait for `execute()`.
- `watch`: refetches when given reactive sources change, but it does not rebuild a URL string captured earlier. Use a computed URL or reactive `query`.
- `$fetch` does not deduplicate or prevent navigation; use it for interactions.

## Payload and hydration

- `useFetch`/`useAsyncData` serialize their result into the Nuxt payload so the client does not refetch during hydration.
- Data from Nitro routes is JSON-serialized; `Date`, `Map`, `Set` and class instances lose their identity unless a `toJSON`/custom serializer is used. The type Nuxt infers may be the serialized type, not the server type.
- Use `pick` and `transform` to keep only fields the template needs. They reduce the payload, not the upstream request.
- `experimental.payloadExtraction` controls inline vs `_payload.json`. Static prerender and ISR/SWR routes emit payload files; client navigation reuses them, so static data can be stale until rebuild.
- Never put secrets or full upstream objects in the payload.

## Rendering modes and route rules

| Mode | Config | Behavior |
|---|---|---|
| Universal SSR | default (`ssr: true`) | HTML per request, hydrates |
| SPA | `ssr: false` | Client renders; SEO and first paint suffer |
| Full static | `nuxt generate` | Every reachable route prerendered; no server endpoints in output |
| Hybrid | `routeRules` | Per-route mix |

Common route rules:

```ts
export default defineNuxtConfig({
  routeRules: {
    '/': { prerender: true },
    '/products/**': { swr: 3600 },
    '/blog/**': { isr: true },
    '/admin/**': { ssr: false },
    '/api/**': { cors: true },
    '/old': { redirect: '/new' },
  },
})
```

- `prerender` = build-time static.
- `swr` = server/proxy cache with stale-while-revalidate.
- `isr` = CDN-level incremental static regeneration where the platform supports it.
- `ssr: false` = SPA for that route.
- Route rules are convenience, not authorization. They can run before server middleware and may be handled by the host.
- Hybrid rendering is not available with `nuxt generate`.
- Prefer the least dynamic mode that meets freshness, and measure before caching.

## Streaming

Nuxt 4.5+ offers experimental SSR streaming:

```ts
export default defineNuxtConfig({
  experimental: {
    ssrStreaming: true,
  },
})
```

- It flushes the HTML shell first and streams the body as Vue renders, improving TTFB.
- The status line and headers are committed with the first byte. Later `setResponseStatus`, `setHeader` or cookie writes cannot reach the client.
- It falls back to buffered rendering for bots (configurable `botRegex`), prerendered routes, `ssr: false`, redirects, and routes with `cache`, `isr`, `swr`, `noScripts` or `streaming: false`.
- Test auth redirects, cookie writes, cache headers and error paths before enabling it on a route.

## Correctness, security and operations

- Server is the trust boundary; a route rule or client middleware is not authorization.
- Payload is visible to the client. Trim private fields at the source.
- Forward only the request headers an upstream needs; never proxy `host`, `content-length`, `x-forwarded-*` or platform IP headers blindly.
- Cache keys must include user or tenant dimensions when the response differs per user. A shared cache of a personalized response is a data leak.
- Decide staleness explicitly for ISR/SWR and static payloads; state the TTL and who accepts it. Version-dependent: option names and defaults change across Nuxt majors. Confirm `server`, `lazy`, `getCachedData`, `dedupe`, `payloadExtraction` and `streaming` in the installed version.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Double fetch | `$fetch` in setup or missing shared key; switch to `useFetch`/`useAsyncData` |
| Stale UI after mutation | Refresh/clear the key, or adjust the route rule TTL |
| Client shows different data | Check `server`, cookies/headers, and any client-only branch; trim payloads with `pick`/`transform` |
| Secret in HTML | Remove from public config/state; rotate if leaked |
| ISR/SWR serves another user's data | Add the user/tenant dimension or disable caching for that route |
| Prerender misses a route, or static build lacks an API | Not linked or listed; `nuxt generate` has no server | Add `prerender.routes`; use `nuxt build` |
| Streaming drops a cookie or status | Route is not stream-safe; set `streaming: false` or move the mutation earlier |
| Hydration mismatch from data | Same key and source, deterministic default |
| Blocked | Unknown version/mode, no upstream access, no reproduction |

## Verification and completion criteria

```bash
node -p "require('nuxt/package.json').version"
pnpm exec nuxt typecheck
pnpm test
pnpm build          # or pnpm generate for a static target
node .output/server/index.mjs
curl -sI http://localhost:3000/affected-route
curl -s http://localhost:3000/affected-route | rg "payload|__NUXT__"
```

Check the response status and headers, the data in the HTML payload, the network requests on first load and after a client navigation, and the cached response on a second request.

Complete when:

- the primitive, key and cache lifetime are documented;
- server and client fetch paths are both exercised;
- the payload contains only what the page needs;
- the rendering mode per route is explicit and justified;
- authorization and cache-personalization risks are addressed;
- streaming, if enabled, was tested against response mutations;
- checks ran and results are reported.

## Related first-party skills

- `nuxt` — family entry when the task spans more than this concern.
- `nuxt-frontend`, `nuxt-backend`, `nuxt-deployment` — siblings.
- `frontend-data-fetching`, `state-management` — vendor-neutral client data policy.
- `backend-http-api`, `backend-validation` — server API design.
- `vue-reactivity` — refs, computed and watchers.
- `testing`, `testing-integration` — proving fetch and render behavior.
- `performance` — when a measured budget exists.

## External recommendations

None. No Nuxt-specific external skill exists in `catalog/external-skills.yaml` at this check. Use the official Nuxt and Nitro documentation. Any future recommendation must be optional, disabled by default, license-checked and unbundled.

## Sources

- Nuxt, npm registry, https://registry.npmjs.org/nuxt/latest: latest `4.7.1`. Checked 2026-12-08.
- Nuxt data fetching, https://nuxt.com/docs/4.x/getting-started/data-fetching: `$fetch`, `useFetch`, `useAsyncData`, options, keys, payload. Checked 2026-12-08.
- Nuxt rendering modes, https://nuxt.com/docs/4.x/guide/concepts/rendering: SSR, SPA, hybrid, route rules. Checked 2026-12-08.
- Nuxt prerendering, https://nuxt.com/docs/4.x/getting-started/prerendering: crawler, selective routes, payload extraction. Checked 2026-12-08.
- Nuxt 4.5 release notes, https://nuxt.com/blog/v4-5: experimental `ssrStreaming`. Checked 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Data fetching](references/data-fetching.md) | Choosing a primitive or fixing double/stale/client-only fetches |
| [Caching and keys](references/caching-and-keys.md) | Designing keys, sharing data, or reasoning about payload and CDN caches |
| [Rendering and route rules](references/rendering-and-route-rules.md) | Choosing SSR, SSG, ISR, SWR, SPA or streaming per route |
| [Failure modes](references/failure-modes.md) | A fetch, payload or cache symptom needs a cause |
| [Sources](references/sources.md) | Verifying versions and recording dated evidence |
