# Strategy selection

Choosing a render and cache strategy per route from evidence. Load this when the mode is not obvious or when someone asks to "just make it server" or "just cache it".

## Evidence to gather per route

| Question | Why it changes the answer |
|---|---|
| Does the HTML differ per visitor? | Per-visitor HTML must not be prerendered or shared-cached |
| Does it read cookies, session, headers or the body? | Those need on-demand rendering |
| Does it mutate data? | It needs a server handler, not a cached page |
| How fresh must the data be? | Drives `maxAge`/`swr` or a rebuild |
| How expensive is rendering? | Drives caching or prerender |
| How many URLs exist? | Very large counts favor on demand over build-time |
| What does the host support? | CDN cache, streaming, edge vs Node runtime |
| What is the failure cost? | Stale price vs stale balance vs leaked invoice |
| What is the measurable target? | TTFB, LCP, cache hit rate |

## Strategy matrix

| Route shape | Render | Cache | Notes |
|---|---|---|---|
| Marketing page, docs, blog index | Prerender | Platform/CDN for static | Cheapest and fastest |
| Blog post from a collection | Prerender with `getStaticPaths` | Static | Or on demand for huge sets |
| Product page, public, slow query | On demand | Shared `maxAge` + tags | Invalidate on product update |
| Account dashboard | On demand | Private or `no-store` | Authorize per request |
| Checkout, mutations | On demand endpoint | No shared cache | Validate and authorize input |
| Logged-in header on static page | Prerender shell + server island | Public page cache | Island needs an adapter |
| Search with query params | On demand | Short `maxAge` or none | Vary on query |
| Public API, expensive | On demand | Shared with tags | Watch the key |
| Preview of draft CMS content | On demand | `no-store` | Auth required |
| i18n marketing pages | Prerender per locale | Static | Locale in the path |

## Decision procedure

1. **Write one sentence per route** describing what varies and what must be fresh.
2. **Eliminate** any mode that cannot satisfy it: a per-user page eliminates prerender and public cache; a mutation eliminates cached pages.
3. **Pick the cheapest remaining mode**: prerender → on demand → on demand with shared cache.
4. **Add a server island** if only a small region is dynamic and the shell is public.
5. **State the tradeoff** you accept: build time, TTFB, staleness, runtime cost, complexity.
6. **Define evidence** before implementing: the exact request and assertion that proves it.

## Worked examples

### Marketing page with a personalized greeting

- Shell: prerender. It is identical and cheap.
- Greeting: server island (`server:defer`) or a small client island fed by a public endpoint.
- Do not make the whole page on demand for one line.
- Evidence: shell served from static output; island returns the right greeting for two sessions.

### Admin dashboard

- On demand, `output: 'server'` or `prerender = false`.
- `Astro.cache.set(false)` or a private policy.
- Authorize in middleware **and** at each data query.
- Evidence: unauthenticated request redirects; two users see only their own data.

### Public catalog with hourly prices

- On demand plus shared cache `{ maxAge: 3600, swr: 60, tags: ['prices'] }`.
- Invalidate `prices` when the source changes.
- Evidence: second request is a hit; after invalidation it is a miss; two users see the same public data.

## Anti-patterns

- `output: 'server'` for a site that is 95% static.
- `prerender = false` on a route that reads nothing from the request.
- Caching a response whose HTML contains a username.
- Assuming `swr` makes authorization safe.
- Measuring only in dev, where caching is off.
- Choosing on demand to avoid fixing a slow data query.
