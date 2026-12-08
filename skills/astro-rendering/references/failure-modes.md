# Failure modes

Rendering, middleware and caching symptoms in Astro with causes, evidence and recovery. Load this when a route is stale, slow, wrongly dynamic or behaves differently on the host.

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| `Astro.cookies` empty or throws | Route is prerendered | Check `output` and the route's `prerender` export | Add an adapter and `prerender = false`, or remove the cookie read |
| Response header missing | Header set in a component/layout after headers were sent | Search for `Astro.response.headers` in nested components | Move it to the page or endpoint |
| Whole site runs as a function | `output: 'server'` applied globally | Read `astro.config.*` | Switch to `static` with per-route opt-in, or prerender static routes |
| Route unexpectedly dynamic | It reads request data, or a dependency forces it | Trace `Astro.request`, cookies, headers, params | Remove the request dependency or accept on demand deliberately |
| Page stale for a user after login | Public cache or prerender serving per-user HTML | Inspect cache headers and `routeRules`; request as two users | Make it private/uncache, key correctly, re-test |
| Cache never hits | No provider, dev mode, wrong headers, non-cacheable method | `cache.enabled`, response headers, request method | Configure a provider, test in preview, use GET, fix the policy |
| Cache serves wrong user | Key does not include identity | Two-user test | Add the identity to the key or stop sharing the entry |
| Invalidation does nothing | Wrong tag, path mismatch, provider does not support it | Log the tags set and purged | Use the same tags; use exact path; use a supported provider |
| `swr` serves someone else's data | Shared cache of personalized content | Two-user test during revalidation | Never share; opt out with `cache.set(false)` |
| Streaming breaks CDN caching | Host caches only complete responses | Compare headers and cache behavior with/without streaming | Disable streaming on that adapter if required, or accept no CDN cache |
| Middleware not invoked | Route is static, or adapter does not run it for that response | Check the route mode and adapter docs | Render on demand; keep middleware logic where it actually runs |
| Rewrite loops | `rewrite()` re-enters middleware with the same condition | Add logging at entry | Terminate the condition; use `next(path)` if re-entry is unwanted |
| `locals` overwritten error | Code assigns a new `locals` object | Read the stack | Mutate properties; do not replace the object |
| Works in dev, fails on host | Runtime API, env at runtime, streaming or cache assumption | Reproduce with build + preview, then on the host | Fix the adapter/runtime assumption; load env explicitly |
| Build-time endpoint breaks | Endpoint expects request data but is prerendered | Check `prerender` and `output` | Opt into on-demand rendering or remove the request dependency |

## Reporting a blocked result

If the render mode, adapter or target runtime cannot be established, report `blocked` with the evidence collected, the missing fact and the smallest decision needed. Do not guess a mode or claim a cache behavior you have not observed.
